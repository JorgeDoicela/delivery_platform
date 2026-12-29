"use client";

import React from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { UserNav } from "@/features/auth";
import { TenantSwitcher } from "@/features/tenant";
import { ThemeToggle, AppHeader } from "@/shared/components";
import { LanguageSwitcher } from "@/shared/components/LanguageSwitcher";
import type { TenantRoutingResolution } from "@/shared/lib/tenant-routing";

interface DashboardHeaderProps {
  brandName: string;
  brandLogo: string;
  brandTagline?: string;
  routes: TenantRoutingResolution;
  pathname: string;
  canManageFranchise: boolean;
  canOperateSalon?: boolean;
  canOperateCashier?: boolean;
  isWaiterOnly?: boolean;
  isTenantAdmin?: boolean;
  isSuperAdmin: boolean;
  useKitchenWorkflow?: boolean;
  enableDineIn?: boolean;
  onOpenMobileMenu: () => void;
  isHeaderVisible?: boolean;
  isScrolled?: boolean;
}

export function DashboardHeader({
  brandName,
  brandLogo,
  brandTagline,
  routes,
  pathname,
  canManageFranchise,
  canOperateSalon = false,
  canOperateCashier = false,
  isWaiterOnly = false,
  isTenantAdmin = false,
  isSuperAdmin,
  useKitchenWorkflow = true,
  enableDineIn = false,
  onOpenMobileMenu,
  isHeaderVisible = true,
  isScrolled = false,
}: DashboardHeaderProps) {
  const t = useTranslations("admin.nav");
  const tDineIn = useTranslations("dinein.nav");
  const operationsHref = isWaiterOnly
    ? routes.getTablesHref()
    : useKitchenWorkflow
      ? routes.getKitchenHref()
      : routes.getMostradorHref();
  const operationsLabel = useKitchenWorkflow ? t("kitchenKds") : t("counter");

  const isOperationsActive =
    pathname.endsWith("/cocina") ||
    pathname.endsWith("/kitchen") ||
    pathname.endsWith("/mostrador") ||
    pathname.endsWith("/despacho");
  const isTablesActive = pathname.includes("/mesas");
  const isCashierActive = pathname.includes("/admin/caja");
  const isInventoryActive =
    pathname.includes("/admin/inventario") ||
    pathname.includes("/admin/inventory");
  const isBranchesActive =
    pathname.includes("/admin/sucursales") ||
    pathname.includes("/admin/branches");
  const isBrandingActive = pathname.includes("/admin/personalizacion");
  const isSuperAdminActive =
    pathname.startsWith("/superadmin") || pathname.includes("/admin/tenants");

  const hasMultipleTabs =
    canManageFranchise || isTenantAdmin || isSuperAdmin || (enableDineIn && canOperateCashier);

  return (
    <AppHeader
      isVisible={isHeaderVisible}
      isScrolled={isScrolled}
      pinOnDesktop={true}
      brand={{
        name: brandName,
        logo: brandLogo,
        href: operationsHref,
        tagline: brandTagline || (useKitchenWorkflow ? t("kitchenKds") : t("counter")),
        variant: isSuperAdmin ? "strong" : "primary",
      }}
      navigation={
        <div className="flex items-center gap-5 lg:gap-7 text-base lg:text-[17px] font-display font-bold uppercase tracking-wider">
          {isSuperAdmin && (
            <Link
              href={routes.getSuperAdminHref()}
              className={`transition-colors hover:text-brand-primary ${
                isSuperAdminActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {t("brands")}
            </Link>
          )}

          {!isWaiterOnly && (
            <Link
              href={useKitchenWorkflow ? routes.getKitchenHref() : routes.getMostradorHref()}
              className={`transition-colors hover:text-brand-primary ${
                isOperationsActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {operationsLabel}
            </Link>
          )}

          {enableDineIn && canOperateSalon && (
            <Link
              href={routes.getTablesHref()}
              className={`transition-colors hover:text-brand-primary ${
                isTablesActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {tDineIn("tables")}
            </Link>
          )}

          {enableDineIn && canOperateCashier && (
            <Link
              href={routes.getCashierHref()}
              className={`transition-colors hover:text-brand-primary ${
                isCashierActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {tDineIn("cashier")}
            </Link>
          )}

          {canManageFranchise && (
            <>
              <Link
                href={routes.getAdminHref("inventario")}
                className={`transition-colors hover:text-brand-primary ${
                  isInventoryActive ? "text-brand-primary" : "text-text-strong"
                }`}
              >
                {t("inventory")}
              </Link>

              <Link
                href={routes.getAdminHref("sucursales")}
                className={`transition-colors hover:text-brand-primary ${
                  isBranchesActive ? "text-brand-primary" : "text-text-strong"
                }`}
              >
                {t("branches")}
              </Link>
            </>
          )}

          {(isTenantAdmin || isSuperAdmin) && (
            <Link
              href={routes.getAdminHref("personalizacion")}
              className={`transition-colors hover:text-brand-primary ${
                isBrandingActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {t("brand")}
            </Link>
          )}

          {hasMultipleTabs && (
            <Link
              href={routes.getHomeHref()}
              className="transition-colors text-text-strong hover:text-brand-primary"
            >
              {t("store")}
            </Link>
          )}
        </div>
      }
      actions={
        <>
          {isSuperAdmin && (
            <div className="hidden sm:block">
              <TenantSwitcher variant="auto" />
            </div>
          )}

          <div className="hidden sm:block">
            <LanguageSwitcher variant="compact" />
          </div>

          <ThemeToggle />

          <UserNav tenantSlug={routes.activeTenantSlug} showGuestLogin={false} />

          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="p-1.5 rounded-full text-text-strong hover:bg-surface-card-hover md:hidden cursor-pointer shrink-0 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={t("openOpsNavAria")}
          >
            <Menu className="w-6 h-6" />
          </button>
        </>
      }
    />
  );
}
