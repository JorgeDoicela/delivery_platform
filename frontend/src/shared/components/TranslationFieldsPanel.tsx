"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Globe, Sparkles, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { apiClient } from "@/shared/lib/api-client";

export interface TranslatableFieldConfig {
  key: string;
  label: string;
  sourceValue: string;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}

interface TranslationFieldsPanelProps {
  targetLocale?: "en";
  title?: string;
  subtitle?: string;
  context?: string;
  fields: TranslatableFieldConfig[];
  translations: Record<string, Record<string, string>> | null | undefined;
  onChange: (nextTranslations: Record<string, Record<string, string>>) => void;
}

export function TranslationFieldsPanel({
  targetLocale = "en",
  title,
  subtitle,
  context = "restaurant storefront and menu catalog",
  fields,
  translations,
  onChange,
}: TranslationFieldsPanelProps) {
  const t = useTranslations("admin.translationsPanel");
  const resolvedTitle = title ?? t("title");
  const resolvedSubtitle = subtitle ?? t("description");
  const [isTranslating, setIsTranslating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const localeValues = translations?.[targetLocale] ?? {};

  const handleFieldChange = (fieldKey: string, value: string) => {
    const nextLocaleMap = {
      ...localeValues,
      [fieldKey]: value,
    };
    onChange({
      ...(translations ?? {}),
      [targetLocale]: nextLocaleMap,
    });
  };

  const handleAiTranslate = async () => {
    setAiError(null);
    setAiNotice(null);

    const payloadFields: Record<string, string> = {};
    for (const f of fields) {
      if (f.sourceValue.trim()) {
        payloadFields[f.key] = f.sourceValue.trim();
      }
    }

    if (Object.keys(payloadFields).length === 0) {
      setAiError(t("aiEmptySource"));
      return;
    }

    setIsTranslating(true);
    try {
      const response = await apiClient.translateContent({
        targetLocale,
        fields: payloadFields,
        context,
      });

      onChange({
        ...(translations ?? {}),
        [targetLocale]: {
          ...localeValues,
          ...response.translatedFields,
        },
      });

      setAiNotice(t("aiSuccess", { provider: response.provider }));
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : t("aiError"));
    } finally {
      setIsTranslating(false);
    }
  };

  const inputClass =
    "w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-surface-card border border-surface-border text-sm sm:text-base text-text-strong focus:outline-none focus:border-brand-primary transition-colors placeholder:text-text-muted";

  return (
    <div className="pt-3 border-t border-surface-border space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-brand-primary font-bold uppercase tracking-wider text-sm">
            <Globe className="w-4 h-4 shrink-0" />
            <span>{resolvedTitle}</span>
          </div>
          <p className="text-xs text-text-muted mt-0.5">{resolvedSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleAiTranslate}
          disabled={isTranslating}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-surface-canvas hover:bg-surface-card-hover border border-surface-border text-xs font-bold uppercase tracking-wider text-text-strong transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isTranslating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-primary" />
              <span>{t("aiTranslating")}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
              <span>{t("aiButton")}</span>
            </>
          )}
        </button>
      </div>

      {aiError && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-status-danger-bg border border-status-danger-border text-xs text-status-danger">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{aiError}</span>
        </div>
      )}

      {aiNotice && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{aiNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 p-3.5 rounded-2xl bg-surface-canvas border border-surface-border/80">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              {field.label}
            </label>
            {field.multiline ? (
              <textarea
                rows={field.rows ?? 2}
                value={localeValues[field.key] ?? ""}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className={inputClass}
              />
            ) : (
              <input
                type="text"
                value={localeValues[field.key] ?? ""}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className={inputClass}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
