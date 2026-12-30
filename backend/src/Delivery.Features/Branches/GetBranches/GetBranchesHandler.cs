using Delivery.Core.Common;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Domain.Policies;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Handlers;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.Branches.GetBranches;

public sealed record GetBranchesQuery;

public sealed record BranchDetailDto(
    int Id,
    string Name,
    string Address,
    string Phone,
    string OpeningTime,
    string ClosingTime,
    int MaxOrdersPerSlot,
    string SriEstablishmentCode,
    string SriEmissionPoint,
    double Latitude,
    double Longitude,
    bool IsActive,
    double? DeliveryRadiusKm = null,
    bool IsCoverageStrict = true,
    bool? EnableKitchenWorkflowOverride = null,
    bool UseKitchenWorkflow = true,
    bool? AllowDirectCounterTakeoutDeliveryOverride = null,
    bool AllowDirectCounterTakeoutDelivery = true,
    decimal? BaseDeliveryFeeOverride = null,
    decimal EffectiveDeliveryFee = 1.50m,
    DriverDispatchMode? DriverDispatchModeOverride = null,
    DriverDispatchMode EffectiveDriverDispatchMode = DriverDispatchMode.DriverSelfClaim,
    bool? AllowDirectCounterDeliveryDispatchOverride = null,
    bool AllowDirectCounterDeliveryDispatch = true,
    bool? EnableDineInOverride = null,
    bool EffectiveEnableDineIn = false,
    string? WhatsAppPhone = null,
    string? DefaultLocaleOverride = null,
    string EffectiveDefaultLocale = "es",
    List<string>? SupportedLocalesOverride = null,
    List<string>? EffectiveSupportedLocales = null,
    bool? EnablePwaInstallPromptOverride = null,
    bool EffectiveEnablePwaInstallPrompt = true
);

public sealed class GetBranchesHandler : IHandler<GetBranchesQuery, Result<List<BranchDetailDto>>>
{
    private readonly AppDbContext _context;

    public GetBranchesHandler(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Result<List<BranchDetailDto>>> Handle(GetBranchesQuery query, CancellationToken cancellationToken = default)
    {
        var rawBranches = await _context.Branches
            .AsNoTracking()
            .Where(b => b.IsActive)
            .OrderBy(b => b.Id)
            .Select(b => new
            {
                b.Id,
                b.Name,
                b.Address,
                b.Phone,
                b.OpeningTime,
                b.ClosingTime,
                b.MaxOrdersPerSlot,
                b.SriEstablishmentCode,
                b.SriEmissionPoint,
                Latitude = b.LocationPoint.Y,
                Longitude = b.LocationPoint.X,
                b.IsActive,
                b.DeliveryRadiusKm,
                b.IsCoverageStrict,
                b.EnableKitchenWorkflowOverride,
                TenantEnableKitchen = b.Tenant.Settings != null ? b.Tenant.Settings.EnableKitchenWorkflow : true,
                b.AllowDirectCounterTakeoutDeliveryOverride,
                TenantAllowDirectTakeout = b.Tenant.Settings != null ? b.Tenant.Settings.AllowDirectCounterTakeoutDelivery : true,
                b.BaseDeliveryFeeOverride,
                TenantBaseDeliveryFee = b.Tenant.Settings != null ? b.Tenant.Settings.BaseDeliveryFee : 1.50m,
                b.DriverDispatchModeOverride,
                TenantDriverDispatchMode = b.Tenant.Settings != null ? b.Tenant.Settings.DriverDispatchMode : DriverDispatchMode.DriverSelfClaim,
                b.AllowDirectCounterDeliveryDispatchOverride,
                TenantAllowDirectDelivery = b.Tenant.Settings != null ? b.Tenant.Settings.AllowDirectCounterDeliveryDispatch : true,
                b.EnableDineInOverride,
                TenantEnableDineIn = b.Tenant.Settings != null && b.Tenant.Settings.EnableDineIn,
                b.WhatsAppPhone,
                b.DefaultLocaleOverride,
                b.SupportedLocalesOverrideJson,
                TenantDefaultLocale = b.Tenant.Settings != null ? b.Tenant.Settings.DefaultLocale : LocaleHelper.DefaultLocale,
                TenantSupportedLocalesJson = b.Tenant.Settings != null ? b.Tenant.Settings.SupportedLocalesJson : LocaleHelper.DefaultSupportedLocalesJson,
                b.EnablePwaInstallPromptOverride,
                TenantEnablePwaInstallPrompt = b.Tenant.Settings == null || b.Tenant.Settings.EnablePwaInstallPrompt
            })
            .ToListAsync(cancellationToken);

        var branches = rawBranches.Select(b =>
        {
            var effectiveDefaultLocale = BranchLocalePolicy.ResolveDefaultLocale(
                b.TenantDefaultLocale,
                b.DefaultLocaleOverride);
            var supportedOverride = b.SupportedLocalesOverrideJson is not null
                ? LocaleHelper.ParseSupportedLocales(b.SupportedLocalesOverrideJson, effectiveDefaultLocale)
                : null;
            var effectiveSupported = BranchLocalePolicy.ResolveSupportedLocales(
                b.TenantSupportedLocalesJson,
                b.TenantDefaultLocale,
                b.SupportedLocalesOverrideJson,
                b.DefaultLocaleOverride);

            return new BranchDetailDto(
                b.Id,
                b.Name,
                b.Address,
                b.Phone,
                b.OpeningTime,
                b.ClosingTime,
                b.MaxOrdersPerSlot,
                b.SriEstablishmentCode,
                b.SriEmissionPoint,
                b.Latitude,
                b.Longitude,
                b.IsActive,
                b.DeliveryRadiusKm,
                b.IsCoverageStrict,
                b.EnableKitchenWorkflowOverride,
                b.EnableKitchenWorkflowOverride ?? b.TenantEnableKitchen,
                b.AllowDirectCounterTakeoutDeliveryOverride,
                b.AllowDirectCounterTakeoutDeliveryOverride ?? b.TenantAllowDirectTakeout,
                b.BaseDeliveryFeeOverride,
                b.BaseDeliveryFeeOverride ?? b.TenantBaseDeliveryFee,
                b.DriverDispatchModeOverride,
                b.DriverDispatchModeOverride ?? b.TenantDriverDispatchMode,
                b.AllowDirectCounterDeliveryDispatchOverride,
                b.AllowDirectCounterDeliveryDispatchOverride ?? b.TenantAllowDirectDelivery,
                b.EnableDineInOverride,
                b.EnableDineInOverride ?? b.TenantEnableDineIn,
                b.WhatsAppPhone,
                b.DefaultLocaleOverride,
                effectiveDefaultLocale,
                supportedOverride,
                effectiveSupported,
                b.EnablePwaInstallPromptOverride,
                StorefrontFeaturePolicy.ResolvePwaInstallPrompt(
                    b.TenantEnablePwaInstallPrompt,
                    b.EnablePwaInstallPromptOverride)
            );
        }).ToList();

        return Result.Success(branches);
    }
}
