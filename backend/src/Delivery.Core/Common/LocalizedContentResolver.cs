using System.Text.Json;

namespace Delivery.Core.Common;

/// <summary>
/// Motor puro y sin estado para almacenar, serializar y resolver traducciones dinamicas
/// almacenadas en columnas JSONB con estructura { "en": { "name": "...", "description": "..." } }.
/// </summary>
public static class LocalizedContentResolver
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        WriteIndented = false
    };

    public static Dictionary<string, Dictionary<string, string>> Parse(string? translationsJson)
    {
        if (string.IsNullOrWhiteSpace(translationsJson))
        {
            return new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
        }

        try
        {
            var raw = JsonSerializer.Deserialize<Dictionary<string, Dictionary<string, string>>>(
                translationsJson,
                JsonOptions);

            if (raw is null || raw.Count == 0)
            {
                return new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
            }

            var normalized = new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
            foreach (var (rawLocale, rawFields) in raw)
            {
                if (!LocaleHelper.IsSupported(rawLocale) || rawFields is null)
                {
                    continue;
                }

                var locale = LocaleHelper.Normalize(rawLocale);
                var fieldMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                foreach (var (field, value) in rawFields)
                {
                    if (!string.IsNullOrWhiteSpace(field) && !string.IsNullOrWhiteSpace(value))
                    {
                        fieldMap[field.Trim()] = value.Trim();
                    }
                }

                if (fieldMap.Count > 0)
                {
                    normalized[locale] = fieldMap;
                }
            }

            return normalized;
        }
        catch
        {
            return new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
        }
    }

    public static string? Serialize(Dictionary<string, Dictionary<string, string>>? translations)
    {
        if (translations is null || translations.Count == 0)
        {
            return null;
        }

        var cleaned = new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
        foreach (var (rawLocale, rawFields) in translations)
        {
            if (!LocaleHelper.IsSupported(rawLocale) || rawFields is null)
            {
                continue;
            }

            var locale = LocaleHelper.Normalize(rawLocale);
            var fields = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            foreach (var (field, value) in rawFields)
            {
                if (!string.IsNullOrWhiteSpace(field) && !string.IsNullOrWhiteSpace(value))
                {
                    fields[field.Trim()] = value.Trim();
                }
            }

            if (fields.Count > 0)
            {
                cleaned[locale] = fields;
            }
        }

        return cleaned.Count == 0 ? null : JsonSerializer.Serialize(cleaned, JsonOptions);
    }

    public static string Resolve(
        string? translationsJson,
        string fieldName,
        string fallbackValue,
        string? requestedLocale = null,
        string defaultLocale = LocaleHelper.DefaultLocale)
    {
        var locale = LocaleHelper.Normalize(
            requestedLocale ?? LocaleHelper.ResolveCurrentRequestLocale(defaultLocale),
            defaultLocale);

        if (string.Equals(locale, LocaleHelper.Normalize(defaultLocale), StringComparison.OrdinalIgnoreCase))
        {
            return fallbackValue;
        }

        var map = Parse(translationsJson);
        if (map.TryGetValue(locale, out var fields) &&
            fields.TryGetValue(fieldName, out var translated) &&
            !string.IsNullOrWhiteSpace(translated))
        {
            return translated;
        }

        return fallbackValue;
    }

    public static string? ResolveNullable(
        string? translationsJson,
        string fieldName,
        string? fallbackValue,
        string? requestedLocale = null,
        string defaultLocale = LocaleHelper.DefaultLocale)
    {
        var locale = LocaleHelper.Normalize(
            requestedLocale ?? LocaleHelper.ResolveCurrentRequestLocale(defaultLocale),
            defaultLocale);

        if (string.Equals(locale, LocaleHelper.Normalize(defaultLocale), StringComparison.OrdinalIgnoreCase))
        {
            return fallbackValue;
        }

        var map = Parse(translationsJson);
        if (map.TryGetValue(locale, out var fields) &&
            fields.TryGetValue(fieldName, out var translated) &&
            !string.IsNullOrWhiteSpace(translated))
        {
            return translated;
        }

        return fallbackValue;
    }
}
