using Delivery.Core.Common;
using Delivery.Core.Contracts.Emails;
using Delivery.Core.Contracts.Emails.Models;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using FluentValidation;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace Delivery.Features.Emails.SendTestEmail;

public sealed record SendTestEmailRequest(
    string RecipientEmail,
    string? RecipientName = null
);

public sealed record SendTestEmailResponse(
    bool Success,
    string Message,
    string SmtpHost,
    int SmtpPort,
    bool SslEnabled,
    DateTime SentAt
);

public sealed class SendTestEmailValidator : AbstractValidator<SendTestEmailRequest>
{
    public SendTestEmailValidator()
    {
        RuleFor(x => x.RecipientEmail)
            .NotEmpty().WithMessage("El correo electrónico del destinatario es obligatorio.")
            .EmailAddress().WithMessage("El formato del correo electrónico es inválido.");

        When(x => !string.IsNullOrEmpty(x.RecipientName), () =>
        {
            RuleFor(x => x.RecipientName).MaximumLength(120);
        });
    }
}

public sealed class SendTestEmailHandler : IHandler<SendTestEmailRequest, Result<SendTestEmailResponse>>
{
    private readonly IEmailService _emailService;
    private readonly SmtpOptions _smtpOptions;
    private readonly AppDbContext _context;
    private readonly IHostEnvironment _env;

    public SendTestEmailHandler(
        IEmailService emailService,
        IOptions<SmtpOptions> smtpOptions,
        AppDbContext context,
        IHostEnvironment env)
    {
        _emailService = emailService;
        _smtpOptions = smtpOptions.Value ?? new SmtpOptions();
        _context = context;
        _env = env;
    }

    public async Task<Result<SendTestEmailResponse>> Handle(SendTestEmailRequest request, CancellationToken cancellationToken = default)
    {
        var tenant = await _context.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        var resolvedLocale = LocaleHelper.ResolveCurrentRequestLocale();
        var brand = tenant != null
            ? new BrandEmailContext
            {
                BrandName = tenant.Name,
                BrandTagline = LocalizedContentResolver.Resolve(tenant.TranslationsJson, "tagline", tenant.Tagline, resolvedLocale),
                PrimaryColor = tenant.BrandPrimaryColor ?? "#E4002B",
                LogoUrl = tenant.LogoUrl,
                SupportEmail = tenant.ContactEmail,
                SupportPhone = tenant.ContactPhone,
                Locale = resolvedLocale
            }
            : BrandEmailContext.DefaultPlatform with { Locale = resolvedLocale };

        var model = new TestEmailModel
        {
            Brand = brand,
            SmtpHost = string.IsNullOrWhiteSpace(_smtpOptions.Host)
                ? (resolvedLocale == "en" ? "localhost (Simulation Mode)" : "localhost (Modo Simulación)")
                : _smtpOptions.Host,
            SmtpPort = _smtpOptions.Port,
            SslEnabled = _smtpOptions.EnableSsl,
            SenderEmail = _smtpOptions.SenderEmail,
            SentAt = DateTime.UtcNow,
            EnvironmentName = _env.EnvironmentName
        };

        var subject = resolvedLocale == "en"
            ? $"[SMTP Test] Email Diagnostics - {brand.BrandName}"
            : $"[Prueba SMTP] Diagnóstico de Correo - {brand.BrandName}";

        var sendResult = await _emailService.SendTemplatedEmailAsync(
            request.RecipientEmail,
            request.RecipientName ?? (resolvedLocale == "en" ? "Administrator" : "Administrador"),
            subject,
            EmailTemplateType.TestEmail,
            model,
            tenant?.Id,
            cancellationToken
        );

        if (!sendResult.IsSuccess)
        {
            return Result.Failure<SendTestEmailResponse>(sendResult.Error);
        }

        var responseMessage = resolvedLocale == "en"
            ? (_smtpOptions.IsConfigured
                ? $"Diagnostic email dispatched via SMTP to '{request.RecipientEmail}'."
                : $"SMTP server running in development simulation mode. Email logged for '{request.RecipientEmail}'.")
            : (_smtpOptions.IsConfigured
                ? $"Correo de diagnóstico despachado exitosamente mediante SMTP hacia '{request.RecipientEmail}'."
                : $"Servidor SMTP en modo simulación de desarrollo. Correo registrado en logs estructurados para '{request.RecipientEmail}'.");

        return Result<SendTestEmailResponse>.Success(new SendTestEmailResponse(
            Success: true,
            Message: responseMessage,
            SmtpHost: _smtpOptions.Host,
            SmtpPort: _smtpOptions.Port,
            SslEnabled: _smtpOptions.EnableSsl,
            SentAt: model.SentAt
        ));
    }
}

public sealed class SendTestEmailEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/emails/test", async (
            [FromBody] SendTestEmailRequest request,
            [FromServices] IValidator<SendTestEmailRequest> validator,
            [FromServices] SendTestEmailHandler handler,
            CancellationToken ct) =>
        {
            var validation = await validator.ValidateAsync(request, ct);
            if (!validation.IsValid)
            {
                return Results.ValidationProblem(validation.ToDictionary());
            }

            var result = await handler.Handle(request, ct);
            return result.IsSuccess
                ? Results.Ok(result.Value)
                : Results.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Fallo en diagnóstico SMTP",
                    detail: result.Error.Message
                );
        })
        .WithName("SendTestEmail")
        .WithTags("Emails")
        .WithSummary("Despacha un correo de prueba para validar la conectividad e infraestructura SMTP.")
        .Produces<SendTestEmailResponse>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status400BadRequest)
        .AllowAnonymous();
    }
}
