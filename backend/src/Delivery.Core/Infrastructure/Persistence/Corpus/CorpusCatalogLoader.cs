using System.Globalization;
using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Delivery.Core.Common;
using Delivery.Core.Domain.Enums;
using Delivery.Core.Domain.Policies;

namespace Delivery.Core.Infrastructure.Persistence.Corpus;

/// <summary>
/// Cargador resiliente de corpus gastronómicos.
/// Busca archivos en disco (entornos de desarrollo y servidores) con fallback automático
/// a recursos embebidos en el ensamblado (entornos contenerizados y pruebas unitarias aisladas).
/// </summary>
public static class CorpusCatalogLoader
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        Converters = { new JsonStringEnumConverter() }
    };

    /// <summary>
    /// Resuelve el modo comercial inicial de vitrina declarado en el corpus del comercio.
    /// Si el corpus no existe o no especifica el campo, retorna el valor fallback.
    /// </summary>
    public static StorefrontMode ResolveStorefrontMode(
        string tenantSlug,
        StorefrontMode fallback = StorefrontMode.FullEcommerce)
    {
        var corpus = Load(tenantSlug);
        if (corpus?.StorefrontMode is { } mode && Enum.IsDefined(mode))
        {
            return mode;
        }
        return fallback;
    }

    /// <summary>
    /// Resuelve si el botón flotante de instalación PWA inicia habilitado según el corpus del comercio.
    /// </summary>
    public static bool ResolveInitialPwaInstallPrompt(string tenantSlug, bool fallback = true)
    {
        var corpus = Load(tenantSlug);
        return corpus?.EnablePwaInstallPrompt ?? fallback;
    }

    /// <summary>
    /// Resuelve el preset tipográfico inicial declarado en el corpus del comercio.
    /// Si el corpus no existe, no define el campo o el valor no es válido, retorna el fallback normalizado.
    /// </summary>
    public static string ResolveTypographyPreset(
        string tenantSlug,
        string fallback = TypographyPresetCatalog.DefaultPreset)
    {
        var corpus = Load(tenantSlug);
        if (!string.IsNullOrWhiteSpace(corpus?.TypographyPreset) &&
            TypographyPresetCatalog.IsSupported(corpus.TypographyPreset))
        {
            return TypographyPresetCatalog.Normalize(corpus.TypographyPreset);
        }

        return TypographyPresetCatalog.Normalize(fallback);
    }

    /// <summary>
    /// Resuelve el idioma principal e idiomas soportados iniciales declarados en el corpus del comercio.
    /// </summary>
    public static (string DefaultLocale, string SupportedLocalesJson) ResolveInitialLocaleSettings(
        string tenantSlug,
        string fallbackDefaultLocale = LocaleHelper.DefaultLocale)
    {
        var corpus = Load(tenantSlug);
        var defaultLocale = LocaleHelper.Normalize(corpus?.DefaultLocale, fallbackDefaultLocale);

        if (corpus?.SupportedLocales is null || corpus.SupportedLocales.Count == 0)
        {
            return (defaultLocale, LocaleHelper.DefaultSupportedLocalesJson);
        }

        var normalized = corpus.SupportedLocales
            .Where(LocaleHelper.IsSupported)
            .Select(code => LocaleHelper.Normalize(code))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (normalized.Count == 0)
        {
            normalized.Add(defaultLocale);
        }
        else if (!normalized.Contains(defaultLocale, StringComparer.OrdinalIgnoreCase))
        {
            normalized.Insert(0, defaultLocale);
        }

        return (defaultLocale, JsonSerializer.Serialize(normalized));
    }

    /// <summary>
    /// Resuelve overrides iniciales por nombre de sucursal (WhatsApp dedicado, idiomas e instalación PWA) desde el corpus del comercio.
    /// Solo aplica al crear una sucursal nueva; nunca sobrescribe cambios posteriores de /admin/sucursales.
    /// </summary>
    public static (string? WhatsAppPhone, string? DefaultLocaleOverride, string? SupportedLocalesOverrideJson, bool? EnablePwaInstallPromptOverride)
        ResolveInitialBranchOverrides(string tenantSlug, string branchName)
    {
        return ResolveBranchOverrides(Load(tenantSlug), branchName);
    }

    public static (string? WhatsAppPhone, string? DefaultLocaleOverride, string? SupportedLocalesOverrideJson, bool? EnablePwaInstallPromptOverride)
        ResolveBranchOverrides(TenantCatalogCorpus? corpus, string branchName)
    {
        if (corpus?.BranchOverrides is null ||
            corpus.BranchOverrides.Count == 0 ||
            string.IsNullOrWhiteSpace(branchName))
        {
            return (null, null, null, null);
        }

        var normalizedTarget = NormalizeBranchKey(branchName);
        var match = corpus.BranchOverrides.FirstOrDefault(o =>
            !string.IsNullOrWhiteSpace(o.BranchName) &&
            NormalizeBranchKey(o.BranchName) == normalizedTarget);

        if (match is null)
        {
            return (null, null, null, null);
        }

        string? whatsAppPhone = null;
        if (!string.IsNullOrWhiteSpace(match.WhatsAppPhone))
        {
            var trimmedPhone = match.WhatsAppPhone.Trim();
            whatsAppPhone = trimmedPhone.Length > 30 ? trimmedPhone[..30] : trimmedPhone;
        }

        string? defaultLocaleOverride =
            !string.IsNullOrWhiteSpace(match.DefaultLocale) && LocaleHelper.IsSupported(match.DefaultLocale)
                ? LocaleHelper.Normalize(match.DefaultLocale)
                : null;

        string? supportedLocalesJson = null;
        if (match.SupportedLocales is { Count: > 0 })
        {
            var normalizedLocales = match.SupportedLocales
                .Where(LocaleHelper.IsSupported)
                .Select(code => LocaleHelper.Normalize(code))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (normalizedLocales.Count > 0)
            {
                if (!string.IsNullOrWhiteSpace(defaultLocaleOverride) &&
                    !normalizedLocales.Contains(defaultLocaleOverride, StringComparer.OrdinalIgnoreCase))
                {
                    normalizedLocales.Insert(0, defaultLocaleOverride);
                }

                supportedLocalesJson = JsonSerializer.Serialize(normalizedLocales);
            }
        }

        return (whatsAppPhone, defaultLocaleOverride, supportedLocalesJson, match.EnablePwaInstallPrompt);
    }

    private static string NormalizeBranchKey(string value)
    {
        var decomposed = value.Trim().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var ch in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                sb.Append(char.ToLowerInvariant(ch));
            }
        }

        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    public static TenantCatalogCorpus? Load(string tenantSlug)
    {
        if (string.IsNullOrWhiteSpace(tenantSlug)) return null;

        var normalizedSlug = tenantSlug.Trim().ToLowerInvariant();
        var fileName = $"catalog.{normalizedSlug}.json";

        // 1. Búsqueda en rutas relativas al directorio base de ejecución
        var searchPaths = new List<string>
        {
            Path.Combine(AppContext.BaseDirectory, "Corpus", fileName),
            Path.Combine(AppContext.BaseDirectory, "Infrastructure", "Persistence", "Corpus", fileName),
            Path.Combine(Directory.GetCurrentDirectory(), "Corpus", fileName),
            Path.Combine(Directory.GetCurrentDirectory(), "Infrastructure", "Persistence", "Corpus", fileName)
        };

        // 2. Búsqueda hacia arriba en el árbol de directorios (desarrollo local / tests)
        var currentDir = new DirectoryInfo(Directory.GetCurrentDirectory());
        for (int i = 0; i < 5 && currentDir != null; i++)
        {
            var candidate = Path.Combine(
                currentDir.FullName,
                "backend", "src", "Delivery.Core", "Infrastructure", "Persistence", "Corpus", fileName
            );
            searchPaths.Add(candidate);

            var directCandidate = Path.Combine(
                currentDir.FullName,
                "Infrastructure", "Persistence", "Corpus", fileName
            );
            searchPaths.Add(directCandidate);

            currentDir = currentDir.Parent;
        }

        foreach (var path in searchPaths.Distinct())
        {
            if (File.Exists(path))
            {
                try
                {
                    var json = File.ReadAllText(path);
                    var parsed = JsonSerializer.Deserialize<TenantCatalogCorpus>(json, JsonOptions);
                    if (parsed != null) return parsed;
                }
                catch
                {
                    // Continúa con la siguiente estrategia si el archivo local está temporalmente bloqueado
                }
            }
        }

        // 3. Fallback a recurso embebido en el ensamblado
        var assembly = typeof(CorpusCatalogLoader).Assembly;
        var resourceName = $"Delivery.Core.Infrastructure.Persistence.Corpus.{fileName}";

        using var stream = assembly.GetManifestResourceStream(resourceName);
        if (stream != null)
        {
            using var reader = new StreamReader(stream);
            var embeddedJson = reader.ReadToEnd();
            return JsonSerializer.Deserialize<TenantCatalogCorpus>(embeddedJson, JsonOptions);
        }

        return null;
    }
}

