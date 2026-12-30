using Delivery.Core.Domain.Entities;
using Delivery.Core.Domain.Policies;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Core.Infrastructure.Persistence.Corpus;
using Delivery.Features.Branches.UpdateBranchOperatingHours;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using Xunit;

namespace Delivery.UnitTests.Features;

public class BranchLocalePolicyTests
{
    [Fact]
    public void BranchLocalePolicy_ShouldInheritFromTenant_WhenOverridesAreNull()
    {
        var defaultLocale = BranchLocalePolicy.ResolveDefaultLocale("es", null);
        var supported = BranchLocalePolicy.ResolveSupportedLocales("[\"es\"]", "es", null, null);

        defaultLocale.Should().Be("es");
        supported.Should().Equal("es");
    }

    [Fact]
    public void BranchLocalePolicy_ShouldApplyBranchOverride_AndIncludeEffectiveDefault()
    {
        var defaultLocale = BranchLocalePolicy.ResolveDefaultLocale("es", "en");
        var supported = BranchLocalePolicy.ResolveSupportedLocales("[\"es\"]", "es", "[\"es\",\"en\"]", "en");

        defaultLocale.Should().Be("en");
        supported.Should().ContainInOrder("es", "en");

        var singleEnglish = BranchLocalePolicy.ResolveSupportedLocales("[\"es\"]", "es", "[\"en\"]", "en");
        singleEnglish.Should().Equal("en");
    }

    [Fact]
    public void CorpusCatalogLoader_ShouldResolveInitialLocaleSettingsFromCorpus()
    {
        var (granjitaDefault, granjitaSupported) =
            CorpusCatalogLoader.ResolveInitialLocaleSettings("la-granjita");
        granjitaDefault.Should().Be("es");
        granjitaSupported.Should().Be("[\"es\"]");

        var (brasasDefault, brasasSupported) =
            CorpusCatalogLoader.ResolveInitialLocaleSettings("brasas-del-valle");
        brasasDefault.Should().Be("es");
        brasasSupported.Should().Be("[\"es\",\"en\"]");
    }

    [Fact]
    public async Task UpdateBranchOperatingHours_ShouldPersistAndClearLocaleOverrides()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        await using var context = new AppDbContext(options);
        var geom = new GeometryFactory(new PrecisionModel(), 4326);
        var tenantId = Guid.NewGuid();

        context.Tenants.Add(new Tenant
        {
            Id = tenantId,
            Slug = "multi-lang",
            Name = "Multi Lang",
            IsActive = true,
            Settings = new TenantSetting
            {
                TenantId = tenantId,
                CurrencyCode = "USD",
                SriEnvironment = "PRUEBAS",
                DefaultLocale = "es",
                SupportedLocalesJson = "[\"es\"]"
            }
        });
        context.Branches.Add(new Branch
        {
            Id = 77,
            TenantId = tenantId,
            Name = "Aeropuerto",
            Address = "Tababela",
            Phone = "0990000000",
            OpeningTime = "08:00",
            ClosingTime = "22:00",
            LocationPoint = geom.CreatePoint(new Coordinate(-78.35, -0.11)),
            CoveragePolygon = geom.CreatePolygon(new Coordinate[]
            {
                new(-78.4, -0.05), new(-78.3, -0.05), new(-78.3, -0.15), new(-78.4, -0.15), new(-78.4, -0.05)
            }),
            IsActive = true
        });
        await context.SaveChangesAsync();

        var handler = new UpdateBranchOperatingHoursHandler(
            context,
            new UpdateBranchOperatingHoursValidator());

        // 1. Habilitar override bilingüe con inglés por defecto y botón PWA desactivado en la sucursal
        var setRes = await handler.Handle(new UpdateBranchOperatingHoursCommand(
            BranchId: 77,
            OpeningTime: "08:00",
            ClosingTime: "22:00",
            DefaultLocaleOverride: "en",
            SupportedLocalesOverride: ["en", "es"],
            ApplyLocaleOverrides: true,
            EnablePwaInstallPromptOverride: false,
            ApplyPwaInstallPromptOverride: true));

        setRes.IsSuccess.Should().BeTrue();
        setRes.Value.DefaultLocaleOverride.Should().Be("en");
        setRes.Value.EffectiveDefaultLocale.Should().Be("en");
        setRes.Value.EffectiveSupportedLocales.Should().Equal("en", "es");
        setRes.Value.EnablePwaInstallPromptOverride.Should().BeFalse();
        setRes.Value.EffectiveEnablePwaInstallPrompt.Should().BeFalse();

        // 2. Limpiar overrides para volver a heredar de la marca (solo "es" y PWA true)
        var clearRes = await handler.Handle(new UpdateBranchOperatingHoursCommand(
            BranchId: 77,
            OpeningTime: "08:00",
            ClosingTime: "22:00",
            DefaultLocaleOverride: null,
            SupportedLocalesOverride: null,
            ApplyLocaleOverrides: true,
            EnablePwaInstallPromptOverride: null,
            ApplyPwaInstallPromptOverride: true));

        clearRes.IsSuccess.Should().BeTrue();
        clearRes.Value.DefaultLocaleOverride.Should().BeNull();
        clearRes.Value.SupportedLocalesOverride.Should().BeNull();
        clearRes.Value.EffectiveDefaultLocale.Should().Be("es");
        clearRes.Value.EffectiveSupportedLocales.Should().Equal("es");
        clearRes.Value.EnablePwaInstallPromptOverride.Should().BeNull();
        clearRes.Value.EffectiveEnablePwaInstallPrompt.Should().BeTrue();
    }

    [Fact]
    public void CorpusCatalogLoader_ShouldResolveBranchOverrides_IgnoringAccentsAndCase()
    {
        CorpusCatalogLoader.ResolveInitialPwaInstallPrompt("la-granjita").Should().BeFalse();
        CorpusCatalogLoader.ResolveInitialPwaInstallPrompt("brasas-del-valle").Should().BeTrue();
        CorpusCatalogLoader.ResolveInitialPwaInstallPrompt("inexistente").Should().BeTrue();

        var corpus = new TenantCatalogCorpus
        {
            TenantSlug = "demo",
            BranchOverrides =
            [
                new CorpusBranchOverride
                {
                    BranchName = "Guamani",
                    WhatsAppPhone = " +593981772784 ",
                    DefaultLocale = "en",
                    SupportedLocales = ["es"],
                    EnablePwaInstallPrompt = false
                }
            ]
        };

        var (wa, defLocale, supportedJson, pwaPrompt) =
            CorpusCatalogLoader.ResolveBranchOverrides(corpus, "Guamaní");

        wa.Should().Be("+593981772784");
        defLocale.Should().Be("en");
        supportedJson.Should().Be("[\"en\",\"es\"]");
        pwaPrompt.Should().BeFalse();

        var (missingWa, missingDef, missingSup, missingPwa) =
            CorpusCatalogLoader.ResolveBranchOverrides(corpus, "Otra Sucursal");

        missingWa.Should().BeNull();
        missingDef.Should().BeNull();
        missingSup.Should().BeNull();
        missingPwa.Should().BeNull();
    }
}
