using System.Security.Claims;
using Delivery.Core.Common;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Entities;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Domain.Policies;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using Delivery.Features.Common.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.DineIn.OpenTableOrder;

public sealed record OpenTableOrderRequest(int GuestCount = 2, string? CustomerName = null);

public sealed record OpenTableOrderCommand(
    int TableId,
    int GuestCount,
    string? CustomerName,
    Guid? OpenedByUserId
);

public sealed record OpenTableOrderResponse(
    Guid OrderId,
    int OrderNumber,
    int TableId,
    string TableName,
    int BranchId,
    int GuestCount,
    DateTime OpenedAt
);

public sealed class OpenTableOrderHandler : IHandler<OpenTableOrderCommand, Result<OpenTableOrderResponse>>
{
    private readonly AppDbContext _context;
    private readonly IKitchenNotifier _kitchenNotifier;

    public OpenTableOrderHandler(AppDbContext context, IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<OpenTableOrderResponse>> Handle(
        OpenTableOrderCommand command,
        CancellationToken cancellationToken = default)
    {
        var table = await _context.DiningTables
            .Include(t => t.Branch)
                .ThenInclude(b => b.Tenant)
                    .ThenInclude(t => t.Settings)
            .FirstOrDefaultAsync(t => t.Id == command.TableId && t.IsActive, cancellationToken);

        if (table is null)
        {
            return Result.Failure<OpenTableOrderResponse>(
                new Error("DineIn.TableNotFound", "La mesa solicitada no existe o se encuentra inactiva."));
        }

        var effectiveDineIn = KitchenWorkflowPolicy.ResolveDineIn(
            table.Branch.Tenant.Settings?.EnableDineIn ?? false,
            table.Branch.EnableDineInOverride);

        if (!effectiveDineIn)
        {
            return Result.Failure<OpenTableOrderResponse>(
                new Error("DineIn.Disabled", "El servicio en mesa no está habilitado para esta sucursal."));
        }

        var closedStatuses = new[] { OrderStatus.Delivered, OrderStatus.Cancelled };
        var existingOpenOrder = await _context.Orders
            .AsNoTracking()
            .FirstOrDefaultAsync(o =>
                o.DiningTableId == table.Id &&
                o.ClosedAt == null &&
                !closedStatuses.Contains(o.Status),
                cancellationToken);

        if (existingOpenOrder is not null)
        {
            return Result.Failure<OpenTableOrderResponse>(
                new Error("DineIn.TableOccupied", $"La mesa '{table.Name}' ya cuenta con una comanda abierta (#{existingOpenOrder.OrderNumber})."));
        }

        var lastOrderNumber = await _context.Orders
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(o => o.TenantId == table.TenantId)
            .Select(o => (int?)o.OrderNumber)
            .MaxAsync(cancellationToken) ?? 1000;
        var nextOrderNumber = lastOrderNumber < 1000 ? 1001 : lastOrderNumber + 1;

        var safeGuestCount = Math.Clamp(command.GuestCount, 1, 50);
        var order = new Order
        {
            TenantId = table.TenantId,
            BranchId = table.BranchId,
            DiningTableId = table.Id,
            OrderNumber = nextOrderNumber,
            CustomerName = string.IsNullOrWhiteSpace(command.CustomerName) ? table.Name : command.CustomerName.Trim(),
            CustomerPhone = string.Empty,
            Locale = LocaleHelper.ResolveCurrentRequestLocale(table.Branch.Tenant.Settings?.DefaultLocale),
            IdentificationType = "CONSUMIDOR_FINAL",
            IdentificationNumber = "9999999999999",
            AddressStreet = $"{table.Zone} - {table.Name}",
            AddressReference = string.Empty,
            Source = OrderSource.DineIn,
            Status = OrderStatus.Created,
            DeliveryType = DeliveryType.DineIn,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            GuestCount = safeGuestCount,
            CreatedByUserId = command.OpenedByUserId,
            OpenedByUserId = command.OpenedByUserId,
            CreatedAt = DateTime.UtcNow
        };

        await _context.Orders.AddAsync(order, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(table.BranchId, cancellationToken);

        return Result.Success(new OpenTableOrderResponse(
            order.Id,
            order.OrderNumber,
            table.Id,
            table.Name,
            table.BranchId,
            safeGuestCount,
            order.CreatedAt));
    }
}

public sealed class OpenTableOrderEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/dine-in/tables/{tableId:int}/open", async (
            int tableId,
            [FromBody] OpenTableOrderRequest? request,
            ClaimsPrincipal user,
            OpenTableOrderHandler handler,
            CancellationToken ct) =>
        {
            var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("sub")?.Value;
            Guid? userId = Guid.TryParse(userIdClaim, out var parsed) ? parsed : null;

            var result = await handler.Handle(
                new OpenTableOrderCommand(tableId, request?.GuestCount ?? 2, request?.CustomerName, userId),
                ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("OpenTableOrder")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<OpenTableOrderResponse>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status409Conflict);
    }
}
