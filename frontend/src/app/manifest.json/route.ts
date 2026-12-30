import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/shared/lib/api-client";
import {
  isPlatformHost,
  getTenantSubdomain,
  RESERVED_TENANT_SLUGS,
} from "@/shared/lib/tenant-context";
import { FALLBACK_TENANT_CONFIGS } from "@/features/tenant/store/useTenantStore";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  stripLocalePrefix,
  withLocalePrefix,
  type AppLocale,
} from "@/i18n/routing";
import type { TenantStorefrontConfigDto } from "@/shared/types/api";
import { getStorefrontCapabilities } from "@/features/tenant/lib/storefrontCapabilities";
import { MANIFEST_COPY } from "./manifest-copy";

function resolveImageMimeType(src: string, fallback = "image/png"): string {
  const cleanPath = src.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (cleanPath.endsWith(".webp")) return "image/webp";
  if (cleanPath.endsWith(".png")) return "image/png";
  if (cleanPath.endsWith(".jpg") || cleanPath.endsWith(".jpeg")) return "image/jpeg";
  if (cleanPath.endsWith(".svg")) return "image/svg+xml";
  return fallback;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  let slug = url.searchParams.get("slug")?.trim() || null;
  let branchParam = url.searchParams.get("branch")?.trim() || null;
  const queryLocale = url.searchParams.get("locale")?.trim() || null;
  let refererLocale: AppLocale | null = null;

  // Fallback 1: Si no viene en searchParams, analizar la cabecera Referer (eliminando prefijo [locale])
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refUrl = new URL(referer);
      const { locale: parsedRefLocale, pathnameWithoutLocale } = stripLocalePrefix(refUrl.pathname);
      refererLocale = parsedRefLocale;

      if (!branchParam && refUrl.searchParams.has("branch")) {
        branchParam = refUrl.searchParams.get("branch")?.trim() || null;
      }
      if (!slug && refUrl.searchParams.has("slug")) {
        slug = refUrl.searchParams.get("slug")?.trim() || null;
      }

      if (!slug) {
        const segments = pathnameWithoutLocale.split("/").filter(Boolean);
        if (segments.length > 0 && !RESERVED_TENANT_SLUGS.has(segments[0].toLowerCase())) {
          slug = segments[0];
        }
        if (!branchParam) {
          const sucursalIdx = segments.findIndex((s) => s === "sucursal" || s === "sucursales");
          if (sucursalIdx !== -1 && segments[sucursalIdx + 1]) {
            branchParam = segments[sucursalIdx + 1];
          }
        }
      }
    } catch {
      // Ignorar errores de referer invalido
    }
  }

  const cookieLocale = request.cookies?.get?.(LOCALE_COOKIE_NAME)?.value ?? null;
  const acceptLang = request.headers.get("accept-language")?.split(",")[0] ?? null;
  const locale: AppLocale = queryLocale
    ? normalizeLocale(queryLocale)
    : refererLocale
    ? refererLocale
    : cookieLocale
    ? normalizeLocale(cookieLocale)
    : acceptLang
    ? normalizeLocale(acceptLang)
    : DEFAULT_LOCALE;
  const copy = MANIFEST_COPY[locale];

  // Fallback 2: Inspeccionar el host para subdominios multi-tenant o dominios propios
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host") ||
    "";
  const isStrictCustomDomain = Boolean(host && !isPlatformHost(host) && !getTenantSubdomain(host));

  if (!slug && host) {
    const subdomain = getTenantSubdomain(host);
    if (subdomain && !RESERVED_TENANT_SLUGS.has(subdomain.toLowerCase())) {
      slug = subdomain;
    }
  }

  // Si el slug detectado coincide con rutas reservadas de la plataforma, omitir
  if (slug && RESERVED_TENANT_SLUGS.has(slug.toLowerCase())) {
    slug = null;
  }

  // CASO A: MANIFEST MULTI-TENANT (Tienda, Sucursal o Dominio Personalizado)
  if (slug || isStrictCustomDomain) {
    const isCustomDomain = !isPlatformHost(host) || Boolean(getTenantSubdomain(host));
    let tenantConfig: TenantStorefrontConfigDto | null = null;
    try {
      const headers: Record<string, string> = {
        "Accept-Language": locale,
      };
      if (slug) {
        headers["X-Tenant-Slug"] = slug;
      } else if (host) {
        headers["X-Tenant-Domain"] = host.split(":")[0];
      }

      const res = await fetch(`${getApiBaseUrl()}/api/tenants/current`, {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        tenantConfig = await res.json();
        if (!slug && tenantConfig?.slug) {
          slug = tenantConfig.slug;
        }
      }
    } catch {
      // Si la API no esta disponible o falla, usar configuracion fallback
    }

    if (!slug) {
      slug = "la-granjita";
    }

    if (!tenantConfig) {
      tenantConfig = FALLBACK_TENANT_CONFIGS[slug] || {
        id: "00000000-0000-0000-0000-000000000000",
        slug,
        name: slug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" "),
        tagline: copy.restaurantFallback,
        description: copy.fallbackDescription(slug),
        heroSubtitle: "",
        businessName: slug,
        taxId: "",
        logoUrl: `/images/tenants/${slug}/identidad/logo.png`,
        brandPrimaryColor: "#E4002B",
        brandPrimaryHoverColor: "#C40024",
        brandAccentColor: "#F59E0B",
        contactPhone: "",
        contactEmail: "",
        currencyCode: "USD",
        baseDeliveryFee: 1.5,
        enableDelivery: true,
        enableTakeout: true,
        enableDineIn: true,
        acceptsCash: true,
        acceptsBankTransfer: true,
        acceptsCard: false,
        quickLinksEnabled: true,
        landingLayoutTemplate: "asadero-clasico",
        bankDetails: {
          bankName: "",
          accountType: "",
          accountNumber: "",
          accountHolder: "",
          taxId: "",
        },
        heroSlides: [],
        promotionalBanners: [],
        branches: [],
      };
    }

    const matchedBranch =
      branchParam && tenantConfig.branches
        ? tenantConfig.branches.find(
            (b) => String(b.id) === branchParam || b.name.toLowerCase() === branchParam.toLowerCase()
          )
        : null;

    const appName = matchedBranch
      ? `${tenantConfig.name} • ${copy.branchPrefix} ${matchedBranch.name}`
      : tenantConfig.tagline
      ? `${tenantConfig.name} - ${tenantConfig.tagline}`
      : tenantConfig.name;

    const shortName = matchedBranch
      ? `${tenantConfig.name} (${matchedBranch.name})`
      : tenantConfig.name;

    const rawStartUrl = isCustomDomain
      ? matchedBranch
        ? `/?branch=${matchedBranch.id}`
        : "/"
      : matchedBranch
      ? `/${slug}?branch=${matchedBranch.id}`
      : `/${slug}`;
    const startUrl = withLocalePrefix(rawStartUrl, locale);

    const scope = isCustomDomain ? "/" : `/${slug}`;
    const appId = isCustomDomain
      ? matchedBranch
        ? `/?branch=${matchedBranch.id}`
        : "/"
      : matchedBranch
      ? `/${slug}?branch=${matchedBranch.id}`
      : `/${slug}`;

    const logoUrl = tenantConfig.logoUrl || `/images/tenants/${slug}/identidad/logo.png`;
    const logoMimeType = resolveImageMimeType(logoUrl);

    const desktopBannerUrl =
      tenantConfig.heroSlides?.find((s) => s.isActive && s.imageUrl)?.imageUrl ||
      tenantConfig.heroSlides?.[0]?.imageUrl ||
      tenantConfig.promotionalBanners?.find((b) => b.isActive && b.imageUrl)?.imageUrl ||
      tenantConfig.promotionalBanners?.[0]?.imageUrl ||
      null;

    const screenshots = desktopBannerUrl
      ? [
          {
            src: desktopBannerUrl,
            sizes: "1376x768",
            type: resolveImageMimeType(desktopBannerUrl, "image/webp"),
            form_factor: "wide",
            label: copy.screenshotLabel(appName),
          },
        ]
      : [];

    const tenantCapabilities = getStorefrontCapabilities(tenantConfig.storefrontMode);
    const tenantShortcuts = [
      {
        name: copy.viewMenu,
        short_name: copy.menuShort,
        description: copy.menuDesc(tenantConfig.name),
        url: withLocalePrefix(isCustomDomain ? "/menu" : `/${slug}/menu`, locale),
        icons: [{ src: logoUrl, sizes: "96x96", type: logoMimeType }],
      },
      ...(tenantCapabilities.showOrderTracking
        ? [
            {
              name: copy.myOrders,
              short_name: copy.ordersShort,
              description: copy.ordersDesc,
              url: withLocalePrefix(isCustomDomain ? "/pedidos" : `/${slug}/pedidos`, locale),
              icons: [{ src: logoUrl, sizes: "96x96", type: logoMimeType }],
            },
          ]
        : []),
    ];

    const tenantManifest = {
      id: appId,
      name: appName,
      short_name: shortName,
      description:
        tenantConfig.description || copy.tenantDescription(tenantConfig.name),
      start_url: startUrl,
      scope,
      display: "standalone",
      orientation: "portrait",
      background_color: "#ffffff",
      theme_color: tenantConfig.brandPrimaryColor || "#E4002B",
      categories: ["food", "shopping", "business"],
      icons: [
        {
          src: logoUrl,
          sizes: "192x192",
          type: logoMimeType,
          purpose: "any",
        },
        {
          src: logoUrl,
          sizes: "512x512",
          type: logoMimeType,
          purpose: "maskable",
        },
      ],
      ...(screenshots.length > 0 ? { screenshots } : {}),
      shortcuts: tenantShortcuts,
    };

    return NextResponse.json(tenantManifest, {
      status: 200,
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
      },
    });
  }

  // CASO B: MANIFEST GLOBAL DE PLATAFORMA (Directorio Mesafy)
  const platformManifest = {
    id: "/",
    name: copy.platformName,
    short_name: "Mesafy",
    description: copy.platformDesc,
    start_url: withLocalePrefix("/", locale),
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    categories: ["food", "business"],
    icons: [
      {
        src: "/images/platform/logo.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/platform/logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/images/platform/hero-platform.webp",
        sizes: "1376x768",
        type: "image/webp",
        form_factor: "wide",
        label: copy.platformScreenshotLabel,
      },
    ],
    shortcuts: [
      {
        name: copy.exploreRestaurants,
        short_name: copy.restaurantsShort,
        description: copy.restaurantsDesc,
        url: withLocalePrefix("/", locale),
        icons: [{ src: "/images/platform/logo.png", sizes: "96x96", type: "image/png" }],
      },
    ],
  };

  return NextResponse.json(platformManifest, {
    status: 200,
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
    },
  });
}
