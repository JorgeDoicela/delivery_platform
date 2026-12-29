"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useMenuQuery } from "../hooks/useMenuQuery";
import { ProductCard } from "./ProductCard";
import { CategoryVerticalDotsNav } from "./CategoryVerticalDotsNav";
import { filterProductsBySearch } from "../lib/catalogFilter";
import { AlertTriangle, RefreshCw, Search, X, Utensils } from "lucide-react";

interface CatalogSectionProps {
  tenantSlug?: string;
}

const ALL_CATEGORY_KEY = "__ALL__";

export function CatalogSection({ tenantSlug }: CatalogSectionProps = {}) {
  const t = useTranslations("catalog.catalog");
  const popularSuggestions = t.raw("suggestions") as string[];
  const { data, isLoading, isError, refetch } = useMenuQuery(false, tenantSlug);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY_KEY);
  const [searchQuery, setSearchQuery] = useState<string>("" );
  const pillRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Sincronizar y centrar píldora activa en el scroll horizontal ante selecciones vía dropdown
  useEffect(() => {
    const activeEl = pillRefs.current.get(selectedCategory);
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selectedCategory]);

  const handleSelectQuickCategory = (catName: string, isInstant = false) => {
    if (catName === ALL_CATEGORY_KEY || catName === "TODOS") {
      setSelectedCategory(ALL_CATEGORY_KEY);
      const target = document.getElementById("catalog-section");
      if (target) {
        target.scrollIntoView({
          behavior: isInstant ? "auto" : "smooth",
          block: "start",
        });
      }
      return;
    }

    if (selectedCategory === ALL_CATEGORY_KEY) {
      const isFirst =
        data?.categories &&
        data.categories.length > 0 &&
        data.categories[0].categoryName.toLowerCase() === catName.toLowerCase();

      if (isFirst) {
        const topTarget =
          document.getElementById("catalog-section") ||
          document.getElementById("catalog-top-anchor");
        if (topTarget) {
          topTarget.scrollIntoView({
            behavior: isInstant ? "auto" : "smooth",
            block: "start",
          });
        } else {
          window.scrollTo({ top: 0, behavior: isInstant ? "auto" : "smooth" });
        }
        return;
      }

      const slug = catName.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "");
      const target = document.getElementById(`cat-section-${slug}`);
      if (target) {
        target.scrollIntoView({
          behavior: isInstant ? "auto" : "smooth",
          block: "start",
        });
        return;
      }
    }
    setSelectedCategory(catName);
  };

  // Algoritmo profesional de búsqueda gastronómica: tolerancia tipográfica, multi-token y scoring jerárquico
  const searchResults = useMemo(() => {
    if (!data?.categories || !searchQuery.trim()) return null;
    const all = data.categories.flatMap((c) => c.products);
    return filterProductsBySearch(all, searchQuery);
  }, [data, searchQuery]);

  const allCategories = useMemo(() => {
    if (!data?.categories) return [];
    return [
      { key: ALL_CATEGORY_KEY, label: t("allCategory") },
      ...data.categories.map((c) => ({
        key: c.categoryName,
        label: c.categoryName,
      })),
    ];
  }, [data, t]);


  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 w-28 bg-surface-border animate-pulse rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="h-64 sm:h-80 bg-surface-card border border-surface-border rounded-2xl sm:rounded-3xl p-3 sm:p-5 animate-pulse space-y-3 sm:space-y-4"
            >
              <div className="h-28 sm:h-44 w-full bg-surface-canvas rounded-xl sm:rounded-2xl" />
              <div className="h-4 sm:h-5 w-3/4 bg-surface-border rounded" />
              <div className="h-3 sm:h-4 w-full bg-surface-border rounded" />
              <div className="h-7 sm:h-9 w-full bg-surface-border rounded-full mt-2 sm:mt-4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="bg-surface-card border border-surface-border rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-bold text-text-strong text-lg font-display uppercase tracking-wide">
            {t("errorTitle")}
          </h3>
          <p className="text-sm text-text-muted max-w-md mx-auto leading-relaxed">
            {t("errorSubtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-bold uppercase tracking-wider px-6 py-3 min-h-[46px] rounded-full transition-all active:scale-95 shadow-sm cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{t("retryConnection")}</span>
        </button>
      </div>
    );
  }

  return (
    <div id="catalog-section" className="space-y-4 sm:space-y-6 relative scroll-mt-28">
      {/* Centinela de inicio para detectar scroll en cabecera del catálogo */}
      <div id="catalog-top-anchor" className="h-px -mt-px pointer-events-none" />

      {/* Indicador táctil vertical de categorías (Dots estilo teléfono) en móvil */}
      {!searchQuery && data?.categories && (
        <CategoryVerticalDotsNav
          categories={data.categories.map((c) => ({ name: c.categoryName }))}
          activeCategory={selectedCategory === ALL_CATEGORY_KEY ? undefined : selectedCategory}
          onSelectCategory={handleSelectQuickCategory}
        />
      )}

      {/* Barra de Control Sticky: Buscador Integrado + Subnav de Categorías */}
      <div
        style={{ top: "var(--storefront-header-offset, 52px)" }}
        className="sticky z-20 bg-surface-canvas pt-1 sm:pt-2 pb-1.5 sm:pb-2.5 space-y-2 sm:space-y-2.5 transition-[top] duration-300"
      >
        {/* Fila Superior: Buscador Gastronómico en Tiempo Real */}
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSearchQuery("");
            }}
            placeholder={t("searchPlaceholder")}
            className="w-full pl-11 pr-11 py-2.5 sm:py-3 min-h-[46px] rounded-full text-sm sm:text-base bg-surface-card border border-surface-border focus:ring-2 focus:ring-brand-primary text-text-strong placeholder:text-text-muted transition-all outline-hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label={t("clearSearchAria")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-text-muted hover:text-text-strong hover:bg-surface-card-hover transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Píldoras de Categorías en PC / Escritorio (>= sm); en móvil se navega con el carril táctil derecho */}
        {!searchQuery && (
          <div className="hidden sm:flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none w-full">
            {allCategories.map((cat) => {
              const isSelected = selectedCategory === cat.key;

              return (
                <button
                  key={cat.key}
                  ref={(el) => {
                    if (el) {
                      pillRefs.current.set(cat.key, el);
                    } else {
                      pillRefs.current.delete(cat.key);
                    }
                  }}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 min-h-[40px] rounded-full text-sm sm:text-base font-black uppercase tracking-wider font-display transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                    isSelected
                      ? "bg-brand-primary text-white scale-[1.02]"
                      : "bg-surface-card text-text-strong hover:bg-surface-card-hover border border-surface-border"
                  }`}
                >
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Caso 1: Búsqueda Activa */}
      {searchQuery && searchResults ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-base sm:text-lg font-bold text-text-strong font-display uppercase tracking-wide">
              {t("resultsFor")} &ldquo;<span className="text-brand-primary">{searchQuery}</span>&rdquo;
            </h3>
            <span className="text-sm text-text-muted font-mono font-bold">
              {searchResults.length}{" "}
              {searchResults.length === 1 ? t("resultSingular") : t("resultPlural")}
            </span>
          </div>

          {searchResults.length === 0 ? (
            <div className="bg-surface-card border border-surface-border rounded-3xl p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-surface-canvas border border-surface-border flex items-center justify-center text-text-muted mx-auto">
                <Utensils className="w-6 h-6 stroke-1 text-text-muted" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-bold text-text-strong">
                  {t("noResultsTitle")} &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="text-sm text-text-muted max-w-sm mx-auto">
                  {t("noResultsHint")}
                </p>
              </div>

              {/* Sugerencias Rápidas Clickeables */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {popularSuggestions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchQuery(tag)}
                    className="px-4 py-2 min-h-[38px] rounded-full text-sm font-display font-bold uppercase tracking-wider bg-surface-canvas hover:bg-surface-card-hover border border-surface-border text-text-strong transition-all cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="inline-flex items-center gap-2 bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-bold font-display uppercase tracking-wider px-6 py-3 min-h-[46px] rounded-full transition-all cursor-pointer"
                >
                  {t("viewAllMenu")}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {searchResults.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      ) : selectedCategory === ALL_CATEGORY_KEY ? (
        /* Caso 2: Modo TODOS -> Menú Estructurado por Bloques Temáticos */
        <div className="space-y-12">
          {data.categories.map((category, catIdx) => {
            if (category.products.length === 0) return null;
            const categorySlug = category.categoryName
              .toLowerCase()
              .replace(/\s+/g, "-")
              .replace(/[^\w-]/g, "");

            return (
              <section
                key={category.categoryName}
                id={`cat-section-${categorySlug}`}
                data-category-name={category.categoryName}
                className="space-y-5 scroll-mt-24 sm:scroll-mt-28"
              >
                <div className="flex items-center justify-center text-center pb-2">
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-brand-primary uppercase tracking-tight font-display">
                    {category.categoryName}
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {category.products.map((product, pIdx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      priority={catIdx === 0 && pIdx < 4}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Caso 3: Categoría Única Seleccionada */
        <div className="space-y-6">
          {(() => {
            const currentCat = data.categories.find(
              (c) => c.categoryName === selectedCategory
            );
            const products = currentCat?.products || [];

            if (products.length === 0) {
              return (
                <div className="bg-surface-card border border-surface-border rounded-2xl p-8 text-center text-text-muted text-sm font-medium space-y-3">
                  <p>{t("emptyCategory")}</p>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(ALL_CATEGORY_KEY)}
                    className="inline-flex items-center gap-2 bg-surface-canvas hover:bg-surface-card-hover border border-surface-border text-text-strong text-sm font-bold font-display uppercase tracking-wider px-5 py-2.5 min-h-[44px] rounded-full transition-all cursor-pointer"
                  >
                    {t("viewAllMenu")}
                  </button>
                </div>
              );
            }

            return (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row items-center justify-center relative pb-2 text-center">
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-brand-primary uppercase tracking-tight font-display">
                    {currentCat?.categoryName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(ALL_CATEGORY_KEY)}
                    className="sm:absolute sm:right-0 text-sm font-bold text-text-muted hover:text-brand-primary uppercase tracking-wider font-display transition-colors cursor-pointer mt-1.5 sm:mt-0"
                  >
                    {t("viewAllMenu")}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {products.map((product, pIdx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      priority={pIdx < 4}
                    />
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
