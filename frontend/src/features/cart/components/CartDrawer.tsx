"use client";

import React, { useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { X, Store, ShoppingBag } from "lucide-react";
import { useCartStore } from "../store/useCartStore";
import {
  useCurrentTenantQuery,
  getStorefrontCapabilities,
  resolveWhatsAppPhone,
} from "@/features/tenant";
import { getBranchOperatingStatus } from "@/shared/lib/schedule";
import { ScrollArea } from "@/shared/components";
import { CartEmptyState } from "./CartEmptyState";
import { CartDrawerItem } from "./CartDrawerItem";
import { CartDrawerCoupon } from "./CartDrawerCoupon";
import { CartDrawerSummary } from "./CartDrawerSummary";

export function CartDrawer() {
  const t = useTranslations("cart");
  const isCartOpen = useCartStore((s) => s.isCartOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const branchId = useCartStore((s) => s.branchId);
  const branchName = useCartStore((s) => s.branchName);
  const tenantSlug = useCartStore((s) => s.tenantSlug);

  const { data: tenant } = useCurrentTenantQuery(tenantSlug);
  const capabilities = getStorefrontCapabilities(tenant?.storefrontMode);

  // Obtener sucursal activa priorizando branchId (clave estable en comercios multi-sucursal)
  const activeBranch =
    tenant?.branches?.find((b) => branchId !== null && b.id === branchId) ||
    tenant?.branches?.find(
      (b) => b.name.toLowerCase() === branchName?.toLowerCase()
    ) ||
    tenant?.branches?.[0];

  const openingTime = activeBranch?.openingTime || "10:30";
  const closingTime = activeBranch?.closingTime || "21:30";
  const opStatus = getBranchOperatingStatus(openingTime, closingTime);

  // Cierre mediante tecla Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeCart();
      }
    },
    [closeCart]
  );

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCartOpen, handleKeyDown]);

  if (!isCartOpen || !capabilities.canUseCart) {
    return null;
  }

  const hasMultipleBranches = (tenant?.branches?.length ?? 0) > 1;
  const ENABLE_CART_COUPONS = false; // Desactivado temporalmente según solicitud
  const cleanBranchName = branchName
    ? branchName.replace(/^Sucursal\s*/i, "").replace(/^Matriz\s*/i, "").trim()
    : t("mainBranch");
  const branchTitle = branchName?.toLowerCase().startsWith("sucursal")
    ? branchName
    : t("branchPrefix", { name: cleanBranchName });
  const itemCount = items.reduce((acc, it) => acc + it.quantity, 0);
  const hasSubheaderContent = hasMultipleBranches || ENABLE_CART_COUPONS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200"
    >
      {/* Backdrop difuminado con mayor contraste */}
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-neutral-950/70 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      {/* Panel Deslizante Lateral (Drawer Ampliado con Bordes Exteriores Redondeados) */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-6">
        <div className="w-screen max-w-full sm:max-w-xl md:max-w-2xl lg:max-w-[680px] xl:max-w-[720px] bg-surface-card rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none shadow-2xl flex flex-col justify-between overflow-hidden">
          {/* 1. Cabecera Fija */}
          <div className="px-5 sm:px-8 py-4 border-b border-surface-border flex items-center justify-between bg-surface-card shrink-0">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-6 h-6 text-brand-primary stroke-[2.2] shrink-0" />
              <div>
                <h2
                  id="cart-drawer-title"
                  className="font-display font-black text-2xl uppercase tracking-wider text-text-strong leading-none"
                >
                  {t("title")}
                </h2>
                <span className="text-sm font-semibold text-text-muted mt-0.5 block">
                  {itemCount} {itemCount === 1 ? t("itemSingular") : t("itemPlural")}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={closeCart}
              className="w-10 h-10 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong bg-surface-canvas hover:bg-surface-card-hover shadow-2xs transition-colors cursor-pointer active:scale-95"
              aria-label={t("closeAria")}
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>

          {/* 2. Cuerpo del Carrito */}
          {items.length === 0 ? (
            <CartEmptyState tenantSlug={tenantSlug} />
          ) : (
            <div className="flex-1 min-h-0 flex flex-col">
              {/* Subcabecera de Sucursal, Cupón y Alerta de Horario */}
              {hasSubheaderContent && (
                <div className="p-5 sm:p-8 pb-3 space-y-3 shrink-0">
                  {/* Selector/Aviso de Sucursal: Solo necesario cuando el comercio opera múltiples sucursales */}
                  {hasMultipleBranches && (
                    <div className="flex items-center justify-between bg-surface-canvas p-3 sm:p-3.5 rounded-2xl shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Store className="w-4 h-4 text-brand-primary shrink-0" />
                        <span className="font-display font-black text-base uppercase tracking-wide text-text-strong truncate">
                          {branchTitle}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full shrink-0 ${
                          opStatus.isOpen
                            ? "bg-status-success-bg text-status-success"
                            : "bg-status-warning-bg text-status-warning"
                        }`}
                      >
                        {opStatus.isOpen ? t("kitchenOpen") : t("closed")}
                      </span>
                    </div>
                  )}

                  {/* Módulo de Cupón / Billetera (desactivado temporalmente) */}
                  {ENABLE_CART_COUPONS && <CartDrawerCoupon />}
                </div>
              )}

              {/* Área Desplazable de Productos con ScrollArea */}
              <ScrollArea
                className="flex-1 px-5 sm:px-8 min-h-0"
                viewportClassName="space-y-3"
                scrollShadows
              >
                <div className={`space-y-3 ${hasSubheaderContent ? "pt-1" : "pt-4 sm:pt-6"}`}>
                  {/* Aviso cuando la cocina está cerrada: se mantiene arriba dentro del scroll para no tapar la lista */}
                  {!opStatus.isOpen && (
                    <div className="p-3.5 rounded-2xl text-sm leading-relaxed flex items-center gap-2.5 shadow-2xs bg-brand-primary text-white">
                      <span className="leading-relaxed">
                        {t("closedNotice", { opening: openingTime, closing: closingTime })}
                      </span>
                    </div>
                  )}

                  {items.map((item) => (
                    <CartDrawerItem key={item.cartItemId} item={item} />
                  ))}
                </div>
              </ScrollArea>

              {/* 3. Resumen y Botón de Checkout Sticky */}
              <div
                className="px-5 sm:px-8 pb-6 pt-2 border-t border-surface-border bg-surface-canvas shrink-0"
                style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
              >
                <CartDrawerSummary
                  enableDelivery={tenant?.enableDelivery ?? true}
                  enableTakeout={tenant?.enableTakeout ?? true}
                  branchDeliveryFee={activeBranch?.baseDeliveryFeeOverride ?? tenant?.baseDeliveryFee}
                  checkoutViaWhatsApp={capabilities.checkoutViaWhatsApp}
                  whatsAppPhone={resolveWhatsAppPhone(activeBranch, tenant)}
                  tenantName={tenant?.name}
                  branchName={hasMultipleBranches ? activeBranch?.name : null}
                  currencyCode={tenant?.currencyCode}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

