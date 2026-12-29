using System.Globalization;
using Delivery.Core.Common;
using Delivery.Core.Contracts.Emails;
using Delivery.Core.Contracts.Emails.Models;
using Delivery.Core.Infrastructure.Emails;
using Xunit;

namespace Delivery.UnitTests.Common;

public sealed class OperationalI18nTests
{
    private readonly HtmlEmailTemplateEngine _templateEngine = new();

    [Fact]
    public void HtmlEmailTemplateEngine_OrderConfirmation_RendersSpanishAndEnglishWithoutEmojis()
    {
        var baseModel = new OrderConfirmationEmailModel
        {
            OrderNumber = 1042,
            OrderId = Guid.NewGuid(),
            CustomerName = "Jorge",
            BranchName = "Norte",
            AddressStreet = "Av. Amazonas 123",
            PaymentMethod = "Efectivo",
            EstimatedDeliveryTime = "30-45 min",
            TrackingUrl = "https://mesafy.doicela.dev/demo/pedidos/1",
            Items = [new OrderItemEmailDto("Hamburguesa Clásica", 2, 6.50m, 13.00m)],
            Subtotal = 13.00m,
            DeliveryFee = 2.00m,
            Total = 15.00m
        };

        var esModel = baseModel with
        {
            Brand = new BrandEmailContext { BrandName = "Demo Grill", Locale = "es" }
        };
        var enModel = baseModel with
        {
            Brand = new BrandEmailContext { BrandName = "Demo Grill", Locale = "en" }
        };

        var (esHtml, esText) = _templateEngine.Render(EmailTemplateType.OrderConfirmation, esModel);
        var (enHtml, enText) = _templateEngine.Render(EmailTemplateType.OrderConfirmation, enModel);

        Assert.Contains("lang=\"es\"", esHtml, StringComparison.Ordinal);
        Assert.Contains("Pedido Confirmado", esHtml, StringComparison.Ordinal);
        Assert.Contains("ha sido confirmado con éxito", esText, StringComparison.Ordinal);

        Assert.Contains("lang=\"en\"", enHtml, StringComparison.Ordinal);
        Assert.Contains("Order Confirmed", enHtml, StringComparison.Ordinal);
        Assert.Contains("has been successfully confirmed", enText, StringComparison.Ordinal);
        Assert.Contains("Estimated delivery time", enHtml, StringComparison.Ordinal);

        Assert.DoesNotContain("⏱", esHtml, StringComparison.Ordinal);
        Assert.DoesNotContain("⏱", enHtml, StringComparison.Ordinal);
        Assert.DoesNotContain("⚠", esHtml, StringComparison.Ordinal);
        Assert.DoesNotContain("⚠", enHtml, StringComparison.Ordinal);
    }

    [Fact]
    public void HtmlEmailTemplateEngine_EmailVerificationAndPasswordReset_RespectLocale()
    {
        var verifyModel = new EmailVerificationEmailModel
        {
            Brand = new BrandEmailContext { BrandName = "Mesafy", Locale = "en" },
            UserName = "Alex",
            UserEmail = "alex@example.com",
            VerificationUrl = "https://mesafy.doicela.dev/en/login?tab=verify-email",
            VerificationToken = "abc123",
            ExpirationMinutes = 1440
        };

        var (verifyHtml, verifyText) = _templateEngine.Render(EmailTemplateType.EmailVerification, verifyModel);
        Assert.Contains("lang=\"en\"", verifyHtml, StringComparison.Ordinal);
        Assert.Contains("Verify Your Email Address", verifyHtml, StringComparison.Ordinal);
        Assert.Contains("Verify My Email", verifyHtml, StringComparison.Ordinal);
        Assert.Contains("thank you for signing up at", verifyText, StringComparison.Ordinal);

        var resetModel = new PasswordResetEmailModel
        {
            Brand = new BrandEmailContext { BrandName = "Mesafy", Locale = "en" },
            UserName = "Alex",
            ResetUrl = "https://mesafy.doicela.dev/en/login?tab=reset-password",
            ResetToken = "tok123",
            ExpirationMinutes = 30
        };

        var (resetHtml, resetText) = _templateEngine.Render(EmailTemplateType.PasswordReset, resetModel);
        Assert.Contains("lang=\"en\"", resetHtml, StringComparison.Ordinal);
        Assert.Contains("Password Reset", resetHtml, StringComparison.Ordinal);
        Assert.Contains("we received a request to reset your password", resetText, StringComparison.Ordinal);
        Assert.DoesNotContain("⚠", resetHtml, StringComparison.Ordinal);
    }

    [Fact]
    public void HtmlEmailTemplateEngine_OrderStatusWelcomeSecurityPinAndTest_RenderEnglish()
    {
        var brandEn = new BrandEmailContext { BrandName = "Mesafy Grill", Locale = "en" };

        var (statusHtml, statusText) = _templateEngine.Render(
            EmailTemplateType.OrderStatusChanged,
            new OrderStatusChangedEmailModel
            {
                Brand = brandEn,
                OrderNumber = 2001,
                CustomerName = "Sam",
                CurrentStatus = "OnTheWay",
                StatusTitle = "On the way",
                StatusDescription = "Your order is on the way.",
                TrackingUrl = "https://mesafy.doicela.dev/en/demo/pedidos/2001"
            });
        Assert.Contains("lang=\"en\"", statusHtml, StringComparison.Ordinal);
        Assert.Contains("Order Update #2001", statusHtml, StringComparison.Ordinal);
        Assert.Contains("View Live Map & Status", statusHtml, StringComparison.Ordinal);
        Assert.Contains("Hello Sam", statusText, StringComparison.Ordinal);
        Assert.Contains("#2001: OnTheWay", statusText, StringComparison.Ordinal);

        var (welcomeHtml, welcomeText) = _templateEngine.Render(
            EmailTemplateType.WelcomeUser,
            new WelcomeEmailModel
            {
                Brand = brandEn,
                UserName = "Sam",
                UserEmail = "sam@example.com",
                LoginUrl = "https://mesafy.doicela.dev/en/demo"
            });
        Assert.Contains("Welcome to Mesafy Grill", welcomeHtml, StringComparison.Ordinal);
        Assert.Contains("Welcome to Mesafy Grill", welcomeText, StringComparison.Ordinal);

        var (pinHtml, pinText) = _templateEngine.Render(
            EmailTemplateType.SecurityPin,
            new SecurityPinEmailModel
            {
                Brand = brandEn,
                UserName = "Sam",
                PinCode = "654321",
                ExpirationMinutes = 15,
                Purpose = "verify your account"
            });
        Assert.Contains("Verification Code", pinHtml, StringComparison.Ordinal);
        Assert.Contains("654321", pinText, StringComparison.Ordinal);

        var (testHtml, testText) = _templateEngine.Render(
            EmailTemplateType.TestEmail,
            new TestEmailModel
            {
                Brand = brandEn,
                SmtpHost = "smtp.example.com",
                SmtpPort = 587,
                SslEnabled = true,
                SenderEmail = "noreply@example.com",
                SentAt = DateTime.UtcNow,
                EnvironmentName = "Testing"
            });
        Assert.Contains("SMTP Infrastructure Operational", testHtml, StringComparison.Ordinal);
        Assert.Contains("SMTP", testText, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("demo", null, "/menu", "es", "https://mesafy.doicela.dev/demo/menu")]
    [InlineData("demo", null, "/menu", "en", "https://mesafy.doicela.dev/en/demo/menu")]
    [InlineData("demo", "grill.example.com", "/login", "es", "https://grill.example.com/login")]
    [InlineData("demo", "grill.example.com", "/login", "en", "https://grill.example.com/en/login")]
    [InlineData(null, null, "/login", "en", "https://mesafy.doicela.dev/en/login")]
    public void TenantStorefrontUrlResolver_AppliesLocalePrefixAsNeeded(
        string? slug,
        string? customDomain,
        string path,
        string locale,
        string expected)
    {
        var url = TenantStorefrontUrlResolver.BuildTenantUrl(
            slug,
            customDomain,
            path,
            platformDomainOverride: "mesafy.doicela.dev",
            locale: locale);

        Assert.Equal(expected, url);
    }

    [Fact]
    public void LocaleHelper_ResolveCurrentRequestLocale_FollowsCurrentUiCulture()
    {
        var previousUiCulture = CultureInfo.CurrentUICulture;
        var previousCulture = CultureInfo.CurrentCulture;

        try
        {
            CultureInfo.CurrentUICulture = new CultureInfo("en-US");
            CultureInfo.CurrentCulture = new CultureInfo("en-US");
            Assert.Equal("en", LocaleHelper.ResolveCurrentRequestLocale());

            CultureInfo.CurrentUICulture = new CultureInfo("es-EC");
            CultureInfo.CurrentCulture = new CultureInfo("es-EC");
            Assert.Equal("es", LocaleHelper.ResolveCurrentRequestLocale());
        }
        finally
        {
            CultureInfo.CurrentUICulture = previousUiCulture;
            CultureInfo.CurrentCulture = previousCulture;
        }
    }

    [Fact]
    public void DomainErrorLocalizer_ResolvesEnglishAndSpanishDetailsAndStatusTitles()
    {
        var authError = new Error("Auth.InvalidCredentials", "El correo electronico o la contrasena son incorrectos.");
        var capacityError = new Error("Orders.SlotCapacityExceeded", "Capacidad de cocina saturada.");
        var unknownError = new Error("Custom.Unknown", "Detalle personalizado.");

        Assert.Equal("The email address or password is incorrect.", DomainErrorLocalizer.ResolveDetail(authError, "en"));
        Assert.Equal(authError.Message, DomainErrorLocalizer.ResolveDetail(authError, "es"));
        Assert.Contains("maximum order capacity", DomainErrorLocalizer.ResolveDetail(capacityError, "en"), StringComparison.OrdinalIgnoreCase);
        Assert.Equal("Detalle personalizado.", DomainErrorLocalizer.ResolveDetail(unknownError, "en"));

        Assert.Equal("Unauthorized", DomainErrorLocalizer.ResolveStatusTitle(401, "en"));
        Assert.Equal("No autorizado", DomainErrorLocalizer.ResolveStatusTitle(401, "es"));
        Assert.Equal("Too Many Requests", DomainErrorLocalizer.ResolveStatusTitle(429, "en"));
        Assert.Equal("Demasiadas solicitudes", DomainErrorLocalizer.ResolveStatusTitle(429, "es"));
    }

    [Fact]
    public void LocalizedContentResolver_ResolvesTaglineForEmailContext()
    {
        const string json = "{\"en\":{\"tagline\":\"Wood-fired grill & delivery\"}}";
        var enTagline = LocalizedContentResolver.Resolve(json, "tagline", "Parrilla a la leña", "en");
        var esTagline = LocalizedContentResolver.Resolve(json, "tagline", "Parrilla a la leña", "es");

        Assert.Equal("Wood-fired grill & delivery", enTagline);
        Assert.Equal("Parrilla a la leña", esTagline);
    }
}
