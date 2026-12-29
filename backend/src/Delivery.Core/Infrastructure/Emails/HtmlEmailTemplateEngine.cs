using System.Globalization;
using System.Net;
using System.Text;
using Delivery.Core.Contracts.Emails;
using Delivery.Core.Contracts.Emails.Models;

namespace Delivery.Core.Infrastructure.Emails;

/// <summary>
/// Motor de plantillas HTML y texto plano de alto rendimiento con diseño profesional y responsive.
/// Compatible con clientes de correo modernos y clásicos (Outlook, Gmail, iOS Mail, Thunderbird).
/// </summary>
public sealed partial class HtmlEmailTemplateEngine : IEmailTemplateEngine
{
    private static string FormatCurrency(decimal amount) => amount.ToString("F2", CultureInfo.InvariantCulture);

    public (string HtmlBody, string PlainTextBody) Render<TModel>(EmailTemplateType templateType, TModel model)
    {
        return templateType switch
        {
            EmailTemplateType.OrderConfirmation when model is OrderConfirmationEmailModel m =>
                (RenderOrderConfirmationHtml(m), RenderOrderConfirmationText(m)),

            EmailTemplateType.OrderStatusChanged when model is OrderStatusChangedEmailModel m =>
                (RenderOrderStatusChangedHtml(m), RenderOrderStatusChangedText(m)),

            EmailTemplateType.WelcomeUser when model is WelcomeEmailModel m =>
                (RenderWelcomeHtml(m), RenderWelcomeText(m)),

            EmailTemplateType.SecurityPin when model is SecurityPinEmailModel m =>
                (RenderSecurityPinHtml(m), RenderSecurityPinText(m)),

            EmailTemplateType.PasswordReset when model is PasswordResetEmailModel m =>
                (RenderPasswordResetHtml(m), RenderPasswordResetText(m)),

            EmailTemplateType.EmailVerification when model is EmailVerificationEmailModel m =>
                (RenderEmailVerificationHtml(m), RenderEmailVerificationText(m)),

            EmailTemplateType.TestEmail when model is TestEmailModel m =>
                (RenderTestEmailHtml(m), RenderTestEmailText(m)),

            _ => throw new ArgumentException($"El modelo proporcionado no corresponde con el tipo de plantilla '{templateType}'.", nameof(model))
        };
    }

    #region Layout Base y Estilos CSS Inline

    public static string ResolveAbsoluteUrl(string? rawUrl, string? preferredOriginUrl = null)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            return string.Empty;
        }

        var trimmed = rawUrl.Trim();
        if (trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        if (trimmed.StartsWith("//", StringComparison.Ordinal))
        {
            return $"https:{trimmed}";
        }

        string baseDomain;
        if (!string.IsNullOrWhiteSpace(preferredOriginUrl) &&
            Uri.TryCreate(preferredOriginUrl.Trim(), UriKind.Absolute, out var preferredUri))
        {
            baseDomain = preferredUri.GetLeftPart(UriPartial.Authority);
        }
        else
        {
            var platformDomain = Environment.GetEnvironmentVariable("NEXT_PUBLIC_PLATFORM_DOMAIN")
                ?? Environment.GetEnvironmentVariable("PLATFORM_DOMAIN")
                ?? "mesafy.doicela.dev";

            baseDomain = platformDomain.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                         platformDomain.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
                ? platformDomain.TrimEnd('/')
                : $"https://{platformDomain.TrimEnd('/')}";
        }

        if (!trimmed.StartsWith('/'))
        {
            trimmed = "/" + trimmed;
        }

        // Si la ruta apunta directamente a /tenants/... sin el prefijo /images, normalizar a /images/tenants/...
        if (trimmed.StartsWith("/tenants/", StringComparison.OrdinalIgnoreCase))
        {
            trimmed = "/images" + trimmed;
        }

        return $"{baseDomain}{trimmed}";
    }

    private static string BuildBaseHtml(BrandEmailContext brand, string title, string contentHtml)
    {
        var copy = EmailTemplateCopy.For(brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(brand.PrimaryColor) ? "#E4002B" : brand.PrimaryColor;
        var logoUrl = ResolveAbsoluteUrl(brand.LogoUrl, brand.StoreUrl);
        var logoHtml = !string.IsNullOrWhiteSpace(logoUrl)
            ? $"<img src=\"{WebUtility.HtmlEncode(logoUrl)}\" alt=\"{WebUtility.HtmlEncode(brand.BrandName)}\" width=\"56\" height=\"56\" border=\"0\" style=\"width:56px;height:56px;max-width:56px;max-height:56px;object-fit:contain;margin-bottom:10px;display:inline-block;border-radius:14px;background-color:#FFFFFF;padding:4px;box-shadow:0 2px 6px rgba(0,0,0,0.15);\" />"
            : string.Empty;

        return $@"<!DOCTYPE html>
<html lang=""{copy.Locale}"">
<head>
  <meta charset=""UTF-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <meta http-equiv=""X-UA-Compatible"" content=""IE=edge"">
  <title>{WebUtility.HtmlEncode(title)}</title>
  <style>
    body, table, td, p, a, li, blockquote {{ -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }}
    body {{ margin: 0; padding: 0; width: 100% !important; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; }}
    @media screen and (max-width: 600px) {{
      .email-container {{ width: 100% !important; padding: 12px !important; }}
      .column-stack {{ display: block !important; width: 100% !important; }}
    }}
  </style>
</head>
<body style=""margin:0;padding:24px 12px;background-color:#F8FAFC;"">
  <table border=""0"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""max-width:600px;margin:0 auto;background-color:#FFFFFF;border-radius:24px;border:1px solid #E2E8F0;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);overflow:hidden;"" class=""email-container"">
    <!-- Header de Marca -->
    <tr>
      <td style=""background-color:{primaryColor};padding:32px 24px;text-align:center;color:#FFFFFF;"">
        {logoHtml}
        <h1 style=""margin:0;font-size:24px;font-weight:900;text-transform:uppercase;letter-spacing:0.5px;color:#FFFFFF;"">
          {WebUtility.HtmlEncode(brand.BrandName)}
        </h1>
        <p style=""margin:4px 0 0;font-size:12px;color:rgba(255,255,255,0.85);font-weight:600;letter-spacing:0.5px;text-transform:uppercase;"">
          {WebUtility.HtmlEncode(brand.BrandTagline)}
        </p>
      </td>
    </tr>

    <!-- Contenido Dinámico -->
    <tr>
      <td style=""padding:32px 28px;background-color:#FFFFFF;"">
        {contentHtml}
      </td>
    </tr>

    <!-- Footer Corporativo -->
    <tr>
      <td style=""background-color:#F1F5F9;padding:24px;text-align:center;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;line-height:1.6;"">
        <p style=""margin:0 0 6px;font-weight:700;color:#334155;"">
          {WebUtility.HtmlEncode(brand.BrandName)} &bull; {copy.FooterSubtitle}
        </p>
        <p style=""margin:0 0 6px;"">
          {(string.IsNullOrEmpty(brand.SupportEmail) ? copy.FooterSupportFallback : $"{copy.FooterDirectContact} <a href=\"mailto:{WebUtility.HtmlEncode(brand.SupportEmail)}\" style=\"color:{primaryColor};text-decoration:none;font-weight:bold;\">{WebUtility.HtmlEncode(brand.SupportEmail)}</a>")}
        </p>
        <p style=""margin:0;color:#94A3B8;"">
          &copy; {brand.Year} {WebUtility.HtmlEncode(brand.BrandName)}. {copy.FooterAutomatedNotice}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>";
    }

    #endregion

    #region Plantilla 1: Order Confirmation

    private static string RenderOrderConfirmationHtml(OrderConfirmationEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(m.Brand.PrimaryColor) ? "#E4002B" : m.Brand.PrimaryColor;

        var itemsRows = new StringBuilder();
        foreach (var item in m.Items)
        {
            var modifiersHtml = !string.IsNullOrEmpty(item.ModifiersSummary)
                ? $"<div style=\"font-size:11px;color:#64748B;margin-top:2px;\">{WebUtility.HtmlEncode(item.ModifiersSummary)}</div>"
                : string.Empty;

            itemsRows.Append(CultureInfo.InvariantCulture, $@"
            <tr style=""border-bottom:1px solid #F1F5F9;"">
              <td style=""padding:12px 0;vertical-align:top;"">
                <div style=""font-weight:700;color:#0F172A;font-size:13px;"">{item.Quantity}x {WebUtility.HtmlEncode(item.ProductName)}</div>
                {modifiersHtml}
              </td>
              <td style=""padding:12px 0;text-align:right;vertical-align:top;font-weight:800;font-family:monospace;font-size:13px;color:#0F172A;"">
                ${FormatCurrency(item.TotalPrice)}
              </td>
            </tr>");
        }

        var estimatedHtml = !string.IsNullOrEmpty(m.EstimatedDeliveryTime)
            ? $"<div style=\"background-color:#FEF3C7;border:1px solid #FDE68A;border-radius:12px;padding:12px 16px;margin:16px 0;font-size:12px;color:#92400E;font-weight:700;\">{copy.EstimatedDeliveryPrefix} {WebUtility.HtmlEncode(m.EstimatedDeliveryTime)}</div>"
            : string.Empty;

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <div style=""display:inline-block;background-color:#DCFCE7;color:#166534;font-size:12px;font-weight:800;padding:6px 14px;border-radius:9999px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;"">
            &bull; {copy.OrderBadge}
          </div>
          <h2 style=""margin:0;font-size:22px;font-weight:900;color:#0F172A;"">{copy.OrderGreetingPrefix} {WebUtility.HtmlEncode(m.CustomerName)}!</h2>
          <p style=""margin:6px 0 0;font-size:13px;color:#64748B;"">{copy.OrderReceivedSubtitle}</p>
        </div>

        <div style=""background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:16px;padding:16px 20px;margin-bottom:20px;"">
          <table width=""100%"" border=""0"" cellpadding=""0"" cellspacing=""0"">
            <tr>
              <td>
                <span style=""font-size:10px;font-weight:800;color:#64748B;text-transform:uppercase;letter-spacing:0.5px;"">{copy.TicketLabel}</span>
                <div style=""font-size:20px;font-weight:900;color:{primaryColor};font-family:monospace;"">#{m.OrderNumber}</div>
              </td>
              <td style=""text-align:right;"">
                <span style=""font-size:10px;font-weight:800;color:#64748B;text-transform:uppercase;letter-spacing:0.5px;"">{copy.BranchLabel}</span>
                <div style=""font-size:13px;font-weight:700;color:#0F172A;"">{WebUtility.HtmlEncode(m.BranchName)}</div>
              </td>
            </tr>
          </table>
        </div>

        {estimatedHtml}

        <h3 style=""font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#475569;margin:24px 0 8px;"">{copy.OrderDetailsHeading}</h3>
        <table width=""100%"" border=""0"" cellpadding=""0"" cellspacing=""0"" style=""margin-bottom:16px;"">
          {itemsRows}
          <tr>
            <td style=""padding:8px 0;font-size:12px;color:#64748B;"">{copy.SubtotalLabel}</td>
            <td style=""padding:8px 0;text-align:right;font-size:12px;font-family:monospace;color:#475569;"">${FormatCurrency(m.Subtotal)}</td>
          </tr>
          <tr>
            <td style=""padding:4px 0;font-size:12px;color:#64748B;"">{copy.DeliveryFeeLabel}</td>
            <td style=""padding:4px 0;text-align:right;font-size:12px;font-family:monospace;color:#475569;"">${FormatCurrency(m.DeliveryFee)}</td>
          </tr>
          {(m.DiscountAmount > 0 ? $@"
          <tr>
            <td style=""padding:4px 0;font-size:12px;color:#16A34A;"">{copy.DiscountLabel}</td>
            <td style=""padding:4px 0;text-align:right;font-size:12px;font-family:monospace;color:#16A34A;"">-${FormatCurrency(m.DiscountAmount)}</td>
          </tr>" : string.Empty)}
          <tr style=""border-top:2px solid #0F172A;"">
            <td style=""padding:12px 0;font-size:16px;font-weight:900;color:#0F172A;"">{copy.TotalLabel}</td>
            <td style=""padding:12px 0;text-align:right;font-size:18px;font-weight:900;font-family:monospace;color:{primaryColor};"">${FormatCurrency(m.Total)}</td>
          </tr>
        </table>

        <div style=""background-color:#F8FAFC;border-radius:12px;padding:12px 16px;margin-bottom:24px;font-size:12px;color:#475569;line-height:1.5;"">
          <div><strong>{copy.DeliveryAddressLabel}</strong> {WebUtility.HtmlEncode(m.AddressStreet)}</div>
          {(!string.IsNullOrEmpty(m.AddressReference) ? $"<div style=\"color:#64748B;font-size:11px;\">Ref: {WebUtility.HtmlEncode(m.AddressReference)}</div>" : string.Empty)}
          <div style=""margin-top:4px;""><strong>{copy.PaymentMethodLabel}</strong> {WebUtility.HtmlEncode(m.PaymentMethod)}</div>
        </div>

        <div style=""text-align:center;margin-top:28px;"">
          <a href=""{WebUtility.HtmlEncode(m.TrackingUrl)}"" style=""display:inline-block;background-color:{primaryColor};color:#FFFFFF;text-decoration:none;padding:14px 28px;border-radius:9999px;font-weight:900;font-size:13px;text-transform:uppercase;letter-spacing:1px;box-shadow:0 4px 10px rgba(0,0,0,0.15);"">
            {copy.TrackOrderCta} &rarr;
          </a>
        </div>";

        return BuildBaseHtml(m.Brand, $"{copy.OrderConfirmationTitlePrefix}{m.OrderNumber}", content);
    }

    private static string RenderOrderConfirmationText(OrderConfirmationEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var sb = new StringBuilder();
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.TextGreetingPrefix} {m.CustomerName},");
        sb.AppendLine(CultureInfo.InvariantCulture, $"#{m.OrderNumber} ({m.Brand.BrandName}) {copy.TextOrderConfirmed}");
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.TextBranch} {m.BranchName}");
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.TextAddress} {m.AddressStreet} {(string.IsNullOrEmpty(m.AddressReference) ? "" : $"({m.AddressReference})")}");
        sb.AppendLine();
        sb.AppendLine(copy.TextOrderDetails);
        foreach (var item in m.Items)
        {
            sb.AppendLine(CultureInfo.InvariantCulture, $"- {item.Quantity}x {item.ProductName}: ${FormatCurrency(item.TotalPrice)}");
        }
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.SubtotalLabel}: ${FormatCurrency(m.Subtotal)}");
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.TextDelivery} ${FormatCurrency(m.DeliveryFee)}");
        sb.AppendLine(CultureInfo.InvariantCulture, $"TOTAL: ${FormatCurrency(m.Total)}");
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.TextPaymentMethod} {m.PaymentMethod}");
        sb.AppendLine();
        sb.AppendLine(CultureInfo.InvariantCulture, $"{copy.TextLiveTracking} {m.TrackingUrl}");
        return sb.ToString();
    }

    #endregion

    #region Plantilla 2: Order Status Changed

    private static string RenderOrderStatusChangedHtml(OrderStatusChangedEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(m.Brand.PrimaryColor) ? "#E4002B" : m.Brand.PrimaryColor;

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <div style=""display:inline-block;background-color:#E0F2FE;color:#0369A1;font-size:12px;font-weight:800;padding:6px 14px;border-radius:9999px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;"">
            {copy.StatusUpdateBadgePrefix}{m.OrderNumber}
          </div>
          <h2 style=""margin:0;font-size:24px;font-weight:900;color:#0F172A;"">{WebUtility.HtmlEncode(m.StatusTitle)}</h2>
          <p style=""margin:8px 0 0;font-size:14px;color:#475569;line-height:1.5;"">{WebUtility.HtmlEncode(m.StatusDescription)}</p>
        </div>

        <div style=""background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:16px;padding:20px;text-align:center;margin-bottom:28px;"">
          <div style=""font-size:11px;font-weight:700;color:#64748B;text-transform:uppercase;"">{copy.CurrentStatusLabel}</div>
          <div style=""font-size:18px;font-weight:900;color:{primaryColor};margin:4px 0;"">{WebUtility.HtmlEncode(m.CurrentStatus)}</div>
          <div style=""font-size:12px;color:#94A3B8;font-family:monospace;"">{copy.OrderAmountPrefix} ${FormatCurrency(m.Total)}</div>
        </div>

        <div style=""text-align:center;"">
          <a href=""{WebUtility.HtmlEncode(m.TrackingUrl)}"" style=""display:inline-block;background-color:{primaryColor};color:#FFFFFF;text-decoration:none;padding:14px 28px;border-radius:9999px;font-weight:900;font-size:13px;text-transform:uppercase;letter-spacing:1px;box-shadow:0 4px 10px rgba(0,0,0,0.15);"">
            {copy.ViewLiveMapCta} &rarr;
          </a>
        </div>";

        return BuildBaseHtml(m.Brand, $"{copy.StatusUpdateTitlePrefix}{m.OrderNumber} - {m.CurrentStatus}", content);
    }

    private static string RenderOrderStatusChangedText(OrderStatusChangedEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        return $"{copy.TextGreetingPrefix} {m.CustomerName},\n\n#{m.OrderNumber}: {m.CurrentStatus}.\n{m.StatusDescription}\n\n{copy.TextLiveTracking} {m.TrackingUrl}";
    }

    #endregion
}
