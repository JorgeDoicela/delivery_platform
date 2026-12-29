using Delivery.Core.Common;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using Delivery.Features.Common.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.DineIn.GetTableOrderDetail;

public sealed record GetTableOrderDetailQuery(Guid OrderId);

public sealed record TableOrderItemModifierDto(string Name, decimal Price);

public sealed record TableOrderItemDto(
    Guid ItemId,
    int ProductId,
    string ProductName,
    int Quantity,
    int PaidQuantity,
    int RemainingQuantity,
    decimal UnitPrice,
    decimal LineTotal,
    int RoundNumber,
    string? GuestLabel,
    string? Notes,
    OrderStatus KitchenStatus,
    DateTime? SentToKitchenAt,
    List<TableOrderItemModifierDto> Modifiers
);

public sealed record TableOrderPaymentDto(
    Guid PaymentId,
    PaymentMethod PaymentMethod,
    decimal Amount,
    decimal? CashReceived,
    decimal? ChangeDue,
    string? PayerLabel,
    string? PaidItemsSummary,
    string? ProcessedByName,
    DateTime CreatedAt
);

public sealed record TableOrderDetailResponse(
    Guid OrderId,
    int OrderNumber,
    int BranchId,
    string BranchName,
    int? TableId,
    string TableName,
    string TableZone,
    int GuestCount,
    string CustomerName,
    string IdentificationType,
    string IdentificationNumber,
    OrderStatus Status,
    DateTime OpenedAt,
    string? OpenedByName,
    DateTime? BillingRequestedAt,
    DateTime? ClosedAt,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal TaxAmount,
    decimal Total,
    decimal PaidAmount,
    decimal BalanceDue,
    List<TableOrderItemDto> Items,
    List<TableOrderPaymentDto> Payments
);

public sealed class GetTableOrderDetailHandler : IHandler<GetTableOrderDetailQuery, Result<TableOrderDetailResponse>>
{
    private readonly AppDbContext _context;

    public GetTableOrderDetailHandler(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Result<TableOrderDetailResponse>> Handle(
        GetTableOrderDetailQuery query,
        CancellationToken cancellationToken = default)
    {
        var order = await _context.Orders
            .AsNoTracking()
            .Include(o => o.Branch)
            .Include(o => o.DiningTable)
            .Include(o => o.CreatedByUser)
            .Include(o => o.Items)
                .ThenInclude(i => i.Modifiers)
            .Include(o => o.Payments)
                .ThenInclude(p => p.ProcessedByUser)
            .FirstOrDefaultAsync(o => o.Id == query.OrderId, cancellationToken);

        if (order is null || order.DeliveryType != DeliveryType.DineIn)
        {
            return Result.Failure<TableOrderDetailResponse>(
                new Error("Orders.NotFound", "La cuenta de mesa solicitada no existe."));
        }

        var items = order.Items
            .OrderBy(i => i.RoundNumber)
            .ThenBy(i => i.SentToKitchenAt)
            .Select(i =>
            {
                var mods = i.Modifiers
                    .Select(m => new TableOrderItemModifierDto(m.ModifierNameSnapshot, m.PriceSnapshot))
                    .ToList();
                var unitWithMods = i.UnitPriceSnapshot + mods.Sum(m => m.Price);
                var lineTotal = Math.Round(unitWithMods * i.Quantity, 2, MidpointRounding.AwayFromZero);
                var remaining = Math.Max(0, i.Quantity - i.PaidQuantity);

                return new TableOrderItemDto(
                    i.Id,
                    i.ProductId,
                    i.ProductNameSnapshot,
                    i.Quantity,
                    i.PaidQuantity,
                    remaining,
                    unitWithMods,
                    lineTotal,
                    i.RoundNumber,
                    i.GuestLabel,
                    i.Notes,
                    i.KitchenStatus,
                    i.SentToKitchenAt,
                    mods
                );
            })
            .ToList();

        var payments = order.Payments
            .OrderBy(p => p.CreatedAt)
            .Select(p => new TableOrderPaymentDto(
                p.Id,
                p.PaymentMethod,
                p.Amount,
                p.CashReceived,
                p.ChangeDue,
                p.PayerLabel,
                p.PaidItemsSummary,
                p.ProcessedByUser?.FullName,
                p.CreatedAt
            ))
            .ToList();

        var balanceDue = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));

        return Result.Success(new TableOrderDetailResponse(
            order.Id,
            order.OrderNumber,
            order.BranchId,
            order.Branch.Name,
            order.DiningTableId,
            order.DiningTable?.Name ?? order.CustomerName,
            order.DiningTable?.Zone ?? string.Empty,
            order.GuestCount ?? 1,
            order.CustomerName,
            order.IdentificationType,
            order.IdentificationNumber,
            order.Status,
            order.CreatedAt,
            order.CreatedByUser?.FullName,
            order.BillingRequestedAt,
            order.ClosedAt,
            order.Subtotal,
            order.DiscountAmount,
            order.TaxAmount,
            order.Total,
            order.PaidAmount,
            balanceDue,
            items,
            payments
        ));
    }
}

public sealed class GetTableOrderDetailEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/dine-in/orders/{orderId:guid}", async (
            Guid orderId,
            GetTableOrderDetailHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new GetTableOrderDetailQuery(orderId), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("GetTableOrderDetail")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<TableOrderDetailResponse>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }
}
