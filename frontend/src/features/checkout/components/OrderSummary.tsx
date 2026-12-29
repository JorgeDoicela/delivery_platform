"use client";

import { useTranslations } from "next-intl";
import { useCartStore } from "@/features/cart";
import { formatCurrency } from "@/shared/lib/utils";
import { ScrollArea } from "@/shared/components";
import { Trash2, Plus, Minus, ShoppingBag, Truck, Store } from "lucide-react";
import Link from "next/link";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";

export function OrderSummary() {
  const t = useTranslations("checkout.summary");
  const routes = useTenantRoutes();
  const items = useCartStore((s) => s.items);
  const deliveryType = useCartStore((s) => s.deliveryType);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getDeliveryFee = useCartStore((s) => s.getDeliveryFee);
  const getTotal = useCartStore((s) => s.getTotal);

  const subtotal = getSubtotal();
  const deliveryFee = getDeliveryFee();
  const total = getTotal();

  if (items.length === 0) {
    return (
      <div className="bg-surface-card rounded-3xl border border-surface-border p-8 text-center space-y-4 shadow-sm">
        <div className="flex items-center justify-center text-text-subtle mx-auto">
          <ShoppingBag className="w-12 h-12 stroke-[1.5]" />
        </div>
        <div>
          <h3 className="font-bold text-text-strong text-xl font-display uppercase tracking-wide">
            {t("emptyTitle")}
          </h3>
          <p className="text-sm text-text-muted mt-1 leading-relaxed">
            {t("emptySubtitle")}
          </p>
        </div>
        <Link
          href={routes.getCatalogHref()}
          className="inline-flex items-center justify-center bg-brand-primary hover:bg-brand-primary-hover text-white text-base font-black uppercase tracking-wider py-3.5 px-7 min-h-[48px] rounded-full shadow-md transition-all active:scale-95 cursor-pointer font-display"
        >
          {t("exploreMenu")}
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-surface-card rounded-2xl sm:rounded-3xl border border-surface-border p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-surface-border-subtle">
        <h3 className="text-base sm:text-lg font-bold uppercase tracking-wider text-text-strong font-display">
          {t("title")}
        </h3>
        <span className="inline-flex items-center gap-1.5 text-sm text-text-strong font-bold uppercase tracking-wider font-display">
          {deliveryType === "delivery" ? (
            <>
              <Truck className="w-4 h-4 text-brand-primary" />
              <span>{t("delivery")}</span>
            </>
          ) : (
            <>
              <Store className="w-4 h-4 text-status-success" />
              <span>{t("takeout")}</span>
            </>
          )}
        </span>
      </div>

      {/* Lista de Productos en el Carrito (ScrollArea Ergonómico) */}
      <ScrollArea
        maxHeight="320px"
        variant="brand"
        scrollShadows
        viewportClassName="divide-y divide-surface-border-subtle space-y-3.5 pr-1"
      >
        {items.map((item) => (
          <div key={item.cartItemId} className="pt-3.5 first:pt-0 space-y-2.5">
            <div className="flex items-start justify-between gap-3 text-sm">
              <div className="flex-1">
                <p className="font-bold text-text-strong text-base">{item.name}</p>
                {item.selectedModifiers.length > 0 && (
                  <ul className="text-xs text-text-muted mt-0.5 space-y-0.5">
                    {item.selectedModifiers.map((mod) => (
                      <li key={mod.id}>
                        • {mod.name}
                        {mod.price > 0 && ` (+${formatCurrency(mod.price)})`}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="text-right">
                <p className="font-bold text-text-strong text-base font-mono tabular-nums">
                  {formatCurrency(item.itemPrice * item.quantity)}
                </p>
                {item.quantity > 1 && (
                  <p className="text-xs text-text-subtle">
                    {t("each", { price: formatCurrency(item.itemPrice) })}
                  </p>
                )}
              </div>
            </div>

            {/* Controles de Cantidad */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-1.5 bg-surface-canvas border border-surface-border rounded-full p-1">
                <button
                  type="button"
                  disabled={item.quantity <= 1}
                  onClick={() => {
                    if (item.quantity > 1) {
                      updateQuantity(item.cartItemId, -1);
                    }
                  }}
                  aria-label={t("decreaseAria", { name: item.name })}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-text-base hover:bg-surface-card-hover cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="min-w-6 text-center font-bold text-text-strong text-sm font-mono tabular-nums">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.cartItemId, 1)}
                  aria-label={t("increaseAria", { name: item.name })}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-text-base hover:bg-surface-card-hover cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => removeItem(item.cartItemId)}
                aria-label={t("removeAria", { name: item.name })}
                className="text-text-subtle hover:text-status-danger p-2 rounded-full transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </ScrollArea>

      {/* Desglose de Totales */}
      <div className="pt-3.5 border-t border-surface-border-subtle space-y-2 text-sm sm:text-base">
        <div className="flex justify-between text-text-base">
          <span>{t("productsSubtotal")}</span>
          <span className="font-semibold text-text-strong tabular-nums font-mono">{formatCurrency(subtotal)}</span>
        </div>

        <div className="flex justify-between text-text-base">
          <span>{t("deliveryFee")}</span>
          <span className="font-semibold text-text-strong tabular-nums font-mono">
            {deliveryFee > 0
              ? formatCurrency(deliveryFee)
              : deliveryType === "takeout"
                ? t("freePickup")
                : t("free")}
          </span>
        </div>

        <div className="pt-3 border-t border-surface-border flex justify-between items-center text-lg font-black text-text-strong font-display uppercase tracking-wide">
          <span>{t("totalToPay")}</span>
          <span className="text-2xl text-brand-primary font-mono tabular-nums">{formatCurrency(total)}</span>
        </div>
      </div>
    </div>
  );
}
