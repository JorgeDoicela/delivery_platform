"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Phone, Mail } from "lucide-react";
import {
  RESERVED_TENANT_SLUGS,
  useCurrentTenantQuery,
  getStorefrontCapabilities,
} from "@/features/tenant";
import { StorefrontMode } from "@/shared/types/api";
import { useAuthStore, UserRole, isUserInRole } from "@/features/auth";
import { useIsMounted } from "@/shared/hooks/useIsMounted";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";
import { stripLocalePrefix } from "@/i18n/routing";

export function StorefrontFooter() {
  const tNav = useTranslations("navigation");
  const tStore = useTranslations("storefront");
  const pathname = usePathname() || "/";
  const isMounted = useIsMounted();
  const user = useAuthStore((s) => s.user);

  const { pathnameWithoutLocale } = stripLocalePrefix(pathname);
  const rawSlug = pathnameWithoutLocale.split("/").filter(Boolean)[0];
  const activeSlug =
    rawSlug && !RESERVED_TENANT_SLUGS.has(rawSlug.toLowerCase())
      ? rawSlug
      : undefined;
  const { data: tenant } = useCurrentTenantQuery(activeSlug);
  const routes = useTenantRoutes(activeSlug || tenant?.slug);

  const isStaffOrAdmin =
    isMounted &&
    (isUserInRole(user, UserRole.SuperAdmin) ||
      isUserInRole(user, UserRole.TenantAdmin) ||
      isUserInRole(user, UserRole.BranchManager) ||
      isUserInRole(user, UserRole.KitchenStaff) ||
      isUserInRole(user, UserRole.Cashier) ||
      isUserInRole(user, UserRole.Driver));

  if (isStaffOrAdmin && pathname?.includes("/cuenta")) {
    return null;
  }

  const isPlatformRoot = routes.isPlatformRoot;
  const capabilities = isPlatformRoot
    ? getStorefrontCapabilities(StorefrontMode.FullEcommerce)
    : getStorefrontCapabilities(tenant?.storefrontMode);
  const brandName = isPlatformRoot
    ? "MESAFY"
    : tenant?.name || tStore("partnerRestaurantFallback");
  const brandLogo = isPlatformRoot
    ? "/images/platform/logo.png"
    : tenant?.logoUrl || "/images/shared/placeholders/logo-default.png";
  const brandDescription = isPlatformRoot
    ? tStore("platformFooterDescription")
    : tenant?.description || tStore("tenantFooterDescription");
  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="footer-info"
      className="bg-surface-card text-text-muted text-sm border-t border-surface-border mt-4 sm:mt-10 transition-colors duration-200"
    >
      <div
        className={`w-full px-4 sm:px-8 md:px-12 lg:px-16 ${
          isPlatformRoot ? "max-w-7xl mx-auto py-6 sm:py-10" : "py-3 sm:py-6"
        }`}
      >
        {isPlatformRoot ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {/* Columna 1: Plataforma */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="relative w-8 h-8 shrink-0">
                  <Image
                    src={brandLogo}
                    alt={`Logo ${brandName}`}
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="font-black text-xl tracking-tight text-text-strong block font-display">
                  {brandName}
                </span>
              </div>
              <p className="text-text-muted leading-relaxed text-sm">
                {brandDescription}
              </p>
            </div>

            {/* Columna 2: Clientes & Pedidos */}
            <div className="space-y-3">
              <h4 className="font-bold text-text-strong uppercase tracking-wider text-xs">
                {tStore("exploreAndOrders")}
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link
                    href={routes.getCatalogHref()}
                    className="hover:text-brand-primary transition-colors"
                  >
                    {tStore("restaurantDirectory")}
                  </Link>
                </li>
                <li>
                  <Link
                    href={routes.getRastreoHref()}
                    className="hover:text-brand-primary transition-colors"
                  >
                    {tStore("trackMyOrder")}
                  </Link>
                </li>
                <li>
                  <Link
                    href={routes.getTermsHref()}
                    className="hover:text-brand-primary transition-colors"
                  >
                    {tNav("termsOfService")}
                  </Link>
                </li>
                <li>
                  <Link
                    href={routes.getPrivacyHref()}
                    className="hover:text-brand-primary transition-colors"
                  >
                    {tNav("privacyPolicy")}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Columna 3: Para Restaurantes */}
            <div className="space-y-3">
              <h4 className="font-bold text-text-strong uppercase tracking-wider text-xs">
                {tStore("forRestaurants")}
              </h4>
              <p className="text-text-muted leading-relaxed text-sm">
                {tStore("forRestaurantsDescription")}
              </p>
              <div className="pt-1">
                <a
                  href="#afiliacion"
                  className="inline-flex items-center text-sm font-bold text-brand-primary hover:underline font-display uppercase tracking-wider"
                >
                  {tStore("joinMyRestaurant")}
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row items-center justify-between gap-2.5 sm:gap-5 pb-1">
            {/* 1. Marca a la izquierda */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 shrink-0">
                <Image
                  src={brandLogo}
                  alt={`Logo ${brandName}`}
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-black text-lg sm:text-xl tracking-tight text-text-strong uppercase font-display leading-none">
                {brandName}
              </span>
            </div>

            {/* 2. Mensaje Informativo Central */}
            <div className="flex items-center justify-center gap-2 text-sm text-text-muted text-center py-0">
              <span className="font-semibold text-text-strong font-display uppercase tracking-wider text-base">
                {tenant?.tagline || tStore("traditionalFlavorFallback")}
              </span>
              <span className="text-text-subtle hidden sm:inline">&bull;</span>
              <span className="text-text-muted hidden sm:inline">
                {tStore("dailyHours", {
                  opening: tenant?.branches?.[0]?.openingTime || "11:30",
                  closing: tenant?.branches?.[0]?.closingTime || "21:30",
                })}
              </span>
            </div>

            {/* 3. Contacto directo a la derecha */}
            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-x-4 sm:gap-x-5 gap-y-1.5 text-sm text-text-muted shrink-0">
              {isMounted && tenant?.contactPhone && (
                <a
                  href={`tel:${tenant.contactPhone}`}
                  className="flex items-center gap-1.5 hover:text-brand-primary transition-colors"
                  title={tStore("whatsappOrdersTitle")}
                >
                  <Phone className="w-4 h-4 text-brand-primary shrink-0" />
                  <span className="font-mono font-bold text-text-strong">
                    {tenant.contactPhone}
                  </span>
                </a>
              )}
              {isMounted && tenant?.contactEmail && (
                <a
                  href={`mailto:${tenant.contactEmail}`}
                  className="flex items-center gap-1.5 hover:text-brand-primary transition-colors"
                  title={tStore("contactEmailTitle")}
                >
                  <Mail className="w-4 h-4 text-brand-primary shrink-0" />
                  <span>{tenant.contactEmail}</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* Sub-footer unificado */}
        <div className="mt-3 sm:mt-4 pt-3 border-t border-surface-border/40 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-subtle">
          <div className="text-center sm:text-left">
            <span>
              © {currentYear} {brandName}.
              {tenant?.taxId ? ` RUC: ${tenant.taxId}.` : ""}
            </span>{" "}
            <span className="inline-block">{tStore("allRightsReserved")}</span>
          </div>

          <div className="flex items-center gap-4">
            <Link href={routes.getTermsHref()} className="hover:text-brand-primary transition-colors">
              {tNav("terms")}
            </Link>
            <Link href={routes.getPrivacyHref()} className="hover:text-brand-primary transition-colors">
              {tNav("privacy")}
            </Link>
            {!isPlatformRoot && !capabilities.showCustomerAuth && (
              <Link
                href={routes.getLoginHref()}
                className="hover:text-brand-primary transition-colors"
              >
                Acceso equipo
              </Link>
            )}
            {!isPlatformRoot && (
              <span className="text-text-subtle">
                {tStore("poweredBy")}{" "}
                <Link
                  href={routes.locale === "en" ? "/en" : "/"}
                  className="font-semibold text-text-muted hover:text-brand-primary transition-colors font-display"
                >
                  Mesafy
                </Link>
              </span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

