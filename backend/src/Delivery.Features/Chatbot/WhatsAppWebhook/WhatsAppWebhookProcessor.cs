using System.Text.RegularExpressions;
using Delivery.Features.Common.Privacy;
using Delivery.Features.Common.Security;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Delivery.Features.Chatbot.WhatsAppWebhook;

public partial class WhatsAppWebhookProcessor : IWhatsAppWebhookProcessor
{
    private readonly ITenantKnowledgeProvider _knowledgeProvider;
    private readonly IConversationStore _conversationStore;
    private readonly ICustomerConsentTracker _consentTracker;
    private readonly IChatbotAiEngine _aiEngine;
    private readonly IWhatsAppClient _whatsAppClient;
    private readonly IWhatsAppOrderLocationProcessor? _locationProcessor;
    private readonly IWhatsAppAuthChallengeStore? _authChallengeStore;
    private readonly WhatsAppChatbotOptions _options;
    private readonly ILogger<WhatsAppWebhookProcessor> _logger;

    public WhatsAppWebhookProcessor(
        ITenantKnowledgeProvider knowledgeProvider,
        IConversationStore conversationStore,
        ICustomerConsentTracker consentTracker,
        IChatbotAiEngine aiEngine,
        IWhatsAppClient whatsAppClient,
        IOptions<WhatsAppChatbotOptions> options,
        ILogger<WhatsAppWebhookProcessor> logger,
        IWhatsAppOrderLocationProcessor? locationProcessor = null,
        IWhatsAppAuthChallengeStore? authChallengeStore = null)
    {
        _knowledgeProvider = knowledgeProvider;
        _conversationStore = conversationStore;
        _consentTracker = consentTracker;
        _aiEngine = aiEngine;
        _whatsAppClient = whatsAppClient;
        _options = options.Value;
        _logger = logger;
        _locationProcessor = locationProcessor;
        _authChallengeStore = authChallengeStore;
    }

    public async Task ProcessPayloadAsync(WhatsAppWebhookPayload payload, CancellationToken ct = default)
    {
        if (payload?.Entry == null || payload.Entry.Count == 0) return;

        foreach (var entry in payload.Entry)
        {
            if (entry.Changes == null) continue;

            foreach (var change in entry.Changes)
            {
                if (change.Value?.Messages == null || change.Value.Messages.Count == 0)
                {
                    continue;
                }

                var phoneId = change.Value.Metadata?.PhoneNumberId ?? string.Empty;
                var contact = change.Value.Contacts?.FirstOrDefault();
                var contactName = contact?.Profile?.Name;

                foreach (var incoming in change.Value.Messages)
                {
                    await HandleSingleMessageAsync(incoming, phoneId, contactName, ct);
                }
            }
        }
    }

    private async Task HandleSingleMessageAsync(
        WhatsAppIncomingMessage incoming,
        string phoneId,
        string? contactName,
        CancellationToken ct)
    {
        var messageId = incoming.Id;
        var senderPhone = incoming.From;

        if (string.IsNullOrWhiteSpace(senderPhone) || string.IsNullOrWhiteSpace(messageId))
        {
            return;
        }

        if (await _conversationStore.IsMessageProcessedAsync(messageId, ct))
        {
            LogDuplicateMessageIgnored(_logger, messageId);
            return;
        }

        await _conversationStore.MarkMessageProcessedAsync(messageId, ct);
        await _whatsAppClient.MarkMessageAsReadAsync(messageId, phoneId, ct);

        // 1. Detección y procesamiento de ubicación actual o en tiempo real (nativa o por enlace en texto)
        if (_locationProcessor != null)
        {
            var extractedLocation = WhatsAppLocationParser.ExtractLocation(incoming);
            if (extractedLocation != null)
            {
                var handled = await _locationProcessor.HandleLocationAsync(incoming, extractedLocation, phoneId, contactName, ct);
                if (handled)
                {
                    return;
                }
            }
        }

        if (incoming.Type != "text" || incoming.Text == null || string.IsNullOrWhiteSpace(incoming.Text.Body))
        {
            var politeMsg = WhatsAppReplyTemplates.UnsupportedMedia(contactName, "es");
            await _whatsAppClient.SendTextMessageAsync(senderPhone, politeMsg, phoneId, ct);
            return;
        }

        var userText = incoming.Text.Body.Trim();
        var detectedLocale = WhatsAppReplyTemplates.DetectLocale(userText);
        LogMessageReceived(_logger, senderPhone, contactName ?? "Anónimo", userText);

        // 0. Intercepción de verificación de inicio de sesión Inbound ($0 Meta, sin bloqueo de ventana 24h)
        if (_authChallengeStore != null && await TryHandleInboundLoginCodeAsync(userText, senderPhone, contactName, phoneId, detectedLocale, ct))
        {
            return;
        }

        try
        {
            var sessionTenantId = await _conversationStore.GetActiveTenantSessionAsync(senderPhone, ct);
            var tenantContext = await _knowledgeProvider.ResolveContextAsync(phoneId, userText, senderPhone, sessionTenantId, ct);
            var tenant = tenantContext.Tenant;
            var tenantId = tenant.Id;
            var settings = tenant.Settings;
            var effectiveLocale = WhatsAppReplyTemplates.DetectLocale(userText, settings?.DefaultLocale);

            // 1. Verificación de Feature Flag: ¿Está habilitado el bot de WhatsApp para este establecimiento?
            if (settings != null && !settings.EnableWhatsAppBot)
            {
                var menuUrl = WhatsAppTenantUrlBuilder.BuildPathUrl(tenant, _options.PlatformDomain, "/menu", locale: effectiveLocale);
                var disabledMsg = WhatsAppReplyTemplates.BotDisabled(tenant.Name, menuUrl, tenant.ContactPhone, effectiveLocale);
                await _whatsAppClient.SendTextMessageAsync(senderPhone, disabledMsg, phoneId, ct);
                return;
            }

            // 2. Verificación de Consentimiento Legal LOPDP (Ecuador / Estándar Internacional)
            var requireConsent = settings == null || settings.RequireDataProtectionConsent;
            if (requireConsent)
            {
                // A. ¿El usuario solicita revocatoria expresa de sus datos?
                if (ConsentRevocationRegex().IsMatch(userText))
                {
                    await _consentTracker.RevokeConsentAsync(tenantId, senderPhone, ct);

                    var revokeMsg = WhatsAppReplyTemplates.ConsentRevoked(tenant.Name, effectiveLocale);
                    await _whatsAppClient.SendTextMessageAsync(senderPhone, revokeMsg, phoneId, ct);
                    return;
                }

                var hasConsent = await _consentTracker.HasConsentAsync(tenantId, senderPhone, ct);

                if (!hasConsent)
                {
                    // B. ¿El usuario está respondiendo 'ACEPTO' / 'ACCEPT' al aviso legal previo?
                    if (ConsentAcceptanceRegex().IsMatch(userText))
                    {
                        await _consentTracker.RegisterConsentAsync(tenantId, senderPhone, messageId, ct);

                        // Refrescar sesión para turnos inmediatos
                        await _conversationStore.SetActiveTenantSessionAsync(senderPhone, tenantId, ct);

                        var acceptedMsg = WhatsAppReplyTemplates.ConsentAccepted(tenant.Name, effectiveLocale);
                        await _whatsAppClient.SendTextMessageAsync(senderPhone, acceptedMsg, phoneId, ct);
                        return;
                    }

                    // C. El usuario aún no ha otorgado consentimiento: Enviar aviso legal y bloquear llamada a IA
                    var policyUrl = !string.IsNullOrWhiteSpace(settings?.CustomPrivacyPolicyUrl)
                        ? settings.CustomPrivacyPolicyUrl
                        : WhatsAppTenantUrlBuilder.BuildPathUrl(tenant, _options.PlatformDomain, "/privacidad", locale: effectiveLocale);

                    var legalNoticeMsg = WhatsAppReplyTemplates.ConsentPrompt(tenant.Name, policyUrl, effectiveLocale);
                    await _whatsAppClient.SendTextMessageAsync(senderPhone, legalNoticeMsg, phoneId, ct);
                    return;
                }
            }

            // Mantener / refrescar la sesión activa del comensal para turnos posteriores
            await _conversationStore.SetActiveTenantSessionAsync(senderPhone, tenantId, ct);

            // 3. Solicitud explícita de enlace directo a su cuenta o inicio de sesión desde el chat
            if (_authChallengeStore != null && MagicLinkRequestRegex().IsMatch(userText))
            {
                var accountMagicToken = await _authChallengeStore.CreateMagicLinkAsync(
                    senderPhone,
                    contactName,
                    tenant.Slug,
                    "/cuenta",
                    TimeSpan.FromMinutes(15),
                    ct);

                var directAccountUrl = WhatsAppTenantUrlBuilder.BuildPathUrl(
                    tenant, _options.PlatformDomain, $"/auth/wa?t={accountMagicToken}&next=%2Fcuenta", locale: effectiveLocale);
                var magicReply = WhatsAppReplyTemplates.AccountMagicLink(tenant.Name, directAccountUrl, effectiveLocale);
                await _whatsAppClient.SendTextMessageAsync(senderPhone, magicReply, phoneId, ct);
                return;
            }

            var orderInfo = await _knowledgeProvider.TryResolveOrderStatusAsync(tenantId, senderPhone, userText, ct);
            var history = await _conversationStore.GetHistoryAsync(tenantId, senderPhone, ct);

            // 4. Enriquecer el System Prompt con un Magic Link autenticado al menú para que el cliente entre en 1 clic
            var effectiveSystemPrompt = tenantContext.SystemPrompt;
            if (_authChallengeStore != null)
            {
                var genericMenuUrl = WhatsAppTenantUrlBuilder.BuildPathUrl(tenant, _options.PlatformDomain, "/menu");
                if (effectiveSystemPrompt.Contains(genericMenuUrl, StringComparison.OrdinalIgnoreCase))
                {
                    var menuMagicToken = await _authChallengeStore.CreateMagicLinkAsync(
                        senderPhone,
                        contactName,
                        tenant.Slug,
                        "/menu",
                        TimeSpan.FromMinutes(30),
                        ct);
                    var authenticatedMenuUrl = WhatsAppTenantUrlBuilder.BuildPathUrl(
                        tenant, _options.PlatformDomain, $"/auth/wa?t={menuMagicToken}&next=%2Fmenu", locale: effectiveLocale);
                    effectiveSystemPrompt = effectiveSystemPrompt.Replace(genericMenuUrl, authenticatedMenuUrl, StringComparison.OrdinalIgnoreCase);
                }
            }

            var aiReply = await _aiEngine.GenerateReplyAsync(
                effectiveSystemPrompt,
                history,
                userText,
                orderInfo,
                ct);

            var sent = await _whatsAppClient.SendTextMessageAsync(senderPhone, aiReply, phoneId, ct);

            if (sent)
            {
                await _conversationStore.AppendMessageAsync(tenantId, senderPhone, new ChatMessageDto
                {
                    Role = "user",
                    Content = userText,
                    Timestamp = DateTime.UtcNow
                }, ct);

                await _conversationStore.AppendMessageAsync(tenantId, senderPhone, new ChatMessageDto
                {
                    Role = "assistant",
                    Content = aiReply,
                    Timestamp = DateTime.UtcNow
                }, ct);
            }
        }
        catch (Exception ex)
        {
            LogProcessMessageError(_logger, ex, senderPhone);

            var fallbackMsg = WhatsAppReplyTemplates.TemporaryError(detectedLocale);
            await _whatsAppClient.SendTextMessageAsync(senderPhone, fallbackMsg, phoneId, ct);
        }
    }

    [LoggerMessage(EventId = 1, Level = LogLevel.Information, Message = "Mensaje duplicado ignorado: {MessageId}")]
    private static partial void LogDuplicateMessageIgnored(ILogger logger, string messageId);

    [LoggerMessage(EventId = 2, Level = LogLevel.Information, Message = "Mensaje recibido de {Phone} ({Name}): {Text}")]
    private static partial void LogMessageReceived(ILogger logger, string phone, string name, string text);

    [LoggerMessage(EventId = 3, Level = LogLevel.Error, Message = "Error procesando mensaje de WhatsApp de {Phone}")]
    private static partial void LogProcessMessageError(ILogger logger, Exception ex, string phone);

    private async Task<bool> TryHandleInboundLoginCodeAsync(
        string userText,
        string senderPhone,
        string? contactName,
        string phoneId,
        string locale,
        CancellationToken ct)
    {
        var match = InboundLoginCodeRegex().Match(userText);
        if (!match.Success)
        {
            return false;
        }

        var code = match.Groups[1].Value.Trim().ToUpperInvariant();
        var verified = await _authChallengeStore!.VerifyChallengeByCodeAsync(code, senderPhone, contactName, ct);

        if (verified is null)
        {
            var expiredMsg = WhatsAppReplyTemplates.InboundLoginExpired(locale);
            await _whatsAppClient.SendTextMessageAsync(senderPhone, expiredMsg, phoneId, ct);
            return true;
        }

        var magicToken = await _authChallengeStore.CreateMagicLinkAsync(
            senderPhone,
            contactName,
            verified.TenantSlug,
            null,
            TimeSpan.FromMinutes(15),
            ct);

        TenantChatContext? resolvedContext = null;
        if (!string.IsNullOrWhiteSpace(verified.TenantSlug))
        {
            resolvedContext = await _knowledgeProvider.ResolveContextAsync(
                string.Empty,
                null,
                verified.TenantSlug,
                null,
                ct);
        }

        var magicUrl = WhatsAppTenantUrlBuilder.BuildPathUrl(
            resolvedContext?.Tenant, _options.PlatformDomain, $"/auth/wa?t={magicToken}", verified.TenantSlug, locale);
        var confirmMsg = WhatsAppReplyTemplates.InboundLoginConfirmed(contactName, magicUrl, locale);
        await _whatsAppClient.SendTextMessageAsync(senderPhone, confirmMsg, phoneId, ct);
        return true;
    }

    [GeneratedRegex(@"^(?:acepto(?:\s+t[eé]rminos)?|aceptar|s[ií]|1|de\s+acuerdo|autorizo|accept|i\s+accept|agree|i\s+agree|yes)$", RegexOptions.IgnoreCase)]
    private static partial Regex ConsentAcceptanceRegex();

    [GeneratedRegex(@"^(?:revocar(?:\s+consentimiento)?|eliminar\s+mis\s+datos|borrar\s+mis\s+datos|cancelar\s+consentimiento|no\s+autorizo|revoke(?:\s+consent)?|delete\s+my\s+data|remove\s+my\s+data|opt\s+out|do\s+not\s+authorize)$", RegexOptions.IgnoreCase)]
    private static partial Regex ConsentRevocationRegex();

    [GeneratedRegex(@"(?:c[oó]digo|iniciar\s+sesi[oó]n|acceso|code|log\s*in|sign\s+in|access)\s*[:#-]?\s*([A-Z0-9]{6})\b", RegexOptions.IgnoreCase)]
    private static partial Regex InboundLoginCodeRegex();

    [GeneratedRegex(@"(?:^|\b)(?:mi\s+cuenta|iniciar\s+sesi[oó]n|entrar\s+a\s+la\s+web|ingresar\s+a\s+mi\s+cuenta|link\s+de\s+acceso|enlace\s+de\s+acceso|my\s+account|log\s*in|sign\s+in|login\s+link|access\s+link)(?:\b|$)", RegexOptions.IgnoreCase)]
    private static partial Regex MagicLinkRequestRegex();
}

