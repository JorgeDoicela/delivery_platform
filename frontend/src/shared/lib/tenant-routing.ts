import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import {
  DEFAULT_LOCALE,
  normalizeLocale,
  stripLocalePrefix,
  withLocalePrefix,
  type AppLocale,
} from "@/i18n/routing";
import {
  isPlatformHost,
  getTenantSubdomain,
  RESERVED_TENANT_SLUGS,
  DEFAULT_TENANT_SLUG,
  PLATFORM_BASE_DOMAINS,
} from "./tenant-context";
import { useTenantHost } from "./tenant-host-context";
import { useTenantStore, getFallbackTenantConfigByDomain } from "@/features/tenant/store/useTenantStore";

export { PLATFORM_BASE_DOMAINS };

export interface TenantRoutingResolution {
  hostname: string;
  locale: AppLocale;
  isCustomDomain: boolean;
  subdomain: string | null;
  isPlatformHost: boolean;
  isPlatformRoot: boolean;
  activeTenantSlug: string;
  basePath: string;
  getHomeHref: (branchId?: number | string | null) => string;
  getCatalogHref: (branchId?: number | string | null) => string;
  getLoginHref: (options?: {
    tab?: "login" | "register" | "forgot-password" | "reset-password" | "verify-email";
    redirect?: string;
  }) => string;
  getRegisterHref: (options?: { redirect?: string }) => string;
  getCheckoutHref: () => string;
  getPedidosHref: (orderId?: string) => string;
  getRastreoHref: (orderId?: string) => string;
  getSucursalesHref: (branchId?: number | string | null) => string;
  getKitchenHref: () => string;
  getMostradorHref: () => string;
  getOperationsHref: (useKitchen?: boolean) => string;
  getTablesHref: () => string;
  getCashierHref: () => string;
  getDriverHref: () => string;
  getAdminHref: (section?: "personalizacion" | "inventario" | "sucursales" | "caja" | "tenants" | "inventory" | "branches") => string;
  getSuperAdminHref: () => string;
  getTermsHref: () => string;
  getPrivacyHref: () => string;
  getAccountHref: () => string;
}

export interface ResolveRoutingOptions {
  pathname?: string;
  hostname?: string;
  explicitSlug?: string | null;
  storeSlug?: string | null;
  locale?: AppLocale | string | null;
}

/**
 * Resuelve de forma pura el contexto de navegación multi-tenant y multi-sucursal.
 * Soporta de manera nativa y sin parches:
 * 1. Hosts de plataforma con prefijo /[slug] (ej: localhost:3005/la-granjita)
 * 2. Dominios personalizados propios (ej: pedidos.lagranjita.com, restaurant.ec)
 * 3. Subdominios de plataforma (ej: la-granjita.mesafy.com)
 * 4. Raíz de la plataforma global (ej: localhost:3005/)
 */
export function resolveTenantRouting(
  options: ResolveRoutingOptions = {}
): TenantRoutingResolution {
  const { pathname = "/", explicitSlug, storeSlug } = options;

  let hostname = options.hostname;
  if (!hostname && typeof window !== "undefined") {
    hostname = window.location.hostname;
  }
  const cleanHost = (hostname || "localhost").toLowerCase().split(":")[0];

  const hostIsPlatform = isPlatformHost(cleanHost);
  const isPlatformSub = PLATFORM_BASE_DOMAINS.some((base) =>
    cleanHost.endsWith(`.${base}`)
  );

  const rawSubdomain = getTenantSubdomain(cleanHost);
  // Un subdominio solo pertenece a la plataforma si el host padre es un dominio base de Mesafy
  const subdomain = isPlatformSub ? rawSubdomain : null;
  const isCustomDomain = !hostIsPlatform && !isPlatformSub;

  // Segmento inicial de ruta para identificar tenant ÚNICAMENTE en hosts de plataforma
  // Eliminamos primero el prefijo de idioma (/en, /es) para evitar colisiones
  const { locale: urlLocale, pathnameWithoutLocale } = stripLocalePrefix(pathname);
  const resolvedLocale: AppLocale = options.locale
    ? normalizeLocale(options.locale)
    : urlLocale ?? DEFAULT_LOCALE;

  const segments = pathnameWithoutLocale.split("/").filter(Boolean);
  const firstSegment = segments[0]?.toLowerCase();
  const pathSlug =
    hostIsPlatform &&
    firstSegment &&
    !RESERVED_TENANT_SLUGS.has(firstSegment) &&
    !firstSegment.includes(".")
      ? firstSegment
      : undefined;

  // En dominio personalizado (ej: asaderolagranjita.com), resolver el slug del tenant
  const customDomainSlug = isCustomDomain
    ? getFallbackTenantConfigByDomain(cleanHost).slug
    : undefined;

  // Prioridad de resolución del slug activo:
  // 1. Slug explícito pasado como parámetro
  // 2. Slug detectado en la ruta /[slug]/... (solo en host de plataforma)
  // 3. Subdominio (la-granjita.mesafy.com)
  // 4. Dominio personalizado (asaderolagranjita.com)
  // 5. Slug almacenado en el store Zustand
  // 6. Fallback por defecto
  const resolvedSlug =
    explicitSlug ||
    pathSlug ||
    subdomain ||
    customDomainSlug ||
    storeSlug ||
    DEFAULT_TENANT_SLUG;

  // Si estamos en la raíz del host de plataforma ("/") sin subdominio ni slug en ruta,
  // es la landing global multimarca de la plataforma.
  const isPlatformRoot =
    hostIsPlatform && !subdomain && (pathnameWithoutLocale === "/" || !pathSlug);

  // En dominios propios o subdominios, la vitrina vive en la raíz ("/") sin prefijos.
  // En host de plataforma (localhost, mesafy.com), si estamos dentro de un tenant,
  // el basePath canónico es "/[slug]".
  const basePath =
    isCustomDomain || subdomain || (hostIsPlatform && isPlatformRoot && !pathSlug)
      ? ""
      : `/${resolvedSlug}`;

  const appendBranchQuery = (url: string, branchId?: number | string | null): string => {
    if (branchId === undefined || branchId === null || branchId === "") {
      return url;
    }
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}branch=${encodeURIComponent(String(branchId))}`;
  };

  const localize = (href: string): string => withLocalePrefix(href, resolvedLocale);

  const getHomeHref = (branchId?: number | string | null): string => {
    if (isPlatformRoot && !pathSlug) {
      return localize("/");
    }
    const base = basePath || "/";
    return localize(appendBranchQuery(base, branchId));
  };

  const getCatalogHref = (branchId?: number | string | null): string => {
    if (isPlatformRoot && !pathSlug) {
      return localize("/#restaurantes");
    }
    const base = basePath ? `${basePath}/menu` : "/menu";
    return localize(appendBranchQuery(base, branchId));
  };

  const getLoginHref = (opts?: {
    tab?: "login" | "register" | "forgot-password" | "reset-password" | "verify-email";
    redirect?: string;
  }): string => {
    const url = localize(basePath ? `${basePath}/login` : "/login");
    const params = new URLSearchParams();
    if (opts?.tab && opts.tab !== "login") {
      params.set("tab", opts.tab);
    }
    if (opts?.redirect) {
      params.set("redirect", opts.redirect);
    }
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  };

  const getRegisterHref = (opts?: { redirect?: string }): string => {
    return getLoginHref({ tab: "register", redirect: opts?.redirect });
  };

  const getCheckoutHref = (): string => {
    return localize(basePath ? `${basePath}/checkout` : "/checkout");
  };

  const getPedidosHref = (orderId?: string): string => {
    if (orderId) {
      const cleanId = encodeURIComponent(orderId.trim());
      return localize(basePath ? `${basePath}/pedidos/${cleanId}` : `/pedidos/${cleanId}`);
    }
    return localize(basePath ? `${basePath}/pedidos` : "/pedidos");
  };

  const getRastreoHref = (orderId?: string): string => {
    return getPedidosHref(orderId);
  };

  const getSucursalesHref = (branchId?: number | string | null): string => {
    if (branchId !== undefined && branchId !== null && branchId !== "") {
      const cleanBranch = encodeURIComponent(String(branchId).trim());
      return localize(
        basePath
          ? `${basePath}/sucursal/${cleanBranch}`
          : `/sucursal/${cleanBranch}`
      );
    }
    return localize(basePath ? `${basePath}/sucursales` : "/sucursales");
  };

  const getKitchenHref = (): string => {
    return localize(basePath ? `${basePath}/cocina` : "/cocina");
  };

  const getMostradorHref = (): string => {
    return localize(basePath ? `${basePath}/mostrador` : "/mostrador");
  };

  const getOperationsHref = (useKitchen?: boolean): string => {
    return useKitchen === false ? getMostradorHref() : getKitchenHref();
  };

  const getTablesHref = (): string => {
    return localize(basePath ? `${basePath}/mesas` : "/mesas");
  };

  const getCashierHref = (): string => {
    return localize(basePath ? `${basePath}/admin/caja` : "/admin/caja");
  };

  const getDriverHref = (): string => {
    return localize(basePath ? `${basePath}/repartidor` : "/repartidor");
  };

  const getAdminHref = (
    section: "personalizacion" | "inventario" | "sucursales" | "caja" | "tenants" | "inventory" | "branches" = "personalizacion"
  ): string => {
    return localize(basePath ? `${basePath}/admin/${section}` : `/admin/${section}`);
  };

  const getSuperAdminHref = (): string => {
    return localize("/superadmin");
  };

  const getTermsHref = (): string => {
    return localize(basePath ? `${basePath}/terminos` : "/terminos");
  };

  const getPrivacyHref = (): string => {
    return localize(basePath ? `${basePath}/privacidad` : "/privacidad");
  };

  const getAccountHref = (): string => {
    return localize(basePath ? `${basePath}/cuenta` : "/cuenta");
  };

  return {
    hostname: cleanHost,
    locale: resolvedLocale,
    isCustomDomain,
    subdomain,
    isPlatformHost: hostIsPlatform,
    isPlatformRoot,
    activeTenantSlug: resolvedSlug,
    basePath,
    getHomeHref,
    getCatalogHref,
    getLoginHref,
    getRegisterHref,
    getCheckoutHref,
    getPedidosHref,
    getRastreoHref,
    getSucursalesHref,
    getKitchenHref,
    getMostradorHref,
    getOperationsHref,
    getTablesHref,
    getCashierHref,
    getDriverHref,
    getAdminHref,
    getSuperAdminHref,
    getTermsHref,
    getPrivacyHref,
    getAccountHref,
  };
}

/**
 * Hook de React para acceder a las rutas canónicas del tenant activo con reactividad completa.
 */
export function useTenantRoutes(explicitSlug?: string | null): TenantRoutingResolution {
  const pathname = usePathname() || "/";
  const storeSlug = useTenantStore((s) => s.tenantSlug);
  const hostname = useTenantHost();
  const locale = normalizeLocale(useLocale());

  return resolveTenantRouting({
    pathname,
    hostname,
    explicitSlug,
    storeSlug,
    locale,
  });
}
