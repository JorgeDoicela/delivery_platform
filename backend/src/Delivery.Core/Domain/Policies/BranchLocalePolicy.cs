using Delivery.Core.Common;

namespace Delivery.Core.Domain.Policies;

/// <summary>
/// Reglas de dominio para resolver el idioma principal y los idiomas soportados
/// con herencia desde la marca (TenantSetting) y override opcional por sucursal (Branch).
/// </summary>
public static class BranchLocalePolicy
{
    public static string ResolveDefaultLocale(string? tenantDefaultLocale, string? branchDefaultLocaleOverride)
    {
        if (!string.IsNullOrWhiteSpace(branchDefaultLocaleOverride) &&
            LocaleHelper.IsSupported(branchDefaultLocaleOverride))
        {
            return LocaleHelper.Normalize(branchDefaultLocaleOverride);
        }

        return LocaleHelper.Normalize(tenantDefaultLocale);
    }

    public static List<string> ResolveSupportedLocales(
        string? tenantSupportedLocalesJson,
        string? tenantDefaultLocale,
        string? branchSupportedLocalesOverrideJson,
        string? branchDefaultLocaleOverride)
    {
        var effectiveDefault = ResolveDefaultLocale(tenantDefaultLocale, branchDefaultLocaleOverride);

        if (!string.IsNullOrWhiteSpace(branchSupportedLocalesOverrideJson))
        {
            return LocaleHelper.ParseSupportedLocales(branchSupportedLocalesOverrideJson, effectiveDefault);
        }

        return LocaleHelper.ParseSupportedLocales(tenantSupportedLocalesJson, effectiveDefault);
    }
}
