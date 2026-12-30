"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useCurrentTenantQuery } from "../hooks/useTenantQueries";
import { getStorefrontCapabilities } from "../lib/storefrontCapabilities";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";

interface StorefrontOnlineOrderingGuardProps {
  children: React.ReactNode;
}

export function StorefrontOnlineOrderingGuard({
  children,
}: StorefrontOnlineOrderingGuardProps) {
  const router = useRouter();
  const routes = useTenantRoutes();
  const { data: tenant, isLoading } = useCurrentTenantQuery(
    routes.isPlatformRoot ? undefined : routes.activeTenantSlug
  );

  const capabilities = getStorefrontCapabilities(tenant?.storefrontMode);
  const shouldBlock =
    !routes.isPlatformRoot && Boolean(tenant) && !capabilities.canOrderOnline;

  useEffect(() => {
    if (shouldBlock) {
      router.replace(routes.getHomeHref());
    }
  }, [shouldBlock, router, routes]);

  if (shouldBlock || (!routes.isPlatformRoot && isLoading && !tenant)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] text-text-muted gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
        <span className="text-sm font-semibold uppercase tracking-wider">
          Redirigiendo a la vitrina del comercio...
        </span>
      </div>
    );
  }

  return <>{children}</>;
}
