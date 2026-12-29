"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Users, Minus, Plus, X, Loader2 } from "lucide-react";
import type { DiningTableLiveDto } from "@/shared/types/api";

interface OpenTableModalProps {
  table: DiningTableLiveDto | null;
  isSubmitting: boolean;
  onConfirm: (guestCount: number, customerName?: string) => Promise<void>;
  onClose: () => void;
}

export function OpenTableModal({
  table,
  isSubmitting,
  onConfirm,
  onClose,
}: OpenTableModalProps) {
  const t = useTranslations("dinein.salon");
  const [guestCount, setGuestCount] = useState(table ? Math.min(2, table.capacity) : 2);
  const [customerName, setCustomerName] = useState("");

  if (!table) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm(guestCount, customerName.trim() || undefined);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface-card border border-surface-border rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-surface-border bg-surface-canvas flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-primary block">
              {table.zone}
            </span>
            <h2 className="font-display font-black text-xl uppercase tracking-tight text-text-strong">
              {t("openTableTitle", { tableName: table.name })}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-11 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong hover:bg-surface-card-hover cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-2">
              {t("guestCountLabel")}
            </label>
            <div className="flex items-center justify-between gap-4 bg-surface-canvas border border-surface-border rounded-2xl p-3">
              <button
                type="button"
                onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                className="h-12 w-12 rounded-full bg-surface-card border border-surface-border flex items-center justify-center text-text-strong hover:bg-surface-card-hover cursor-pointer active:scale-95"
              >
                <Minus className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 font-mono text-2xl font-black text-text-strong tabular-nums">
                <Users className="w-5 h-5 text-brand-primary" />
                <span>{guestCount}</span>
              </div>
              <button
                type="button"
                onClick={() => setGuestCount((c) => Math.min(30, c + 1))}
                className="h-12 w-12 rounded-full bg-surface-card border border-surface-border flex items-center justify-center text-text-strong hover:bg-surface-card-hover cursor-pointer active:scale-95"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
              {t("customerNameOptional")}
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t("customerNamePlaceholder")}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong focus:outline-none focus:ring-2 focus:ring-brand-primary"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[52px] rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white font-display font-black text-base uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isSubmitting ? t("opening") : t("openTableCta")}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
