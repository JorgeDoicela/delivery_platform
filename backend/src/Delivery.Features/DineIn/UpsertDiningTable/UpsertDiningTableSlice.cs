using Delivery.Core.Common;
using Delivery.Core.Contracts.Realtime;
using Delivery.Core.Domain.Entities;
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

namespace Delivery.Features.DineIn.UpsertDiningTable;

public sealed record UpsertDiningTableRequest(
    string Name,
    string Zone = "Salón Principal",
    int Capacity = 4,
    int DisplayOrder = 0,
    bool IsActive = true
);

public sealed record UpsertDiningTableCommand(
    int BranchId,
    int? TableId,
    string Name,
    string Zone,
    int Capacity,
    int DisplayOrder,
    bool IsActive
);

public sealed record UpsertDiningTableResponse(
    int Id,
    int BranchId,
    string Name,
    string Zone,
    int Capacity,
    int DisplayOrder,
    bool IsActive
);

public sealed class UpsertDiningTableValidator : AbstractValidator<UpsertDiningTableCommand>
{
    public UpsertDiningTableValidator()
    {
        RuleFor(x => x.BranchId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(50);
        RuleFor(x => x.Zone).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Capacity).InclusiveBetween(1, 50);
        RuleFor(x => x.DisplayOrder).GreaterThanOrEqualTo(0);
    }
}

public sealed class UpsertDiningTableHandler : IHandler<UpsertDiningTableCommand, Result<UpsertDiningTableResponse>>
{
    private readonly AppDbContext _context;
    private readonly IValidator<UpsertDiningTableCommand> _validator;
    private readonly IKitchenNotifier _kitchenNotifier;

    public UpsertDiningTableHandler(
        AppDbContext context,
        IValidator<UpsertDiningTableCommand> validator,
        IKitchenNotifier kitchenNotifier)
    {
        _context = context;
        _validator = validator;
        _kitchenNotifier = kitchenNotifier;
    }

    public async Task<Result<UpsertDiningTableResponse>> Handle(
        UpsertDiningTableCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
        {
            var first = validation.Errors[0];
            return Result.Failure<UpsertDiningTableResponse>(new Error("DineIn.Validation", first.ErrorMessage));
        }

        var branch = await _context.Branches
            .FirstOrDefaultAsync(b => b.Id == command.BranchId, cancellationToken);

        if (branch is null)
        {
            return Result.Failure<UpsertDiningTableResponse>(
                new Error("Branch.NotFound", "Sucursal no encontrada o inactiva."));
        }

        var normalizedName = command.Name.Trim();
        var normalizedNameLower = normalizedName.ToLowerInvariant();
        var normalizedZone = string.IsNullOrWhiteSpace(command.Zone) ? "Salón Principal" : command.Zone.Trim();

#pragma warning disable CA1862, CA1304, CA1311
        var duplicateExists = await _context.DiningTables
            .AnyAsync(t =>
                t.BranchId == branch.Id &&
                t.Id != (command.TableId ?? 0) &&
                t.Name.ToLower() == normalizedNameLower,
                cancellationToken);
#pragma warning restore CA1862, CA1304, CA1311

        if (duplicateExists)
        {
            return Result.Failure<UpsertDiningTableResponse>(
                new Error("DineIn.DuplicateTableName", $"Ya existe una mesa llamada '{normalizedName}' en esta sucursal."));
        }

        DiningTable table;
        if (command.TableId.HasValue && command.TableId.Value > 0)
        {
            var existing = await _context.DiningTables
                .FirstOrDefaultAsync(t => t.Id == command.TableId.Value && t.BranchId == branch.Id, cancellationToken);

            if (existing is null)
            {
                return Result.Failure<UpsertDiningTableResponse>(
                    new Error("DineIn.TableNotFound", "La mesa solicitada no existe en esta sucursal."));
            }

            existing.Name = normalizedName;
            existing.Zone = normalizedZone;
            existing.Capacity = command.Capacity;
            existing.DisplayOrder = command.DisplayOrder;
            existing.IsActive = command.IsActive;
            table = existing;
        }
        else
        {
            var nextOrder = command.DisplayOrder > 0
                ? command.DisplayOrder
                : (await _context.DiningTables
                    .Where(t => t.BranchId == branch.Id)
                    .Select(t => (int?)t.DisplayOrder)
                    .MaxAsync(cancellationToken) ?? 0) + 1;

            table = new DiningTable
            {
                TenantId = branch.TenantId,
                BranchId = branch.Id,
                Name = normalizedName,
                Zone = normalizedZone,
                Capacity = command.Capacity,
                DisplayOrder = nextOrder,
                IsActive = command.IsActive
            };
            await _context.DiningTables.AddAsync(table, cancellationToken);
        }

        await _context.SaveChangesAsync(cancellationToken);
        await _kitchenNotifier.NotifyBranchTablesUpdatedAsync(branch.Id, cancellationToken);

        return Result.Success(new UpsertDiningTableResponse(
            table.Id,
            table.BranchId,
            table.Name,
            table.Zone,
            table.Capacity,
            table.DisplayOrder,
            table.IsActive));
    }
}

public sealed class UpsertDiningTableEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/branches/{branchId:int}/tables", async (
            int branchId,
            [FromBody] UpsertDiningTableRequest request,
            UpsertDiningTableHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new UpsertDiningTableCommand(
                branchId, null, request.Name, request.Zone, request.Capacity, request.DisplayOrder, request.IsActive), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("CreateDiningTable")
        .RequireAuthorization("BranchStaffOnly")
        .Produces<UpsertDiningTableResponse>(StatusCodes.Status200OK);

        app.MapPut("/api/branches/{branchId:int}/tables/{tableId:int}", async (
            int branchId,
            int tableId,
            [FromBody] UpsertDiningTableRequest request,
            UpsertDiningTableHandler handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(new UpsertDiningTableCommand(
                branchId, tableId, request.Name, request.Zone, request.Capacity, request.DisplayOrder, request.IsActive), ct);
            return result.ToHttpResult();
        })
        .WithTags("DineIn")
        .WithName("UpdateDiningTable")
        .RequireAuthorization("BranchStaffOnly")
        .Produces<UpsertDiningTableResponse>(StatusCodes.Status200OK);
    }
}
