using System.Globalization;
using System.Text.Json;

namespace Delivery.Core.Common;

/// <summary>
/// Utilidades puras y deterministas para normalizacion y validacion de codigos de idioma soportados.
/// </summary>
public static class LocaleHelper
{
    public const string DefaultLocale = "es";

    public static readonly IReadOnlyList<string> SupportedLocales = ["es", "en"];

    public static readonly string DefaultSupportedLocalesJson = "[\"es\",\"en\"]";

    public static bool IsSupported(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        var normalized = ExtractLanguageCode(value);
        return SupportedLocales.Contains(normalized, StringComparer.OrdinalIgnoreCase);
    }

    public static string Normalize(string? value, string fallback = DefaultLocale)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return fallback;
        }

        var code = ExtractLanguageCode(value);
        return SupportedLocales.Contains(code, StringComparer.OrdinalIgnoreCase)
            ? code
            : fallback;
    }

    public static string ResolveCurrentRequestLocale(string? fallback = null)
    {
        var uiCulture = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        if (IsSupported(uiCulture))
        {
            return uiCulture.ToLowerInvariant();
        }

        return Normalize(fallback, DefaultLocale);
    }

    public static List<string> ParseSupportedLocales(string? json, string defaultLocale = DefaultLocale)
    {
        var normalizedDefault = Normalize(defaultLocale, DefaultLocale);
        if (string.IsNullOrWhiteSpace(json))
        {
            return [.. SupportedLocales];
        }

        try
        {
            var raw = JsonSerializer.Deserialize<List<string>>(json);
            if (raw is null || raw.Count == 0)
            {
                return [normalizedDefault];
            }

            var result = raw
                .Where(IsSupported)
                .Select(ExtractLanguageCode)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (result.Count == 0)
            {
                return [normalizedDefault];
            }

            if (!result.Contains(normalizedDefault, StringComparer.OrdinalIgnoreCase))
            {
                result.Insert(0, normalizedDefault);
            }

            return result;
        }
        catch
        {
            return [.. SupportedLocales];
        }
    }

    private static string ExtractLanguageCode(string value)
    {
        var trimmed = value.Trim().ToLowerInvariant();
        var separatorIndex = trimmed.IndexOfAny(['-', '_']);
        return separatorIndex > 0 ? trimmed[..separatorIndex] : trimmed;
    }
}
