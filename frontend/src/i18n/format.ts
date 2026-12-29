import type { AppLocale } from "./routing";

const INTL_LOCALE_MAP: Record<AppLocale, string> = {
  es: "es-EC",
  en: "en-US",
};

export function toIntlLocale(locale: AppLocale): string {
  return INTL_LOCALE_MAP[locale] ?? "es-EC";
}

export function formatCurrency(
  amount: number,
  locale: AppLocale,
  currencyCode = "USD"
): string {
  try {
    return new Intl.NumberFormat(toIntlLocale(locale), {
      style: "currency",
      currency: currencyCode || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatDateTime(
  value: Date | string | number,
  locale: AppLocale,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
  }).format(date);
}

export function formatShortDate(
  value: Date | string | number,
  locale: AppLocale
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
