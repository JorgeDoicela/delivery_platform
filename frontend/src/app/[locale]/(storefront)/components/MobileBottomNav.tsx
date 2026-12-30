"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Home,
  Utensils,
  MapPin,
  Clock,
  User,
} from "lucide-react";
import {
  RESERVED_TENANT_SLUGS,
  useCurrentTenantQuery,
  useBranchesQuery,
  getStorefrontCapabilities,
  resolveActiveBranch,
  resolveWhatsAppPhone,
  buildDirectWhatsAppUrl,
} from "@/features/tenant";
import { StorefrontMode } from "@/shared/types/api";
import { useCartStore } from "@/features/cart";
import { WhatsAppIcon } from "@/shared/components/WhatsAppIcon";
import { useSmartScrollHeader } from "@/shared/hooks/useSmartScrollHeader";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";
import { useAuthStore, UserRole, isUserInRole } from "@/features/auth";
import { useIsMounted } from "@/shared/hooks/useIsMounted";
import { stripLocalePrefix } from "@/i18n/routing";

export function MobileBottomNav() {
  const tNav = useTranslations("navigation");
  const { isVisible } = useSmartScrollHeader({
    threshold: 15,
    pinThreshold: 76,
  });

  const pathname = usePathname() || "/";
  const { pathnameWithoutLocale } = stripLocalePrefix(pathname);
  const rawSlug = pathnameWithoutLocale.split("/").filter(Boolean)[0];
  const activeSlug =
    rawSlug && !RESERVED_TENANT_SLUGS.has(rawSlug.toLowerCase())
      ? rawSlug
      : undefined;
  const { data: tenant } = useCurrentTenantQuery(activeSlug);
  const { data: branches } = useBranchesQuery(activeSlug || tenant?.slug);
  const routes = useTenantRoutes(activeSlug || tenant?.slug);
  const isMounted = useIsMounted();
  const rawIsAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const rawUser = useAuthStore((s) => s.user);
  const isAuthenticated = isMounted && rawIsAuthenticated;
  const user = isMounted ? rawUser : null;

  const isStaffOrAdmin =
    isUserInRole(user, UserRole.SuperAdmin) ||
    isUserInRole(user, UserRole.TenantAdmin) ||
    isUserInRole(user, UserRole.BranchManager) ||
    isUserInRole(user, UserRole.KitchenStaff) ||
    isUserInRole(user, UserRole.Cashier) ||
    isUserInRole(user, UserRole.Driver);

  const homeHref = routes.getHomeHref();
  const catalogHref = routes.getCatalogHref();
  const sucursalesHref = routes.getSucursalesHref();
  const pedidosHref = routes.getPedidosHref();
  const profileHref = isAuthenticated ? routes.getAccountHref() : routes.getLoginHref();

  const isCheckout =
    pathname.includes("checkout") || pathname.includes("finalizar-pedido");

  const capabilities = routes.isPlatformRoot
    ? getStorefrontCapabilities(StorefrontMode.FullEcommerce)
    : getStorefrontCapabilities(tenant?.storefrontMode);
  const selectedBranchId = useCartStore((s) => s.branchId);
  const activeBranch = resolveActiveBranch(tenant, selectedBranchId);
  const directWhatsAppHref = buildDirectWhatsAppUrl({
    phone: resolveWhatsAppPhone(activeBranch, tenant),
    tenantName: tenant?.name,
    branchName: (tenant?.branches?.length ?? 0) > 1 ? activeBranch?.name : null,
  });

  if (isCheckout || isStaffOrAdmin) {
    return null;
  }

  const branchCount = branches?.length ?? tenant?.branches?.length ?? 0;
  // Solo se expone el acceso a 'Locales' si la marca opera múltiples sucursales físicas (> 1).
  // Si la marca opera una única sucursal, el botón es redundante y se oculta para optimizar la ergonomía táctil.
  const hasMultipleBranches = branchCount > 1;

  const isHomeActive =
    pathname === homeHref || (routes.basePath && pathname === routes.basePath);
  const isCatalogActive =
    pathname.includes("menu") || pathname.includes("catalogo");
  const isSucursalesActive = pathname.includes("sucursal");
  const isPedidosActive =
    pathname.includes("pedidos") || pathname.includes("rastreo") || pathname.includes("track");
  const isProfileActive =
    pathname.includes("login") || pathname.includes("cuenta");

  return (
    <nav
      aria-label={tNav("mobileNavLabel")}
      className={`fixed bottom-0 left-0 right-0 z-30 bg-surface-card/95 backdrop-blur-md border-t border-surface-border min-h-[64px] px-2 py-1.5 flex items-center justify-around xl:hidden shadow-lg select-none transition-all duration-300 ease-in-out ${
        isVisible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
      }`}
      style={{ paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))" }}
    >
      <Link
        href={homeHref}
        className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[56px] min-h-[48px] ${
          isHomeActive
            ? "text-brand-primary"
            : "text-text-muted hover:text-text-strong"
        }`}
      >
        <Home className="w-5 h-5 mb-0.5" />
        <span>{tNav("home")}</span>
      </Link>

      <Link
        href={catalogHref}
        className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[56px] min-h-[48px] ${
          isCatalogActive
            ? "text-brand-primary"
            : "text-text-muted hover:text-text-strong"
        }`}
      >
        <Utensils className="w-5 h-5 mb-0.5" />
        <span>{routes.isPlatformRoot ? tNav("brands") : tNav("menu")}</span>
      </Link>

      {hasMultipleBranches && (
        <Link
          href={sucursalesHref}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[56px] min-h-[48px] ${
            isSucursalesActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <MapPin className="w-5 h-5 mb-0.5" />
          <span>{tNav("branches")}</span>
        </Link>
      )}

      {isAuthenticated && capabilities.showOrderTracking && (
        <Link
          href={pedidosHref}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[56px] min-h-[48px] ${
            isPedidosActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <Clock className="w-5 h-5 mb-0.5" />
          <span>{tNav("orders")}</span>
        </Link>
      )}

      {capabilities.showCustomerAuth || isAuthenticated ? (
        <Link
          href={profileHref}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[56px] min-h-[48px] ${
            isProfileActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <User className="w-5 h-5 mb-0.5" />
          <span suppressHydrationWarning>{isAuthenticated ? tNav("account") : tNav("profile")}</span>
        </Link>
      ) : directWhatsAppHref ? (
        <a
          href={directWhatsAppHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[56px] min-h-[48px] text-[#25D366] hover:text-[#20ba5a]"
        >
          <WhatsAppIcon className="w-5 h-5 mb-0.5" />
          <span>WhatsApp</span>
        </a>
      ) : null}
    </nav>
  );
}

