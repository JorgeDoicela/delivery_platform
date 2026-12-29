"use client";

import React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { CheckCircle2, XCircle, Pencil, Loader2 } from "lucide-react";
import { formatCurrency } from "@/shared/lib/utils";
import type { MenuProductDto } from "@/shared/types/api";

interface InventoryDesktopTableProps {
  products: Array<MenuProductDto & { categoryName: string }>;
  togglingId: number | null;
  onToggleStatus: (productId: number, currentStatus: boolean) => void;
  onEditProduct: (product: MenuProductDto) => void;
}

export function InventoryDesktopTable({
  products,
  togglingId,
  onToggleStatus,
  onEditProduct,
}: InventoryDesktopTableProps) {
  const t = useTranslations("admin.inventory");

  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-canvas text-text-muted uppercase font-mono tracking-wider text-xs border-b border-surface-border">
          <tr>
            <th className="px-5 py-3.5">{t("colProduct")}</th>
            <th className="px-4 py-3.5">{t("colCategory")}</th>
            <th className="px-4 py-3.5">{t("colPrice")}</th>
            <th className="px-4 py-3.5">{t("colModifiers")}</th>
            <th className="px-4 py-3.5">{t("colStatus")}</th>
            <th className="px-5 py-3.5 text-right">{t("colAction")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-border">
          {products.map((product) => {
            const isPending = togglingId === product.id;

            return (
              <tr
                key={product.id}
                className="hover:bg-surface-canvas/60 transition-colors"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-surface-canvas shrink-0 border border-surface-border">
                      <Image
                        src={
                          product.imageUrl ||
                          "/images/shared/placeholders/dish-default.webp"
                        }
                        alt={product.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <p className="font-bold text-text-strong text-base">
                        {product.name}
                      </p>
                      <p className="text-text-muted text-sm line-clamp-1 mt-0.5">
                        {product.description}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4">
                  <span className="bg-surface-canvas text-text-muted font-mono text-xs px-2.5 py-1 rounded border border-surface-border">
                    {product.categoryName}
                  </span>
                </td>

                <td className="px-4 py-4 font-mono font-bold text-base text-brand-accent">
                  {formatCurrency(product.basePrice)}
                </td>

                <td className="px-4 py-4 text-text-muted text-sm">
                  {product.modifierGroups.length > 0 ? (
                    <span>{t("modifiersGroups", { count: product.modifierGroups.length })}</span>
                  ) : (
                    <span className="text-text-subtle">{t("modifiersNone")}</span>
                  )}
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                      product.isActive
                        ? "bg-status-success/20 text-status-success border border-status-success/40"
                        : "bg-status-danger/20 text-status-danger border border-status-danger/40"
                    }`}
                  >
                    {product.isActive ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t("inMenuBadge")}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t("soldOutBadge")}</span>
                      </>
                    )}
                  </span>
                </td>

                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEditProduct(product)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-surface-canvas hover:bg-surface-card-hover text-text-strong border border-surface-border transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-brand-accent" />
                      <span>{t("editImageAction")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onToggleStatus(product.id, product.isActive)
                      }
                      disabled={isPending}
                      className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all active:scale-95 disabled:opacity-50 cursor-pointer ${
                        product.isActive
                          ? "bg-status-danger/15 hover:bg-status-danger/25 text-status-danger border border-status-danger/40"
                          : "bg-status-success/15 hover:bg-status-success/25 text-status-success border border-status-success/40"
                      }`}
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{t("updating")}</span>
                        </>
                      ) : product.isActive ? (
                        <span>{t("pauseSaleAction")}</span>
                      ) : (
                        <span>{t("enableAction")}</span>
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

