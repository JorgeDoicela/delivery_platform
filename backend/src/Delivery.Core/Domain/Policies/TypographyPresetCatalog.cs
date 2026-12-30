namespace Delivery.Core.Domain.Policies;

/// <summary>
/// Catálogo oficial y fuente única de verdad de presets tipográficos curados
/// disponibles para personalización multi-tenant del storefront.
/// </summary>
public static class TypographyPresetCatalog
{
    public const string AsaderoImpacto = "asadero-impacto";
    public const string ModernoLimpio = "moderno-limpio";
    public const string GourmetEditorial = "gourmet-editorial";
    public const string UrbanoGeometrico = "urbano-geometrico";
    public const string ArtesanalCalido = "artesanal-calido";

    public const string DefaultPreset = AsaderoImpacto;

    private static readonly HashSet<string> SupportedSet = new(StringComparer.OrdinalIgnoreCase)
    {
        AsaderoImpacto,
        ModernoLimpio,
        GourmetEditorial,
        UrbanoGeometrico,
        ArtesanalCalido
    };

    public static IReadOnlyCollection<string> SupportedPresets => SupportedSet;

    public static bool IsSupported(string? preset)
    {
        return !string.IsNullOrWhiteSpace(preset) && SupportedSet.Contains(preset.Trim());
    }

    public static string Normalize(string? preset)
    {
        if (string.IsNullOrWhiteSpace(preset))
        {
            return DefaultPreset;
        }

        var candidate = preset.Trim().ToLowerInvariant();
        return SupportedSet.Contains(candidate) ? candidate : DefaultPreset;
    }
}
