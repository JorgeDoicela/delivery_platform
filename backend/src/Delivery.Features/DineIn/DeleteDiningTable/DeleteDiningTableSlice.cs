using Delivery.Core.Common;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using Delivery.Features.Common.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.DineIn.DeleteDiningTable;

public sealed record DeleteDiningTableCommand(int BranchId, int TableId);

public sealed class DeleteDiningTableHandler : IHandler<DeleteDiningTableCommand, Result>
{
    private readonly AppDbContext _context;
    private readonly IKitchenNotifier _kitchenNotifier;

    public DeleteDiningTableHandler(AppDbContext context, IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result> Handle(DeleteDiningTableCommand command, CancellationToken cancellationToken = default)
    {
        var table = await _context.DiningTables
            .FirstOrDefaultAsync(t => t.Id == command.TableId && t.BranchId == command.BranchId, cancellationToken);

        if (table is null)
        {
            return Result.Failure(new Error("DineIn.TableNotFound", "La mesa solicitada no existe en esta sucursal."));
        }

        var closedStatuses = new[] { OrderStatus.Delivered, OrderStatus.Cancelled };
        var hasOpenOrder = await _context.Orders
            .AnyAsync(o =>
                o.DiningTableId == table.Id &&
                o.ClosedAt == null &&
                !closedStatuses.Contains(o.Status),
                cancellationToken);

        if (hasOpenOrder)
        {
            return Result.Failure(new Error("DineIn.TableOccupied", "No se puede eliminar una mesa que tiene una cuenta abierta."));
        }

        var hasHistoricalOrders = await _context.Orders
            .AnyAsync(o => o.DiningTableId == table.Id, cancellationToken);

        if (hasHistoricalOrders)
        {
            table.IsActive = false;
        }
        else
        {
            _context.DiningTables.Remove(table);
        }

        await _context.SaveChangesAsync(cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(command.BranchId, cancellationToken);
        return Result.Success();
    }
}

public sealed class DeleteDiningTableEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapDelete("/api/branches/{branchId:int}/tables/{tableId:int}", async (
            int branchId,
            int tableId,
            DeleteDiningTableHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new DeleteDiningTableCommand(branchId, tableId), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("DeleteDiningTable")
        .RequireAuthorization("BranchStaffOnly")
        .Produces(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status409Conflict);
    }
}
