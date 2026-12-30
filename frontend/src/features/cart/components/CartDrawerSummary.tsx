"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { useCartStore } from "../store/useCartStore";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";
import { trackCurrentStorefrontMetaEvent } from "@/shared/lib/meta-pixel";
import { WhatsAppIcon } from "@/shared/components/WhatsAppIcon";
import { buildWhatsAppOrderUrl } from "@/features/tenant/lib/whatsappUrlBuilder";

interface CartDrawerSummaryProps {
  enableDelivery?: boolean;
  enableTakeout?: boolean;
  branchDeliveryFee?: number | null;
  checkoutViaWhatsApp?: boolean;
  whatsAppPhone?: string | null;
  tenantName?: string | null;
  branchName?: string | null;
  currencyCode?: string | null;
}

export function CartDrawerSummary({
  enableDelivery = true,
  enableTakeout = true,
  branchDeliveryFee,
  checkoutViaWhatsApp = false,
  whatsAppPhone,
  tenantName,
  branchName,
  currencyCode,
}: CartDrawerSummaryProps = {}) {
  const t = useTranslations("cart");
  const router = useRouter();
  const routes = useTenantRoutes();

  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getDeliveryFee = useCartStore((s) => s.getDeliveryFee);
  const items = useCartStore((s) => s.items);
  const discountAmount = useCartStore((s) => s.discountAmount);
  const deliveryType = useCartStore((s) => s.deliveryType);
  const closeCart = useCartStore((s) => s.closeCart);

  const subtotal = getSubtotal();
  const productsTotal = Math.max(0, subtotal - discountAmount);

  // Regla inteligente según capacidades reales del tenant y tarifa de la sucursal activa:
  // - Solo Delivery: no hay elección de retiro, se muestra envío estimado real de la sucursal.
  // - Solo Retiro o usuario ya eligió retiro: Retiro en local Gratis.
  // - Ambos habilitados: no se adelanta cobro de envío hasta que el cliente elija en checkout.
  const isDeliveryOnly = enableDelivery && !enableTakeout;
  const isTakeoutSelectedOrOnly =
    (!enableDelivery && enableTakeout) ||
    (enableTakeout && deliveryType === "takeout");

  const effectiveDeliveryFee = checkoutViaWhatsApp
    ? 0
    : isDeliveryOnly
      ? typeof branchDeliveryFee === "number"
        ? branchDeliveryFee
        : getDeliveryFee()
      : 0;

  const displayTotal = productsTotal + effectiveDeliveryFee;

  const whatsAppOrderUrl = checkoutViaWhatsApp
    ? buildWhatsAppOrderUrl({
        phone: whatsAppPhone,
        tenantName,
        branchName,
        items: items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          modifiers: item.selectedModifiers.map((m) => ({
            name: m.name,
            additionalPrice: m.price,
          })),
        })),
        subtotal: productsTotal,
        currencyCode: currencyCode ?? "USD",
      })
    : null;

  const handleCheckout = () => {
    trackCurrentStorefrontMetaEvent("InitiateCheckout", {
      value: Number(displayTotal.toFixed(2)),
      content_ids: items.map((i) => String(i.productId)),
      content_type: "product",
      num_items: items.reduce((acc, i) => acc + i.quantity, 0),
    });
    if (checkoutViaWhatsApp) {
      if (whatsAppOrderUrl && typeof window !== "undefined") {
        window.open(whatsAppOrderUrl, "_blank", "noopener,noreferrer");
      }
      closeCart();
      return;
    }
    closeCart();
    router.push(routes.getCheckoutHref());
  };

  return (
    <div className="pt-2 space-y-4">
      <div className="space-y-2 text-sm sm:text-base text-text-muted">
        <div className="flex items-center justify-between">
          <span>{t("subtotal")}</span>
          <span className="font-mono font-bold text-text-strong tabular-nums">
            ${subtotal.toFixed(2)}
          </span>
        </div>

        {!checkoutViaWhatsApp && (
          <div className="flex items-center justify-between">
            <span>
              {isDeliveryOnly
                ? t("estimatedDelivery")
                : isTakeoutSelectedOrOnly
                ? t("localPickup")
                : t("delivery")}
            </span>
            <span
              className={
                isDeliveryOnly
                  ? "font-mono font-bold text-text-strong tabular-nums"
                  : "font-semibold text-text-muted"
              }
            >
              {isDeliveryOnly
                ? effectiveDeliveryFee > 0
                  ? `$${effectiveDeliveryFee.toFixed(2)}`
                  : t("free")
                : isTakeoutSelectedOrOnly
                ? t("free")
                : t("selectedAtCheckout")}
            </span>
          </div>
        )}

        {discountAmount > 0 && (
          <div className="flex items-center justify-between text-brand-primary font-semibold">
            <span>{t("appliedDiscount")}</span>
            <span className="font-mono font-bold tabular-nums">
              -${discountAmount.toFixed(2)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2.5 border-t border-surface-border text-lg font-black text-text-strong font-display uppercase tracking-wide">
          <span>
            {isDeliveryOnly || isTakeoutSelectedOrOnly
              ? t("orderTotal")
              : t("orderSubtotal")}
          </span>
          <span className="font-mono font-black text-2xl text-text-strong tabular-nums">
            ${displayTotal.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="pt-1">
        {checkoutViaWhatsApp ? (
          <button
            type="button"
            onClick={handleCheckout}
            disabled={!whatsAppOrderUrl}
            className="w-full h-14 py-4 px-6 rounded-full bg-[#25D366] hover:bg-[#20ba5a] disabled:opacity-50 text-white flex items-center justify-between font-display font-black text-base sm:text-lg uppercase tracking-wider shadow-lg hover:shadow-xl transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>Pedir por WhatsApp</span>
            </div>
            <span className="font-mono text-lg sm:text-xl font-black tabular-nums">
              ${displayTotal.toFixed(2)}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCheckout}
            className="w-full h-14 py-4 px-6 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white flex items-center justify-between font-display font-black text-base sm:text-lg uppercase tracking-wider shadow-lg hover:shadow-xl transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span>{isDeliveryOnly || isTakeoutSelectedOrOnly ? t("goToPay") : t("continue")}</span>
              <ArrowRight className="w-5 h-5" />
            </div>
            <span className="font-mono text-lg sm:text-xl font-black tabular-nums">
              ${displayTotal.toFixed(2)}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
