import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { toIntlLocale } from "@/i18n/format";
import { getApiClientLocale } from "./locale-context";
import type { AppLocale } from "@/i18n/routing";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, locale?: AppLocale): string {
  const activeLocale = toIntlLocale(locale ?? getApiClientLocale());
  return new Intl.NumberFormat(activeLocale, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(
  date: string | Date | number,
  options?: Intl.DateTimeFormatOptions,
  locale?: AppLocale
): string {
  const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  const activeLocale = toIntlLocale(locale ?? getApiClientLocale());
  return d.toLocaleDateString(activeLocale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...options,
  });
}
