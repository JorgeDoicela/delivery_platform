import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  routing,
  stripLocalePrefix,
  withLocalePrefix,
} from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

const OPERATIONAL_KEYWORDS = new Set([
  "cocina",
  "kitchen",
  "mostrador",
  "despacho",
  "mesas",
  "admin",
  "superadmin",
  "driver",
  "repartidor",
  "active-delivery",
]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { locale: urlLocale, pathnameWithoutLocale } = stripLocalePrefix(pathname);
  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  const activeLocale = urlLocale ?? (cookieLocale ? normalizeLocale(cookieLocale) : DEFAULT_LOCALE);

  const segments = pathnameWithoutLocale.split("/").filter(Boolean);

  const isProtected = segments.some((seg) =>
    OPERATIONAL_KEYWORDS.has(seg.toLowerCase())
  );

  if (isProtected) {
    const refreshToken =
      request.cookies.get("refresh_token") ??
      request.cookies.get("refreshToken");

    if (!refreshToken || !refreshToken.value) {
      // Si la ruta contiene un prefijo de slug de tenant (ej: /la-granjita/cocina o /en/la-granjita/admin/personalizacion)
      // redirige nativamente a la pantalla de login del tenant conservando el idioma activo
      const isTenantPrefixed =
        segments.length >= 2 &&
        !OPERATIONAL_KEYWORDS.has(segments[0].toLowerCase()) &&
        OPERATIONAL_KEYWORDS.has(segments[1].toLowerCase());

      const baseLoginPath = isTenantPrefixed ? `/${segments[0]}/login` : "/login";
      const loginPath = withLocalePrefix(baseLoginPath, activeLocale);
      const loginUrl = new URL(loginPath, request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const rawHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host");
  const hostname = rawHost?.split(":")[0]?.toLowerCase();

  if (hostname) {
    request.headers.set("x-tenant-host", hostname);
  }

  const response = intlMiddleware(request);

  if (hostname) {
    // Garantiza la propagación de x-tenant-host hacia Server Components incluso tras rewrites de next-intl
    response.headers.set("x-middleware-request-x-tenant-host", hostname);
    response.headers.set("x-custom-domain", hostname);
  }
  return response;
}

export const config = {
  matcher: [
    /*
     * Intercepta todas las rutas de pagina excepto:
     * - api (Route Handlers internos)
     * - _next (archivos estaticos compilados y optimizacion de imagenes)
     * - _vercel (metadatos internos)
     * - Cualquier archivo estatico con extension (.*\\..*):
     *   maplibre-gl-worker.mjs, sw.js, favicon.ico, robots.txt, sitemap.xml,
     *   manifest.json, manifest.webmanifest, imagenes, audio KDS, fuentes, etc.
     */
    "/((?!api|_next|_vercel|.*\\..*).*)",
  ],
};
