import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isSupportedLocale,
  normalizeLocale,
  type AppLocale,
} from "@/i18n/routing";
import type {
  TenantBranchSummaryDto,
  TenantStorefrontConfigDto,
} from "@/shared/types/tenant-api";

export interface EffectiveLocaleConfig {
  defaultLocale: AppLocale;
  supportedLocales: AppLocale[];
  isMultilingual: boolean;
}

function sanitizeLocales(
  raw: readonly string[] | null | undefined,
  defaultLocale: AppLocale
): AppLocale[] {
  if (!raw || raw.length === 0) {
    return [...SUPPORTED_LOCALES];
  }

  const normalized = Array.from(
    new Set(
      raw
        .map((code) => code.trim().toLowerCase())
        .filter((code): code is AppLocale => isSupportedLocale(code))
    )
  );

  if (normalized.length === 0) {
    return [defaultLocale];
  }

  if (!normalized.includes(defaultLocale)) {
    normalized.unshift(defaultLocale);
  }

  return normalized;
}

/**
 * Resuelve el idioma principal y la lista de idiomas habilitados
 * combinando el override de la sucursal activa con la configuración de marca (Tenant).
 */
export function resolveEffectiveLocales(
  tenant?: Pick<TenantStorefrontConfigDto, "defaultLocale" | "supportedLocales"> | null,
  activeBranch?: Pick<
    TenantBranchSummaryDto,
    | "defaultLocaleOverride"
    | "effectiveDefaultLocale"
    | "supportedLocalesOverride"
    | "effectiveSupportedLocales"
  > | null
): EffectiveLocaleConfig {
  const rawDefault =
    activeBranch?.effectiveDefaultLocale ||
    activeBranch?.defaultLocaleOverride ||
    tenant?.defaultLocale ||
    DEFAULT_LOCALE;
  const defaultLocale = normalizeLocale(rawDefault);

  const rawSupported =
    (activeBranch?.effectiveSupportedLocales && activeBranch.effectiveSupportedLocales.length > 0
      ? activeBranch.effectiveSupportedLocales
      : null) ??
    (activeBranch?.supportedLocalesOverride && activeBranch.supportedLocalesOverride.length > 0
      ? activeBranch.supportedLocalesOverride
      : null) ??
    (tenant?.supportedLocales && tenant.supportedLocales.length > 0
      ? tenant.supportedLocales
      : null);

  const supportedLocales = sanitizeLocales(rawSupported, defaultLocale);

  return {
    defaultLocale,
    supportedLocales,
    isMultilingual: supportedLocales.length > 1,
  };
}
