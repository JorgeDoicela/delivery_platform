"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { X, Plus, Minus } from "lucide-react";
import type { MenuProductDto } from "@/shared/types/api";
import { formatCurrency } from "@/shared/lib/utils";
import type { DraftRoundItem } from "./TableOrderComposer";

interface TableItemOptionsModalProps {
  product: MenuProductDto | null;
  onClose: () => void;
  onAdd: (item: Omit<DraftRoundItem, "draftId">) => void;
}

export function TableItemOptionsModal({
  product,
  onClose,
  onAdd,
}: TableItemOptionsModalProps) {
  const t = useTranslations("dinein.salon");
  const [quantity, setQuantity] = useState(1);
  const [guestLabel, setGuestLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  if (!product) return null;

  const toggleOption = (optionId: number, maxSelectable: number, groupOptionIds: number[]) => {
    setSelectedIds((prev) => {
      if (prev.includes(optionId)) {
        return prev.filter((id) => id !== optionId);
      }
      if (maxSelectable === 1) {
        return [...prev.filter((id) => !groupOptionIds.includes(id)), optionId];
      }
      const inGroup = prev.filter((id) => groupOptionIds.includes(id));
      if (maxSelectable > 0 && inGroup.length >= maxSelectable) {
        return prev;
      }
      return [...prev, optionId];
    });
  };

  const allOptions = product.modifierGroups.flatMap((g) => g.options);
  const selectedOptions = allOptions.filter((o) => selectedIds.includes(o.id));
  const unitPrice =
    product.basePrice + selectedOptions.reduce((sum, o) => sum + o.additionalPrice, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      productId: product.id,
      productName: product.name,
      unitPrice,
      quantity,
      selectedModifierOptionIds: selectedIds,
      modifierNames: selectedOptions.map((o) => o.name),
      guestLabel: guestLabel.trim(),
      notes: notes.trim(),
    });
    setQuantity(1);
    setGuestLabel("");
    setNotes("");
    setSelectedIds([]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] flex flex-col bg-surface-card border border-surface-border rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-surface-border bg-surface-canvas flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="font-display font-black text-lg uppercase text-text-strong truncate">
              {product.name}
            </h3>
            <p className="font-mono text-sm font-bold text-brand-primary">
              {formatCurrency(unitPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          {product.modifierGroups.map((group) => {
            const groupIds = group.options.map((o) => o.id);
            return (
              <div key={group.id} className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted block">
                  {group.name}
                </span>
                <div className="flex flex-wrap gap-2">
                  {group.options
                    .filter((o) => o.isAvailable)
                    .map((opt) => {
                      const active = selectedIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleOption(opt.id, group.maxSelectable, groupIds)}
                          className={`px-3.5 py-2 min-h-[40px] rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                            active
                              ? "bg-brand-primary text-white border-brand-primary"
                              : "bg-surface-canvas text-text-strong border-surface-border"
                          }`}
                        >
                          {opt.name}
                          {opt.additionalPrice > 0 ? ` (+${formatCurrency(opt.additionalPrice)})` : ""}
                        </button>
                      );
                    })}
                </div>
              </div>
            );
          })}

          <div className="grid grid-cols-1 gap-3">
            <input
              type="text"
              value={guestLabel}
              onChange={(e) => setGuestLabel(e.target.value)}
              placeholder={t("guestLabelPlaceholder")}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("notesPlaceholder")}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 bg-surface-canvas border border-surface-border rounded-full p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-9 w-9 rounded-full flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono font-bold w-6 text-center">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="h-9 w-9 rounded-full flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="submit"
              className="flex-1 min-h-[48px] rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white font-display font-black text-sm uppercase tracking-wider cursor-pointer"
            >
              {t("addItemCta")} · {formatCurrency(unitPrice * quantity)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
