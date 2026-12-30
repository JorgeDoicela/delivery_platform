"use client";

import React from "react";

import type { TriStateMode } from "./BranchWorkflowOverridesSection";

export type BranchLocaleModeOption = "inherit" | "es" | "en" | "bilingual";

export interface BranchLocaleOverrideState {
  mode: BranchLocaleModeOption;
  defaultLocale: "es" | "en";
}

export function deriveBranchLocaleState(
  defaultLocaleOverride?: string | null,
  supportedLocalesOverride?: string[] | null
): BranchLocaleOverrideState {
  const hasSupported =
    Array.isArray(supportedLocalesOverride) && supportedLocalesOverride.length > 0;
  const hasDefault = Boolean(defaultLocaleOverride?.trim());

  if (!hasSupported && !hasDefault) {
    return { mode: "inherit", defaultLocale: "es" };
  }

  const normalizedDefault: "es" | "en" =
    defaultLocaleOverride?.trim().toLowerCase() === "en" ? "en" : "es";

  if (hasSupported) {
    const set = new Set(supportedLocalesOverride!.map((l) => l.trim().toLowerCase()));
    if (set.has("es") && set.has("en")) {
      return { mode: "bilingual", defaultLocale: normalizedDefault };
    }
    if (set.has("en")) {
      return { mode: "en", defaultLocale: "en" };
    }
    return { mode: "es", defaultLocale: "es" };
  }

  return { mode: "bilingual", defaultLocale: normalizedDefault };
}

export function toBranchLocaleOverridePayload(state: BranchLocaleOverrideState): {
  defaultLocaleOverride: string | null;
  supportedLocalesOverride: string[] | null;
  applyLocaleOverrides: boolean;
} {
  if (state.mode === "inherit") {
    return {
      defaultLocaleOverride: null,
      supportedLocalesOverride: null,
      applyLocaleOverrides: true,
    };
  }
  if (state.mode === "es") {
    return {
      defaultLocaleOverride: "es",
      supportedLocalesOverride: ["es"],
      applyLocaleOverrides: true,
    };
  }
  if (state.mode === "en") {
    return {
      defaultLocaleOverride: "en",
      supportedLocalesOverride: ["en"],
      applyLocaleOverrides: true,
    };
  }
  return {
    defaultLocaleOverride: state.defaultLocale,
    supportedLocalesOverride: state.defaultLocale === "en" ? ["en", "es"] : ["es", "en"],
    applyLocaleOverrides: true,
  };
}

interface BranchLocaleOverridesSectionProps {
  localeState: BranchLocaleOverrideState;
  onLocaleStateChange: (next: BranchLocaleOverrideState) => void;
  whatsAppPhone: string;
  onWhatsAppPhoneChange: (next: string) => void;
  pwaInstallPromptMode: TriStateMode;
  onPwaInstallPromptModeChange: (next: TriStateMode) => void;
}

export function BranchLocaleOverridesSection({
  localeState,
  onLocaleStateChange,
  whatsAppPhone,
  onWhatsAppPhoneChange,
  pwaInstallPromptMode,
  onPwaInstallPromptModeChange,
}: BranchLocaleOverridesSectionProps) {
  const inputClass =
    "w-full min-h-[44px] px-3.5 py-2.5 bg-surface-canvas border border-surface-border rounded-xl text-sm sm:text-base font-semibold text-text-strong focus:outline-none focus:ring-2 focus:ring-brand-primary";

  return (
    <div className="pt-2 border-t border-surface-border space-y-3">
      <div>
        <span className="text-sm font-bold text-text-strong block font-sans uppercase tracking-wider">
          Idiomas y WhatsApp de esta Sucursal
        </span>
        <span className="text-sm text-text-muted block">
          Define si esta sede hereda los idiomas de la marca o utiliza una configuración propia.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            Idiomas Habilitados
          </label>
          <select
            value={localeState.mode}
            onChange={(e) =>
              onLocaleStateChange({
                ...localeState,
                mode: e.target.value as BranchLocaleModeOption,
              })
            }
            className={inputClass}
          >
            <option value="inherit">Heredar de la marca</option>
            <option value="es">Solo Español (ES)</option>
            <option value="en">Solo Inglés (EN)</option>
            <option value="bilingual">Bilingüe (ES + EN)</option>
          </select>
        </div>

        {localeState.mode === "bilingual" ? (
          <div>
            <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
              Idioma Principal
            </label>
            <select
              value={localeState.defaultLocale}
              onChange={(e) =>
                onLocaleStateChange({
                  ...localeState,
                  defaultLocale: e.target.value === "en" ? "en" : "es",
                })
              }
              className={inputClass}
            >
              <option value="es">Español (ES)</option>
              <option value="en">Inglés (EN)</option>
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
              WhatsApp de Sucursal
            </label>
            <input
              type="text"
              value={whatsAppPhone}
              onChange={(e) => onWhatsAppPhoneChange(e.target.value)}
              placeholder="Opcional (ej. +593981772784)"
              className={`${inputClass} font-mono`}
            />
          </div>
        )}

        {localeState.mode === "bilingual" && (
          <div className="sm:col-span-2">
            <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
              WhatsApp de Sucursal (Opcional)
            </label>
            <input
              type="text"
              value={whatsAppPhone}
              onChange={(e) => onWhatsAppPhoneChange(e.target.value)}
              placeholder="Si queda vacío usa el teléfono general del local o marca"
              className={`${inputClass} font-mono`}
            />
          </div>
        )}

        <div className="sm:col-span-2">
          <label className="block text-sm font-bold text-text-muted mb-1.5 uppercase tracking-wider">
            Botón Flotante de Descarga App (PWA)
          </label>
          <select
            value={pwaInstallPromptMode}
            onChange={(e) =>
              onPwaInstallPromptModeChange(e.target.value as TriStateMode)
            }
            className={inputClass}
          >
            <option value="inherit">Heredar de la marca</option>
            <option value="enabled">Mostrar en esta sucursal</option>
            <option value="disabled">Ocultar en esta sucursal</option>
          </select>
        </div>
      </div>
    </div>
  );
}
