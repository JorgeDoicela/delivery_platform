"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import { CartButtonBadge } from "@/features/cart";
import {
  RESERVED_TENANT_SLUGS,
  TenantBranchSelector,
  TenantSwitcher,
  useCurrentTenantQuery,
  getStorefrontCapabilities,
  resolveActiveBranch,
  resolveWhatsAppPhone,
  buildDirectWhatsAppUrl,
  resolveEffectiveLocales,
} from "@/features/tenant";
import { StorefrontMode } from "@/shared/types/api";
import { useCartStore } from "@/features/cart";
import { WhatsAppIcon } from "@/shared/components/WhatsAppIcon";
import { useAuthStore, UserRole, isUserInRole, UserNav } from "@/features/auth";
import { ThemeToggle, AppHeader } from "@/shared/components";
import { LanguageSwitcher } from "@/shared/components/LanguageSwitcher";
import { useIsMounted } from "@/shared/hooks/useIsMounted";
import { StorefrontMobileDrawer } from "./StorefrontMobileDrawer";
import { StorefrontHeaderNav } from "./StorefrontHeaderNav";
import { useSmartScrollHeader } from "@/shared/hooks/useSmartScrollHeader";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";
import { stripLocalePrefix } from "@/i18n/routing";

export function StorefrontHeader() {
  const tNav = useTranslations("navigation");
  const tStore = useTranslations("storefront");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isVisible, isScrolled, setIsVisible } = useSmartScrollHeader({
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
  const routes = useTenantRoutes(activeSlug || tenant?.slug);

  const isPlatformRoot = routes.isPlatformRoot;
  const storefrontCapabilities = isPlatformRoot
    ? getStorefrontCapabilities(StorefrontMode.FullEcommerce)
    : getStorefrontCapabilities(tenant?.storefrontMode);
  const selectedBranchId = useCartStore((s) => s.branchId);
  const activeBranch = resolveActiveBranch(tenant, selectedBranchId);
  const effectiveLocales = resolveEffectiveLocales(tenant, activeBranch);
  const directWhatsAppHref = buildDirectWhatsAppUrl({
    phone: resolveWhatsAppPhone(activeBranch, tenant),
    tenantName: tenant?.name,
    branchName: (tenant?.branches?.length ?? 0) > 1 ? activeBranch?.name : null,
  });
  const storefrontHomeHref = routes.getHomeHref();
  const catalogHref = routes.getCatalogHref();
  const brandName = isPlatformRoot
    ? "MESAFY"
    : tenant?.name || tStore("partnerRestaurantFallback");
  const brandTagline = isPlatformRoot
    ? tStore("platformBrandTagline")
    : tenant?.tagline || tStore("restaurantDeliveryFallback");
  const brandLogo = isPlatformRoot
    ? "/images/platform/logo.png"
    : tenant?.logoUrl || "/images/shared/placeholders/logo-default.png";

  const isMounted = useIsMounted();
  const rawUser = useAuthStore((s) => s.user);
  const rawIsAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);

  const isAuthenticated = isMounted && rawIsAuthenticated;
  const user = isMounted ? rawUser : null;

  const isSuperAdmin = isUserInRole(user, UserRole.SuperAdmin);
  const isTenantAdmin = isUserInRole(user, UserRole.TenantAdmin);
  const isBranchManager = isUserInRole(user, UserRole.BranchManager);
  const isKitchenStaff = isUserInRole(user, UserRole.KitchenStaff);
  const isCashier = isUserInRole(user, UserRole.Cashier);
  const isDriver = isUserInRole(user, UserRole.Driver);

  const canManageFranchise = isSuperAdmin || isTenantAdmin || isBranchManager;
  const isStaffOrAdmin =
    canManageFranchise || isKitchenStaff || isCashier || isDriver;
  const isCustomerOrGuest = !isStaffOrAdmin;

  const userBranch = user?.branchId
    ? tenant?.branches?.find((b) => b.id === Number(user.branchId))
    : undefined;
  const useKitchenWorkflow =
    userBranch?.useKitchenWorkflow ?? tenant?.enableKitchenWorkflow ?? true;

  const operationsHref = useKitchenWorkflow
    ? routes.getKitchenHref()
    : routes.getMostradorHref();
  const operationsLabel = useKitchenWorkflow ? tNav("kitchenKds") : tNav("counter");

  const operationalHref = isSuperAdmin
    ? routes.getSuperAdminHref()
    : isTenantAdmin
      ? routes.getAdminHref("personalizacion")
      : isBranchManager
        ? routes.getAdminHref("inventario")
        : isKitchenStaff || isCashier
          ? operationsHref
          : isDriver
            ? routes.getDriverHref()
            : null;

  const operationalLabel = isSuperAdmin
    ? tNav("brands")
    : isTenantAdmin
      ? tNav("brand")
      : isBranchManager
        ? tNav("inventory")
        : isKitchenStaff || isCashier
          ? operationsLabel
          : isDriver
            ? tNav("delivery")
            : null;

  const brandPrimaryHref =
    isCashier || isKitchenStaff || canManageFranchise
      ? operationsHref
      : isDriver
        ? routes.getDriverHref()
        : storefrontHomeHref;

  const [currentHash, setCurrentHash] = useState("");

  useEffect(() => {
    const handleHash = () => {
      if (typeof window !== "undefined") {
        setCurrentHash(window.location.hash);
      }
    };
    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => {
      window.removeEventListener("hashchange", handleHash);
    };
  }, []);

  const isCatalogActive =
    pathname.includes("menu") ||
    pathname.includes("catalogo") ||
    (isPlatformRoot && currentHash === "#restaurantes") ||
    (!isPlatformRoot && currentHash === "#catalogo");

  const isHomeActive =
    (pathname === storefrontHomeHref ||
      (routes.basePath ? pathname === routes.basePath : pathname === "/") ||
      pathname.includes("/sucursal/")) &&
    !pathname.includes("menu") &&
    !pathname.includes("catalogo") &&
    !pathname.includes("pedidos") &&
    !pathname.includes("rastreo") &&
    !pathname.includes("track") &&
    !pathname.includes("login") &&
    !pathname.includes("cuenta") &&
    !pathname.includes("checkout") &&
    !pathname.includes("finalizar-pedido") &&
    !isCatalogActive;
  const isPedidosActive =
    pathname.includes("pedidos") ||
    pathname.includes("rastreo") ||
    pathname.includes("track");

  const isOperationsActive =
    pathname.endsWith("/cocina") ||
    pathname.endsWith("/kitchen") ||
    pathname.endsWith("/mostrador") ||
    pathname.endsWith("/despacho");
  const isInventoryActive =
    pathname.includes("/admin/inventario") ||
    pathname.includes("/admin/inventory");
  const isBranchesActive =
    pathname.includes("/admin/sucursales") ||
    pathname.includes("/admin/branches");
  const isBrandingActive = pathname.includes("/admin/personalizacion");
  const isSuperAdminActive =
    pathname.startsWith("/superadmin") || pathname.includes("/admin/tenants");
  const isDriverActive = pathname.includes("/repartidor");

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <AppHeader
        onFocus={() => setIsVisible(true)}
        isVisible={isVisible}
        isScrolled={isScrolled}
        pinOnDesktop={isStaffOrAdmin}
        leadingAction={
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -ml-1 sm:-ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-text-strong hover:bg-surface-card-hover cursor-pointer shrink-0 transition-colors xl:hidden"
            aria-label={tNav("openMenu")}
          >
            <Menu className="w-6 h-6" />
          </button>
        }
        brand={{
          name: brandName,
          logo: brandLogo,
          href: brandPrimaryHref,
          tagline: brandTagline,
          variant: "primary",
        }}
        navigation={
          <StorefrontHeaderNav
            isCustomerOrGuest={isCustomerOrGuest}
            isAuthenticated={isAuthenticated}
            isPlatformRoot={isPlatformRoot}
            showOrderTracking={storefrontCapabilities.showOrderTracking}
            isCashier={isCashier}
            isKitchenStaff={isKitchenStaff}
            isDriver={isDriver}
            canManageFranchise={canManageFranchise}
            isSuperAdmin={isSuperAdmin}
            isTenantAdmin={isTenantAdmin}
            storefrontHomeHref={storefrontHomeHref}
            catalogHref={catalogHref}
            operationsHref={operationsHref}
            operationsLabel={operationsLabel}
            routes={routes}
            isHomeActive={isHomeActive}
            isCatalogActive={isCatalogActive}
            isPedidosActive={isPedidosActive}
            isOperationsActive={isOperationsActive}
            isInventoryActive={isInventoryActive}
            isBranchesActive={isBranchesActive}
            isBrandingActive={isBrandingActive}
            isSuperAdminActive={isSuperAdminActive}
            isDriverActive={isDriverActive}
          />
        }
        actions={
          <>
            {isSuperAdmin ? (
              <div className="hidden sm:block">
                <TenantSwitcher variant="auto" />
              </div>
            ) : isCustomerOrGuest ? (
              <div className="hidden sm:block">
                {isPlatformRoot ? (
                  <TenantSwitcher variant="auto" />
                ) : (
                  <TenantBranchSelector tenant={tenant} />
                )}
              </div>
            ) : null}

            <div className="hidden sm:block">
              <LanguageSwitcher
                supportedLocales={isPlatformRoot ? undefined : effectiveLocales.supportedLocales}
                variant="compact"
              />
            </div>

            <ThemeToggle />

            <UserNav
              tenantSlug={activeSlug || tenant?.slug}
              showGuestLogin={storefrontCapabilities.showCustomerAuth}
            />

            {isCustomerOrGuest && storefrontCapabilities.canUseCart && <CartButtonBadge />}

            {isCustomerOrGuest && !storefrontCapabilities.canUseCart && directWhatsAppHref && (
              <a
                href={directWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white font-display font-bold text-sm uppercase tracking-wider shadow-xs transition-colors shrink-0"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </a>
            )}
          </>
        }
      />

      <StorefrontMobileDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        brandName={brandName}
        brandTagline={brandTagline}
        brandLogo={brandLogo}
        isPlatformRoot={isPlatformRoot}
        routes={routes}
        tenant={tenant}
        isAuthenticated={isAuthenticated}
        user={user}
        operationalHref={operationalHref}
        operationalLabel={operationalLabel}
        onLogout={async () => {
          await logout();
        }}
      />
    </>
  );
}

