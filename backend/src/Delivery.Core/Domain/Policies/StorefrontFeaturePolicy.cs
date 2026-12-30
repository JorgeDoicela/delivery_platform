namespace Delivery.Core.Domain.Policies;

/// <summary>
/// Reglas de dominio para capacidades de experiencia de vitrina pública
/// con herencia desde la marca (TenantSetting) y override opcional por sucursal (Branch).
/// </summary>
public static class StorefrontFeaturePolicy
{
    public static bool ResolvePwaInstallPrompt(bool tenantDefault, bool? branchOverride)
        => branchOverride ?? tenantDefault;
}
