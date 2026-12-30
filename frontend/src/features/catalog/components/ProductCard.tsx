"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { MenuProductDto } from "@/shared/types/api";
import { useCartStore } from "@/features/cart";
import { useIsMounted } from "@/shared/hooks/useIsMounted";
import { formatCurrency } from "@/shared/lib/utils";
import { trackCurrentStorefrontMetaEvent } from "@/shared/lib/meta-pixel";
import { ModifierModal } from "./ModifierModal";
import { Minus, Plus, Trash2 } from "lucide-react";
import {
  useTenantStore,
  getStorefrontCapabilities,
  resolveActiveBranch,
  resolveWhatsAppPhone,
  buildProductInquiryWhatsAppUrl,
} from "@/features/tenant";
import { WhatsAppIcon } from "@/shared/components/WhatsAppIcon";

interface ProductCardProps {
  product: MenuProductDto;
  priority?: boolean;
}

const MAX_INLINE_QUANTITY = 20;

export function hasSelectableModifiers(product: MenuProductDto): boolean {
  return (product.modifierGroups ?? []).some((group) =>
    group.options.some(
      (opt) =>
        opt.isAvailable !== false &&
        !opt.name.trim().toLowerCase().startsWith("sin ")
    )
  );
}

export const ProductCard = React.memo(function ProductCard({
  product,
  priority = false,
}: ProductCardProps) {
  const t = useTranslations("catalog.product");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isMounted = useIsMounted();

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const branchId = useCartStore((s) => s.branchId);
  const tenant = useTenantStore((s) => s.currentTenant);
  const capabilities = getStorefrontCapabilities(tenant?.storefrontMode);
  const isReadOnlyMenu = capabilities.isReadOnlyMenu;
  const activeBranch = useMemo(
    () => resolveActiveBranch(tenant, branchId),
    [tenant, branchId]
  );
  const productWhatsAppHref = useMemo(() => {
    if (!isReadOnlyMenu) return null;
    return buildProductInquiryWhatsAppUrl({
      phone: resolveWhatsAppPhone(activeBranch, tenant),
      tenantName: tenant?.name,
      branchName: (tenant?.branches?.length ?? 0) > 1 ? activeBranch?.name : null,
      productName: product.name,
      productPrice: product.basePrice,
    });
  }, [isReadOnlyMenu, activeBranch, tenant, product.name, product.basePrice]);

  const hasModifiers = useMemo(() => hasSelectableModifiers(product), [product]);
  const plainCartItemId = `${product.id}_`;

  const { plainQuantity, totalQuantity } = useMemo(() => {
    if (!isMounted) {
      return { plainQuantity: 0, totalQuantity: 0 };
    }
    let plain = 0;
    let total = 0;
    for (const item of items) {
      if (item.productId === product.id) {
        total += item.quantity;
        if (item.cartItemId === plainCartItemId) {
          plain += item.quantity;
        }
      }
    }
    return { plainQuantity: plain, totalQuantity: total };
  }, [isMounted, items, product.id, plainCartItemId]);

  // Fallback seguro a imagen de producto por defecto si no viene definida
  const displayImage = product.imageUrl || "/images/shared/placeholders/dish-default.webp";

  const handleDirectAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (hasModifiers) {
      setIsModalOpen(true);
      return;
    }

    addItem({
      productId: product.id,
      name: product.name,
      unitPrice: product.basePrice,
      imageUrl: product.imageUrl,
      quantity: 1,
      selectedModifiers: [],
    });

    trackCurrentStorefrontMetaEvent("AddToCart", {
      value: Number(product.basePrice.toFixed(2)),
      content_name: product.name,
      content_category: product.category,
      content_ids: [String(product.id)],
      content_type: "product",
      num_items: 1,
    });
  };

  const handleDecrement = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    updateQuantity(plainCartItemId, -1);
  };

  const handleIncrement = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (plainQuantity >= MAX_INLINE_QUANTITY) return;
    updateQuantity(plainCartItemId, 1);
  };

  const isInCart = !isReadOnlyMenu && totalQuantity > 0;

  return (
    <>
      <div
        role={isReadOnlyMenu ? undefined : "button"}
        tabIndex={isReadOnlyMenu ? undefined : 0}
        onClick={isReadOnlyMenu ? undefined : () => setIsModalOpen(true)}
        onKeyDown={
          isReadOnlyMenu
            ? undefined
            : (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setIsModalOpen(true);
                }
              }
        }
        aria-label={isReadOnlyMenu ? undefined : t("viewDetailsAria", { name: product.name })}
        className={`group relative flex flex-col justify-between bg-surface-card rounded-2xl sm:rounded-3xl border overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 text-left focus:outline-hidden focus:ring-2 focus:ring-brand-primary ${
          isReadOnlyMenu ? "" : "cursor-pointer"
        } ${
          isInCart
            ? "border-brand-primary/60 hover:border-brand-primary"
            : "border-surface-border hover:border-brand-primary/40"
        }`}
      >
        <div>
          {/* Contenedor Fotográfico con separación superior para no topar el borde de la tarjeta */}
          <div className="relative pt-2.5 sm:pt-3.5 px-2.5 sm:px-3.5">
            {isInCart && hasModifiers && (
              <span
                aria-label={t("inCartAria", { count: totalQuantity })}
                className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-10 min-w-7 h-7 px-2 rounded-full bg-brand-primary text-white text-xs font-bold font-mono tabular-nums flex items-center justify-center shadow-sm"
              >
                {totalQuantity}
              </span>
            )}

            <div className="relative w-full aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-surface-card">
              <Image
                src={displayImage}
                alt={product.name}
                fill
                priority={priority}
                loading={priority ? "eager" : undefined}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            </div>
          </div>

          {/* Información del Producto */}
          <div className="p-3 sm:p-5 pt-2 sm:pt-3 space-y-1.5">
            <h3 className="text-lg sm:text-xl lg:text-[22px] font-bold text-text-strong group-hover:text-brand-primary transition-colors uppercase tracking-normal leading-snug font-display line-clamp-2 min-h-[2.6rem] sm:min-h-0">
              {product.name}
            </h3>

            <p className="text-xs sm:text-sm text-text-muted line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          </div>
        </div>

        {/* Fila Inferior de Precio y Control Inteligente (Stepper inline o Botón Pedir) */}
        <div className="px-3 pb-3.5 sm:px-5 sm:pb-5 pt-2 flex items-center justify-between mt-auto gap-2">
          <span className="text-base sm:text-xl font-bold text-text-strong tracking-tight tabular-nums font-mono">
            {formatCurrency(product.basePrice)}
          </span>

          {isReadOnlyMenu ? (
            productWhatsAppHref ? (
              <a
                href={productWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-3.5 sm:px-4 bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-bold font-sans uppercase tracking-wider rounded-full shadow-xs sm:shadow-sm transition-all active:scale-95 shrink-0"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>Consultar</span>
              </a>
            ) : null
          ) : !hasModifiers && plainQuantity > 0 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center h-10 sm:h-11 bg-brand-primary text-white rounded-full shadow-xs sm:shadow-sm px-1 gap-0.5 sm:gap-1 shrink-0"
            >
              <button
                type="button"
                onClick={handleDecrement}
                aria-label={
                  plainQuantity === 1
                    ? t("removeAria", { name: product.name })
                    : t("decreaseAria", { name: product.name })
                }
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-black/15 transition-colors cursor-pointer active:scale-90"
              >
                {plainQuantity === 1 ? (
                  <Trash2 className="w-4 h-4 stroke-[2.5]" />
                ) : (
                  <Minus className="w-4 h-4 stroke-[3]" />
                )}
              </button>

              <span
                data-testid={`product-qty-${product.id}`}
                className="min-w-6 text-center text-sm sm:text-base font-bold font-mono tabular-nums select-none"
              >
                {plainQuantity}
              </span>

              <button
                type="button"
                onClick={handleIncrement}
                disabled={plainQuantity >= MAX_INLINE_QUANTITY}
                aria-label={t("increaseAria", { name: product.name })}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-black/15 disabled:opacity-40 transition-colors cursor-pointer active:scale-90"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleDirectAdd}
              aria-label={
                hasModifiers
                  ? t("customizeAria", { name: product.name })
                  : t("addAria", { name: product.name })
              }
              className="inline-flex items-center justify-center gap-1 sm:gap-1.5 h-10 sm:h-11 px-4 sm:px-5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs sm:text-sm font-bold font-sans uppercase tracking-wider rounded-full shadow-xs sm:shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
              <span>{hasModifiers && isInCart ? t("addAnother") : t("order")}</span>
            </button>
          )}
        </div>
      </div>

      {!isReadOnlyMenu && isModalOpen && (
        <ModifierModal
          product={product}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
});
