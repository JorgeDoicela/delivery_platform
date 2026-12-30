"use client";

import React, { useEffect } from "react";
import { Check } from "lucide-react";
import {
  TYPOGRAPHY_PRESETS,
  applyTypographyPresetToRoot,
  normalizeTypographyPreset,
  type TypographyPresetId,
} from "../lib/typographyPresets";

interface StorefrontTypographySectionProps {
  value?: string;
  brandName?: string;
  onChange: (preset: TypographyPresetId) => void;
}

export function StorefrontTypographySection({
  value,
  brandName,
  onChange,
}: StorefrontTypographySectionProps) {
  const activePresetId = normalizeTypographyPreset(value);
  const sampleTitle = (brandName?.trim() || "TU RESTAURANTE").toUpperCase();

  useEffect(() => {
    if (typeof document === "undefined") return;
    applyTypographyPresetToRoot(document.documentElement, activePresetId);
  }, [activePresetId]);

  return (
    <div className="bg-surface-card border border-surface-border rounded-3xl p-6 space-y-4 text-sm shadow-xs transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border pb-3">
        <div>
          <h3 className="text-lg font-bold uppercase tracking-wide text-text-strong font-display">
            Sistema Tipográfico de Marca
          </h3>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Elige la pareja tipográfica (titulares + lectura y precios) según el estilo de tu restaurante. El cambio se previsualiza en vivo.
          </p>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Familias tipográficas del storefront"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5"
      >
        {TYPOGRAPHY_PRESETS.map((preset) => {
          const isSelected = preset.id === activePresetId;

          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(preset.id)}
              className={`group relative flex flex-col justify-between text-left rounded-2xl border p-4 transition-all cursor-pointer min-h-[168px] focus-visible:ring-2 focus-visible:ring-brand-primary focus:outline-none ${
                isSelected
                  ? "border-brand-primary bg-surface-card ring-1 ring-brand-primary shadow-sm"
                  : "border-surface-border bg-surface-canvas hover:border-brand-primary/50 hover:bg-surface-card"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-text-strong block truncate">
                      {preset.name}
                    </span>
                    <span className="text-xs text-text-muted block">
                      {preset.displayFontName} + {preset.bodyFontName}
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                      isSelected
                        ? "bg-brand-primary border-brand-primary text-white"
                        : "border-surface-border bg-surface-card"
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                </div>

                {/* Muestra tipográfica real */}
                <div className="rounded-xl border border-surface-border bg-surface-card px-3.5 py-2.5 space-y-1">
                  <p
                    style={{ fontFamily: preset.displayFontFamily }}
                    className="text-lg font-extrabold uppercase tracking-normal leading-tight text-text-strong truncate"
                  >
                    {sampleTitle}
                  </p>
                  <div
                    style={{ fontFamily: preset.sansFontFamily }}
                    className="flex items-center justify-between gap-2 text-xs text-text-muted"
                  >
                    <span className="truncate">Combo especialidad recién hecho</span>
                    <span className="font-bold text-text-strong tabular-nums shrink-0">
                      $14,50
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-text-muted mt-2.5 leading-relaxed">
                {preset.idealFor}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
