"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  Utensils,
  UtensilsCrossed,
  Wallet,
  Package,
  Building2,
  Palette,
  ShieldCheck,
  Store,
} from "lucide-react";
import type { TenantRoutingResolution } from "@/shared/lib/tenant-routing";

interface DashboardBottomNavProps {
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
  isBottomNavVisible: boolean;
}

export function DashboardBottomNav({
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
  isBottomNavVisible,
}: DashboardBottomNavProps) {
  const t = useTranslations("admin.nav");
  const tDineIn = useTranslations("dinein.nav");
  const operationsHref = useKitchenWorkflow
    ? routes.getKitchenHref()
    : routes.getMostradorHref();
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
  if (!hasMultipleTabs) return null;

  return (
    <nav
      aria-label={t("mobileOpsNavAria")}
      className={`fixed bottom-0 left-0 right-0 z-30 bg-surface-card/95 backdrop-blur-md border-t border-surface-border px-1.5 py-1.5 flex items-center justify-around md:hidden shadow-lg select-none transition-all duration-300 ease-in-out ${
        isBottomNavVisible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
      }`}
      style={{ paddingBottom: "max(0.4rem, env(safe-area-inset-bottom))" }}
    >
      {!isWaiterOnly && (
        <Link
          href={operationsHref}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
            isOperationsActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <Utensils className="w-5 h-5 mb-0.5" />
          <span>{useKitchenWorkflow ? t("mobileKds") : t("counter")}</span>
        </Link>
      )}

      {enableDineIn && canOperateSalon && (
        <Link
          href={routes.getTablesHref()}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
            isTablesActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <UtensilsCrossed className="w-5 h-5 mb-0.5" />
          <span>{tDineIn("tables")}</span>
        </Link>
      )}

      {enableDineIn && canOperateCashier && (
        <Link
          href={routes.getCashierHref()}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
            isCashierActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <Wallet className="w-5 h-5 mb-0.5" />
          <span>{tDineIn("cashier")}</span>
        </Link>
      )}

      {canManageFranchise && (
        <>
          <Link
            href={routes.getAdminHref("inventario")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
              isInventoryActive
                ? "text-brand-primary"
                : "text-text-muted hover:text-text-strong"
            }`}
          >
            <Package className="w-5 h-5 mb-0.5" />
            <span>{t("mobileStock")}</span>
          </Link>

          <Link
            href={routes.getAdminHref("sucursales")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
              isBranchesActive
                ? "text-brand-primary"
                : "text-text-muted hover:text-text-strong"
            }`}
          >
            <Building2 className="w-5 h-5 mb-0.5" />
            <span>{t("mobileBranches")}</span>
          </Link>
        </>
      )}

      {(isTenantAdmin || isSuperAdmin) && (
        <Link
          href={routes.getAdminHref("personalizacion")}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
            isBrandingActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <Palette className="w-5 h-5 mb-0.5" />
          <span>{t("brand")}</span>
        </Link>
      )}

      {isSuperAdmin && (
        <Link
          href={routes.getSuperAdminHref()}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-colors min-w-[54px] min-h-[48px] ${
            isSuperAdminActive
              ? "text-brand-primary"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <ShieldCheck className="w-5 h-5 mb-0.5" />
          <span>{t("mobileAdmin")}</span>
        </Link>
      )}

      <Link
        href={routes.getHomeHref()}
        className="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider text-text-muted hover:text-text-strong transition-colors min-w-[54px] min-h-[48px]"
      >
        <Store className="w-5 h-5 mb-0.5" />
        <span>{t("store")}</span>
      </Link>
    </nav>
  );
}
