import { describe, expect, it } from "vitest";
import { enMessages, esMessages } from "../messages";
import { stripLocalePrefix, withLocalePrefix } from "../routing";
import { resolveTenantRouting } from "@/shared/lib/tenant-routing";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe("i18n dictionary parity", () => {
  it("keeps identical keys between Spanish and English dictionaries", () => {
    const esKeys = flattenKeys(esMessages as unknown as Record<string, unknown>);
    const enKeys = flattenKeys(enMessages as unknown as Record<string, unknown>);

    expect(enKeys).toEqual(esKeys);
    expect(esKeys.length).toBeGreaterThan(0);
  });
});

describe("i18n routing helpers", () => {
  it("strips supported locale prefixes cleanly", () => {
    expect(stripLocalePrefix("/en/la-granjita/menu")).toEqual({
      locale: "en",
      pathnameWithoutLocale: "/la-granjita/menu",
    });
    expect(stripLocalePrefix("/en")).toEqual({
      locale: "en",
      pathnameWithoutLocale: "/",
    });
    expect(stripLocalePrefix("/la-granjita/menu")).toEqual({
      locale: null,
      pathnameWithoutLocale: "/la-granjita/menu",
    });
  });

  it("applies as-needed locale prefix preserving queries and hashes", () => {
    expect(withLocalePrefix("/la-granjita?branch=2", "es")).toBe("/la-granjita?branch=2");
    expect(withLocalePrefix("/la-granjita?branch=2", "en")).toBe("/en/la-granjita?branch=2");
    expect(withLocalePrefix("/en/la-granjita", "es")).toBe("/la-granjita");
    expect(withLocalePrefix("/#restaurantes", "en")).toBe("/en#restaurantes");
    expect(withLocalePrefix("/", "en")).toBe("/en");
  });

  it("resolves multi-tenant routing correctly under /en/[slug] and custom domains", () => {
    const platformEn = resolveTenantRouting({
      pathname: "/en/la-granjita/menu",
      hostname: "mesafy.doicela.dev",
    });
    expect(platformEn.locale).toBe("en");
    expect(platformEn.activeTenantSlug).toBe("la-granjita");
    expect(platformEn.isPlatformRoot).toBe(false);
    expect(platformEn.getCheckoutHref()).toBe("/en/la-granjita/checkout");
    expect(platformEn.getPedidosHref("abc")).toBe("/en/la-granjita/pedidos/abc");

    const platformRootEn = resolveTenantRouting({
      pathname: "/en",
      hostname: "mesafy.doicela.dev",
    });
    expect(platformRootEn.locale).toBe("en");
    expect(platformRootEn.isPlatformRoot).toBe(true);
    expect(platformRootEn.getHomeHref()).toBe("/en");

    const customDomainEn = resolveTenantRouting({
      pathname: "/en/checkout",
      hostname: "pedidos.lagranjita.com",
    });
    expect(customDomainEn.isCustomDomain).toBe(true);
    expect(customDomainEn.locale).toBe("en");
    expect(customDomainEn.getHomeHref()).toBe("/en");
    expect(customDomainEn.getPedidosHref()).toBe("/en/pedidos");
  });
});
