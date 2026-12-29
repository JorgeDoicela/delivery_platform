using Delivery.Core.Common;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Domain.Policies;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Endpoints;
using Delivery.Features.Common.Handlers;
using Delivery.Features.Common.Http;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.DineIn.GetBranchTables;

public sealed record GetBranchTablesQuery(int BranchId, bool IncludeInactive = false);

public sealed record DiningTableLiveDto(
    int Id,
    int BranchId,
    string Name,
    string Zone,
    int Capacity,
    int DisplayOrder,
    bool IsActive,
    string TableStatus,
    Guid? ActiveOrderId,
    int? ActiveOrderNumber,
    int? GuestCount,
    DateTime? OpenedAt,
    string? OpenedByName,
    DateTime? BillingRequestedAt,
    decimal Total,
    decimal PaidAmount,
    decimal BalanceDue,
    int ActiveItemsCount,
    int LatestRoundNumber
);

public sealed record GetBranchTablesResponse(
    int BranchId,
    string BranchName,
    bool EffectiveEnableDineIn,
    List<DiningTableLiveDto> Tables
);

public sealed class GetBranchTablesHandler : IHandler<GetBranchTablesQuery, Result<GetBranchTablesResponse>>
{
    private readonly AppDbContext _context;

    public GetBranchTablesHandler(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Result<GetBranchTablesResponse>> Handle(
        GetBranchTablesQuery query,
        CancellationToken cancellationToken = default)
    {
        var branch = await _context.Branches
            .AsNoTracking()
            .Include(b => b.Tenant)
                .ThenInclude(t => t.Settings)
            .FirstOrDefaultAsync(b => b.Id == query.BranchId, cancellationToken);

        if (branch is null)
        {
            return Result.Failure<GetBranchTablesResponse>(
                new Error("Branch.NotFound", "Sucursal no encontrada o inactiva."));
        }

        var effectiveDineIn = KitchenWorkflowPolicy.ResolveDineIn(
            branch.Tenant.Settings?.EnableDineIn ?? false,
            branch.EnableDineInOverride);

        var tablesQuery = _context.DiningTables
            .AsNoTracking()
            .Where(t => t.BranchId == branch.Id);

        if (!query.IncludeInactive)
        {
            tablesQuery = tablesQuery.Where(t => t.IsActive);
        }

        var tables = await tablesQuery
            .OrderBy(t => t.DisplayOrder)
            .ThenBy(t => t.Id)
            .ToListAsync(cancellationToken);

        var closedStatuses = new[] { OrderStatus.Delivered, OrderStatus.Cancelled };
        var openOrders = await _context.Orders
            .AsNoTracking()
            .Where(o =>
                o.BranchId == branch.Id &&
                o.DeliveryType == DeliveryType.DineIn &&
                o.DiningTableId != null &&
                o.ClosedAt == null &&
                !closedStatuses.Contains(o.Status))
            .Include(o => o.CreatedByUser)
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(cancellationToken);

        var orderByTableId = openOrders
            .GroupBy(o => o.DiningTableId!.Value)
            .ToDictionary(g => g.Key, g => g.First());

        var resultTables = tables.Select(t =>
        {
            if (orderByTableId.TryGetValue(t.Id, out var activeOrder))
            {
                var activeItems = activeOrder.Items.Where(i => i.KitchenStatus != OrderStatus.Cancelled).ToList();
                var balanceDue = Math.Max(0m, Math.Round(activeOrder.Total - activeOrder.PaidAmount, 2, MidpointRounding.AwayFromZero));
                var status = activeOrder.BillingRequestedAt.HasValue ? "BillingRequested" : "Occupied";
                var maxRound = activeItems.Count > 0 ? activeItems.Max(i => i.RoundNumber) : 0;

                return new DiningTableLiveDto(
                    t.Id,
                    t.BranchId,
                    t.Name,
                    t.Zone,
                    t.Capacity,
                    t.DisplayOrder,
                    t.IsActive,
                    status,
                    activeOrder.Id,
                    activeOrder.OrderNumber,
                    activeOrder.GuestCount,
                    activeOrder.CreatedAt,
                    activeOrder.CreatedByUser?.FullName,
                    activeOrder.BillingRequestedAt,
                    activeOrder.Total,
                    activeOrder.PaidAmount,
                    balanceDue,
                    activeItems.Sum(i => i.Quantity),
                    maxRound
                );
            }

            return new DiningTableLiveDto(
                t.Id,
                t.BranchId,
                t.Name,
                t.Zone,
                t.Capacity,
                t.DisplayOrder,
                t.IsActive,
                "Available",
                null,
                null,
                null,
                null,
                null,
                null,
                0m,
                0m,
                0m,
                0,
                0
            );
        }).ToList();

        return Result.Success(new GetBranchTablesResponse(
            branch.Id,
            branch.Name,
            effectiveDineIn,
            resultTables));
    }
}

public sealed class GetBranchTablesEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapGet("/api/branches/{branchId:int}/tables", async (
            int branchId,
            bool? includeInactive,
            GetBranchTablesHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(
                new GetBranchTablesQuery(branchId, includeInactive ?? false),
                ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("GetBranchTables")
        .WithSummary("Obtiene el mapa en vivo de mesas de una sucursal con estado de ocupación y cuenta abierta.")
        .RequireAuthorization("SalonStaffOnly")
        .Produces<GetBranchTablesResponse>(StatusCodes.Status200OK)
        .ProducesProblem(StatusCodes.Status404NotFound);
    }
}
