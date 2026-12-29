using System.Security.Claims;
using Delivery.Core.Common;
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

namespace Delivery.Features.DineIn.SettleTableOrder;

public sealed record SettlePaidItemAllocation(Guid OrderItemId, int Quantity);

public sealed record SettlePaymentLineRequest(
    PaymentMethod PaymentMethod,
    decimal Amount,
    decimal? CashReceived = null,
    string? PayerLabel = null,
    List<SettlePaidItemAllocation>? PaidItems = null
);

public sealed record SettleTableOrderRequest(
    List<SettlePaymentLineRequest> Payments,
    string? CustomerName = null,
    string? IdentificationType = null,
    string? IdentificationNumber = null,
    bool CloseEvenIfZero = false
);

public sealed record SettleTableOrderCommand(
    Guid OrderId,
    List<SettlePaymentLineRequest> Payments,
    string? CustomerName,
    string? IdentificationType,
    string? IdentificationNumber,
    bool CloseEvenIfZero,
    Guid? ProcessedByUserId
);

public sealed record SettleTableOrderResponse(
    Guid OrderId,
    int OrderNumber,
    decimal Total,
    decimal PaidAmount,
    decimal BalanceDue,
    bool IsClosed,
    decimal TotalChangeDue
);

public sealed class SettleTableOrderValidator : AbstractValidator<SettleTableOrderCommand>
{
    public SettleTableOrderValidator()
    {
        RuleFor(x => x.OrderId).NotEmpty();
        When(x => !x.CloseEvenIfZero, () =>
        {
            RuleFor(x => x.Payments).NotEmpty().WithMessage("Debes registrar al menos un pago.");
            RuleForEach(x => x.Payments).ChildRules(p =>
            {
                p.RuleFor(l => l.Amount).GreaterThan(0m);
                p.RuleFor(l => l.PayerLabel).MaximumLength(80);
            });
        });
    }
}

public sealed class SettleTableOrderHandler : IHandler<SettleTableOrderCommand, Result<SettleTableOrderResponse>>
{
    private readonly AppDbContext _context;
    private readonly IValidator<SettleTableOrderCommand> _validator;
    private readonly IKitchenNotifier _kitchenNotifier;

    public SettleTableOrderHandler(
        AppDbContext context,
        IValidator<SettleTableOrderCommand> validator,
        IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _validator = validator;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<SettleTableOrderResponse>> Handle(
        SettleTableOrderCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            var first = validation.Errors[0];
            return Result.Failure<SettleTableOrderResponse>(new Error("DineIn.Validation", first.ErrorMessage));
        }

        var order = await _context.Orders
            .Include(o => o.Items)
                .ThenInclude(i => i.Modifiers)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == command.OrderId && o.DeliveryType == DeliveryType.DineIn, cancellationToken);

        if (order is null)
        {
            return Result.Failure<SettleTableOrderResponse>(new Error("Orders.NotFound", "La cuenta de mesa solicitada no existe."));
        }

        if (order.ClosedAt.HasValue || order.Status == OrderStatus.Delivered || order.Status == OrderStatus.Cancelled)
        {
            return Result.Failure<SettleTableOrderResponse>(new Error("DineIn.OrderClosed", "La cuenta de esta mesa ya se encuentra liquidada y cerrada."));
        }

        var currentBalance = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));

        // Permitir liberar una mesa abierta sin consumo (Total == 0)
        if (command.CloseEvenIfZero && order.Total == 0m)
        {
            order.Status = OrderStatus.Cancelled;
            order.CancellationReason = "Mesa cerrada sin consumo";
            order.ClosedAt = DateTime.UtcNow;
            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync(cancellationToken);
            await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(order.BranchId, cancellationToken);

            return Result.Success(new SettleTableOrderResponse(order.Id, order.OrderNumber, 0m, 0m, 0m, true, 0m));
        }

        var incomingSum = Math.Round(command.Payments.Sum(p => p.Amount), 2, MidpointRounding.AwayFromZero);
        if (incomingSum > currentBalance + 0.01m)
        {
            return Result.Failure<SettleTableOrderResponse>(
                new Error("DineIn.Overpayment", $"El monto a cobrar (${incomingSum:F2}) supera el saldo pendiente de la mesa (${currentBalance:F2})."));
        }

        var openShift = await _context.CashShifts
            .Where(s => s.BranchId == order.BranchId && s.ClosedAt == null)
            .OrderByDescending(s => s.OpenedAt)
            .FirstOrDefaultAsync(cancellationToken);

        var itemsById = order.Items
            .Where(i => i.KitchenStatus != OrderStatus.Cancelled)
            .ToDictionary(i => i.Id);

        decimal totalChangeDue = 0m;
        var now = DateTime.UtcNow;

        foreach (var line in command.Payments)
        {
            var amount = Math.Round(line.Amount, 2, MidpointRounding.AwayFromZero);
            decimal? cashReceived = null;
            decimal? changeDue = null;

            if (line.PaymentMethod == PaymentMethod.CashOnDelivery && line.CashReceived.HasValue)
            {
                cashReceived = Math.Round(line.CashReceived.Value, 2, MidpointRounding.AwayFromZero);
                if (cashReceived.Value < amount)
                {
                    return Result.Failure<SettleTableOrderResponse>(
                        new Error("DineIn.InsufficientCash", "El efectivo recibido es menor al monto a cobrar."));
                }
                changeDue = Math.Round(cashReceived.Value - amount, 2, MidpointRounding.AwayFromZero);
                totalChangeDue += changeDue.Value;
            }

            var summaryParts = new List<string>();
            if (line.PaidItems is not null && line.PaidItems.Count > 0)
            {
                foreach (var alloc in line.PaidItems)
                {
                    if (!itemsById.TryGetValue(alloc.OrderItemId, out var targetItem))
                    {
                        continue;
                    }
                    var remainingQty = Math.Max(0, targetItem.Quantity - targetItem.PaidQuantity);
                    var appliedQty = Math.Min(remainingQty, Math.Max(0, alloc.Quantity));
                    if (appliedQty > 0)
                    {
                        targetItem.PaidQuantity += appliedQty;
                        summaryParts.Add($"{appliedQty}x {targetItem.ProductNameSnapshot}");
                    }
                }
            }

            var paymentEntity = new OrderPayment
            {
                TenantId = order.TenantId,
                OrderId = order.Id,
                ShiftId = openShift?.Id,
                PaymentMethod = line.PaymentMethod,
                Amount = amount,
                CashReceived = cashReceived,
                ChangeDue = changeDue,
                PayerLabel = string.IsNullOrWhiteSpace(line.PayerLabel) ? null : line.PayerLabel.Trim(),
                PaidItemsSummary = summaryParts.Count > 0 ? string.Join(", ", summaryParts) : null,
                ProcessedByUserId = command.ProcessedByUserId,
                CreatedAt = now
            };

            await _context.OrderPayments.AddAsync(paymentEntity, cancellationToken);

            if (openShift is not null)
            {
                if (line.PaymentMethod == PaymentMethod.CashOnDelivery)
                {
                    openShift.CashSalesTotal = Math.Round(openShift.CashSalesTotal + amount, 2, MidpointRounding.AwayFromZero);
                }
                else
                {
                    openShift.TransferSalesTotal = Math.Round(openShift.TransferSalesTotal + amount, 2, MidpointRounding.AwayFromZero);
                }
            }
        }

        if (!string.IsNullOrWhiteSpace(command.CustomerName))
        {
            order.CustomerName = command.CustomerName.Trim();
        }
        if (!string.IsNullOrWhiteSpace(command.IdentificationType))
        {
            order.IdentificationType = command.IdentificationType.Trim();
        }
        if (!string.IsNullOrWhiteSpace(command.IdentificationNumber))
        {
            order.IdentificationNumber = command.IdentificationNumber.Trim();
        }

        order.ShiftId ??= openShift?.Id;
        order.PaidAmount = Math.Round(order.PaidAmount + incomingSum, 2, MidpointRounding.AwayFromZero);
        order.PaymentMethod = command.Payments[^1].PaymentMethod;
        order.UpdatedAt = now;

        var newBalance = Math.Max(0m, Math.Round(order.Total - order.PaidAmount, 2, MidpointRounding.AwayFromZero));
        var isClosed = newBalance <= 0.00m;

        if (isClosed)
        {
            order.Status = OrderStatus.Delivered;
            order.ClosedAt = now;
            foreach (var item in order.Items.Where(i => i.KitchenStatus != OrderStatus.Cancelled))
            {
                item.PaidQuantity = item.Quantity;
                if (item.KitchenStatus != OrderStatus.Delivered)
                {
                    item.KitchenStatus = OrderStatus.Delivered;
                }
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(order.BranchId, cancellationToken);
        if (isClosed)
        {
            await _kitchenNotifier.NotifyOrderStatusChangedAsync(order.Id, OrderStatus.Delivered, cancellationToken);
        }

        return Result.Success(new SettleTableOrderResponse(
            order.Id,
            order.OrderNumber,
            order.Total,
            order.PaidAmount,
            newBalance,
            isClosed,
            Math.Round(totalChangeDue, 2, MidpointRounding.AwayFromZero)));
    }
}

public sealed class SettleTableOrderEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/dine-in/orders/{orderId:guid}/settle", async (
            Guid orderId,
            [FromBody] SettleTableOrderRequest request,
            ClaimsPrincipal user,
            SettleTableOrderHandler handler,
            CancellationToken ct) =>
        {
            var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("sub")?.Value;
            Guid? userId = Guid.TryParse(userIdClaim, out var parsed) ? parsed : null;

            var result = await handler.Handle(new SettleTableOrderCommand(
                orderId,
                request.Payments,
                request.CustomerName,
                request.IdentificationType,
                request.IdentificationNumber,
                request.CloseEvenIfZero,
                userId), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("SettleTableOrder")
        .WithSummary("Registra pagos totales, mixtos o divididos sobre una cuenta de mesa y libera la mesa al liquidar el 100%.")
        .RequireAuthorization("CashierOnly")
        .Produces<SettleTableOrderResponse>(StatusCodes.Status200OK);
    }
}
