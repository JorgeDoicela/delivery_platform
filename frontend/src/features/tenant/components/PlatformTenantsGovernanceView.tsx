"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { useTenantStore } from "../store/useTenantStore";
import { useAuthStore, UserRole } from "@/features/auth";
import {
  usePlatformTenantsQuery,
  useToggleTenantStatusMutation,
  useUpdateTenantStorefrontModeMutation,
} from "../hooks/useTenantQueries";
import { CreateTenantModal } from "./CreateTenantModal";
import {
  STOREFRONT_MODE_OPTIONS,
  getStorefrontModeMeta,
  normalizeStorefrontMode,
} from "../lib/storefrontCapabilities";
import { StorefrontMode } from "@/shared/types/api";

export function PlatformTenantsGovernanceView() {
  const t = useTranslations("admin.superadmin");
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, error, refetch } = usePlatformTenantsQuery();
  const toggleStatusMutation = useToggleTenantStatusMutation();
  const updateModeMutation = useUpdateTenantStorefrontModeMutation();
  const activeTenantSlug = useTenantStore((s) => s.tenantSlug);
  const setTenantSlug = useTenantStore((s) => s.setTenantSlug);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const isRestrictedRole =
    Boolean(user) &&
    user?.role !== "SuperAdmin" &&
    user?.role !== UserRole.SuperAdmin &&
    !user?.roles?.includes("SuperAdmin");

  if (isRestrictedRole) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center max-w-lg mx-auto gap-4">
        <h2 className="text-xl font-black uppercase tracking-tight text-text-strong font-display">
          Acceso Restringido a SuperAdmin
        </h2>
        <p className="text-sm text-text-muted">
          Tu cuenta actual pertenece al ámbito operativo de franquicia ({user?.email}). El aprovisionamiento global de comercios está reservado para el SuperAdmin de la plataforma.
        </p>
        <Link
          href="/admin/personalizacion"
          className="min-h-[44px] px-5 py-2.5 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-bold uppercase tracking-wider font-display inline-flex items-center gap-2"
        >
          <span>Ir al Panel de mi Franquicia</span>
        </Link>
      </div>
    );
  }

  const tenants = data?.tenants ?? [];
  const activeCount = tenants.filter((t) => t.isActive).length;
  const totalBranches = tenants.reduce((acc, t) => acc + t.branchesCount, 0);
  const totalProducts = tenants.reduce((acc, t) => acc + t.productsCount, 0);

  const handleToggleStatus = async (
    tenantId: string,
    slug: string,
    currentActive: boolean,
    name: string
  ) => {
    try {
      await toggleStatusMutation.mutateAsync({
        tenantId,
        isActive: !currentActive,
      });
      if (currentActive && slug === activeTenantSlug) {
        const fallbackTenant = tenants.find((t) => t.id !== tenantId && t.isActive);
        setTenantSlug(fallbackTenant?.slug ?? "la-granjita");
      }
      setBannerNotice(
        `El estado operativo de "${name}" se actualizó a ${!currentActive ? "ACTIVO" : "SUSPENDIDO"}.`
      );
    } catch {
      setBannerNotice(`No se pudo cambiar el estado del comercio "${name}".`);
    }
  };

  const handleStorefrontModeChange = async (
    tenantId: string,
    name: string,
    nextMode: StorefrontMode
  ) => {
    try {
      await updateModeMutation.mutateAsync({
        tenantId,
        storefrontMode: nextMode,
      });
      const modeMeta = getStorefrontModeMeta(nextMode);
      setBannerNotice(
        `El modo de vitrina de "${name}" se actualizó a "${modeMeta.label}".`
      );
    } catch {
      setBannerNotice(
        `No se pudo actualizar el modo de vitrina del comercio "${name}".`
      );
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 gap-3 text-text-muted">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
        <p className="text-sm font-bold uppercase tracking-widest font-mono">
          Cargando directorio global de comercios SaaS...
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center max-w-lg mx-auto gap-4">
        <h2 className="text-xl font-black uppercase tracking-tight text-text-strong font-display">
          Error al consultar los comercios de la plataforma
        </h2>
        <p className="text-sm text-text-muted">
          {error instanceof Error
            ? error.message
            : "Verifica que el backend .NET 8 esté activo en el puerto 5005."}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="min-h-[44px] px-5 py-2.5 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-bold uppercase tracking-wider font-display inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Reintentar conexión</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pr-1 space-y-6 pb-10">
      {/* Cabecera de Gobernanza Global SaaS (Soporte Modo Claro y Oscuro) */}
      <div className="bg-surface-card border border-surface-border rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-xs transition-colors duration-200">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-primary block mb-1 font-display">
            CONSOLA SUPERADMIN • GOBERNANZA MULTI-MARCA
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight text-text-strong font-display">
            {t("title")}
          </h1>
          <p className="text-sm text-text-muted mt-1.5 max-w-2xl font-sans leading-relaxed">
            Administra el ciclo de vida de cada restaurante en la plataforma: afilia nuevos comercios con su propia sucursal matriz, catálogo independiente, colores corporativos y cuenta de administración.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto shrink-0">
          <div
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-surface-border bg-surface-card text-sm font-bold uppercase tracking-wider font-display text-text-strong shadow-xs min-h-[44px] select-none"
            title="Gobernanza sincronizada automáticamente en tiempo real"
          >
            <span className="w-2 h-2 rounded-full bg-status-success animate-pulse" />
            <span>En Línea</span>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-sm font-black uppercase tracking-wider font-display transition-all cursor-pointer shadow-md active:scale-95 text-center min-h-[44px]"
          >
            + Afiliar Nuevo Restaurante
          </button>
        </div>
      </div>

      {bannerNotice && (
        <div className="bg-surface-card border border-surface-border rounded-2xl px-5 py-3.5 flex items-center justify-between text-sm text-text-strong font-medium shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-brand-primary shrink-0" />
            <span>{bannerNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="min-h-[44px] px-2 text-sm uppercase tracking-wider font-bold text-text-muted hover:text-text-strong cursor-pointer ml-4"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Tarjetas de Métricas Globales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-card border border-surface-border rounded-2xl p-5 shadow-xs transition-colors duration-200">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted block">
            Total Marcas Registradas
          </span>
          <div className="text-2xl font-black text-text-strong font-mono tabular-nums mt-1">
            {tenants.length}
          </div>
          <span className="text-sm text-text-muted mt-1 block font-sans">
            {activeCount} activas en tienda pública
          </span>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-2xl p-5 shadow-xs transition-colors duration-200">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted block">
            Sucursales Georreferenciadas
          </span>
          <div className="text-2xl font-black text-text-strong font-mono tabular-nums mt-1">
            {totalBranches}
          </div>
          <span className="text-sm text-text-muted mt-1 block font-sans">
            Con geocerca PostGIS activa
          </span>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-2xl p-5 shadow-xs transition-colors duration-200">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted block">
            Productos en Catálogos
          </span>
          <div className="text-2xl font-black text-text-strong font-mono tabular-nums mt-1">
            {totalProducts}
          </div>
          <span className="text-sm text-text-muted mt-1 block font-sans">
            Aislados por TenantId
          </span>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-2xl p-5 shadow-xs transition-colors duration-200">
          <span className="text-xs font-bold uppercase tracking-wider text-text-muted block">
            Contexto Activo en Consola
          </span>
          <div className="text-lg font-black text-brand-primary font-mono mt-1 truncate">
            {activeTenantSlug}
          </div>
          <span className="text-sm text-text-muted mt-1 block font-sans">
            Header X-Tenant-Slug sincronizado
          </span>
        </div>
      </div>

      {/* Grilla de Comercios de la Plataforma */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {tenants.map((tenant) => {
          const isCurrentContext = tenant.slug === activeTenantSlug;

          return (
            <article
              key={tenant.id}
              className={`bg-surface-card rounded-3xl border transition-all flex flex-col justify-between overflow-hidden p-6 sm:p-7 shadow-xs hover:shadow-md ${
                isCurrentContext
                  ? "border-brand-primary ring-2 ring-brand-primary/20"
                  : "border-surface-border hover:border-surface-border-subtle"
              }`}
            >
              <div>
                {/* Cabecera de la Tarjeta */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-text-strong font-display leading-tight">
                      {tenant.name}
                    </h2>
                    {isCurrentContext && (
                      <span className="text-xs font-bold font-mono uppercase tracking-wider text-brand-primary block mt-0.5">
                        • Contexto Activo
                      </span>
                    )}
                    <p className="text-sm font-mono text-text-muted mt-1">
                      slug: <strong className="text-text-strong">{tenant.slug}</strong>
                      {tenant.taxId ? ` • RUC: ${tenant.taxId}` : ""}
                    </p>
                  </div>

                  <span
                    className={`text-xs font-bold font-mono uppercase tracking-wider shrink-0 ${
                      tenant.isActive ? "text-status-success" : "text-status-danger"
                    }`}
                  >
                    {tenant.isActive ? "Activo" : "Suspendido"}
                  </span>
                </div>

                <p className="text-sm text-text-muted mt-3 line-clamp-2 min-h-[2.5rem] font-sans leading-relaxed">
                  {tenant.description || tenant.tagline}
                </p>

                {/* Ficha técnica del tenant */}
                <div className="bg-surface-canvas rounded-2xl p-4 border border-surface-border space-y-2.5 text-sm font-mono my-5">
                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">TenantAdmin:</span>
                    <span className="text-text-strong font-semibold truncate max-w-[200px]">
                      {tenant.adminEmail}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Sucursales / Menú:</span>
                    <span className="text-text-strong font-semibold">
                      {tenant.branchesCount} {tenant.branchesCount === 1 ? "local" : "locales"} • {tenant.productsCount} ítems
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-text-muted">Tarifa envío base:</span>
                    <span className="text-text-strong font-bold tabular-nums">
                      ${tenant.baseDeliveryFee.toFixed(2)}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-surface-border space-y-1.5 font-sans">
                    <label
                      htmlFor={`storefront-mode-${tenant.id}`}
                      className="block text-xs font-bold uppercase tracking-wider text-text-muted"
                    >
                      Modo de Vitrina (Plan)
                    </label>
                    <select
                      id={`storefront-mode-${tenant.id}`}
                      value={normalizeStorefrontMode(tenant.storefrontMode)}
                      disabled={updateModeMutation.isPending}
                      onChange={(e) =>
                        handleStorefrontModeChange(
                          tenant.id,
                          tenant.name,
                          Number(e.target.value) as StorefrontMode
                        )
                      }
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-surface-card border border-surface-border text-sm font-semibold text-text-strong focus:outline-none focus:border-brand-primary cursor-pointer"
                    >
                      {STOREFRONT_MODE_OPTIONS.map((opt) => (
                        <option key={opt.mode} value={opt.mode}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {tenant.customDomain && (
                    <div className="flex items-center justify-between pt-2 border-t border-surface-border">
                      <span className="text-text-muted">Dominio propio:</span>
                      <span className="text-brand-accent font-bold truncate max-w-[200px]">
                        {tenant.customDomain}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Acciones de Gobernanza por Tenant */}
              <div className="pt-4 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setTenantSlug(tenant.slug);
                      setBannerNotice(
                        `Contexto operativo cambiado a "${tenant.name}" (${tenant.slug}).`
                      );
                    }}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-full bg-surface-canvas hover:bg-surface-card-hover text-text-strong border border-surface-border text-sm font-bold uppercase tracking-wider font-display transition-colors cursor-pointer min-h-[44px] text-center"
                  >
                    Gestionar
                  </button>

                  <Link
                    href={`/${tenant.slug}`}
                    onClick={() => setTenantSlug(tenant.slug)}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-full border border-surface-border bg-surface-card hover:bg-surface-canvas text-text-strong text-sm font-bold uppercase tracking-wider font-display transition-colors min-h-[44px] text-center"
                  >
                    Ver Tienda
                  </Link>
                </div>

                <button
                  type="button"
                  disabled={toggleStatusMutation.isPending}
                  onClick={() =>
                    handleToggleStatus(
                      tenant.id,
                      tenant.slug,
                      tenant.isActive,
                      tenant.name
                    )
                  }
                  className={`w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 rounded-full text-sm font-bold uppercase tracking-wider font-display transition-colors cursor-pointer border min-h-[44px] ${
                    tenant.isActive
                      ? "border-red-500/30 text-red-500 hover:bg-red-500/10"
                      : "border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                  }`}
                >
                  {tenant.isActive ? "Suspender" : "Activar"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <CreateTenantModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={(createdSlug) => {
          setTenantSlug(createdSlug);
          setBannerNotice(
            `Nuevo comercio "${createdSlug}" aprovisionado exitosamente con sucursal matriz, catálogo inicial y usuario TenantAdmin.`
          );
        }}
      />
    </div>
  );
}
