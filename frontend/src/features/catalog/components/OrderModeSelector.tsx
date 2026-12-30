"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Motorbike, Building2, ArrowRight } from "lucide-react";
import { useCartStore } from "@/features/cart";
import {
  useCurrentTenantQuery,
  getStorefrontCapabilities,
} from "@/features/tenant";
import { useIsMounted } from "@/shared/hooks/useIsMounted";

export function OrderModeSelector() {
  const t = useTranslations("catalog.orderMode");
  const isMounted = useIsMounted();
  const rawDeliveryType = useCartStore((s) => s.deliveryType);
  const deliveryType = isMounted ? rawDeliveryType : "delivery";
  const setDeliveryType = useCartStore((s) => s.setDeliveryType);
  const { data: tenant } = useCurrentTenantQuery();
  const capabilities = getStorefrontCapabilities(tenant?.storefrontMode);

  if (!capabilities.canOrderOnline) {
    return null;
  }

  const brandName = tenant?.name || t("restaurantFallback");
  const enableDelivery = tenant?.enableDelivery ?? true;
  const enableTakeout = tenant?.enableTakeout ?? true;

  const handleSelectMode = (type: "delivery" | "takeout") => {
    setDeliveryType(type);
    const catalogElement = document.getElementById("catalogo");
    if (catalogElement) {
      catalogElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="w-full text-center py-1 sm:py-3">
      <div className="max-w-[760px] mx-auto space-y-3.5 sm:space-y-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-text-strong font-display">
          {t("title")}
        </h2>

        <div
          className={`grid gap-3 sm:gap-5 w-full max-w-[360px] sm:max-w-none mx-auto ${
            enableDelivery && enableTakeout ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {enableDelivery && (
            <button
              type="button"
              onClick={() => handleSelectMode("delivery")}
              className={`group relative overflow-hidden py-4 px-5 sm:py-5 sm:px-6 rounded-2xl sm:rounded-3xl flex items-center justify-between sm:justify-start gap-4 text-left transition-all active:scale-98 bg-brand-primary hover:bg-brand-primary-hover text-white cursor-pointer ${
                deliveryType === "delivery"
                  ? "shadow-md sm:shadow-xl ring-2 ring-brand-primary/20 scale-[1.01]"
                  : "shadow-xs sm:shadow-md hover:shadow-lg opacity-90 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <Motorbike className="w-8 h-8 sm:w-10 sm:h-10 text-white shrink-0 group-hover:scale-105 transition-transform" />
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-bold tracking-wider uppercase text-white/85 block leading-tight truncate">
                    {brandName}
                  </span>
                  <span className="text-xl sm:text-2xl md:text-3xl font-extrabold uppercase tracking-normal block leading-tight text-white font-display">
                    {t("delivery")}
                  </span>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-white/80 sm:hidden shrink-0" />
            </button>
          )}

          {enableTakeout && (
            <button
              type="button"
              onClick={() => handleSelectMode("takeout")}
              className={`group relative overflow-hidden py-4 px-5 sm:py-5 sm:px-6 rounded-2xl sm:rounded-3xl flex items-center justify-between sm:justify-start gap-4 text-left transition-all active:scale-98 bg-brand-primary hover:bg-brand-primary-hover text-white cursor-pointer ${
                deliveryType === "takeout"
                  ? "shadow-md sm:shadow-xl ring-2 ring-brand-primary/20 scale-[1.01]"
                  : "shadow-xs sm:shadow-md hover:shadow-lg opacity-90 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <Building2 className="w-8 h-8 sm:w-10 sm:h-10 text-white shrink-0 group-hover:scale-105 transition-transform" />
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-bold tracking-wider uppercase text-white/85 block leading-tight truncate">
                    {brandName}
                  </span>
                  <span className="text-xl sm:text-2xl md:text-3xl font-extrabold uppercase tracking-normal block leading-tight text-white font-display">
                    {t("takeout")}
                  </span>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-white/80 sm:hidden shrink-0" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
