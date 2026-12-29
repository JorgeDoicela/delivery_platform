"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { X, Printer, Copy, Check, Loader2 } from "lucide-react";
import { OrderStatus } from "@/shared/types/api";
import { useCurrentTenantQuery } from "@/features/tenant";
import { formatCurrency } from "@/shared/lib/utils";
import { dineInApi } from "../api/dineInApi";

interface TablePreBillModalProps {
  orderId: string | null;
  onClose: () => void;
}

export function TablePreBillModal({ orderId, onClose }: TablePreBillModalProps) {
  const t = useTranslations("dinein.preBill");
  const tSalon = useTranslations("dinein.salon");
  const { data: tenant } = useCurrentTenantQuery();
  const [copied, setCopied] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ["table-order-detail", orderId],
    queryFn: () => dineInApi.getOrderDetail(orderId!),
    enabled: Boolean(orderId),
  });

  if (!orderId) return null;

  const activeItems = (order?.items ?? []).filter(
    (i) => i.kitchenStatus !== OrderStatus.Cancelled
  );

  const handleCopySummary = async () => {
    if (!order) return;
    const lines = [
      `${tenant?.name ?? "Mesafy"} - ${t("title")}`,
      `${t("tableLabel")}: ${order.tableName} (${order.tableZone})`,
      `${t("orderLabel")}: #${order.orderNumber}`,
      "----------------------------",
      ...activeItems.map(
        (i) => `${i.quantity}x ${i.productName} - ${formatCurrency(i.lineTotal)}`
      ),
      "----------------------------",
      `${tSalon("subtotalLabel")}: ${formatCurrency(order.subtotal)}`,
      order.paidAmount > 0 ? `${tSalon("paidAmountLabel")}: -${formatCurrency(order.paidAmount)}` : null,
      `${tSalon("balanceDueLabel")}: ${formatCurrency(order.balanceDue)}`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API blocked
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-surface-card border border-surface-border rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] print:shadow-none print:border-0 print:max-w-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-surface-border bg-surface-canvas flex items-center justify-between print:hidden">
          <h2 className="font-display font-black text-lg uppercase text-text-strong">
            {t("title")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 font-mono text-xs space-y-3 text-text-strong">
          {isLoading || !order ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
            </div>
          ) : (
            <>
              <div className="text-center border-b border-dashed border-surface-border pb-3">
                <p className="font-sans font-black text-base uppercase">{tenant?.name || order.branchName}</p>
                <p className="text-[11px] text-text-muted">{order.branchName}</p>
                <p className="text-[11px] text-text-muted mt-1">{t("subtitle")}</p>
              </div>

              <div className="space-y-1 border-b border-dashed border-surface-border pb-3">
                <div className="flex justify-between">
                  <span className="text-text-muted">{t("tableLabel")}:</span>
                  <span className="font-bold">{order.tableName} ({order.tableZone})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">{t("orderLabel")}:</span>
                  <span className="font-bold">#{order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">{t("guestsLabel")}:</span>
                  <span>{order.guestCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">{t("dateLabel")}:</span>
                  <span>{new Date(order.openedAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-surface-border pb-3">
                {activeItems.map((item) => (
                  <div key={item.itemId} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.quantity}x {item.productName}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatCurrency(item.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>{tSalon("subtotalLabel")}</span>
                  <span className="tabular-nums">{formatCurrency(order.subtotal)}</span>
                </div>
                {order.taxAmount > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>{tSalon("taxLabel")}</span>
                    <span className="tabular-nums">{formatCurrency(order.taxAmount)}</span>
                  </div>
                )}
                {order.paidAmount > 0 && (
                  <div className="flex justify-between text-status-success">
                    <span>{tSalon("paidAmountLabel")}</span>
                    <span className="tabular-nums">-{formatCurrency(order.paidAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-sm pt-2 border-t border-surface-border">
                  <span>{tSalon("balanceDueLabel")}</span>
                  <span className="tabular-nums">{formatCurrency(order.balanceDue)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-surface-border bg-surface-canvas flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleCopySummary}
            className="flex-1 min-h-[44px] rounded-full bg-surface-card border border-surface-border text-text-strong text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-status-success" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t("copiedNotice") : t("copyWhatsAppCta")}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 min-h-[44px] rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-black uppercase tracking-wider font-display flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t("printCta")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
