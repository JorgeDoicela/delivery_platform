import type { AppLocale } from "@/i18n/routing";

export interface ManifestLocalizedCopy {
  branchPrefix: string;
  restaurantFallback: string;
  fallbackDescription: (slug: string) => string;
  tenantDescription: (name: string) => string;
  screenshotLabel: (appName: string) => string;
  viewMenu: string;
  menuShort: string;
  menuDesc: (name: string) => string;
  myOrders: string;
  ordersShort: string;
  ordersDesc: string;
  platformName: string;
  platformDesc: string;
  platformScreenshotLabel: string;
  exploreRestaurants: string;
  restaurantsShort: string;
  restaurantsDesc: string;
}

export const MANIFEST_COPY: Record<AppLocale, ManifestLocalizedCopy> = {
  es: {
    branchPrefix: "Sucursal",
    restaurantFallback: "Restaurante",
    fallbackDescription: (slug) =>
      `Menú en línea, especialidades recién preparadas y despacho a domicilio en ${slug}.`,
    tenantDescription: (name) =>
      `Menú digital, despacho a domicilio y atención en línea de ${name}.`,
    screenshotLabel: (appName) => `${appName} - Especialidades y Delivery`,
    viewMenu: "Ver Menú",
    menuShort: "Menú",
    menuDesc: (name) => `Menú en línea de ${name}`,
    myOrders: "Mis Pedidos",
    ordersShort: "Pedidos",
    ordersDesc: "Rastrea tus pedidos en curso",
    platformName: "Mesafy | Plataforma Gastronómica",
    platformDesc:
      "Gestión integral para restaurantes: pedidos en línea, cocina y delivery en tiempo real.",
    platformScreenshotLabel: "Mesafy - Directorio y Pedidos en Tiempo Real",
    exploreRestaurants: "Explorar Restaurantes",
    restaurantsShort: "Restaurantes",
    restaurantsDesc: "Directorio de restaurantes afiliados",
  },
  en: {
    branchPrefix: "Location",
    restaurantFallback: "Restaurant",
    fallbackDescription: (slug) =>
      `Online menu, freshly prepared dishes, and local delivery from ${slug}.`,
    tenantDescription: (name) =>
      `Digital menu, local delivery, and direct online ordering from ${name}.`,
    screenshotLabel: (appName) => `${appName} - Specialties & Delivery`,
    viewMenu: "View Menu",
    menuShort: "Menu",
    menuDesc: (name) => `${name} online menu`,
    myOrders: "My Orders",
    ordersShort: "Orders",
    ordersDesc: "Track your active orders",
    platformName: "Mesafy | Restaurant Platform",
    platformDesc:
      "Complete restaurant management: online ordering, kitchen display, and real-time delivery.",
    platformScreenshotLabel: "Mesafy - Directory & Real-Time Ordering",
    exploreRestaurants: "Explore Restaurants",
    restaurantsShort: "Restaurants",
    restaurantsDesc: "Directory of partner restaurants",
  },
};
