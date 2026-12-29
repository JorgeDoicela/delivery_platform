"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { OrderStatus, type TableOrderDetailResponse } from "@/shared/types/api";
import { formatCurrency } from "@/shared/lib/utils";

interface TableAccountSummaryPanelProps {
  order: TableOrderDetailResponse;
  visibleOnMobile: boolean;
  onCancelItem: (itemId: string) => void;
}

export function TableAccountSummaryPanel({
  order,
  visibleOnMobile,
  onCancelItem,
}: TableAccountSummaryPanelProps) {
  const t = useTranslations("dinein.salon");

  const roundsMap = new Map<number, typeof order.items>();
  for (const item of order.items) {
    const list = roundsMap.get(item.roundNumber) ?? [];
    list.push(item);
    roundsMap.set(item.roundNumber, list);
  }

  const renderKitchenStatusBadge = (status: OrderStatus) => {
    if (status === OrderStatus.Cancelled) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-status-danger/15 text-status-danger">
          {t("cancelledBadge")}
        </span>
      );
    }
    if (status === OrderStatus.ReadyForDelivery || status === OrderStatus.Delivered) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-status-success/15 text-status-success">
          {t("kitchenReady")}
        </span>
      );
    }
    if (status === OrderStatus.InKitchen) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-accent/20 text-brand-primary">
          {t("kitchenPreparing")}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-surface-canvas border border-surface-border text-text-muted">
        {t("kitchenPending")}
      </span>
    );
  };

  return (
    <div
      className={`bg-surface-card border border-surface-border rounded-3xl p-4 space-y-3 ${
        visibleOnMobile ? "block" : "hidden lg:block"
      }`}
    >
      <div className="space-y-3 max-h-[42vh] overflow-y-auto pr-1">
        {Array.from(roundsMap.entries()).map(([roundNum, items]) => (
          <div key={roundNum} className="space-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-text-muted font-display block border-b border-surface-border pb-1">
              {t("roundHeading", { round: roundNum })}
            </span>
            {items.map((item) => {
              const isCancelled = item.kitchenStatus === OrderStatus.Cancelled;
              return (
                <div
                  key={item.itemId}
                  className={`flex items-start justify-between gap-2 text-sm py-1 ${
                    isCancelled ? "opacity-45 line-through" : ""
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-brand-primary">
                        {item.quantity}x
                      </span>
                      <span className="font-semibold text-text-strong">{item.productName}</span>
                      {renderKitchenStatusBadge(item.kitchenStatus)}
                      {item.paidQuantity > 0 && !isCancelled && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-status-success/15 text-status-success">
                          {t("paidBadge")}
                        </span>
                      )}
                    </div>
                    {(item.guestLabel || item.notes) && (
                      <p className="text-xs text-text-muted">
                        {[item.guestLabel, item.notes].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-text-strong tabular-nums">
                      {formatCurrency(item.lineTotal)}
                    </span>
                    {!isCancelled && item.paidQuantity === 0 && (
                      <button
                        type="button"
                        onClick={() => onCancelItem(item.itemId)}
                        className="text-text-muted hover:text-status-danger cursor-pointer"
                        title={t("cancelItemAction")}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-surface-border space-y-1 text-sm">
        <div className="flex justify-between text-text-muted">
          <span>{t("subtotalLabel")}</span>
          <span className="font-mono tabular-nums">{formatCurrency(order.subtotal)}</span>
        </div>
        {order.paidAmount > 0 && (
          <div className="flex justify-between text-status-success">
            <span>{t("paidAmountLabel")}</span>
            <span className="font-mono tabular-nums">-{formatCurrency(order.paidAmount)}</span>
          </div>
        )}
        <div className="flex justify-between font-black text-base text-text-strong pt-1">
          <span>{t("balanceDueLabel")}</span>
          <span className="font-mono text-brand-primary tabular-nums">
            {formatCurrency(order.balanceDue)}
          </span>
        </div>
      </div>
    </div>
  );
}
