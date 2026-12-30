import { describe, expect, it } from "vitest";
import {
  DEFAULT_TYPOGRAPHY_PRESET,
  TYPOGRAPHY_PRESETS,
  applyTypographyPresetToRoot,
  getTypographyPreset,
  isSupportedTypographyPreset,
  normalizeTypographyPreset,
} from "./typographyPresets";

describe("typographyPresets", () => {
  it("expone exactamente 5 presets tipográficos gastronómicos válidos", () => {
    expect(TYPOGRAPHY_PRESETS).toHaveLength(5);
    expect(TYPOGRAPHY_PRESETS.map((p) => p.id)).toEqual([
      "asadero-impacto",
      "moderno-limpio",
      "gourmet-editorial",
      "urbano-geometrico",
      "artesanal-calido",
    ]);
  });

  it("valida y normaliza presets soportados y recurre al default ante valores inválidos", () => {
    expect(isSupportedTypographyPreset("gourmet-editorial")).toBe(true);
    expect(isSupportedTypographyPreset("  MODERNO-LIMPIO  ")).toBe(true);
    expect(isSupportedTypographyPreset("comic-sans")).toBe(false);
    expect(isSupportedTypographyPreset(null)).toBe(false);

    expect(normalizeTypographyPreset("  URBANO-GEOMETRICO ")).toBe("urbano-geometrico");
    expect(normalizeTypographyPreset("inexistente")).toBe(DEFAULT_TYPOGRAPHY_PRESET);
    expect(normalizeTypographyPreset(undefined)).toBe(DEFAULT_TYPOGRAPHY_PRESET);
  });

  it("inyecta correctamente las variables CSS dinámicas en el elemento raíz", () => {
    const root = document.createElement("html");
    const applied = applyTypographyPresetToRoot(root, "gourmet-editorial");

    expect(applied.id).toBe("gourmet-editorial");
    expect(root.dataset.typographyPreset).toBe("gourmet-editorial");
    expect(root.style.getPropertyValue("--tenant-font-display")).toContain("--font-fraunces");
    expect(root.style.getPropertyValue("--tenant-font-sans")).toContain("--font-plus-jakarta-sans");
    expect(root.style.getPropertyValue("--tenant-font-mono")).toContain("--font-inter");
  });

  it("restaura el preset por defecto si se solicita un identificador no reconocido", () => {
    const root = document.createElement("html");
    const applied = applyTypographyPresetToRoot(root, "desconocido");

    expect(applied).toEqual(getTypographyPreset(DEFAULT_TYPOGRAPHY_PRESET));
    expect(root.dataset.typographyPreset).toBe(DEFAULT_TYPOGRAPHY_PRESET);
    expect(root.style.getPropertyValue("--tenant-font-display")).toContain("--font-barlow-condensed");
  });
});
