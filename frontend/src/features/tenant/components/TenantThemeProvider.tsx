"use client";

import React, { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { normalizeLocale, stripLocalePrefix, withLocalePrefix } from "@/i18n/routing";
import { useCartStore } from "@/features/cart";
import { RESERVED_TENANT_SLUGS } from "../constants";
import { useCurrentTenantQuery } from "../hooks/useTenantQueries";
import { useTenantStore, getFallbackTenantConfigByDomain } from "../store/useTenantStore";
import { resolveEffectiveLocales } from "../lib/localeResolution";
import {
  DEFAULT_TYPOGRAPHY_PRESET,
  applyTypographyPresetToRoot,
} from "../lib/typographyPresets";
import { isPlatformHost, setApiClientLocale } from "@/shared/lib/tenant-context";
import { useTenantHost } from "@/shared/lib/tenant-host-context";

function TenantThemeEffect() {
  const pathname = usePathname();
  const router = useRouter();
  const host = useTenantHost();
  const isPlatform = isPlatformHost(host);

  const { locale: parsedLocale, pathnameWithoutLocale } = stripLocalePrefix(pathname || "/");
  const currentLocale = normalizeLocale(parsedLocale);
  const rawSlug = pathnameWithoutLocale.split("/").filter(Boolean)[0];
  const activeSlug =
    rawSlug && !RESERVED_TENANT_SLUGS.has(rawSlug.toLowerCase())
      ? rawSlug
      : undefined;

  const setTenantSlug = useTenantStore((s) => s.setTenantSlug);
  const setCurrentTenant = useTenantStore((s) => s.setCurrentTenant);
  const syncTenantContext = useCartStore((s) => s.syncTenantContext);
  const selectedBranchId = useCartStore((s) => s.branchId);
  const { data: tenant } = useCurrentTenantQuery(activeSlug);

  useEffect(() => {
    if (activeSlug) {
      setTenantSlug(activeSlug);
    } else if (pathnameWithoutLocale === "/" && isPlatform) {
      setTenantSlug(null);
    } else if (!isPlatform && !activeSlug) {
      const fallback = getFallbackTenantConfigByDomain(host);
      if (fallback?.slug) {
        setTenantSlug(fallback.slug);
      }
    }
  }, [activeSlug, pathnameWithoutLocale, isPlatform, host, setTenantSlug]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;

    const effectiveTenant = tenant || (!isPlatform ? getFallbackTenantConfigByDomain(host) : null);

    if (effectiveTenant && (activeSlug || !isPlatform)) {
      setCurrentTenant(effectiveTenant);
      const currentBranchId = useCartStore.getState().branchId;
      const activeBranch =
        effectiveTenant.branches?.find((b) => b.id === currentBranchId) ??
        effectiveTenant.branches?.[0];
      const resolvedDeliveryFee =
        activeBranch?.effectiveDeliveryFee ?? effectiveTenant.baseDeliveryFee ?? 1.5;

      syncTenantContext(
        effectiveTenant.slug,
        resolvedDeliveryFee,
        activeBranch ? { id: activeBranch.id, name: activeBranch.name } : undefined
      );

      if (effectiveTenant.brandPrimaryColor) {
        root.style.setProperty("--brand-primary", effectiveTenant.brandPrimaryColor);
      }
      if (effectiveTenant.brandPrimaryHoverColor) {
        root.style.setProperty(
          "--brand-primary-hover",
          effectiveTenant.brandPrimaryHoverColor
        );
      }
      if (effectiveTenant.brandAccentColor) {
        root.style.setProperty("--brand-accent", effectiveTenant.brandAccentColor);
      }

      applyTypographyPresetToRoot(root, effectiveTenant.typographyPreset);

      document.title = `${effectiveTenant.name} | ${effectiveTenant.tagline}`;

      // Forzar idioma permitido si el visitante accedió a un locale deshabilitado para este comercio/sucursal
      if (tenant && (activeSlug || !isPlatform)) {
        const effectiveLocales = resolveEffectiveLocales(tenant, activeBranch);
        if (!effectiveLocales.supportedLocales.includes(currentLocale)) {
          setApiClientLocale(effectiveLocales.defaultLocale);
          const search = typeof window !== "undefined" ? window.location.search : "";
          const hash = typeof window !== "undefined" ? window.location.hash : "";
          const localizedPath = withLocalePrefix(
            pathnameWithoutLocale,
            effectiveLocales.defaultLocale
          );
          router.replace(`${localizedPath}${search}${hash}`);
        }
      }
    } else if (pathnameWithoutLocale === "/" && isPlatform) {
      setCurrentTenant(null);
      root.style.setProperty("--brand-primary", "#E4002B");
      root.style.setProperty("--brand-primary-hover", "#C40024");
      root.style.setProperty("--brand-accent", "#F59E0B");
      applyTypographyPresetToRoot(root, DEFAULT_TYPOGRAPHY_PRESET);
      document.title = "Mesafy | Gestión Gastronómica, Salón & Pedidos";
    }
  }, [
    tenant,
    activeSlug,
    pathnameWithoutLocale,
    isPlatform,
    host,
    selectedBranchId,
    currentLocale,
    router,
    syncTenantContext,
    setCurrentTenant,
  ]);

  return null;
}

export function TenantThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <TenantThemeEffect />
      </Suspense>
      {children}
    </>
  );
}
