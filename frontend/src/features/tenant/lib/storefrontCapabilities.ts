import { StorefrontMode } from "@/shared/types/tenant-api";

export interface StorefrontCapabilities {
  mode: StorefrontMode;
  canOrderOnline: boolean;
  canUseCart: boolean;
  checkoutViaWhatsApp: boolean;
  isReadOnlyMenu: boolean;
  showCustomerAuth: boolean;
  showOrderTracking: boolean;
}

export interface StorefrontModeMeta {
  mode: StorefrontMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const STOREFRONT_MODE_OPTIONS: readonly StorefrontModeMeta[] = [
  {
    mode: StorefrontMode.FullEcommerce,
    label: "E-Commerce Completo",
    shortLabel: "Full E-Commerce",
    description:
      "Tienda completa con carrito, checkout web, cuentas de clientes, cocina KDS, reparto y rastreo en vivo.",
  },
  {
    mode: StorefrontMode.WhatsAppCatalog,
    label: "Catálogo + Pedido por WhatsApp",
    shortLabel: "Catálogo WhatsApp",
    description:
      "Landing y menú interactivo con bolsa local que envía el pedido estructurado directo al WhatsApp de la sucursal. Sin login ni checkout web.",
  },
  {
    mode: StorefrontMode.LandingOnly,
    label: "Solo Landing + WhatsApp",
    shortLabel: "Solo Landing",
    description:
      "Presencia web de marca, sucursales y carta digital solo lectura con botones directos a WhatsApp. Sin bolsa, sin login de clientes ni pedidos web.",
  },
] as const;

export function normalizeStorefrontMode(
  value?: StorefrontMode | number | string | null
): StorefrontMode {
  if (value === StorefrontMode.WhatsAppCatalog || value === 1 || value === "WhatsAppCatalog") {
    return StorefrontMode.WhatsAppCatalog;
  }
  if (value === StorefrontMode.LandingOnly || value === 2 || value === "LandingOnly") {
    return StorefrontMode.LandingOnly;
  }
  return StorefrontMode.FullEcommerce;
}

export function getStorefrontModeMeta(
  value?: StorefrontMode | number | string | null
): StorefrontModeMeta {
  const mode = normalizeStorefrontMode(value);
  return (
    STOREFRONT_MODE_OPTIONS.find((item) => item.mode === mode) ??
    STOREFRONT_MODE_OPTIONS[0]
  );
}

export function getStorefrontCapabilities(
  value?: StorefrontMode | number | string | null
): StorefrontCapabilities {
  const mode = normalizeStorefrontMode(value);
  const isFull = mode === StorefrontMode.FullEcommerce;
  const isWhatsAppCatalog = mode === StorefrontMode.WhatsAppCatalog;
  const isLandingOnly = mode === StorefrontMode.LandingOnly;

  return {
    mode,
    canOrderOnline: isFull,
    canUseCart: isFull || isWhatsAppCatalog,
    checkoutViaWhatsApp: isWhatsAppCatalog,
    isReadOnlyMenu: isLandingOnly,
    showCustomerAuth: isFull,
    showOrderTracking: isFull,
  };
}
