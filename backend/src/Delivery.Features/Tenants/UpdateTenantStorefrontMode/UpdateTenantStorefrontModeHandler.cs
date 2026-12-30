using Delivery.Core.Common;
using Delivery.Core.Domain.Entities;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Handlers;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.Tenants.UpdateTenantStorefrontMode;

public sealed record UpdateTenantStorefrontModeRequest(StorefrontMode StorefrontMode);

public sealed record UpdateTenantStorefrontModeCommand(Guid TenantId, StorefrontMode StorefrontMode);

public sealed record UpdateTenantStorefrontModeResponse(
    Guid Id,
    string Slug,
    string Name,
    StorefrontMode StorefrontMode
);

public sealed class UpdateTenantStorefrontModeHandler
    : IHandler<UpdateTenantStorefrontModeCommand, Result<UpdateTenantStorefrontModeResponse>>
{
    private readonly AppDbContext _context;

    public UpdateTenantStorefrontModeHandler(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Result<UpdateTenantStorefrontModeResponse>> Handle(
        UpdateTenantStorefrontModeCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!Enum.IsDefined(command.StorefrontMode))
        {
            return Result.Failure<UpdateTenantStorefrontModeResponse>(
                new Error("Tenant.InvalidStorefrontMode", "El modo de vitrina especificado no es válido."));
        }

        var tenant = await _context.Tenants
            .IgnoreQueryFilters()
            .Include(t => t.Settings)
            .FirstOrDefaultAsync(t => t.Id == command.TenantId, cancellationToken);

        if (tenant is null)
        {
            return Result.Failure<UpdateTenantStorefrontModeResponse>(
                new Error("Tenant.NotFound", "No se encontró el negocio solicitado en la plataforma."));
        }

        tenant.Settings ??= new TenantSetting
        {
            TenantId = tenant.Id,
            CurrencyCode = "USD",
            SriEnvironment = "PRUEBAS"
        };

        tenant.Settings.StorefrontMode = command.StorefrontMode;
        await _context.SaveChangesAsync(cancellationToken);

        return Result.Success(new UpdateTenantStorefrontModeResponse(
            tenant.Id,
            tenant.Slug,
            tenant.Name,
            tenant.Settings.StorefrontMode
        ));
    }
}
