export type TypographyPresetId =
  | "asadero-impacto"
  | "moderno-limpio"
  | "gourmet-editorial"
  | "urbano-geometrico"
  | "artesanal-calido";

export interface TypographyPresetDefinition {
  id: TypographyPresetId;
  name: string;
  tagline: string;
  idealFor: string;
  displayFontName: string;
  bodyFontName: string;
  displayFontFamily: string;
  sansFontFamily: string;
  monoFontFamily: string;
}

export const DEFAULT_TYPOGRAPHY_PRESET: TypographyPresetId = "asadero-impacto";

const SYSTEM_SANS_FALLBACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const TYPOGRAPHY_PRESETS: readonly TypographyPresetDefinition[] = [
  {
    id: "asadero-impacto",
    name: "Asadero & Impacto",
    tagline: "Condensada potente + lectura limpia",
    idealFor: "Asaderos, pollerías, parrillas, fast-food y promociones",
    displayFontName: "Barlow Condensed",
    bodyFontName: "Inter",
    displayFontFamily: "var(--font-barlow-condensed), sans-serif",
    sansFontFamily: `var(--font-inter), ${SYSTEM_SANS_FALLBACK}`,
    monoFontFamily: `var(--font-inter), ${SYSTEM_SANS_FALLBACK}`,
  },
  {
    id: "moderno-limpio",
    name: "Moderno & Limpio",
    tagline: "Geométrica contemporánea y versátil",
    idealFor: "Cafeterías de especialidad, bowls, poke, panaderías y fast-casual",
    displayFontName: "Plus Jakarta Sans",
    bodyFontName: "Inter",
    displayFontFamily: `var(--font-plus-jakarta-sans), ${SYSTEM_SANS_FALLBACK}`,
    sansFontFamily: `var(--font-inter), ${SYSTEM_SANS_FALLBACK}`,
    monoFontFamily: `var(--font-inter), ${SYSTEM_SANS_FALLBACK}`,
  },
  {
    id: "gourmet-editorial",
    name: "Gourmet Editorial",
    tagline: "Serifa expresiva de autor + sans refinada",
    idealFor: "Steakhouses, cocina de autor, bistrós, wine bars y carta premium",
    displayFontName: "Fraunces",
    bodyFontName: "Plus Jakarta Sans",
    displayFontFamily: "var(--font-fraunces), Georgia, serif",
    sansFontFamily: `var(--font-plus-jakarta-sans), ${SYSTEM_SANS_FALLBACK}`,
    monoFontFamily: `var(--font-inter), ${SYSTEM_SANS_FALLBACK}`,
  },
  {
    id: "urbano-geometrico",
    name: "Urbano Geométrico",
    tagline: "Titulares firmes de calle + cuerpo ligero",
    idealFor: "Hamburgueserías, pizzerías urbanas, alitas y street food",
    displayFontName: "Oswald",
    bodyFontName: "DM Sans",
    displayFontFamily: "var(--font-oswald), sans-serif",
    sansFontFamily: `var(--font-dm-sans), ${SYSTEM_SANS_FALLBACK}`,
    monoFontFamily: `var(--font-dm-sans), ${SYSTEM_SANS_FALLBACK}`,
  },
  {
    id: "artesanal-calido",
    name: "Artesanal & Cálido",
    tagline: "Grotesca con carácter + lectura suave",
    idealFor: "Pizzerías artesanales, heladerías, brunch y pastelería",
    displayFontName: "Bricolage Grotesque",
    bodyFontName: "DM Sans",
    displayFontFamily: `var(--font-bricolage-grotesque), ${SYSTEM_SANS_FALLBACK}`,
    sansFontFamily: `var(--font-dm-sans), ${SYSTEM_SANS_FALLBACK}`,
    monoFontFamily: `var(--font-dm-sans), ${SYSTEM_SANS_FALLBACK}`,
  },
] as const;

const PRESET_MAP: ReadonlyMap<string, TypographyPresetDefinition> = new Map(
  TYPOGRAPHY_PRESETS.map((preset) => [preset.id, preset])
);

export function isSupportedTypographyPreset(
  value: string | null | undefined
): value is TypographyPresetId {
  if (!value) return false;
  return PRESET_MAP.has(value.trim().toLowerCase());
}

export function normalizeTypographyPreset(
  value: string | null | undefined
): TypographyPresetId {
  if (!value) return DEFAULT_TYPOGRAPHY_PRESET;
  const candidate = value.trim().toLowerCase();
  return PRESET_MAP.has(candidate)
    ? (candidate as TypographyPresetId)
    : DEFAULT_TYPOGRAPHY_PRESET;
}

export function getTypographyPreset(
  value: string | null | undefined
): TypographyPresetDefinition {
  const id = normalizeTypographyPreset(value);
  return PRESET_MAP.get(id) ?? TYPOGRAPHY_PRESETS[0];
}

export function applyTypographyPresetToRoot(
  root: HTMLElement,
  value: string | null | undefined
): TypographyPresetDefinition {
  const preset = getTypographyPreset(value);
  root.style.setProperty("--tenant-font-display", preset.displayFontFamily);
  root.style.setProperty("--tenant-font-sans", preset.sansFontFamily);
  root.style.setProperty("--tenant-font-mono", preset.monoFontFamily);
  root.dataset.typographyPreset = preset.id;
  return preset;
}
