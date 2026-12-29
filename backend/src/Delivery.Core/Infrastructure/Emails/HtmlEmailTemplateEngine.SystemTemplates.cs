using System.Net;
using Delivery.Core.Contracts.Emails.Models;

namespace Delivery.Core.Infrastructure.Emails;

public sealed partial class HtmlEmailTemplateEngine
{
    #region Plantilla 3: Welcome User

    private static string RenderWelcomeHtml(WelcomeEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(m.Brand.PrimaryColor) ? "#E4002B" : m.Brand.PrimaryColor;

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <h2 style=""margin:0;font-size:22px;font-weight:900;color:#0F172A;"">{copy.WelcomeTitlePrefix} {WebUtility.HtmlEncode(m.Brand.BrandName)}!</h2>
          <p style=""margin:8px 0 0;font-size:14px;color:#475569;"">{copy.WelcomeBodyPrefix} <strong>{WebUtility.HtmlEncode(m.UserName)}</strong>, {copy.WelcomeBodyMiddle} <code>{WebUtility.HtmlEncode(m.UserEmail)}</code>.</p>
        </div>

        <div style=""background-color:#F8FAFC;border-radius:16px;padding:20px;margin-bottom:24px;font-size:13px;color:#334155;line-height:1.6;"">
          <p style=""margin:0 0 10px;"">{copy.WelcomeBenefitsIntro}</p>
          <ul style=""margin:0;padding-left:20px;"">
            <li>{copy.WelcomeBenefit1}</li>
            <li>{copy.WelcomeBenefit2}</li>
            <li>{copy.WelcomeBenefit3}</li>
          </ul>
        </div>

        <div style=""text-align:center;"">
          <a href=""{WebUtility.HtmlEncode(m.LoginUrl)}"" style=""display:inline-block;background-color:{primaryColor};color:#FFFFFF;text-decoration:none;padding:14px 28px;border-radius:9999px;font-weight:900;font-size:13px;text-transform:uppercase;letter-spacing:1px;"">
            {copy.WelcomeCta} &rarr;
          </a>
        </div>";

        return BuildBaseHtml(m.Brand, $"{copy.WelcomeSubjectPrefix} {m.Brand.BrandName}", content);
    }

    private static string RenderWelcomeText(WelcomeEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        return $"{copy.WelcomeTitlePrefix} {m.Brand.BrandName}, {m.UserName}!\n{m.UserEmail}\n{m.LoginUrl}";
    }

    #endregion

    #region Plantilla 4: Security PIN

    private static string RenderSecurityPinHtml(SecurityPinEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(m.Brand.PrimaryColor) ? "#E4002B" : m.Brand.PrimaryColor;

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <h2 style=""margin:0;font-size:22px;font-weight:900;color:#0F172A;"">{copy.PinHeading}</h2>
          <p style=""margin:8px 0 0;font-size:13px;color:#64748B;"">{copy.PinSubtitlePrefix} {WebUtility.HtmlEncode(m.Purpose)}:</p>
        </div>

        <div style=""text-align:center;margin:28px 0;"">
          <div style=""display:inline-block;background-color:#F1F5F9;border:2px dashed {primaryColor};padding:14px 32px;border-radius:16px;font-size:32px;font-weight:900;letter-spacing:8px;font-family:monospace;color:#0F172A;"">
            {WebUtility.HtmlEncode(m.PinCode)}
          </div>
          <p style=""margin:12px 0 0;font-size:11px;color:#94A3B8;font-weight:600;"">
            {copy.PinExpiryPrefix} {m.ExpirationMinutes} {copy.PinExpirySuffix}
          </p>
        </div>

        <p style=""font-size:12px;color:#64748B;text-align:center;line-height:1.5;"">
          {copy.PinIgnoreNotice}
        </p>";

        return BuildBaseHtml(m.Brand, copy.PinSubject, content);
    }

    private static string RenderSecurityPinText(SecurityPinEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        return $"{copy.TextGreetingPrefix} {m.UserName},\n{copy.PinSubtitlePrefix} {m.Purpose}: {m.PinCode}\n{copy.PinExpiryPrefix} {m.ExpirationMinutes} {copy.PinExpirySuffix}\n{copy.PinIgnoreNotice}";
    }

    #endregion

    #region Plantilla 5: Password Reset

    private static string RenderPasswordResetHtml(PasswordResetEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(m.Brand.PrimaryColor) ? "#E4002B" : m.Brand.PrimaryColor;

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <div style=""display:inline-block;background-color:#FEE2E2;color:#991B1B;font-size:12px;font-weight:800;padding:6px 14px;border-radius:9999px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;"">
            {copy.ResetBadge}
          </div>
          <h2 style=""margin:0;font-size:22px;font-weight:900;color:#0F172A;"">{copy.ResetHeading}</h2>
          <p style=""margin:8px 0 0;font-size:13px;color:#64748B;line-height:1.5;"">
            {copy.ResetIntroPrefix} <strong>{WebUtility.HtmlEncode(m.UserName)}</strong>, {copy.ResetIntroMiddle} <strong>{WebUtility.HtmlEncode(m.Brand.BrandName)}</strong>.
          </p>
        </div>

        <div style=""text-align:center;margin:28px 0;"">
          <a href=""{WebUtility.HtmlEncode(m.ResetUrl)}"" style=""display:inline-block;background-color:{primaryColor};color:#FFFFFF;text-decoration:none;padding:14px 32px;border-radius:9999px;font-weight:900;font-size:13px;text-transform:uppercase;letter-spacing:1px;box-shadow:0 4px 10px rgba(0,0,0,0.15);"">
            {copy.ResetCta} &rarr;
          </a>
          <p style=""margin:12px 0 0;font-size:12px;color:#94A3B8;font-weight:600;"">
            {copy.ResetExpiryPrefix} {m.ExpirationMinutes} {copy.ResetExpirySuffix}
          </p>
        </div>

        <div style=""background-color:#FFFBEB;border:1px solid #FEF3C7;border-radius:12px;padding:12px 16px;font-size:12px;color:#B45309;line-height:1.5;margin-bottom:24px;"">
          <strong>{copy.ResetSecurityNoticeLabel}</strong> {copy.ResetSecurityNoticeBody}
        </div>";

        return BuildBaseHtml(m.Brand, copy.ResetSubject, content);
    }

    private static string RenderPasswordResetText(PasswordResetEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        return $"{copy.ResetIntroPrefix} {m.UserName},\n\n{copy.ResetIntroMiddle} {m.Brand.BrandName}.\n\n{m.ResetUrl}\n\n{copy.ResetExpiryPrefix} {m.ExpirationMinutes} {copy.ResetExpirySuffix}\n{copy.ResetSecurityNoticeBody}";
    }

    #endregion

    #region Plantilla 6: Email Verification

    private static string RenderEmailVerificationHtml(EmailVerificationEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        var primaryColor = string.IsNullOrWhiteSpace(m.Brand.PrimaryColor) ? "#E4002B" : m.Brand.PrimaryColor;

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <div style=""display:inline-block;background-color:#F1F5F9;color:#334155;font-size:12px;font-weight:800;padding:6px 14px;border-radius:9999px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;"">
            {copy.VerifyBadge}
          </div>
          <h2 style=""margin:0;font-size:24px;font-weight:900;color:#0F172A;text-transform:uppercase;letter-spacing:-0.5px;"">{copy.VerifyHeading}</h2>
          <p style=""margin:8px 0 0;font-size:14px;color:#475569;line-height:1.5;"">
            {copy.VerifyIntroPrefix} <strong>{WebUtility.HtmlEncode(m.UserName)}</strong>, {copy.VerifyIntroMiddle} {WebUtility.HtmlEncode(m.Brand.BrandName)}.
          </p>
        </div>

        <div style=""text-align:center;margin:28px 0;"">
          <a href=""{WebUtility.HtmlEncode(m.VerificationUrl)}"" style=""display:inline-block;background-color:{primaryColor};color:#FFFFFF;text-decoration:none;padding:14px 32px;border-radius:9999px;font-weight:900;font-size:13px;text-transform:uppercase;letter-spacing:1px;box-shadow:0 4px 10px rgba(0,0,0,0.15);"">
            {copy.VerifyCta} &rarr;
          </a>
          <p style=""margin:12px 0 0;font-size:12px;color:#94A3B8;font-weight:600;"">
            {copy.VerifyExpiryPrefix} {m.ExpirationMinutes / 60} {copy.VerifyExpirySuffix}
          </p>
        </div>

        <div style=""background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:12px 16px;font-size:12px;color:#64748B;line-height:1.5;"">
          <strong>{copy.VerifyPrivacyLabel}</strong> {copy.VerifyPrivacyBodyPrefix} {WebUtility.HtmlEncode(m.Brand.BrandName)}, {copy.VerifyPrivacyBodySuffix}
        </div>";

        return BuildBaseHtml(m.Brand, copy.VerifySubject, content);
    }

    private static string RenderEmailVerificationText(EmailVerificationEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        return $"{copy.VerifyIntroPrefix} {m.UserName},\n\n{copy.VerifyIntroMiddle} {m.Brand.BrandName}.\n\n{m.VerificationUrl}\n\n{copy.VerifyExpiryPrefix} {m.ExpirationMinutes / 60} {copy.VerifyExpirySuffix}";
    }

    #endregion

    #region Plantilla 7: Test Email

    private static string RenderTestEmailHtml(TestEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);

        var content = $@"
        <div style=""text-align:center;margin-bottom:24px;"">
          <div style=""display:inline-block;background-color:#DCFCE7;color:#166534;font-size:12px;font-weight:800;padding:6px 14px;border-radius:9999px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;"">
            &bull; {copy.TestBadge}
          </div>
          <h2 style=""margin:0;font-size:22px;font-weight:900;color:#0F172A;"">{copy.TestHeading}</h2>
          <p style=""margin:6px 0 0;font-size:13px;color:#64748B;"">{copy.TestSubtitle}</p>
        </div>

        <div style=""background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:16px;padding:16px 20px;font-size:12px;color:#334155;line-height:1.7;"">
          <div style=""font-weight:800;color:#0F172A;margin-bottom:6px;text-transform:uppercase;font-size:11px;"">{copy.TestParamsHeading}</div>
          <div>&bull; <strong>{copy.TestHostLabel}</strong> <code>{WebUtility.HtmlEncode(m.SmtpHost)}</code></div>
          <div>&bull; <strong>{copy.TestPortLabel}</strong> <code>{m.SmtpPort}</code></div>
          <div>&bull; <strong>{copy.TestSslLabel}</strong> <code>{(m.SslEnabled ? copy.TestSslActive : copy.TestSslInactive)}</code></div>
          <div>&bull; <strong>{copy.TestSenderLabel}</strong> <code>{WebUtility.HtmlEncode(m.SenderEmail)}</code></div>
          <div>&bull; <strong>{copy.TestEnvLabel}</strong> <code>{WebUtility.HtmlEncode(m.EnvironmentName)}</code></div>
          <div>&bull; <strong>{copy.TestDateLabel}</strong> <code>{m.SentAt:yyyy-MM-dd HH:mm:ss} UTC</code></div>
        </div>";

        return BuildBaseHtml(m.Brand, copy.TestSubject, content);
    }

    private static string RenderTestEmailText(TestEmailModel m)
    {
        var copy = EmailTemplateCopy.For(m.Brand.Locale);
        return $"{copy.TestSubject} ({m.Brand.BrandName}).\n{copy.TestHostLabel} {m.SmtpHost}:{m.SmtpPort}\nSSL: {m.SslEnabled}\n{copy.TestSenderLabel} {m.SenderEmail}\n{copy.TestDateLabel} {m.SentAt:u}";
    }

    #endregion
}
