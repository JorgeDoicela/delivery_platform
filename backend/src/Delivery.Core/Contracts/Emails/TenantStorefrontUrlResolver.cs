using Delivery.Core.Common;

namespace Delivery.Core.Contracts.Emails;

/// <summary>
/// Resuelve URLs públicas canónicas para enlaces en correos transaccionales,
/// priorizando el dominio personalizado del comercio (<c>TenantSetting.CustomDomain</c>)
/// sobre el dominio raíz de la plataforma con prefijo <c>/{slug}</c>.
/// Soporta prefijo de idioma <c>/en</c> bajo estrategia <c>as-needed</c>.
/// </summary>
public static class TenantStorefrontUrlResolver
{
    public static string ResolvePlatformBaseUrl(string? platformDomainOverride = null)
    {
        var raw = platformDomainOverride
            ?? Environment.GetEnvironmentVariable("NEXT_PUBLIC_PLATFORM_DOMAIN")
            ?? Environment.GetEnvironmentVariable("PLATFORM_DOMAIN")
            ?? "mesafy.doicela.dev";

        return NormalizeBaseUrl(raw);
    }

    public static string ResolveTenantBaseUrl(
        string? tenantSlug,
        string? customDomain,
        string? platformDomainOverride = null,
        string? locale = null)
    {
        var normalizedLocale = LocaleHelper.Normalize(locale);
        var localePrefix = normalizedLocale == LocaleHelper.DefaultLocale ? string.Empty : $"/{normalizedLocale}";

        if (!string.IsNullOrWhiteSpace(customDomain))
        {
            return $"{NormalizeBaseUrl(customDomain)}{localePrefix}";
        }

        var platformBase = ResolvePlatformBaseUrl(platformDomainOverride);
        if (!string.IsNullOrWhiteSpace(tenantSlug))
        {
            return $"{platformBase}{localePrefix}/{tenantSlug.Trim().Trim('/')}";
        }

        return $"{platformBase}{localePrefix}";
    }

    public static string BuildTenantUrl(
        string? tenantSlug,
        string? customDomain,
        string relativePath,
        string? platformDomainOverride = null,
        string? locale = null)
    {
        var baseUrl = ResolveTenantBaseUrl(tenantSlug, customDomain, platformDomainOverride, locale);
        var normalizedPath = string.IsNullOrWhiteSpace(relativePath)
            ? string.Empty
            : relativePath.StartsWith('/') ? relativePath : "/" + relativePath;

        return $"{baseUrl}{normalizedPath}";
    }

    private static string NormalizeBaseUrl(string rawDomain)
    {
        var trimmed = rawDomain.Trim().TrimEnd('/');
        if (trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
            trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            return trimmed;
        }

        return $"https://{trimmed}";
    }
}
