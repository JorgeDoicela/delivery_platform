import { defineRouting } from "next-intl/routing";

export const SUPPORTED_LOCALES = ["es", "en"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "es";
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

export const LOCALE_LABELS: Record<AppLocale, { short: string; native: string }> = {
  es: { short: "ES", native: "Español" },
  en: { short: "EN", native: "English" },
};

export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  localeCookie: {
    name: LOCALE_COOKIE_NAME,
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  },
});

export function isSupportedLocale(value: string | null | undefined): value is AppLocale {
  if (!value) return false;
  return (SUPPORTED_LOCALES as readonly string[]).includes(value.toLowerCase());
}

export function normalizeLocale(value: string | null | undefined): AppLocale {
  if (!value) return DEFAULT_LOCALE;
  const base = value.toLowerCase().trim().split(/[-_]/)[0];
  return isSupportedLocale(base) ? base : DEFAULT_LOCALE;
}

/**
 * Extrae el prefijo de idioma de una ruta si existe (ej. "/en/la-granjita/menu" -> locale: "en", pathnameWithoutLocale: "/la-granjita/menu").
 */
export function stripLocalePrefix(pathname: string): {
  locale: AppLocale | null;
  pathnameWithoutLocale: string;
} {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const segments = normalized.split("/").filter(Boolean);
  const first = segments[0]?.toLowerCase();

  if (first && isSupportedLocale(first)) {
    const rest = segments.slice(1).join("/");
    return {
      locale: first,
      pathnameWithoutLocale: rest ? `/${rest}` : "/",
    };
  }

  return {
    locale: null,
    pathnameWithoutLocale: normalized,
  };
}

/**
 * Aplica el prefijo de idioma siguiendo la politica "as-needed" (es sin prefijo, en con /en).
 * Preserva hashes y query strings.
 */
export function withLocalePrefix(href: string, locale: AppLocale): string {
  if (!href || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return href;
  }

  const hashIndex = href.indexOf("#");
  const withoutHash = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  const hash = hashIndex >= 0 ? href.slice(hashIndex) : "";

  const queryIndex = withoutHash.indexOf("?");
  const rawPath = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : "";

  const { pathnameWithoutLocale } = stripLocalePrefix(rawPath || "/");

  if (locale === DEFAULT_LOCALE) {
    return `${pathnameWithoutLocale}${query}${hash}`;
  }

  const prefixedPath =
    pathnameWithoutLocale === "/"
      ? `/${locale}`
      : `/${locale}${pathnameWithoutLocale}`;

  return `${prefixedPath}${query}${hash}`;
}
