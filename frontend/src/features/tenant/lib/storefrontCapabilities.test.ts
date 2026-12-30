import { describe, expect, it } from "vitest";
import { StorefrontMode } from "@/shared/types/tenant-api";
import {
  getStorefrontCapabilities,
  normalizeStorefrontMode,
} from "./storefrontCapabilities";
import {
  buildDirectWhatsAppUrl,
  buildWhatsAppOrderUrl,
  resolveWhatsAppPhone,
} from "./whatsappUrlBuilder";

describe("storefrontCapabilities", () => {
  it("normalizes numeric and string StorefrontMode values safely", () => {
    expect(normalizeStorefrontMode(undefined)).toBe(StorefrontMode.FullEcommerce);
    expect(normalizeStorefrontMode(0)).toBe(StorefrontMode.FullEcommerce);
    expect(normalizeStorefrontMode(1)).toBe(StorefrontMode.WhatsAppCatalog);
    expect(normalizeStorefrontMode("WhatsAppCatalog")).toBe(StorefrontMode.WhatsAppCatalog);
    expect(normalizeStorefrontMode(2)).toBe(StorefrontMode.LandingOnly);
    expect(normalizeStorefrontMode("LandingOnly")).toBe(StorefrontMode.LandingOnly);
  });

  it("derives FullEcommerce capabilities correctly", () => {
    const caps = getStorefrontCapabilities(StorefrontMode.FullEcommerce);
    expect(caps.canOrderOnline).toBe(true);
    expect(caps.canUseCart).toBe(true);
    expect(caps.checkoutViaWhatsApp).toBe(false);
    expect(caps.isReadOnlyMenu).toBe(false);
    expect(caps.showCustomerAuth).toBe(true);
    expect(caps.showOrderTracking).toBe(true);
  });

  it("derives WhatsAppCatalog capabilities correctly", () => {
    const caps = getStorefrontCapabilities(StorefrontMode.WhatsAppCatalog);
    expect(caps.canOrderOnline).toBe(false);
    expect(caps.canUseCart).toBe(true);
    expect(caps.checkoutViaWhatsApp).toBe(true);
    expect(caps.isReadOnlyMenu).toBe(false);
    expect(caps.showCustomerAuth).toBe(false);
    expect(caps.showOrderTracking).toBe(false);
  });

  it("derives LandingOnly capabilities correctly", () => {
    const caps = getStorefrontCapabilities(StorefrontMode.LandingOnly);
    expect(caps.canOrderOnline).toBe(false);
    expect(caps.canUseCart).toBe(false);
    expect(caps.checkoutViaWhatsApp).toBe(false);
    expect(caps.isReadOnlyMenu).toBe(true);
    expect(caps.showCustomerAuth).toBe(false);
    expect(caps.showOrderTracking).toBe(false);
  });
});

describe("whatsappUrlBuilder", () => {
  it("prioritizes branch whatsAppPhone over branch phone and tenant contactPhone", () => {
    expect(
      resolveWhatsAppPhone(
        { whatsAppPhone: "0991112222", phone: "022334455" },
        { contactPhone: "0980000000", branches: [] }
      )
    ).toBe("0991112222");

    expect(
      resolveWhatsAppPhone(
        { whatsAppPhone: null, phone: "0987654321" },
        { contactPhone: "0980000000", branches: [] }
      )
    ).toBe("0987654321");

    expect(
      resolveWhatsAppPhone(null, { contactPhone: "0980000000", branches: [] })
    ).toBe("0980000000");
  });

  it("builds a direct WhatsApp URL with Ecuador country code normalization", () => {
    const url = buildDirectWhatsAppUrl({
      phone: "0987654321",
      tenantName: "La Granjita",
      branchName: "Guamaní",
    });
    expect(url).toContain("https://wa.me/593987654321?text=");
    expect(decodeURIComponent(url ?? "")).toContain("La Granjita (Sucursal Guamaní)");
  });

  it("builds a structured WhatsApp order URL with items, modifiers and total", () => {
    const url = buildWhatsAppOrderUrl({
      phone: "+593 99 123 4567",
      tenantName: "Brasas del Valle",
      branchName: "Cumbayá",
      items: [
        {
          name: "Pollo Entero",
          quantity: 2,
          unitPrice: 14.5,
          modifiers: [{ name: "Salsa Ajo", additionalPrice: 0.5 }],
        },
      ],
      subtotal: 30,
      currencyCode: "USD",
    });

    expect(url).toContain("https://wa.me/593991234567?text=");
    const decoded = decodeURIComponent(url ?? "");
    expect(decoded).toContain("Sucursal: Cumbayá");
    expect(decoded).toContain("- 2x Pollo Entero ($30.00)");
    expect(decoded).toContain("Opciones: Salsa Ajo");
    expect(decoded).toContain("Total estimado: $30.00 USD");
  });
});
