using Delivery.Core.Common;
using Delivery.Core.Contracts;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Entities;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using Delivery.Features.Common.Http;
using FluentValidation;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.DineIn.AddTableRound;

public sealed record AddTableRoundItemRequest(
    int ProductId,
    int Quantity,
    List<int>? SelectedModifierOptionIds = null,
    string? GuestLabel = null,
    string? Notes = null
);

public sealed record AddTableRoundRequest(
    List<AddTableRoundItemRequest> Items
);

public sealed record AddTableRoundCommand(
    Guid OrderId,
    List<AddTableRoundItemRequest> Items
);

public sealed record AddTableRoundResponse(
    Guid OrderId,
    int OrderNumber,
    int RoundNumber,
    int AddedItemsCount,
    decimal RoundTotal,
    decimal OrderTotal,
    decimal BalanceDue
);

public sealed class AddTableRoundValidator : AbstractValidator<AddTableRoundCommand>
{
    public AddTableRoundValidator()
    {
        RuleFor(x => x.OrderId).NotEmpty();
        RuleFor(x => x.Items).NotEmpty().WithMessage("La ronda debe incluir al menos un producto.");
        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.ProductId).GreaterThan(0);
            item.RuleFor(i => i.Quantity).InclusiveBetween(1, 50);
            item.RuleFor(i => i.GuestLabel).MaximumLength(50);
            item.RuleFor(i => i.Notes).MaximumLength(300);
        });
    }
}

public sealed class AddTableRoundHandler : IHandler<AddTableRoundCommand, Result<AddTableRoundResponse>>
{
    private readonly AppDbContext _context;
    private readonly IValidator<AddTableRoundCommand> _validator;
    private readonly IKitchenNotifier _kitchenNotifier;

    public AddTableRoundHandler(
        AppDbContext context,
        IValidator<AddTableRoundCommand> validator,
        IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _validator = validator;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<AddTableRoundResponse>> Handle(
        AddTableRoundCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            var first = validation.Errors[0];
            return Result.Failure<AddTableRoundResponse>(new Error("DineIn.Validation", first.ErrorMessage));
        }

        var order = await _context.Orders
            .Include(o => o.DiningTable)
            .Include(o => o.Items)
                .ThenInclude(i => i.Modifiers)
            .FirstOrDefaultAsync(o => o.Id == command.OrderId, cancellationToken);

        if (order is null || order.DeliveryType != DeliveryType.DineIn)
        {
            return Result.Failure<AddTableRoundResponse>(
                new Error("Orders.NotFound", "La cuenta de mesa solicitada no existe."));
        }

        if (order.ClosedAt.HasValue || order.Status == OrderStatus.Delivered || order.Status == OrderStatus.Cancelled)
        {
            return Result.Failure<AddTableRoundResponse>(
                new Error("DineIn.OrderClosed", "La cuenta de esta mesa ya se encuentra cerrada."));
        }

        var productIds = command.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _context.Products
            .AsNoTracking()
            .Include(p => p.ProductModifierGroups)
            .Where(p => productIds.Contains(p.Id) && p.IsActive)
            .ToDictionaryAsync(p => p.Id, cancellationToken);

        if (products.Count != productIds.Count)
        {
            return Result.Failure<AddTableRoundResponse>(
                new Error("Catalog.ProductNotFound", "Uno o más productos seleccionados no existen o están agotados."));
        }

        var branchProducts = await _context.BranchProducts
            .AsNoTracking()
            .Where(bp => bp.BranchId == order.BranchId && productIds.Contains(bp.ProductId))
            .ToDictionaryAsync(bp => bp.ProductId, cancellationToken);

        var modifierIds = command.Items
            .Where(i => i.SelectedModifierOptionIds is not null)
            .SelectMany(i => i.SelectedModifierOptionIds!)
            .Distinct()
            .ToList();

        var modifierOptions = modifierIds.Count > 0
            ? await _context.ModifierOptions
                .AsNoTracking()
                .Where(mo => modifierIds.Contains(mo.Id) && mo.IsAvailable)
                .ToDictionaryAsync(mo => mo.Id, cancellationToken)
            : new Dictionary<int, ModifierOption>();

        var nextRound = order.Items.Count > 0 ? order.Items.Max(i => i.RoundNumber) + 1 : 1;
        var sentAt = DateTime.UtcNow;
        var newRoundItems = new List<OrderItem>();
        decimal roundTotal = 0m;

        foreach (var itemReq in command.Items)
        {
            var product = products[itemReq.ProductId];
            var effectiveUnitPrice = branchProducts.TryGetValue(product.Id, out var bp) && bp.CustomPrice.HasValue
                ? Math.Round(bp.CustomPrice.Value, 2, MidpointRounding.AwayFromZero)
                : Math.Round(product.BasePrice, 2, MidpointRounding.AwayFromZero);

            var orderItem = new OrderItem
            {
                OrderId = order.Id,
                ProductId = product.Id,
                ProductNameSnapshot = product.Name,
                UnitPriceSnapshot = effectiveUnitPrice,
                TaxRateSnapshot = product.TaxRate,
                Quantity = itemReq.Quantity,
                RoundNumber = nextRound,
                GuestLabel = string.IsNullOrWhiteSpace(itemReq.GuestLabel) ? null : itemReq.GuestLabel.Trim(),
                Notes = string.IsNullOrWhiteSpace(itemReq.Notes) ? null : itemReq.Notes.Trim(),
                KitchenStatus = OrderStatus.Confirmed,
                SentToKitchenAt = sentAt,
                PaidQuantity = 0
            };

            var allowedGroupIds = product.ProductModifierGroups
                .Select(pmg => pmg.ModifierGroupId)
                .ToHashSet();

            decimal modifiersTotal = 0m;
            if (itemReq.SelectedModifierOptionIds is not null)
            {
                foreach (var modId in itemReq.SelectedModifierOptionIds.Distinct())
                {
                    if (modifierOptions.TryGetValue(modId, out var modOption))
                    {
                        if (allowedGroupIds.Count > 0 && !allowedGroupIds.Contains(modOption.ModifierGroupId))
                        {
                            continue;
                        }

                        var modPrice = Math.Round(modOption.AdditionalPrice, 2, MidpointRounding.AwayFromZero);
                        orderItem.Modifiers.Add(new OrderItemModifier
                        {
                            OrderItemId = orderItem.Id,
                            ModifierOptionId = modOption.Id,
                            ModifierNameSnapshot = modOption.Name,
                            PriceSnapshot = modPrice
                        });
                        modifiersTotal += modPrice;
                    }
                }
            }

            roundTotal += Math.Round((effectiveUnitPrice + modifiersTotal) * itemReq.Quantity, 2, MidpointRounding.AwayFromZero);
            await _context.OrderItems.AddAsync(orderItem, cancellationToken);
            newRoundItems.Add(orderItem);
        }

        // Recalcular totales consolidados de la mesa (excluyendo ítems anulados)
        decimal subtotal = 0m;
        decimal taxTotal = 0m;
        foreach (var item in order.Items.Where(i => i.KitchenStatus != OrderStatus.Cancelled))
        {
            var modsSum = item.Modifiers.Sum(m => m.PriceSnapshot);
            var lineGross = Math.Round((item.UnitPriceSnapshot + modsSum) * item.Quantity, 2, MidpointRounding.AwayFromZero);
            subtotal += lineGross;
            if (item.TaxRateSnapshot > 0m)
            {
                var lineTaxBase = Math.Round(lineGross / (1m + (item.TaxRateSnapshot / 100m)), 2, MidpointRounding.AwayFromZero);
                taxTotal += lineGross - lineTaxBase;
            }
        }

        order.Subtotal = Math.Round(subtotal, 2, MidpointRounding.AwayFromZero);
        order.TaxAmount = Math.Round(taxTotal, 2, MidpointRounding.AwayFromZero);
        order.Total = Math.Max(0m, Math.Round(order.Subtotal - order.DiscountAmount, 2, MidpointRounding.AwayFromZero));
        order.Status = OrderStatus.Confirmed;
        order.BillingRequestedAt = null; // Si agregan una nueva ronda, se reabre el consumo
        order.UpdatedAt = sentAt;

        await _context.SaveChangesAsync(cancellationToken);

        var tableName = order.DiningTable?.Name ?? order.CustomerName;
        var ticket = new KitchenOrderTicketDto(
            order.Id,
            order.CustomerName,
            DeliveryType.DineIn,
            order.Status,
            order.AddressStreet,
            order.AddressReference,
            sentAt,
            newRoundItems.Select(i => new KitchenTicketItemDto(
                i.ProductNameSnapshot,
                i.Quantity,
                i.Modifiers.Select(m => new KitchenTicketModifierDto(m.ModifierNameSnapshot)).ToList(),
                i.GuestLabel,
                i.Notes
            )).ToList(),
            order.PaymentMethod,
            null,
            roundTotal,
            null,
            null,
            order.OrderNumber,
            null,
            null,
            tableName,
            nextRound
        );

        await _kitchenNotifier.NotifyNewOrderAsync(order.BranchId, ticket, cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(order.BranchId, cancellationToken);

        var balanceDue = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));
        return Result.Success(new AddTableRoundResponse(
            order.Id,
            order.OrderNumber,
            nextRound,
            newRoundItems.Sum(i => i.Quantity),
            Math.Round(roundTotal, 2, MidpointRounding.AwayFromZero),
            order.Total,
            balanceDue));
    }
}

public sealed class AddTableRoundEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/dine-in/orders/{orderId:guid}/rounds", async (
            Guid orderId,
            [FromBody] AddTableRoundRequest request,
            AddTableRoundHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new AddTableRoundCommand(orderId, request.Items), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("AddTableRound")
        .WithSummary("Agrega una nueva ronda de productos a una mesa abierta y envía el ticket a cocina KDS.")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<AddTableRoundResponse>(StatusCodes.Status200OK);
    }
}
