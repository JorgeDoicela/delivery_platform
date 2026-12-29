"use client";

import React, { useEffect, useState, Suspense } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuthStore, UserRole, AuthGuard } from "@/features/auth";
import { useCurrentTenantQuery, useTenantStore, RESERVED_TENANT_SLUGS } from "@/features/tenant";
import { useSmartScrollHeader } from "@/shared/hooks/useSmartScrollHeader";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";
import { stripLocalePrefix } from "@/i18n/routing";
import { DashboardHeader } from "./components/DashboardHeader";
import { DashboardMobileDrawer } from "./components/DashboardMobileDrawer";
import { DashboardBottomNav } from "./components/DashboardBottomNav";

function DashboardLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const tNav = useTranslations("admin.nav");
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isVisible, isScrolled } = useSmartScrollHeader({
    threshold: 15,
    pinThreshold: 76,
  });

  const { pathnameWithoutLocale } = stripLocalePrefix(pathname || "/");
  const rawSlug = pathnameWithoutLocale.split("/").filter(Boolean)[0];
  const urlSlug =
    rawSlug && !RESERVED_TENANT_SLUGS.has(rawSlug.toLowerCase())
      ? rawSlug
      : undefined;

  const tenantSlug = useTenantStore((s) => s.tenantSlug);
  const setTenantSlug = useTenantStore((s) => s.setTenantSlug);
  const user = useAuthStore((s) => s.user);

  const activeTenantSlug = urlSlug || tenantSlug || user?.tenantSlug || "la-granjita";
  const routes = useTenantRoutes(activeTenantSlug);

  useEffect(() => {
    if (activeTenantSlug && activeTenantSlug !== tenantSlug) {
      setTenantSlug(activeTenantSlug);
    }
  }, [activeTenantSlug, tenantSlug, setTenantSlug]);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  const { data: tenant } = useCurrentTenantQuery(activeTenantSlug);
  const isSuperAdmin = Boolean(
    user &&
      (user.role === "SuperAdmin" ||
        user.role === UserRole.SuperAdmin ||
        user.roles?.includes("SuperAdmin") ||
        Number(user.role) === 1)
  );

  const isTenantAdmin = Boolean(
    user &&
      (user.role === "TenantAdmin" ||
        user.role === UserRole.TenantAdmin ||
        user.roles?.includes("TenantAdmin") ||
        Number(user.role) === 2)
  );

  const isWaiter = Boolean(
    user &&
      (user.role === "Waiter" ||
        user.role === UserRole.Waiter ||
        user.roles?.includes("Waiter") ||
        Number(user.role) === 8)
  );

  const isCashier = Boolean(
    user &&
      (user.role === "Cashier" ||
        user.role === UserRole.Cashier ||
        user.roles?.includes("Cashier") ||
        Number(user.role) === 4)
  );

  const canManageFranchise =
    isSuperAdmin ||
    isTenantAdmin ||
    Boolean(
      user &&
        (user.role === "BranchManager" ||
          user.role === UserRole.BranchManager ||
          user.roles?.includes("BranchManager") ||
          Number(user.role) === 3)
    );

  const canOperateCashier = canManageFranchise || isCashier;
  const canOperateSalon = canOperateCashier || isWaiter;

  const brandName = isSuperAdmin
    ? "Mesafy Platform"
    : (tenant?.name || user?.tenantName || "Restaurante");
  const brandTagline = isSuperAdmin
    ? tNav("multiTenantGovernance")
    : (tenant?.tagline || "Restaurante & Delivery");
  const brandLogo = isSuperAdmin
    ? "/images/shared/placeholders/logo-default.png"
    : (tenant?.logoUrl || "/images/shared/placeholders/logo-default.png");
  const storefrontHref = routes.getHomeHref();

  const userBranch = user?.branchId
    ? tenant?.branches?.find((b) => b.id === Number(user.branchId))
    : undefined;
  const useKitchenWorkflow =
    userBranch?.useKitchenWorkflow ?? tenant?.enableKitchenWorkflow ?? true;
  const enableDineIn = userBranch
    ? (userBranch.effectiveEnableDineIn ?? tenant?.enableDineIn ?? false)
    : Boolean(
        tenant?.enableDineIn ||
          tenant?.branches?.some((b) => b.effectiveEnableDineIn === true)
      );

  return (
    <AuthGuard
      allowedRoles={[
        UserRole.SuperAdmin,
        UserRole.TenantAdmin,
        UserRole.BranchManager,
        UserRole.Cashier,
        UserRole.KitchenStaff,
        UserRole.Waiter,
      ]}
    >
      <div className="flex flex-col min-h-screen bg-surface-canvas text-text-strong transition-colors duration-200">
        <DashboardHeader
          brandName={brandName}
          brandLogo={brandLogo}
          brandTagline={brandTagline}
          routes={routes}
          pathname={pathname}
          canManageFranchise={canManageFranchise}
          canOperateSalon={canOperateSalon}
          canOperateCashier={canOperateCashier}
          isWaiterOnly={isWaiter && !canOperateCashier}
          isTenantAdmin={isTenantAdmin}
          isSuperAdmin={isSuperAdmin}
          useKitchenWorkflow={useKitchenWorkflow}
          enableDineIn={enableDineIn}
          isHeaderVisible={isVisible}
          isScrolled={isScrolled}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <DashboardMobileDrawer
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          brandName={brandName}
          brandLogo={brandLogo}
          canManageFranchise={canManageFranchise}
          isSuperAdmin={isSuperAdmin}
          storefrontHref={storefrontHref}
        />

        <main
          className={`flex-1 w-full p-3.5 sm:p-6 flex flex-col bg-surface-canvas transition-colors duration-200 ${
            canManageFranchise ? "pb-24 md:pb-6" : "pb-6"
          }`}
        >
          {children}
        </main>

        <DashboardBottomNav
          routes={routes}
          pathname={pathname}
          canManageFranchise={canManageFranchise}
          canOperateSalon={canOperateSalon}
          canOperateCashier={canOperateCashier}
          isWaiterOnly={isWaiter && !canOperateCashier}
          isTenantAdmin={isTenantAdmin}
          isSuperAdmin={isSuperAdmin}
          useKitchenWorkflow={useKitchenWorkflow}
          enableDineIn={enableDineIn}
          isBottomNavVisible={isVisible}
        />
      </div>
    </AuthGuard>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-canvas" />}>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
