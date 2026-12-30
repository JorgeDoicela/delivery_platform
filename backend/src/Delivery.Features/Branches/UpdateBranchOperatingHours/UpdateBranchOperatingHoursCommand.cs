using Delivery.Core.Domain.Enums;
using Delivery.Core.Domain.ValueObjects;

namespace Delivery.Features.Branches.UpdateBranchOperatingHours;

public sealed record UpdateBranchOperatingHoursCommand(
    int BranchId,
    string OpeningTime,
    string ClosingTime,
    bool? IsActive = null,
    double? DeliveryRadiusKm = null,
    bool? IsCoverageStrict = null,
    bool? EnableKitchenWorkflowOverride = null,
    bool? AllowDirectCounterTakeoutDeliveryOverride = null,
    bool ApplyWorkflowOverrides = false,
    decimal? BaseDeliveryFeeOverride = null,
    bool ApplyDeliveryFeeOverride = false,
    DriverDispatchMode? DriverDispatchModeOverride = null,
    bool? AllowDirectCounterDeliveryDispatchOverride = null,
    List<TenantSocialLink>? SocialLinksOverride = null,
    bool ApplySocialLinksOverride = false,
    string? MetaPixelIdOverride = null,
    bool ApplyMetaPixelOverride = false,
    bool? EnableDineInOverride = null,
    string? WhatsAppPhone = null,
    bool ApplyWhatsAppPhone = false,
    string? DefaultLocaleOverride = null,
    List<string>? SupportedLocalesOverride = null,
    bool ApplyLocaleOverrides = false,
    bool? EnablePwaInstallPromptOverride = null,
    bool ApplyPwaInstallPromptOverride = false
);

public sealed record UpdateBranchOperatingHoursResponse(
    int BranchId,
    string Name,
    string OpeningTime,
    string ClosingTime,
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
    List<TenantSocialLink>? SocialLinks = null,
    string? MetaPixelIdOverride = null,
    string? EffectiveMetaPixelId = null,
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
