using Delivery.Core.Domain.Policies;
using Delivery.Core.Domain.ValueObjects;
using Delivery.Features.Tenants.CreateTenant;
using Delivery.Features.Tenants.UpdateTenantStorefront;
using FluentAssertions;
using Xunit;

namespace Delivery.UnitTests.Domain;

public sealed class TypographyPresetCatalogTests
{
    [Theory]
    [InlineData("asadero-impacto")]
    [InlineData("moderno-limpio")]
    [InlineData("gourmet-editorial")]
    [InlineData("urbano-geometrico")]
    [InlineData("artesanal-calido")]
    [InlineData("  GOURMET-EDITORIAL  ")]
    public void IsSupported_ShouldReturnTrue_ForValidPresets(string preset)
    {
        TypographyPresetCatalog.IsSupported(preset).Should().BeTrue();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("comic-sans")]
    [InlineData("invalid-preset")]
    public void IsSupported_ShouldReturnFalse_ForInvalidOrEmptyPresets(string? preset)
    {
        TypographyPresetCatalog.IsSupported(preset).Should().BeFalse();
    }

    [Theory]
    [InlineData(null, TypographyPresetCatalog.AsaderoImpacto)]
    [InlineData("", TypographyPresetCatalog.AsaderoImpacto)]
    [InlineData("desconocido", TypographyPresetCatalog.AsaderoImpacto)]
    [InlineData("  MODERNO-LIMPIO ", TypographyPresetCatalog.ModernoLimpio)]
    [InlineData("artesanal-calido", TypographyPresetCatalog.ArtesanalCalido)]
    public void Normalize_ShouldReturnCanonicalPresetOrDefault(string? input, string expected)
    {
        TypographyPresetCatalog.Normalize(input).Should().Be(expected);
    }

    [Fact]
    public void UpdateTenantStorefrontValidator_ShouldRejectUnsupportedTypographyPreset()
    {
        var validator = new UpdateTenantStorefrontValidator();
        var command = new UpdateTenantStorefrontCommand(
            Name: "La Granjita",
            Tagline: "Asadero",
            Description: "Pollo asado tradicional.",
            HeroSubtitle: "Combos completos",
            BusinessName: "Asadero La Granjita",
            TaxId: "1790000000001",
            LogoUrl: "/images/logo.png",
            BrandPrimaryColor: "#E4002B",
            BrandPrimaryHoverColor: "#C40024",
            BrandAccentColor: "#F59E0B",
            ContactPhone: "+593981772784",
            ContactEmail: "pedidos@lagranjita.com",
            BaseDeliveryFee: 1.50m,
            EnableDelivery: true,
            EnableTakeout: true,
            EnableDineIn: false,
            AcceptsCash: true,
            AcceptsBankTransfer: true,
            AcceptsCard: false,
            QuickLinksEnabled: true,
            LandingLayoutTemplate: "asadero-clasico",
            CustomDomain: null,
            TermsAndConditionsMarkdown: null,
            PrivacyPolicyMarkdown: null,
            BankDetails: new UpdateTenantBankDetailsDto("Pichincha", "Corriente", "123", "Titular", "1790000000001"),
            HeroSlides: new List<TenantHeroSlide>(),
            PromotionalBanners: new List<TenantPromoBanner>(),
            TypographyPreset: "fuente-invalida"
        );

        var result = validator.Validate(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == nameof(UpdateTenantStorefrontCommand.TypographyPreset));
    }

    [Fact]
    public void CreateTenantValidator_ShouldAcceptSupportedTypographyPreset()
    {
        var validator = new CreateTenantValidator();
        var command = new CreateTenantCommand(
            Name: "Cafe Andino",
            Slug: "cafe-andino",
            BusinessName: "Cafe Andino S.A.S.",
            TaxId: "1793100200001",
            Tagline: "Cafe de Especialidad",
            Description: "Tostadores artesanales en Quito.",
            BrandPrimaryColor: "#78350F",
            BrandPrimaryHoverColor: "#451A03",
            BrandAccentColor: "#D97706",
            BaseDeliveryFee: 1.50m,
            ContactPhone: "0998887766",
            ContactEmail: "hola@cafeandino.com",
            PrimaryBranchName: "Matriz",
            PrimaryBranchAddress: "Av. Republica 123",
            AdminFullName: "Admin Cafe",
            AdminEmail: "admin@cafeandino.com",
            AdminPassword: "Password123!",
            TypographyPreset: TypographyPresetCatalog.ModernoLimpio
        );

        var result = validator.Validate(command);

        result.IsValid.Should().BeTrue();
    }
}
