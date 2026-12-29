"use client";

import React from "react";
import { ShoppingBag, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCartStore } from "../store/useCartStore";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";

interface CartEmptyStateProps {
  tenantSlug: string;
}

export function CartEmptyState({ tenantSlug }: CartEmptyStateProps) {
  const t = useTranslations("cart");
  const closeCart = useCartStore((s) => s.closeCart);
  const routes = useTenantRoutes(tenantSlug || undefined);
  const catalogHref = routes.getCatalogHref();

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
      <div className="flex items-center justify-center text-text-muted">
        <ShoppingBag className="w-12 h-12 stroke-[1.5]" />
      </div>

      <div className="space-y-1.5 max-w-xs">
        <h3 className="font-display font-black text-2xl uppercase tracking-wide text-text-strong">
          {t("emptyTitle")}
        </h3>
        <p className="text-sm text-text-muted leading-relaxed">
          {t("emptySubtitle")}
        </p>
      </div>

      <Link
        href={catalogHref}
        onClick={closeCart}
        className="inline-flex items-center gap-2 px-7 py-3.5 min-h-[48px] rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-base font-black font-display uppercase tracking-wider transition-all active:scale-95 shadow-md"
      >
        <span>{t("exploreMenu")}</span>
        <ArrowRight className="w-5 h-5" />
      </Link>
    </div>
  );
}
