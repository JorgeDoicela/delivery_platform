using Delivery.Core.Domain.Enums;

namespace Delivery.Core.Infrastructure.Persistence.Corpus;

/// <summary>
/// Representa el corpus estructurado y no sensible del catálogo gastronómico de una marca.
/// Permite el auto-aprovisionamiento e inicialización declarativa e idempotente de la base de datos.
/// </summary>
public sealed class TenantCatalogCorpus
{
    public string TenantSlug { get; set; } = string.Empty;

    /// <summary>
    /// Modo comercial inicial de la vitrina pública para entornos nuevos o siembra inicial.
    /// No sobrescribe cambios posteriores realizados por SuperAdmin en bases de datos existentes.
    /// </summary>
    public StorefrontMode? StorefrontMode { get; set; }

    /// <summary>
    /// Preset tipográfico inicial del storefront (ej. "asadero-impacto", "moderno-limpio", "gourmet-editorial").
    /// Solo aplica en siembra inicial; no sobrescribe personalizaciones posteriores en /admin/personalizacion.
    /// </summary>
    public string? TypographyPreset { get; set; }

    /// <summary>
    /// Idioma principal inicial del comercio (ej. "es" o "en") para siembra inicial.
    /// </summary>
    public string? DefaultLocale { get; set; }

    /// <summary>
    /// Idiomas habilitados inicialmente para la marca (ej. ["es"] o ["es","en"]).
    /// </summary>
    public List<string>? SupportedLocales { get; set; }

    /// <summary>
    /// Habilita o deshabilita el botón flotante de instalación PWA en siembra inicial (default: true).
    /// </summary>
    public bool? EnablePwaInstallPrompt { get; set; }

    /// <summary>
    /// Overrides iniciales opcionales por sucursal (idiomas, WhatsApp dedicado e instalación PWA) en siembra inicial.
    /// </summary>
    public List<CorpusBranchOverride> BranchOverrides { get; set; } = new();

    public List<CorpusCategory> Categories { get; set; } = new();
    public List<CorpusModifierGroup> ModifierGroups { get; set; } = new();
    public List<CorpusProduct> Products { get; set; } = new();
}

public sealed class CorpusBranchOverride
{
    public string BranchName { get; set; } = string.Empty;
    public string? WhatsAppPhone { get; set; }
    public string? DefaultLocale { get; set; }
    public List<string>? SupportedLocales { get; set; }
    public bool? EnablePwaInstallPrompt { get; set; }
}

public sealed class CorpusCategory
{
    public string Name { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class CorpusModifierGroup
{
    public string Name { get; set; } = string.Empty;
    public int MinSelectable { get; set; }
    public int MaxSelectable { get; set; }
    public bool IsRequired { get; set; }
    public List<CorpusModifierOption> Options { get; set; } = new();
}

public sealed class CorpusModifierOption
{
    public string Name { get; set; } = string.Empty;
    public decimal AdditionalPrice { get; set; }
    public bool IsAvailable { get; set; } = true;
}

public sealed class CorpusProduct
{
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public decimal BasePrice { get; set; }
    public decimal TaxRate { get; set; } = 0.00m;
    public string ImageUrl { get; set; } = string.Empty;
    public bool IsKitchen { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public List<string> ModifierGroups { get; set; } = new();
    public List<CorpusProductRecipe> Recipes { get; set; } = new();
}

public sealed class CorpusProductRecipe
{
    public string InventorySku { get; set; } = string.Empty;
    public decimal QuantityUsed { get; set; }
}

