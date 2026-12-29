import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  stripLocalePrefix,
  type AppLocale,
} from "@/i18n/routing";

let currentLocaleMemory: AppLocale | null = null;

export function setApiClientLocale(locale: AppLocale | string | null | undefined): void {
  if (!locale) {
    currentLocaleMemory = DEFAULT_LOCALE;
    return;
  }
  currentLocaleMemory = normalizeLocale(locale);
}

export function getApiClientLocale(): AppLocale {
  if (currentLocaleMemory) {
    return currentLocaleMemory;
  }
  if (typeof window !== "undefined") {
    try {
      const { locale: urlLocale } = stripLocalePrefix(window.location.pathname || "/");
      if (urlLocale) {
        currentLocaleMemory = urlLocale;
        return urlLocale;
      }

      const cookieMatch = document.cookie
        .split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${LOCALE_COOKIE_NAME}=`));
      if (cookieMatch) {
        const parsed = normalizeLocale(decodeURIComponent(cookieMatch.split("=")[1] ?? ""));
        currentLocaleMemory = parsed;
        return parsed;
      }

      const docLang = document.documentElement?.lang;
      if (docLang) {
        const parsed = normalizeLocale(docLang);
        currentLocaleMemory = parsed;
        return parsed;
      }
    } catch {
      // Usar fallback seguro
    }
  }
  return DEFAULT_LOCALE;
}
