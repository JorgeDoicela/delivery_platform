using Delivery.Core.Common;
using Delivery.Features.Tenants.CreateTenant;
using Xunit;

namespace Delivery.UnitTests.Common;

public sealed class LocaleHelperTests
{
    [Theory]
    [InlineData("es", "es")]
    [InlineData("es-EC", "es")]
    [InlineData("en", "en")]
    [InlineData("en-US", "en")]
    [InlineData("en_GB", "en")]
    [InlineData("fr", "es")]
    [InlineData("", "es")]
    [InlineData(null, "es")]
    public void Normalize_ReturnsExpectedLocale(string? input, string expected)
    {
        var result = LocaleHelper.Normalize(input);
        Assert.Equal(expected, result);
    }

    [Fact]
    public void ParseSupportedLocales_AlwaysIncludesNormalizedDefault()
    {
        var parsed = LocaleHelper.ParseSupportedLocales("[\"en\"]", "es");
        Assert.Equal(["es", "en"], parsed);
    }

    [Fact]
    public void ParseSupportedLocales_HandlesInvalidJsonGracefully()
    {
        var parsed = LocaleHelper.ParseSupportedLocales("not-json", "es");
        Assert.Equal(["es", "en"], parsed);
    }

    [Theory]
    [InlineData("es")]
    [InlineData("en")]
    [InlineData("pt")]
    [InlineData("fr")]
    public void CreateTenantValidator_RejectsReservedLanguageSlugs(string reservedLocaleSlug)
    {
        var validator = new CreateTenantValidator();
        var command = new CreateTenantCommand(
            Name: "Restaurante Demo",
            Slug: reservedLocaleSlug,
            BusinessName: "Restaurante Demo S.A.",
            TaxId: "1799999999001",
            Tagline: "Demo",
            Description: "Demo",
            BrandPrimaryColor: "#E4002B",
            BrandPrimaryHoverColor: "#C40024",
            BrandAccentColor: "#F59E0B",
            BaseDeliveryFee: 1.50m,
            ContactPhone: "0999999999",
            ContactEmail: "contacto@demo.com",
            PrimaryBranchName: "Matriz",
            PrimaryBranchAddress: "Av. Principal 123",
            AdminFullName: "Admin Demo",
            AdminEmail: "admin@demo.com",
            AdminPassword: "Password123!"
        );

        var result = validator.Validate(command);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateTenantCommand.Slug));
    }
}
