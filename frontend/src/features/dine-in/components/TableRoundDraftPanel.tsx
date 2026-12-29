"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Plus, Minus, Send, Loader2 } from "lucide-react";
import { formatCurrency } from "@/shared/lib/utils";
import type { DraftRoundItem } from "./TableOrderComposer";

interface TableRoundDraftPanelProps {
  draftItems: DraftRoundItem[];
  nextRoundNumber: number;
  isSending: boolean;
  visibleOnMobile: boolean;
  onUpdateQty: (draftId: string, delta: number) => void;
  onSendRound: () => void;
}

export function TableRoundDraftPanel({
  draftItems,
  nextRoundNumber,
  isSending,
  visibleOnMobile,
  onUpdateQty,
  onSendRound,
}: TableRoundDraftPanelProps) {
  const t = useTranslations("dinein.salon");
  const draftCount = draftItems.reduce((acc, i) => acc + i.quantity, 0);
  const draftTotal = draftItems.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);

  return (
    <div
      className={`bg-surface-card border border-brand-primary/40 rounded-3xl p-4 space-y-3 ${
        visibleOnMobile ? "block" : "hidden lg:block"
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display font-black text-base uppercase tracking-wider text-brand-primary">
          {t("draftHeading", { round: nextRoundNumber, count: draftCount })}
        </h3>
        {draftTotal > 0 && (
          <span className="font-mono font-black text-base text-text-strong tabular-nums">
            {formatCurrency(draftTotal)}
          </span>
        )}
      </div>

      {draftItems.length === 0 ? (
        <p className="text-xs text-text-muted py-2">{t("draftEmpty")}</p>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {draftItems.map((d) => (
            <div
              key={d.draftId}
              className="p-2.5 rounded-xl bg-surface-canvas border border-surface-border flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-strong truncate">{d.productName}</p>
                {(d.guestLabel || d.notes || d.modifierNames.length > 0) && (
                  <p className="text-xs text-text-muted truncate">
                    {[d.guestLabel, ...d.modifierNames, d.notes].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateQty(d.draftId, -1)}
                  className="h-8 w-8 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono font-bold text-sm w-5 text-center">{d.quantity}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(d.draftId, 1)}
                  className="h-8 w-8 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onSendRound}
        disabled={draftItems.length === 0 || isSending}
        className="w-full min-h-[50px] rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white font-display font-black text-sm sm:text-base uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 active:scale-95"
      >
        {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        <span>
          {isSending ? t("sendingRound") : t("sendRoundCta", { round: nextRoundNumber })}
        </span>
      </button>
    </div>
  );
}
