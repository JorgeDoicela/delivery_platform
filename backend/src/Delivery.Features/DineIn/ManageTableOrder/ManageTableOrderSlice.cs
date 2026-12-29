using Delivery.Core.Common;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using Delivery.Features.Common.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.DineIn.ManageTableOrder;

public sealed record RequestTableBillCommand(Guid OrderId);

public sealed record TransferTableRequest(int TargetTableId);
public sealed record TransferTableCommand(Guid OrderId, int TargetTableId);

public sealed record CancelTableItemCommand(Guid OrderId, Guid ItemId);

public sealed record ManageTableOrderResponse(
    Guid OrderId,
    int? TableId,
    string TableName,
    DateTime? BillingRequestedAt,
    decimal Total,
    decimal BalanceDue
);

public sealed class RequestTableBillHandler : IHandler<RequestTableBillCommand, Result<ManageTableOrderResponse>>
{
    private readonly AppDbContext _context;
    private readonly IKitchenNotifier _kitchenNotifier;

    public RequestTableBillHandler(AppDbContext context, IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<ManageTableOrderResponse>> Handle(
        RequestTableBillCommand command,
        CancellationToken cancellationToken = default)
    {
        var order = await _context.Orders
            .Include(o => o.DiningTable)
            .FirstOrDefaultAsync(o => o.Id == command.OrderId && o.DeliveryType == DeliveryType.DineIn, cancellationToken);

        if (order is null)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("Orders.NotFound", "La cuenta de mesa solicitada no existe."));
        }

        if (order.ClosedAt.HasValue || order.Status == OrderStatus.Delivered || order.Status == OrderStatus.Cancelled)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.OrderClosed", "La cuenta de esta mesa ya está cerrada."));
        }

        order.BillingRequestedAt = DateTime.UtcNow;
        order.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(order.BranchId, cancellationToken);

        var balance = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));
        return Result.Success(new ManageTableOrderResponse(
            order.Id, order.DiningTableId, order.DiningTable?.Name ?? order.CustomerName, order.BillingRequestedAt, order.Total, balance));
    }
}

public sealed class TransferTableHandler : IHandler<TransferTableCommand, Result<ManageTableOrderResponse>>
{
    private readonly AppDbContext _context;
    private readonly IKitchenNotifier _kitchenNotifier;

    public TransferTableHandler(AppDbContext context, IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<ManageTableOrderResponse>> Handle(
        TransferTableCommand command,
        CancellationToken cancellationToken = default)
    {
        var order = await _context.Orders
            .Include(o => o.DiningTable)
            .FirstOrDefaultAsync(o => o.Id == command.OrderId && o.DeliveryType == DeliveryType.DineIn, cancellationToken);

        if (order is null)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("Orders.NotFound", "La cuenta de mesa solicitada no existe."));
        }

        if (order.ClosedAt.HasValue || order.Status == OrderStatus.Delivered || order.Status == OrderStatus.Cancelled)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.OrderClosed", "La cuenta de esta mesa ya está cerrada."));
        }

        var targetTable = await _context.DiningTables
            .FirstOrDefaultAsync(t => t.Id == command.TargetTableId && t.BranchId == order.BranchId && t.IsActive, cancellationToken);

        if (targetTable is null)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.TableNotFound", "La mesa destino no existe o está inactiva."));
        }

        var closedStatuses = new[] { OrderStatus.Delivered, OrderStatus.Cancelled };
        var isOccupied = await _context.Orders
            .AnyAsync(o =>
                o.DiningTableId == targetTable.Id &&
                o.Id != order.Id &&
                o.ClosedAt == null &&
                !closedStatuses.Contains(o.Status),
                cancellationToken);

        if (isOccupied)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.TableOccupied", $"La mesa destino '{targetTable.Name}' ya está ocupada."));
        }

        if (order.CustomerName == order.DiningTable?.Name)
        {
            order.CustomerName = targetTable.Name;
        }
        order.DiningTableId = targetTable.Id;
        order.AddressStreet = $"{targetTable.Zone} - {targetTable.Name}";
        order.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(order.BranchId, cancellationToken);

        var balance = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));
        return Result.Success(new ManageTableOrderResponse(
            order.Id, targetTable.Id, targetTable.Name, order.BillingRequestedAt, order.Total, balance));
    }
}

public sealed class CancelTableItemHandler : IHandler<CancelTableItemCommand, Result<ManageTableOrderResponse>>
{
    private readonly AppDbContext _context;
    private readonly IKitchenNotifier _kitchenNotifier;

    public CancelTableItemHandler(AppDbContext context, IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<ManageTableOrderResponse>> Handle(
        CancelTableItemCommand command,
        CancellationToken cancellationToken = default)
    {
        var order = await _context.Orders
            .Include(o => o.DiningTable)
            .Include(o => o.Items)
                .ThenInclude(i => i.Modifiers)
            .FirstOrDefaultAsync(o => o.Id == command.OrderId && o.DeliveryType == DeliveryType.DineIn, cancellationToken);

        if (order is null)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("Orders.NotFound", "La cuenta de mesa solicitada no existe."));
        }

        if (order.ClosedAt.HasValue || order.Status == OrderStatus.Delivered || order.Status == OrderStatus.Cancelled)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.OrderClosed", "La cuenta de esta mesa ya está cerrada."));
        }

        var item = order.Items.FirstOrDefault(i => i.Id == command.ItemId);
        if (item is null)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.ItemNotFound", "El ítem solicitado no pertenece a esta cuenta."));
        }

        if (item.PaidQuantity > 0)
        {
            return Result.Failure<ManageTableOrderResponse>(new Error("DineIn.ItemAlreadyPaid", "No se puede anular un ítem que ya tiene pagos aplicados."));
        }

        item.KitchenStatus = OrderStatus.Cancelled;

        decimal subtotal = 0m;
        decimal taxTotal = 0m;
        foreach (var activeItem in order.Items.Where(i => i.KitchenStatus != OrderStatus.Cancelled))
        {
            var modsSum = activeItem.Modifiers.Sum(m => m.PriceSnapshot);
            var lineGross = Math.Round((activeItem.UnitPriceSnapshot + modsSum) * activeItem.Quantity, 2, MidpointRounding.AwayFromZero);
            subtotal += lineGross;
            if (activeItem.TaxRateSnapshot > 0m)
            {
                var lineTaxBase = Math.Round(lineGross / (1m + (activeItem.TaxRateSnapshot / 100m)), 2, MidpointRounding.AwayFromZero);
                taxTotal += lineGross - lineTaxBase;
            }
        }

        order.Subtotal = Math.Round(subtotal, 2, MidpointRounding.AwayFromZero);
        order.TaxAmount = Math.Round(taxTotal, 2, MidpointRounding.AwayFromZero);
        order.Total = Math.Max(0m, Math.Round(order.Subtotal - order.DiscountAmount, 2, MidpointRounding.AwayFromZero));
        order.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(order.BranchId, cancellationToken);

        var balance = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));
        return Result.Success(new ManageTableOrderResponse(
            order.Id, order.DiningTableId, order.DiningTable?.Name ?? order.CustomerName, order.BillingRequestedAt, order.Total, balance));
    }
}

public sealed class ManageTableOrderEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/dine-in/orders/{orderId:guid}/request-bill", async (
            Guid orderId,
            RequestTableBillHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new RequestTableBillCommand(orderId), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("RequestTableBill")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<ManageTableOrderResponse>(StatusCodes.Status200OK);

        app.MapPost("/api/dine-in/orders/{orderId:guid}/transfer", async (
            Guid orderId,
            [FromBody] TransferTableRequest request,
            TransferTableHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new TransferTableCommand(orderId, request.TargetTableId), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("TransferTable")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<ManageTableOrderResponse>(StatusCodes.Status200OK);

        app.MapPost("/api/dine-in/orders/{orderId:guid}/items/{itemId:guid}/cancel", async (
            Guid orderId,
            Guid itemId,
            CancelTableItemHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new CancelTableItemCommand(orderId, itemId), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("CancelTableItem")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<ManageTableOrderResponse>(StatusCodes.Status200OK);
    }
}
