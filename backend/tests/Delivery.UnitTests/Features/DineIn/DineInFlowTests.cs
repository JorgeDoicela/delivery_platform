using Delivery.Core.Contracts;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Entities;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.DineIn.AddTableRound;
using Delivery.Features.DineIn.GetBranchTables;
using Delivery.Features.DineIn.GetTableOrderDetail;
using Delivery.Features.DineIn.ManageTableOrder;
using Delivery.Features.DineIn.OpenTableOrder;
using Delivery.Features.DineIn.SettleTableOrder;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Moq;
using NetTopologySuite.Geometries;
using Xunit;

namespace Delivery.UnitTests.Features.DineIn;

public sealed class DineInFlowTests
{
    private static AppDbContext CreateContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new AppDbContext(options);
    }

    private static async Task<(Tenant Tenant, Branch Branch, DiningTable Table1, DiningTable Table2, Product Steak, Product Drink)> SeedDineInScenarioAsync(
        AppDbContext db,
        bool tenantEnableDineIn = true,
        bool? branchEnableDineInOverride = null)
    {
        var gf = new GeometryFactory(new PrecisionModel(), 4326);
        var tenant = new Tenant { Name = "Brasas del Valle", Slug = "brasas-del-valle", IsActive = true };
        await db.Tenants.AddAsync(tenant);
        await db.SaveChangesAsync();

        await db.TenantSettings.AddAsync(new TenantSetting
        {
            TenantId = tenant.Id,
            EnableDineIn = tenantEnableDineIn
        });

        var branch = new Branch
        {
            TenantId = tenant.Id,
            Name = "Matriz Cumbayá",
            EnableDineInOverride = branchEnableDineInOverride,
            LocationPoint = gf.CreatePoint(new Coordinate(-78.48, -0.18)),
            CoveragePolygon = gf.CreatePolygon(new[]
            {
                new Coordinate(-78.52, -0.15),
                new Coordinate(-78.45, -0.15),
                new Coordinate(-78.45, -0.22),
                new Coordinate(-78.52, -0.22),
                new Coordinate(-78.52, -0.15)
            }),
            IsActive = true
        };
        await db.Branches.AddAsync(branch);
        await db.SaveChangesAsync();

        var table1 = new DiningTable { TenantId = tenant.Id, BranchId = branch.Id, Name = "Mesa 1", Zone = "Salón Principal", Capacity = 4, DisplayOrder = 1, IsActive = true };
        var table2 = new DiningTable { TenantId = tenant.Id, BranchId = branch.Id, Name = "Terraza 1", Zone = "Terraza", Capacity = 6, DisplayOrder = 2, IsActive = true };
        await db.DiningTables.AddRangeAsync(table1, table2);

        var steak = new Product { TenantId = tenant.Id, Name = "Bife de Chorizo", BasePrice = 18.00m, TaxRate = 15m, Category = "Cortes", IsActive = true };
        var drink = new Product { TenantId = tenant.Id, Name = "Limonada", BasePrice = 3.50m, TaxRate = 15m, Category = "Bebidas", IsActive = true };
        await db.Products.AddRangeAsync(steak, drink);
        await db.SaveChangesAsync();

        return (tenant, branch, table1, table2, steak, drink);
    }

    [Fact]
    public async Task OpenTableOrder_FailsWhenBranchDisablesDineInOverride()
    {
        await using var db = CreateContext(Guid.NewGuid().ToString());
        var (_, _, table1, _, _, _) = await SeedDineInScenarioAsync(db, tenantEnableDineIn: true, branchEnableDineInOverride: false);

        var notifier = new Mock<IKitchenNotifier>();
        var handler = new OpenTableOrderHandler(db, notifier.Object);

        var result = await handler.Handle(new OpenTableOrderCommand(table1.Id, 4, null, null));

        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("DineIn.Disabled");
    }

    [Fact]
    public async Task FullTableLifecycle_MultiRoundKdsAndSplitMixedPayment_Succeeds()
    {
        await using var db = CreateContext(Guid.NewGuid().ToString());
        var (tenant, branch, table1, _, steak, drink) = await SeedDineInScenarioAsync(db);

        var shift = new CashShift
        {
            TenantId = tenant.Id,
            BranchId = branch.Id,
            CashierUserId = Guid.NewGuid(),
            InitialCashAmount = 50m,
            OpenedAt = DateTime.UtcNow
        };
        await db.CashShifts.AddAsync(shift);
        await db.SaveChangesAsync();

        var sentTickets = new List<KitchenOrderTicketDto>();
        var notifier = new Mock<IKitchenNotifier>();
        notifier
            .Setup(n => n.NotifyNewOrderAsync(It.IsAny<int>(), It.IsAny<KitchenOrderTicketDto>(), It.IsAny<CancellationToken>()))
            .Callback<int, KitchenOrderTicketDto, CancellationToken>((_, t, _) => sentTickets.Add(t))
            .Returns(Task.CompletedTask);

        // 1. Abrir Mesa 1
        var openHandler = new OpenTableOrderHandler(db, notifier.Object);
        var openRes = await openHandler.Handle(new OpenTableOrderCommand(table1.Id, 2, null, null));
        openRes.IsSuccess.Should().BeTrue();
        var orderId = openRes.Value.OrderId;

        // 2. Ronda 1: 2 Limonadas ($7.00)
        var roundHandler = new AddTableRoundHandler(db, new AddTableRoundValidator(), notifier.Object);
        var round1 = await roundHandler.Handle(new AddTableRoundCommand(orderId, [
            new AddTableRoundItemRequest(drink.Id, 2, null, "Puesto 1", "Sin hielo")
        ]));
        round1.IsSuccess.Should().BeTrue();
        round1.Value.RoundNumber.Should().Be(1);
        round1.Value.OrderTotal.Should().Be(7.00m);

        // 3. Ronda 2: 2 Bifes ($36.00 -> Total consolidado $43.00)
        var round2 = await roundHandler.Handle(new AddTableRoundCommand(orderId, [
            new AddTableRoundItemRequest(steak.Id, 2, null, "Puesto 2", "Término 3/4")
        ]));
        round2.IsSuccess.Should().BeTrue();
        round2.Value.RoundNumber.Should().Be(2);
        round2.Value.OrderTotal.Should().Be(43.00m);

        // KDS de Ronda 2 debe contener únicamente el ítem de Ronda 2 con nombre de mesa y número de ronda
        sentTickets.Should().HaveCount(2);
        sentTickets[1].DiningTableName.Should().Be("Mesa 1");
        sentTickets[1].RoundNumber.Should().Be(2);
        sentTickets[1].Items.Should().ContainSingle(i => i.ProductName == "Bife de Chorizo" && i.Notes == "Término 3/4");

        // 4. Solicitar cuenta
        var billHandler = new RequestTableBillHandler(db, notifier.Object);
        var billRes = await billHandler.Handle(new RequestTableBillCommand(orderId));
        billRes.IsSuccess.Should().BeTrue();
        billRes.Value.BillingRequestedAt.Should().NotBeNull();

        // Verificar estado BillingRequested en mapa de mesas
        var tablesHandler = new GetBranchTablesHandler(db);
        var tablesRes = await tablesHandler.Handle(new GetBranchTablesQuery(branch.Id));
        tablesRes.Value.Tables.Single(t => t.Id == table1.Id).TableStatus.Should().Be("BillingRequested");

        // 5. Pago dividido / mixto: Puesto 1 paga $20 en efectivo (entrega $25 -> vuelto $5), Puesto 2 paga $23 por transferencia
        var detailHandler = new GetTableOrderDetailHandler(db);
        var detailBefore = await detailHandler.Handle(new GetTableOrderDetailQuery(orderId));
        var drinkItemId = detailBefore.Value.Items.First(i => i.ProductId == drink.Id).ItemId;

        var settleHandler = new SettleTableOrderHandler(db, new SettleTableOrderValidator(), notifier.Object);
        var partialPay = await settleHandler.Handle(new SettleTableOrderCommand(
            orderId,
            [new SettlePaymentLineRequest(PaymentMethod.CashOnDelivery, 20.00m, 25.00m, "Puesto 1", [new SettlePaidItemAllocation(drinkItemId, 2)])],
            null, null, null, false, null));

        partialPay.IsSuccess.Should().BeTrue();
        partialPay.Value.IsClosed.Should().BeFalse();
        partialPay.Value.BalanceDue.Should().Be(23.00m);
        partialPay.Value.TotalChangeDue.Should().Be(5.00m);

        var finalPay = await settleHandler.Handle(new SettleTableOrderCommand(
            orderId,
            [new SettlePaymentLineRequest(PaymentMethod.BankTransfer, 23.00m, null, "Puesto 2", null)],
            "Juan Pérez", "CEDULA", "1712345678", false, null));

        finalPay.IsSuccess.Should().BeTrue();
        finalPay.Value.IsClosed.Should().BeTrue();
        finalPay.Value.BalanceDue.Should().Be(0m);

        // Mesa debe quedar libre nuevamente y CashShift debe reflejar ambos montos
        var tablesAfter = await tablesHandler.Handle(new GetBranchTablesQuery(branch.Id));
        tablesAfter.Value.Tables.Single(t => t.Id == table1.Id).TableStatus.Should().Be("Available");

        var updatedShift = await db.CashShifts.FirstAsync(s => s.Id == shift.Id);
        updatedShift.CashSalesTotal.Should().Be(20.00m);
        updatedShift.TransferSalesTotal.Should().Be(23.00m);
    }
}
