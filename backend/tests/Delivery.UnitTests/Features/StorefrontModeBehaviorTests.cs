using Delivery.Core.Common;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Common;
using Delivery.Core.Domain.Entities;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Core.Infrastructure.Persistence.Corpus;
using Delivery.Features.Auth.GoogleAuth;
using Delivery.Features.Auth.Register;
using Delivery.Features.Common.Security;
using Delivery.Features.Orders.CreateOrder;
using Delivery.Features.Tenants.UpdateTenantStorefrontMode;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Moq;
using NetTopologySuite.Geometries;
using StackExchange.Redis;
using Xunit;

namespace Delivery.UnitTests.Features;

public class StorefrontModeBehaviorTests
{
    private static AppDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public async Task UpdateTenantStorefrontMode_ShouldPersistNewMode()
    {
        await using var context = CreateInMemoryContext();
        var tenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Slug = "cafe-sol",
            Name = "Cafe Sol",
            IsActive = true,
            Settings = new TenantSetting
            {
                CurrencyCode = "USD",
                SriEnvironment = "PRUEBAS",
                StorefrontMode = StorefrontMode.FullEcommerce
            }
        };
        context.Tenants.Add(tenant);
        await context.SaveChangesAsync();

        var handler = new UpdateTenantStorefrontModeHandler(context);
        var result = await handler.Handle(
            new UpdateTenantStorefrontModeCommand(tenant.Id, StorefrontMode.LandingOnly));

        result.IsSuccess.Should().BeTrue();
        result.Value.StorefrontMode.Should().Be(StorefrontMode.LandingOnly);

        var persisted = await context.TenantSettings.IgnoreQueryFilters()
            .FirstAsync(ts => ts.TenantId == tenant.Id);
        persisted.StorefrontMode.Should().Be(StorefrontMode.LandingOnly);
    }

    [Fact]
    public async Task UpdateTenantStorefrontMode_ShouldRejectInvalidEnum()
    {
        await using var context = CreateInMemoryContext();
        var handler = new UpdateTenantStorefrontModeHandler(context);

        var result = await handler.Handle(
            new UpdateTenantStorefrontModeCommand(Guid.NewGuid(), (StorefrontMode)99));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Tenant.InvalidStorefrontMode");
    }

    [Theory]
    [InlineData(StorefrontMode.LandingOnly)]
    [InlineData(StorefrontMode.WhatsAppCatalog)]
    public async Task RegisterHandler_ShouldBlockPublicCustomerRegistration_WhenNotFullEcommerce(StorefrontMode mode)
    {
        await using var context = CreateInMemoryContext();
        var tenant = new Tenant
        {
            Id = Guid.NewGuid(),
            Slug = "solo-whatsapp",
            Name = "Solo WhatsApp",
            IsActive = true,
            Settings = new TenantSetting
            {
                CurrencyCode = "USD",
                SriEnvironment = "PRUEBAS",
                StorefrontMode = mode
            }
        };
        context.Tenants.Add(tenant);
        await context.SaveChangesAsync();

        var tenantContext = new Mock<ITenantContext>();
        var passwordHasher = new Mock<IPasswordHasher>();
        var tokenProvider = new Mock<ITokenProvider>();

        var handler = new RegisterHandler(
            context,
            tenantContext.Object,
            passwordHasher.Object,
            tokenProvider.Object);

        var result = await handler.Handle(new RegisterCommand(
            Email: "cliente@ejemplo.com",
            Password: "Password123!",
            FullName: "Cliente Prueba",
            Phone: "0999999999",
            TenantSlug: "solo-whatsapp"));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Auth.Forbidden.CustomerRegistrationDisabled");
    }

    [Theory]
    [InlineData(StorefrontMode.LandingOnly)]
    [InlineData(StorefrontMode.WhatsAppCatalog)]
    public async Task CreateOrderHandler_ShouldRejectOnlineOrders_WhenNotFullEcommerce(StorefrontMode mode)
    {
        await using var context = CreateInMemoryContext();
        var geom = new GeometryFactory(new PrecisionModel(), 4326);
        var tenantId = Guid.NewGuid();
        var userId = Guid.NewGuid();

        context.Tenants.Add(new Tenant
        {
            Id = tenantId,
            Slug = "catalogo-wa",
            Name = "Catalogo WA",
            IsActive = true,
            Settings = new TenantSetting
            {
                TenantId = tenantId,
                CurrencyCode = "USD",
                SriEnvironment = "PRUEBAS",
                StorefrontMode = mode,
                EnableDelivery = true,
                EnableTakeout = true,
                AcceptsCash = true
            }
        });
        context.Users.Add(new User
        {
            Id = userId,
            TenantId = tenantId,
            Email = "cliente@catalogo.com",
            FullName = "Cliente",
            PasswordHash = "hash",
            IsActive = true
        });
        var branch = new Branch
        {
            Id = 10,
            TenantId = tenantId,
            Name = "Matriz",
            Address = "Av. Principal",
            Phone = "0990001111",
            LocationPoint = geom.CreatePoint(new Coordinate(-78.5, -0.2)),
            CoveragePolygon = geom.CreatePolygon(new Coordinate[]
            {
                new(-78.6, -0.1), new(-78.4, -0.1), new(-78.4, -0.3), new(-78.6, -0.3), new(-78.6, -0.1)
            }),
            IsActive = true
        };
        context.Branches.Add(branch);
        context.Products.Add(new Product
        {
            Id = 50,
            TenantId = tenantId,
            Name = "Combo Clasico",
            BasePrice = 10m,
            IsActive = true
        });
        await context.SaveChangesAsync();

        var handler = new CreateOrderHandler(
            context,
            new CreateOrderValidator(),
            new Mock<IConnectionMultiplexer>().Object,
            new Mock<IKitchenNotifier>().Object);

        var result = await handler.Handle(new CreateOrderCommand(
            BranchId: 10,
            CustomerName: "Cliente",
            CustomerPhone: "0990001111",
            CustomerEmail: "cliente@catalogo.com",
            IdentificationType: "CONSUMIDOR_FINAL",
            IdentificationNumber: "9999999999999",
            AddressStreet: "Retiro en local",
            AddressReference: string.Empty,
            DeliveryLatitude: null,
            DeliveryLongitude: null,
            PaymentMethod: PaymentMethod.CashOnDelivery,
            DeliveryType: DeliveryType.Takeout,
            CashAmountPaid: 20m,
            TransferReceiptUrl: null,
            Items: [new CreateOrderItemRequest(50, 1, null)],
            UserId: userId));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be(CreateOrderErrors.OnlineOrderingDisabled.Code);
    }

    [Fact]
    public async Task GoogleAuthHandler_ShouldBlockNewCustomerProvisioning_WhenLandingOnly()
    {
        await using var context = CreateInMemoryContext();
        var tenantId = Guid.NewGuid();
        context.Tenants.Add(new Tenant
        {
            Id = tenantId,
            Slug = "solo-landing",
            Name = "Solo Landing",
            IsActive = true,
            Settings = new TenantSetting
            {
                TenantId = tenantId,
                CurrencyCode = "USD",
                SriEnvironment = "PRUEBAS",
                StorefrontMode = StorefrontMode.LandingOnly
            }
        });
        await context.SaveChangesAsync();

        var googleValidator = new Mock<IGoogleTokenValidator>();
        googleValidator
            .Setup(v => v.ValidateAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(Result.Success(new GoogleTokenPayload(
                Sub: "google-sub-123",
                Email: "nuevo@gmail.com",
                Name: "Nuevo Cliente",
                Picture: null,
                EmailVerified: true)));

        var handler = new GoogleAuthHandler(
            context,
            new Mock<ITenantContext>().Object,
            googleValidator.Object,
            new Mock<ITokenProvider>().Object);

        var result = await handler.Handle(new GoogleAuthCommand("fake-id-token", "solo-landing"));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("Auth.Forbidden.CustomerRegistrationDisabled");
    }

    [Fact]
    public void CorpusCatalogLoader_ShouldResolveStorefrontModeFromCorpusJson()
    {
        CorpusCatalogLoader.ResolveStorefrontMode("la-granjita")
            .Should().Be(StorefrontMode.WhatsAppCatalog);
        CorpusCatalogLoader.ResolveStorefrontMode("brasas-del-valle")
            .Should().Be(StorefrontMode.FullEcommerce);
        CorpusCatalogLoader.ResolveStorefrontMode("inexistente")
            .Should().Be(StorefrontMode.FullEcommerce);
    }
}
