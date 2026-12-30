"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { MenuProductDto, MenuModifierGroupDto } from "@/shared/types/api";
import { useCartStore, type SelectedModifier } from "@/features/cart";
import { formatCurrency } from "@/shared/lib/utils";
import { trackCurrentStorefrontMetaEvent } from "@/shared/lib/meta-pixel";
import { X, Plus, Minus, Check } from "lucide-react";

interface ModifierModalProps {
    product: MenuProductDto;
    onClose: () => void;
}

function getEffectiveMin(group: MenuModifierGroupDto): number {
    if (group.minSelectable > 0) return group.minSelectable;
    return group.isRequired ? 1 : 0;
}

export function ModifierModal({ product, onClose }: ModifierModalProps) {
    const t = useTranslations("catalog.modifier");
    const addItem = useCartStore((s) => s.addItem);

    const getGroupRuleHint = (group: MenuModifierGroupDto): string => {
        const min = getEffectiveMin(group);
        const max = group.maxSelectable;

        if (min > 0 && max === 1) return t("requiredChooseOne");
        if (min > 0 && max > 1 && max < 99) return t("requiredChooseRange", { min, max });
        if (min > 0) return t("requiredMin", { min });
        if (max === 1) return t("optionalChooseOne");
        if (max > 1 && max < 99) return t("optionalUpTo", { max });
        return t("optional");
    };
    const [quantity, setQuantity] = useState(1);
    const [showStickyBar, setShowStickyBar] = useState(false);
    const [invalidGroupId, setInvalidGroupId] = useState<number | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const visibleGroups = useMemo(
        () =>
            (product.modifierGroups ?? [])
                .map((group) => ({
                    ...group,
                    visibleOptions: group.options.filter(
                        (opt) => !opt.name.trim().toLowerCase().startsWith("sin ")
                    ),
                }))
                .filter((group) => group.visibleOptions.length > 0),
        [product.modifierGroups]
    );

    const hasModifiers = visibleGroups.length > 0;

    // Bloqueo estricto del scroll del fondo (body scroll lock) y soporte de tecla Escape
    useEffect(() => {
        const originalOverflow = document.body.style.overflow;
        const originalPaddingRight = document.body.style.paddingRight;
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }
        document.body.style.overflow = "hidden";

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = originalOverflow;
            document.body.style.paddingRight = originalPaddingRight;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose]);

    // Mapa de selecciones: [groupId]: optionId[]
    const [selections, setSelections] = useState<Record<number, number[]>>(() => {
        const initial: Record<number, number[]> = {};
        for (const group of product.modifierGroups ?? []) {
            initial[group.id] = [];
        }
        return initial;
    });

    const handleToggleOption = (group: MenuModifierGroupDto, optionId: number) => {
        setSelections((prev) => {
            const current = prev[group.id] || [];
            const isSelected = current.includes(optionId);
            const isSingleSelect = group.maxSelectable === 1;

            if (isSingleSelect) {
                const isMandatory = getEffectiveMin(group) >= 1;
                if (isSelected && isMandatory) {
                    return prev;
                }
                return {
                    ...prev,
                    [group.id]: isSelected ? [] : [optionId],
                };
            }

            if (isSelected) {
                return {
                    ...prev,
                    [group.id]: current.filter((id) => id !== optionId),
                };
            }

            if (group.maxSelectable > 0 && current.length >= group.maxSelectable) {
                return prev;
            }

            return {
                ...prev,
                [group.id]: [...current, optionId],
            };
        });

        if (invalidGroupId === group.id) {
            setInvalidGroupId(null);
        }
    };

    // Calcular precio de modificadores adicionales
    const allSelectedOptions = (product.modifierGroups ?? []).flatMap((group) => {
        const selectedIds = selections[group.id] || [];
        return group.options
            .filter((opt) => selectedIds.includes(opt.id))
            .map((opt): SelectedModifier => ({
                id: opt.id,
                name: opt.name,
                price: opt.additionalPrice,
                groupName: group.name,
            }));
    });

    const modifiersTotal = allSelectedOptions.reduce((acc, m) => acc + m.price, 0);
    const unitTotal = product.basePrice + modifiersTotal;
    const lineTotal = unitTotal * quantity;

    const handleAddToCart = () => {
        // Validar grupos obligatorios y guiar suavemente al primer grupo pendiente
        for (const group of visibleGroups) {
            const minRequired = getEffectiveMin(group);
            const selectedCount = (selections[group.id] || []).length;
            if (minRequired > 0 && selectedCount < minRequired) {
                setInvalidGroupId(group.id);
                const el = document.getElementById(`modifier-group-${group.id}`);
                if (el && typeof el.scrollIntoView === "function") {
                    el.scrollIntoView({ behavior: "smooth", block: "start" });
                }
                return;
            }
        }

        addItem({
            productId: product.id,
            name: product.name,
            unitPrice: product.basePrice,
            imageUrl: product.imageUrl,
            quantity,
            selectedModifiers: allSelectedOptions,
        });

        trackCurrentStorefrontMetaEvent("AddToCart", {
            value: Number(lineTotal.toFixed(2)),
            content_name: product.name,
            content_category: product.category,
            content_ids: [String(product.id)],
            content_type: "product",
            num_items: quantity,
        });

        onClose();
    };

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const isPast = e.currentTarget.scrollTop > 120;
        setShowStickyBar((prev) => (prev !== isPast ? isPast : prev));
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 overscroll-none"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modifier-modal-title"
        >
            <div
                className={`relative w-full max-w-lg bg-surface-card shadow-2xl flex flex-col overflow-hidden text-text-strong animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-250 ease-out ${
                    hasModifiers
                        ? "rounded-none sm:rounded-3xl h-dvh sm:h-auto sm:max-h-[85vh]"
                        : "rounded-t-3xl sm:rounded-3xl max-h-[90dvh]"
                }`}
            >
                {/* 1. Botón de Cierre Limpio sin envoltura */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t("closeModalAria")}
                    className="absolute top-2.5 right-3 z-40 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-strong transition-colors cursor-pointer active:scale-90"
                >
                    <X className="w-6 h-6 stroke-[2.5]" />
                </button>

                {/* 2. Barra Sticky Superior Flotante (completamente absolute, cero layout shifts) */}
                <div
                    className={`absolute top-0 left-0 right-0 h-14 bg-surface-card/95 backdrop-blur-md border-b border-surface-border px-4 flex items-center justify-between gap-3 z-30 transition-all duration-200 ease-out ${
                        showStickyBar
                            ? "translate-y-0 opacity-100 pointer-events-auto shadow-xs"
                            : "-translate-y-full opacity-0 pointer-events-none"
                    }`}
                >
                    <div className="flex items-center gap-2.5 min-w-0 pr-10">
                        <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-neutral-900 shrink-0">
                            <Image
                                src={product.imageUrl || "/images/shared/placeholders/dish-default.webp"}
                                alt=""
                                fill
                                sizes="32px"
                                className="object-cover"
                            />
                        </div>
                        <div className="min-w-0">
                            <p className="font-bold text-sm text-text-strong truncate uppercase font-sans leading-tight">
                                {product.name}
                            </p>
                            <p className="text-xs font-mono font-bold text-brand-primary">
                                {formatCurrency(unitTotal)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* 3. Contenedor de Desplazamiento Fluido */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 min-h-0 overflow-y-auto custom-scrollbar overscroll-contain bg-surface-card"
                >
                    {/* Cabecera Hero Compacta */}
                    <div className="px-4 pt-4 sm:px-6 sm:pt-5 shrink-0">
                        <div className="relative w-full h-44 sm:h-56 rounded-2xl overflow-hidden bg-surface-canvas">
                            <Image
                                src={product.imageUrl || "/images/shared/placeholders/dish-default.webp"}
                                alt={product.name}
                                fill
                                sizes="(max-width: 640px) 100vw, 512px"
                                className="object-cover object-center"
                                priority
                            />
                            <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-surface-card/90 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-text-strong font-sans shadow-xs select-none">
                                {product.category}
                            </span>
                        </div>
                    </div>

                    {/* Contenido Interior del Producto */}
                    <div className="p-4 sm:p-6 space-y-5">
                        <div className="space-y-1.5 pb-1">
                            <div className="flex items-start justify-between gap-3">
                                <h2 id="modifier-modal-title" className="text-2xl sm:text-3xl font-extrabold text-text-strong uppercase tracking-normal font-display leading-tight">
                                    {product.name}
                                </h2>
                                <span className="text-xl sm:text-2xl font-bold text-text-strong font-mono tabular-nums shrink-0">
                                    {formatCurrency(product.basePrice)}
                                </span>
                            </div>
                            {product.description && (
                                <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                                    {product.description}
                                </p>
                            )}
                        </div>

                        {/* Grupos de Modificadores con reglas reales (radio/checkbox, mínimo, máximo y validación guiada) */}
                        {hasModifiers && (
                            <div className="space-y-4">
                                {visibleGroups.map((group) => {
                                    const selectedIds = selections[group.id] || [];
                                    const minRequired = getEffectiveMin(group);
                                    const isSatisfied = minRequired > 0 && selectedIds.length >= minRequired;
                                    const isInvalid = invalidGroupId === group.id;
                                    const isSingleSelect = group.maxSelectable === 1;
                                    const maxReached =
                                        !isSingleSelect &&
                                        group.maxSelectable > 0 &&
                                        selectedIds.length >= group.maxSelectable;

                                    return (
                                        <div
                                            key={group.id}
                                            id={`modifier-group-${group.id}`}
                                            className="space-y-1.5 scroll-mt-14"
                                        >
                                            <div className="flex items-baseline justify-between gap-2">
                                                <h3 className="text-base sm:text-lg font-bold text-text-strong font-display uppercase tracking-wide">
                                                    {group.name}
                                                </h3>
                                                <span
                                                    className={`text-xs sm:text-sm font-bold uppercase tracking-wider shrink-0 ${
                                                        isInvalid
                                                            ? "text-red-600"
                                                            : isSatisfied
                                                            ? "text-emerald-600"
                                                            : minRequired > 0
                                                            ? "text-brand-primary"
                                                            : "text-text-muted"
                                                    }`}
                                                >
                                                    {isInvalid
                                                        ? t("selectAtLeast", { min: minRequired })
                                                        : isSatisfied
                                                        ? t("ready")
                                                        : getGroupRuleHint(group)}
                                                </span>
                                            </div>

                                            <div className="space-y-2">
                                                {group.visibleOptions.map((option) => {
                                                    const isSelected = selectedIds.includes(option.id);
                                                    const isUnavailable = option.isAvailable === false;
                                                    const isDisabled = isUnavailable || (!isSelected && maxReached);

                                                    return (
                                                        <button
                                                            key={option.id}
                                                            type="button"
                                                            disabled={isDisabled}
                                                            role={isSingleSelect ? "radio" : "checkbox"}
                                                            aria-checked={isSelected}
                                                            onClick={() => handleToggleOption(group, option.id)}
                                                            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left text-sm sm:text-base transition-all duration-150 min-h-[50px] ${
                                                                isDisabled
                                                                    ? "border-surface-border bg-surface-canvas text-text-muted opacity-55 cursor-not-allowed"
                                                                    : isSelected
                                                                    ? "border-brand-primary bg-surface-card shadow-2xs font-semibold cursor-pointer"
                                                                    : isInvalid
                                                                    ? "border-red-500/70 bg-surface-card hover:bg-surface-canvas/50 cursor-pointer"
                                                                    : "border-surface-border hover:border-surface-border-subtle bg-surface-card hover:bg-surface-canvas/50 cursor-pointer"
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-3 min-w-0 pr-2">
                                                                <div
                                                                    className={`w-5 h-5 ${
                                                                        isSingleSelect ? "rounded-full" : "rounded-sm"
                                                                    } border-2 flex items-center justify-center transition-all shrink-0 ${
                                                                        isSelected
                                                                            ? "border-brand-primary bg-brand-primary text-white"
                                                                            : "border-neutral-300 dark:border-neutral-600 bg-surface-card"
                                                                    }`}
                                                                >
                                                                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                                                </div>
                                                                <span
                                                                    className={`truncate ${
                                                                        isSelected ? "text-text-strong font-bold" : "text-text-base"
                                                                    }`}
                                                                >
                                                                    {option.name}
                                                                </span>
                                                            </div>

                                                            <span
                                                                className={`text-sm sm:text-base font-bold tabular-nums font-mono shrink-0 ${
                                                                    isUnavailable
                                                                        ? "text-text-muted"
                                                                        : option.additionalPrice > 0
                                                                        ? "text-brand-primary font-bold"
                                                                        : "text-text-muted"
                                                                }`}
                                                            >
                                                                {isUnavailable
                                                                    ? t("soldOut")
                                                                    : option.additionalPrice > 0
                                                                    ? `+ ${formatCurrency(option.additionalPrice)}`
                                                                    : t("included")}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Modal Fijo con Agregar al Pedido */}
                <div
                    className="p-3 sm:p-4 bg-surface-card flex items-center justify-between gap-3 sm:gap-4 shrink-0 border-t border-surface-border shadow-[0_-4px_16px_rgba(0,0,0,0.06)] z-10"
                    style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
                >
                    {/* Stepper Cantidad */}
                    <div className="flex items-center gap-1 bg-surface-canvas rounded-full p-1 shadow-xs shrink-0">
                        <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            disabled={quantity <= 1}
                            aria-label={t("decreaseQtyAria")}
                            className="w-10 h-10 rounded-full flex items-center justify-center text-text-base hover:bg-surface-card hover:shadow-xs disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer active:scale-90"
                        >
                            <Minus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                        <span className="w-7 text-center text-base sm:text-lg font-bold text-text-strong font-mono tabular-nums">
                            {quantity}
                        </span>
                        <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                            aria-label={t("increaseQtyAria")}
                            className="w-10 h-10 rounded-full flex items-center justify-center text-text-base hover:bg-surface-card hover:shadow-xs transition-all cursor-pointer active:scale-90"
                        >
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                    </div>

                    {/* Botón Agregar al Pedido */}
                    <button
                        type="button"
                        onClick={handleAddToCart}
                        className="flex-1 min-w-0 h-12 sm:h-14 flex items-center justify-between text-base sm:text-lg font-bold uppercase tracking-wider px-5 sm:px-6 rounded-full shadow-md transition-all font-sans gap-2 cursor-pointer bg-brand-primary hover:bg-brand-primary-hover text-white active:scale-95 shadow-brand-primary/20 hover:shadow-lg"
                    >
                        <span className="truncate">{t("addToOrder")}</span>
                        <span className="text-base sm:text-lg font-bold tracking-tight font-mono tabular-nums shrink-0">
                            {formatCurrency(lineTotal)}
                        </span>
                    </button>
                </div>
            </div>
        </div>
    );
}
