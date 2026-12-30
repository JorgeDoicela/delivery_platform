using Delivery.Core.Common;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Domain.Policies;
using Delivery.Core.Infrastructure.Persistence;
using Delivery.Features.Common.Handlers;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Delivery.Features.Branches.UpdateBranchOperatingHours;

public static class UpdateBranchOperatingHoursErrors
{
    public static readonly Error BranchNotFound = new(
        "Branches.NotFound",
        "La sucursal especificada no existe o no pertenece al establecimiento activo."
    );
}

public sealed class UpdateBranchOperatingHoursHandler : IHandler<UpdateBranchOperatingHoursCommand, Result<UpdateBranchOperatingHoursResponse>>
{
    private static readonly System.Text.Json.JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase
    };

    private readonly AppDbContext _context;
    private readonly IValidator<UpdateBranchOperatingHoursCommand> _validator;

    public UpdateBranchOperatingHoursHandler(
        AppDbContext context,
        IValidator<UpdateBranchOperatingHoursCommand> validator)
    {
        _context = context;
        _validator = validator;
    }

    public async Task<Result<UpdateBranchOperatingHoursResponse>> Handle(
        UpdateBranchOperatingHoursCommand command,
        CancellationToken cancellationToken = default)
    {
        var validationResult = await _validator.ValidateAsync(command, cancellationToken);
        if (!validationResult.IsValid)
        {
            var firstError = validationResult.Errors[0];
            return Result.Failure<UpdateBranchOperatingHoursResponse>(new Error(
                firstError.ErrorCode ?? "Branches.ValidationFailed",
                firstError.ErrorMessage
            ));
        }

        var branch = await _context.Branches
            .FirstOrDefaultAsync(b => b.Id == command.BranchId, cancellationToken);

        if (branch is null)
        {
            return Result.Failure<UpdateBranchOperatingHoursResponse>(UpdateBranchOperatingHoursErrors.BranchNotFound);
        }

        branch.OpeningTime = command.OpeningTime.Trim();
        branch.ClosingTime = command.ClosingTime.Trim();

        if (command.IsActive.HasValue)
        {
            branch.IsActive = command.IsActive.Value;
        }

        if (command.DeliveryRadiusKm.HasValue)
        {
            branch.DeliveryRadiusKm = command.DeliveryRadiusKm.Value > 0 ? command.DeliveryRadiusKm.Value : null;
        }

        if (command.IsCoverageStrict.HasValue)
        {
            branch.IsCoverageStrict = command.IsCoverageStrict.Value;
        }

        if (command.ApplyWorkflowOverrides)
        {
            branch.EnableKitchenWorkflowOverride = command.EnableKitchenWorkflowOverride;
            branch.AllowDirectCounterTakeoutDeliveryOverride = command.AllowDirectCounterTakeoutDeliveryOverride;
            branch.DriverDispatchModeOverride = command.DriverDispatchModeOverride;
            branch.AllowDirectCounterDeliveryDispatchOverride = command.AllowDirectCounterDeliveryDispatchOverride;
            branch.EnableDineInOverride = command.EnableDineInOverride;
        }
        else
        {
            if (command.EnableKitchenWorkflowOverride.HasValue)
            {
                branch.EnableKitchenWorkflowOverride = command.EnableKitchenWorkflowOverride;
            }
            if (command.AllowDirectCounterTakeoutDeliveryOverride.HasValue)
            {
                branch.AllowDirectCounterTakeoutDeliveryOverride = command.AllowDirectCounterTakeoutDeliveryOverride;
            }
            if (command.DriverDispatchModeOverride.HasValue)
            {
                branch.DriverDispatchModeOverride = command.DriverDispatchModeOverride;
            }
            if (command.AllowDirectCounterDeliveryDispatchOverride.HasValue)
            {
                branch.AllowDirectCounterDeliveryDispatchOverride = command.AllowDirectCounterDeliveryDispatchOverride;
            }
            if (command.EnableDineInOverride.HasValue)
            {
                branch.EnableDineInOverride = command.EnableDineInOverride;
            }
        }

        if (command.ApplyDeliveryFeeOverride)
        {
            branch.BaseDeliveryFeeOverride = command.BaseDeliveryFeeOverride.HasValue
                ? Math.Round(command.BaseDeliveryFeeOverride.Value, 2, MidpointRounding.AwayFromZero)
                : null;
        }
        else if (command.BaseDeliveryFeeOverride.HasValue)
        {
            branch.BaseDeliveryFeeOverride = Math.Round(command.BaseDeliveryFeeOverride.Value, 2, MidpointRounding.AwayFromZero);
        }

        if (command.ApplySocialLinksOverride)
        {
            if (command.SocialLinksOverride is null)
            {
                branch.SocialLinksOverrideJson = null;
            }
            else
            {
                var normalizedBranchSocial = command.SocialLinksOverride
                    .Where(s => s is not null && !string.IsNullOrWhiteSpace(s.Platform) && !string.IsNullOrWhiteSpace(s.Url))
                    .Select(s => new Delivery.Core.Domain.ValueObjects.TenantSocialLink
                    {
                        Platform = s.Platform.Trim().ToLowerInvariant(),
                        Url = s.Url.Trim(),
                        Label = string.IsNullOrWhiteSpace(s.Label) ? null : s.Label.Trim(),
                        Handle = string.IsNullOrWhiteSpace(s.Handle) ? null : s.Handle.Trim(),
                        IsActive = s.IsActive
                    })
                    .ToList();
                branch.SocialLinksOverrideJson = System.Text.Json.JsonSerializer.Serialize(
                    normalizedBranchSocial,
                    JsonOptions);
            }
        }

        if (command.ApplyMetaPixelOverride || command.MetaPixelIdOverride is not null)
        {
            branch.MetaPixelIdOverride = string.IsNullOrWhiteSpace(command.MetaPixelIdOverride)
                ? null
                : command.MetaPixelIdOverride.Trim();
        }

        if (command.ApplyWhatsAppPhone || command.WhatsAppPhone is not null)
        {
            branch.WhatsAppPhone = string.IsNullOrWhiteSpace(command.WhatsAppPhone)
                ? null
                : command.WhatsAppPhone.Trim();
        }

        if (command.ApplyLocaleOverrides)
        {
            branch.DefaultLocaleOverride = string.IsNullOrWhiteSpace(command.DefaultLocaleOverride)
                ? null
                : LocaleHelper.Normalize(command.DefaultLocaleOverride);

            if (command.SupportedLocalesOverride is null || command.SupportedLocalesOverride.Count == 0)
            {
                branch.SupportedLocalesOverrideJson = null;
            }
            else
            {
                var normalizedLocales = command.SupportedLocalesOverride
                    .Where(LocaleHelper.IsSupported)
                    .Select(code => LocaleHelper.Normalize(code))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();

                if (normalizedLocales.Count == 0)
                {
                    branch.SupportedLocalesOverrideJson = null;
                }
                else
                {
                    if (!string.IsNullOrWhiteSpace(branch.DefaultLocaleOverride) &&
                        !normalizedLocales.Contains(branch.DefaultLocaleOverride, StringComparer.OrdinalIgnoreCase))
                    {
                        normalizedLocales.Insert(0, branch.DefaultLocaleOverride);
                    }
                    branch.SupportedLocalesOverrideJson = System.Text.Json.JsonSerializer.Serialize(
                        normalizedLocales,
                        JsonOptions);
                }
            }
        }

        if (command.ApplyPwaInstallPromptOverride)
        {
            branch.EnablePwaInstallPromptOverride = command.EnablePwaInstallPromptOverride;
        }
        else if (command.EnablePwaInstallPromptOverride.HasValue)
        {
            branch.EnablePwaInstallPromptOverride = command.EnablePwaInstallPromptOverride;
        }

        await _context.SaveChangesAsync(cancellationToken);

        var tenantWorkflow = branch.TenantId != Guid.Empty
            ? await _context.TenantSettings
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(ts => ts.TenantId == branch.TenantId)
                .Select(ts => new
                {
                    ts.EnableKitchenWorkflow,
                    ts.AllowDirectCounterTakeoutDelivery,
                    ts.BaseDeliveryFee,
                    ts.DriverDispatchMode,
                    ts.AllowDirectCounterDeliveryDispatch,
                    ts.MetaPixelId,
                    ts.EnableDineIn,
                    ts.DefaultLocale,
                    ts.SupportedLocalesJson,
                    ts.EnablePwaInstallPrompt
                })
                .FirstOrDefaultAsync(cancellationToken)
            : null;

        var useKitchenWorkflow = KitchenWorkflowPolicy.ResolveKitchenWorkflow(
            tenantWorkflow?.EnableKitchenWorkflow ?? true,
            branch.EnableKitchenWorkflowOverride
        );
        var allowDirectTakeout = KitchenWorkflowPolicy.ResolveDirectCounterTakeoutDelivery(
            tenantWorkflow?.AllowDirectCounterTakeoutDelivery ?? true,
            branch.AllowDirectCounterTakeoutDeliveryOverride
        );
        var effectiveDispatchMode = KitchenWorkflowPolicy.ResolveDriverDispatchMode(
            tenantWorkflow?.DriverDispatchMode ?? DriverDispatchMode.DriverSelfClaim,
            branch.DriverDispatchModeOverride
        );
        var allowDirectDelivery = KitchenWorkflowPolicy.ResolveDirectCounterDeliveryDispatch(
            tenantWorkflow?.AllowDirectCounterDeliveryDispatch ?? true,
            branch.AllowDirectCounterDeliveryDispatchOverride
        );
        var effectiveDineIn = KitchenWorkflowPolicy.ResolveDineIn(
            tenantWorkflow?.EnableDineIn ?? false,
            branch.EnableDineInOverride
        );
        var effectiveDeliveryFee = branch.BaseDeliveryFeeOverride ?? tenantWorkflow?.BaseDeliveryFee ?? 1.50m;

        var branchSocialLinks = branch.SocialLinksOverrideJson is not null
            ? System.Text.Json.JsonSerializer.Deserialize<List<Delivery.Core.Domain.ValueObjects.TenantSocialLink>>(
                branch.SocialLinksOverrideJson,
                JsonOptions)
            : null;

        var effectiveDefaultLocale = BranchLocalePolicy.ResolveDefaultLocale(
            tenantWorkflow?.DefaultLocale,
            branch.DefaultLocaleOverride);
        var branchSupportedLocalesOverride = branch.SupportedLocalesOverrideJson is not null
            ? LocaleHelper.ParseSupportedLocales(branch.SupportedLocalesOverrideJson, effectiveDefaultLocale)
            : null;
        var effectiveSupportedLocales = BranchLocalePolicy.ResolveSupportedLocales(
            tenantWorkflow?.SupportedLocalesJson,
            tenantWorkflow?.DefaultLocale,
            branch.SupportedLocalesOverrideJson,
            branch.DefaultLocaleOverride);

        var effectivePwaInstallPrompt = StorefrontFeaturePolicy.ResolvePwaInstallPrompt(
            tenantWorkflow?.EnablePwaInstallPrompt ?? true,
            branch.EnablePwaInstallPromptOverride);

        return Result.Success(new UpdateBranchOperatingHoursResponse(
            branch.Id,
            branch.Name,
            branch.OpeningTime,
            branch.ClosingTime,
            branch.IsActive,
            branch.DeliveryRadiusKm,
            branch.IsCoverageStrict,
            branch.EnableKitchenWorkflowOverride,
            useKitchenWorkflow,
            branch.AllowDirectCounterTakeoutDeliveryOverride,
            allowDirectTakeout,
            branch.BaseDeliveryFeeOverride,
            effectiveDeliveryFee,
            branch.DriverDispatchModeOverride,
            effectiveDispatchMode,
            branch.AllowDirectCounterDeliveryDispatchOverride,
            allowDirectDelivery,
            branchSocialLinks,
            branch.MetaPixelIdOverride,
            !string.IsNullOrWhiteSpace(branch.MetaPixelIdOverride)
                ? branch.MetaPixelIdOverride
                : tenantWorkflow?.MetaPixelId,
            branch.EnableDineInOverride,
            effectiveDineIn,
            branch.WhatsAppPhone,
            branch.DefaultLocaleOverride,
            effectiveDefaultLocale,
            branchSupportedLocalesOverride,
            effectiveSupportedLocales,
            branch.EnablePwaInstallPromptOverride,
            effectivePwaInstallPrompt
        ));
    }
}
