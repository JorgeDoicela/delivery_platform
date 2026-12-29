"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Search, Plus, SlidersHorizontal } from "lucide-react";
import type { MenuCategoryDto, MenuProductDto } from "@/shared/types/api";
import { formatCurrency } from "@/shared/lib/utils";

interface TableMenuCatalogPanelProps {
  categories: MenuCategoryDto[];
  filteredProducts: MenuProductDto[];
  search: string;
  selectedCategory: string;
  visibleOnMobile: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (category: string) => void;
  onConfigureProduct: (product: MenuProductDto) => void;
  onQuickAddProduct: (product: MenuProductDto) => void;
}

export function TableMenuCatalogPanel({
  categories,
  filteredProducts,
  search,
  selectedCategory,
  visibleOnMobile,
  onSearchChange,
  onCategoryChange,
  onConfigureProduct,
  onQuickAddProduct,
}: TableMenuCatalogPanelProps) {
  const t = useTranslations("dinein.salon");

  return (
    <div
      className={`lg:col-span-7 space-y-3 ${
        visibleOnMobile ? "block" : "hidden lg:block"
      }`}
    >
      <div className="flex items-center gap-2.5 min-h-[48px] bg-surface-card border border-surface-border rounded-full px-4">
        <Search className="w-4 h-4 text-text-muted shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("searchMenuPlaceholder")}
          className="flex-1 bg-transparent text-sm text-text-strong focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => onCategoryChange("__ALL__")}
          className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer ${
            selectedCategory === "__ALL__"
              ? "bg-brand-primary text-white"
              : "bg-surface-card border border-surface-border text-text-muted"
          }`}
        >
          {t("allCategories")}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.categoryName}
            type="button"
            onClick={() => onCategoryChange(cat.categoryName)}
            className={`px-4 py-2 min-h-[40px] rounded-full text-xs font-bold uppercase tracking-wider shrink-0 cursor-pointer ${
              selectedCategory === cat.categoryName
                ? "bg-brand-primary text-white"
                : "bg-surface-card border border-surface-border text-text-muted"
            }`}
          >
            {cat.categoryName}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className="bg-surface-card border border-surface-border rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
          >
            <div className="min-w-0">
              <p className="font-bold text-text-strong text-sm sm:text-base leading-snug line-clamp-2">
                {product.name}
              </p>
              <p className="font-mono font-bold text-brand-primary text-sm mt-0.5 tabular-nums">
                {formatCurrency(product.basePrice)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onConfigureProduct(product)}
                className="h-11 w-11 rounded-full bg-surface-canvas border border-surface-border flex items-center justify-center text-text-muted hover:text-text-strong cursor-pointer"
                title={t("notesPlaceholder")}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onQuickAddProduct(product)}
                className="h-11 w-11 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white flex items-center justify-center shadow-sm cursor-pointer active:scale-95"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
