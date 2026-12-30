import { describe, expect, it } from "vitest";
import { resolveEffectiveLocales } from "./localeResolution";

describe("resolveEffectiveLocales", () => {
  it("falls back to bilingual default when no tenant or branch config exists", () => {
    const res = resolveEffectiveLocales(null, null);
    expect(res.defaultLocale).toBe("es");
    expect(res.supportedLocales).toEqual(["es", "en"]);
    expect(res.isMultilingual).toBe(true);
  });

  it("uses tenant locales when branch has no override", () => {
    const res = resolveEffectiveLocales(
      { defaultLocale: "es", supportedLocales: ["es"] },
      { defaultLocaleOverride: null, supportedLocalesOverride: null }
    );
    expect(res.defaultLocale).toBe("es");
    expect(res.supportedLocales).toEqual(["es"]);
    expect(res.isMultilingual).toBe(false);
  });

  it("prioritizes branch effectiveSupportedLocales and defaultLocale over tenant", () => {
    const res = resolveEffectiveLocales(
      { defaultLocale: "es", supportedLocales: ["es"] },
      {
        defaultLocaleOverride: "en",
        effectiveDefaultLocale: "en",
        supportedLocalesOverride: ["en", "es"],
        effectiveSupportedLocales: ["en", "es"],
      }
    );
    expect(res.defaultLocale).toBe("en");
    expect(res.supportedLocales).toEqual(["en", "es"]);
    expect(res.isMultilingual).toBe(true);
  });

  it("always guarantees effective defaultLocale is present in supportedLocales", () => {
    const res = resolveEffectiveLocales(
      { defaultLocale: "es", supportedLocales: ["es"] },
      {
        defaultLocaleOverride: "en",
        supportedLocalesOverride: ["es"],
      }
    );
    expect(res.defaultLocale).toBe("en");
    expect(res.supportedLocales).toEqual(["en", "es"]);
    expect(res.isMultilingual).toBe(true);
  });
});
