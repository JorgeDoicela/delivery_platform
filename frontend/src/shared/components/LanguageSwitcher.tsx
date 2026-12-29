"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  isSupportedLocale,
  normalizeLocale,
  type AppLocale,
} from "@/i18n/routing";
import { setApiClientLocale } from "@/shared/lib/tenant-context";

export interface LanguageSwitcherProps {
  /**
   * Lista de idiomas habilitados para el contexto actual (ej. tenant.supportedLocales).
   * Si tiene 1 o menos idiomas validos, el selector no se renderiza.
   */
  supportedLocales?: readonly string[];
  /**
   * "compact": boton pill discreto para cabeceras.
   * "segmented": selector segmentado con etiquetas completas para drawers o perfil.
   */
  variant?: "compact" | "segmented";
  className?: string;
}

export function LanguageSwitcher({
  supportedLocales = SUPPORTED_LOCALES,
  variant = "compact",
  className = "",
}: LanguageSwitcherProps) {
  const t = useTranslations("common.language");
  const currentLocale = normalizeLocale(useLocale());
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const availableLocales: AppLocale[] = Array.from(
    new Set(
      supportedLocales
        .map((code) => code.trim().toLowerCase())
        .filter((code): code is AppLocale => isSupportedLocale(code))
    )
  );

  if (availableLocales.length <= 1) {
    return null;
  }

  const handleLocaleChange = (nextLocale: AppLocale) => {
    if (nextLocale === currentLocale || isPending) {
      return;
    }

    setApiClientLocale(nextLocale);

    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const targetHref = `${pathname}${search}${hash}`;

    startTransition(() => {
      router.replace(targetHref, { locale: nextLocale });
    });
  };

  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label={t("label")}
        className={`inline-flex items-center rounded-full border border-border-subtle bg-surface-muted p-1 ${className}`}
      >
        {availableLocales.map((locale) => {
          const isActive = locale === currentLocale;
          const label = LOCALE_LABELS[locale];
          return (
            <button
              key={locale}
              type="button"
              disabled={isPending}
              onClick={() => handleLocaleChange(locale)}
              aria-pressed={isActive}
              aria-label={t("switchTo", { language: label.native })}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-surface-card text-text-strong shadow-xs"
                  : "text-text-muted hover:text-text-strong"
              }`}
            >
              {label.native}
            </button>
          );
        })}
      </div>
    );
  }

  const nextLocale =
    availableLocales[(availableLocales.indexOf(currentLocale) + 1) % availableLocales.length] ??
    availableLocales[0];
  const nextLabel = LOCALE_LABELS[nextLocale];

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => handleLocaleChange(nextLocale)}
      aria-label={t("switchTo", { language: nextLabel.native })}
      title={t("switchTo", { language: nextLabel.native })}
      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border-subtle bg-surface-card px-3 text-xs font-semibold text-text-strong transition-colors hover:bg-surface-muted disabled:opacity-60 ${className}`}
    >
      <Globe className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
      <span>{LOCALE_LABELS[currentLocale].short}</span>
    </button>
  );
}
