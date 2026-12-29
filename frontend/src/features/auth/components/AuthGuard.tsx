"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuthStore } from "../store/useAuthStore";
import { UserRole, type UserRoleName } from "../types";
import { ShieldAlert, Loader2, Store } from "lucide-react";
import { useIsMounted } from "@/shared/hooks/useIsMounted";
import { resolveTenantRouting } from "@/shared/lib/tenant-routing";

const ROLE_NAME_TO_ENUM: Record<string, UserRole> = {
  SuperAdmin: UserRole.SuperAdmin,
  TenantAdmin: UserRole.TenantAdmin,
  BranchManager: UserRole.BranchManager,
  Cashier: UserRole.Cashier,
  KitchenStaff: UserRole.KitchenStaff,
  Driver: UserRole.Driver,
  Customer: UserRole.Customer,
  Waiter: UserRole.Waiter,
};

const ENUM_TO_ROLE_NAME: Record<number, UserRoleName> = {
  [UserRole.SuperAdmin]: "SuperAdmin",
  [UserRole.TenantAdmin]: "TenantAdmin",
  [UserRole.BranchManager]: "BranchManager",
  [UserRole.Cashier]: "Cashier",
  [UserRole.KitchenStaff]: "KitchenStaff",
  [UserRole.Driver]: "Driver",
  [UserRole.Customer]: "Customer",
  [UserRole.Waiter]: "Waiter",
};

export function hasRequiredRole(
  userRole: UserRole | UserRoleName | undefined | null,
  userRoles: UserRoleName[] | undefined | null,
  allowedRoles?: (UserRole | UserRoleName)[]
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  if (!userRole && (!userRoles || userRoles.length === 0)) return false;

  const userRolesNormalized = new Set<string>();

  const addRole = (r: UserRole | UserRoleName | number | string) => {
    const str = String(r);
    userRolesNormalized.add(str);
    if (typeof r === "number" || /^\d+$/.test(str)) {
      const name = ENUM_TO_ROLE_NAME[Number(str)];
      if (name) userRolesNormalized.add(name);
    } else {
      const enumVal = ROLE_NAME_TO_ENUM[str];
      if (enumVal !== undefined) userRolesNormalized.add(String(enumVal));
    }
  };

  if (userRole) addRole(userRole);
  if (Array.isArray(userRoles)) {
    for (const r of userRoles) addRole(r);
  }

  return allowedRoles.some((allowed) => {
    const str = String(allowed);
    if (userRolesNormalized.has(str)) return true;
    if (typeof allowed === "number" || /^\d+$/.test(str)) {
      const name = ENUM_TO_ROLE_NAME[Number(str)];
      return Boolean(name && userRolesNormalized.has(name));
    } else {
      const enumVal = ROLE_NAME_TO_ENUM[str];
      return Boolean(enumVal !== undefined && userRolesNormalized.has(String(enumVal)));
    }
  });
}

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: (UserRole | UserRoleName)[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const t = useTranslations("admin.guard");
  const router = useRouter();
  const pathname = usePathname();
  const isMounted = useIsMounted();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const [isVerifying, setIsVerifying] = useState(true);

  useEffect(() => {
    let isCurrent = true;

    async function verify() {
      try {
        await checkAuth();
      } finally {
        if (isCurrent) {
          setIsVerifying(false);
        }
      }
    }

    verify();

    return () => {
      isCurrent = false;
    };
  }, [checkAuth]);

  useEffect(() => {
    if (!isMounted || isVerifying) return;

    if (!isAuthenticated) {
      const routes = resolveTenantRouting({ pathname });
      router.push(routes.getLoginHref({ redirect: pathname }));
    }
  }, [isMounted, isVerifying, isAuthenticated, pathname, router]);

  if (!isMounted || isVerifying) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-sm font-semibold text-text-muted uppercase tracking-wider">
          {t("verifying")}
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // 1. Comprobación de aislamiento Multi-Tenant (salvo SuperAdmin transversal)
  if (user) {
    const isSuperAdmin = hasRequiredRole(user.role, user.roles, [
      UserRole.SuperAdmin,
      "SuperAdmin",
    ]);

    const routeResolution = resolveTenantRouting({ pathname });
    const isTenantScopedRoute =
      !routeResolution.isPlatformRoot && Boolean(routeResolution.activeTenantSlug);

    if (
      !isSuperAdmin &&
      isTenantScopedRoute &&
      user.tenantSlug &&
      user.tenantSlug.toLowerCase() !== routeResolution.activeTenantSlug.toLowerCase()
    ) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-4">
            <Store className="w-6 h-6 text-amber-500" />
          </div>
          <h2 className="text-lg font-bold text-text-strong uppercase tracking-tight">
            {t("unauthorizedTenantTitle")}
          </h2>
          <p className="text-sm text-text-muted mt-2 max-w-md leading-relaxed">
            {t("unauthorizedTenantBody", {
              userSlug: user.tenantSlug,
              targetSlug: routeResolution.activeTenantSlug,
            })}
          </p>
          <Link
            href={resolveTenantRouting({ pathname, explicitSlug: user.tenantSlug }).getHomeHref()}
            className="mt-5 min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-bold uppercase tracking-wider font-display rounded-full transition-colors cursor-pointer shadow-sm"
          >
            {t("goToMyRestaurant")}
          </Link>
        </div>
      );
    }
  }

  // 2. Comprobación de roles permitidos si se especifican
  if (allowedRoles && allowedRoles.length > 0 && user) {
    const hasRole = hasRequiredRole(user.role, user.roles, allowedRoles);

    if (!hasRole) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6 text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-text-strong uppercase tracking-tight">
            {t("unauthorizedRoleTitle")}
          </h2>
          <p className="text-sm text-text-muted mt-2 max-w-md leading-relaxed">
            {t("unauthorizedRoleBody")}
          </p>
        </div>
      );
    }
  }

  return <>{children}</>;
}

