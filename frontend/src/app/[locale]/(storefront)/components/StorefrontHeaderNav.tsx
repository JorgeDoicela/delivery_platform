"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { TenantRoutingResolution } from "@/shared/lib/tenant-routing";

interface StorefrontHeaderNavProps {
  isCustomerOrGuest: boolean;
  isAuthenticated: boolean;
  isPlatformRoot: boolean;
  showOrderTracking: boolean;
  isCashier: boolean;
  isKitchenStaff: boolean;
  isDriver: boolean;
  canManageFranchise: boolean;
  isSuperAdmin: boolean;
  isTenantAdmin: boolean;
  storefrontHomeHref: string;
  catalogHref: string;
  operationsHref: string;
  operationsLabel: string;
  routes: TenantRoutingResolution;
  isHomeActive: boolean;
  isCatalogActive: boolean;
  isPedidosActive: boolean;
  isOperationsActive: boolean;
  isInventoryActive: boolean;
  isBranchesActive: boolean;
  isBrandingActive: boolean;
  isSuperAdminActive: boolean;
  isDriverActive: boolean;
}

export function StorefrontHeaderNav({
  isCustomerOrGuest,
  isAuthenticated,
  isPlatformRoot,
  showOrderTracking,
  isCashier,
  isKitchenStaff,
  isDriver,
  canManageFranchise,
  isSuperAdmin,
  isTenantAdmin,
  storefrontHomeHref,
  catalogHref,
  operationsHref,
  operationsLabel,
  routes,
  isHomeActive,
  isCatalogActive,
  isPedidosActive,
  isOperationsActive,
  isInventoryActive,
  isBranchesActive,
  isBrandingActive,
  isSuperAdminActive,
  isDriverActive,
}: StorefrontHeaderNavProps) {
  const tNav = useTranslations("navigation");

  return (
    <div className="flex items-center gap-5 lg:gap-7 text-base lg:text-[17px] font-display font-bold uppercase tracking-wider">
      {isCustomerOrGuest && (
        <>
          <Link
            href={storefrontHomeHref}
            className={`transition-colors hover:text-brand-primary ${
              isHomeActive ? "text-brand-primary" : "text-text-strong"
            }`}
          >
            {tNav("home")}
          </Link>
          <Link
            href={catalogHref}
            className={`transition-colors hover:text-brand-primary ${
              isCatalogActive ? "text-brand-primary" : "text-text-strong"
            }`}
          >
            {isPlatformRoot ? tNav("restaurants") : tNav("menuAndCombos")}
          </Link>
          {isAuthenticated && showOrderTracking && (
            <Link
              href={routes.getPedidosHref()}
              className={`transition-colors hover:text-brand-primary ${
                isPedidosActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {tNav("myOrders")}
            </Link>
          )}
        </>
      )}

      {(isCashier || isKitchenStaff) && (
        <Link
          href={operationsHref}
          className={`transition-colors hover:text-brand-primary ${
            isOperationsActive ? "text-brand-primary" : "text-text-strong"
          }`}
        >
          {operationsLabel}
        </Link>
      )}

      {isDriver && (
        <Link
          href={routes.getDriverHref()}
          className={`transition-colors hover:text-brand-primary ${
            isDriverActive ? "text-brand-primary" : "text-text-strong"
          }`}
        >
          {tNav("delivery")}
        </Link>
      )}

      {canManageFranchise && (
        <>
          {isSuperAdmin && (
            <Link
              href={routes.getSuperAdminHref()}
              className={`transition-colors hover:text-brand-primary ${
                isSuperAdminActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {tNav("brands")}
            </Link>
          )}
          <Link
            href={operationsHref}
            className={`transition-colors hover:text-brand-primary ${
              isOperationsActive ? "text-brand-primary" : "text-text-strong"
            }`}
          >
            {operationsLabel}
          </Link>
          <Link
            href={routes.getAdminHref("inventario")}
            className={`transition-colors hover:text-brand-primary ${
              isInventoryActive ? "text-brand-primary" : "text-text-strong"
            }`}
          >
            {tNav("inventory")}
          </Link>
          <Link
            href={routes.getAdminHref("sucursales")}
            className={`transition-colors hover:text-brand-primary ${
              isBranchesActive ? "text-brand-primary" : "text-text-strong"
            }`}
          >
            {tNav("branchesFull")}
          </Link>
          {(isTenantAdmin || isSuperAdmin) && (
            <Link
              href={routes.getAdminHref("personalizacion")}
              className={`transition-colors hover:text-brand-primary ${
                isBrandingActive ? "text-brand-primary" : "text-text-strong"
              }`}
            >
              {tNav("brand")}
            </Link>
          )}
          <Link
            href={storefrontHomeHref}
            className={`transition-colors hover:text-brand-primary ${
              isHomeActive ? "text-brand-primary" : "text-text-strong"
            }`}
          >
            {tNav("store")}
          </Link>
        </>
      )}
    </div>
  );
}
