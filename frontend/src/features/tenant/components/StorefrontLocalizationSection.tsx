"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { TranslationFieldsPanel } from "@/shared/components/TranslationFieldsPanel";
import type { UpdateTenantStorefrontCommand } from "@/shared/types/api";

interface StorefrontLocalizationSectionProps {
  formState: UpdateTenantStorefrontCommand;
  onFieldChange: <K extends keyof UpdateTenantStorefrontCommand>(
    key: K,
    value: UpdateTenantStorefrontCommand[K]
  ) => void;
}

export function StorefrontLocalizationSection({
  formState,
  onFieldChange,
}: StorefrontLocalizationSectionProps) {
  const t = useTranslations("admin.localization");
  const currentList = formState.supportedLocales ?? ["es", "en"];
  const defaultLocale = formState.defaultLocale ?? "es";

  const handleDefaultLocaleChange = (nextDefault: "es" | "en") => {
    onFieldChange("defaultLocale", nextDefault);
    if (!currentList.includes(nextDefault)) {
      onFieldChange("supportedLocales", [nextDefault, ...currentList]);
    }
  };

  const handleToggleLocale = (code: "es" | "en", checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...currentList, code]))
      : currentList.filter((l) => l !== code);
    onFieldChange("supportedLocales", next.length > 0 ? next : [defaultLocale]);
  };

  return (
    <div className="sm:col-span-2 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-2">
          <label
            htmlFor="tenant-default-locale"
            className="text-xs font-bold uppercase tracking-wider text-text-muted"
          >
            Idioma Principal:
          </label>
          <select
            id="tenant-default-locale"
            value={defaultLocale}
            onChange={(e) =>
              handleDefaultLocaleChange(e.target.value === "en" ? "en" : "es")
            }
            className="min-h-[36px] px-2.5 py-1 rounded-xl bg-surface-canvas border border-surface-border text-xs font-bold text-text-strong focus:outline-none focus:border-brand-primary cursor-pointer"
          >
            <option value="es">{t("spanishLabel")}</option>
            <option value="en">{t("englishLabel")}</option>
          </select>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
            {t("supportedLocalesLabel")}:
          </span>
          {(["es", "en"] as const).map((code) => {
            const checked = currentList.includes(code);
            const isDefault = defaultLocale === code;
            return (
              <label
                key={code}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-text-strong cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={isDefault}
                  onChange={(e) => handleToggleLocale(code, e.target.checked)}
                  className="rounded border-surface-border text-brand-primary focus:ring-brand-primary"
                />
                <span>{code === "es" ? t("spanishLabel") : t("englishLabel")}</span>
              </label>
            );
          })}
        </div>
      </div>

      <TranslationFieldsPanel
        context="restaurant storefront branding"
        translations={formState.translations}
        onChange={(nextTranslations) => onFieldChange("translations", nextTranslations)}
        fields={[
          {
            key: "tagline",
            label: "Tagline en Inglés (EN)",
            sourceValue: formState.tagline,
            placeholder: "e.g. Charcoal Grill & Delivery",
          },
          {
            key: "heroSubtitle",
            label: "Subtítulo de Vitrina en Inglés (EN)",
            sourceValue: formState.heroSubtitle,
            placeholder: "e.g. Family combos, individual plates, and fresh sides",
          },
          {
            key: "description",
            label: "Descripción Institucional en Inglés (EN)",
            sourceValue: formState.description,
            placeholder: "e.g. Direct online ordering and fast local delivery...",
            multiline: true,
            rows: 2,
          },
        ]}
      />
    </div>
  );
}
