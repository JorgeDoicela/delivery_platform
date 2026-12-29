"use client";

import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { X, Loader2, CheckCircle2 } from "lucide-react";
import {
  OrderStatus,
  PaymentMethod,
  type SettlePaymentLineRequest,
  type SettleTableOrderRequest,
} from "@/shared/types/api";
import { formatCurrency } from "@/shared/lib/utils";
import { dineInApi } from "../api/dineInApi";
import {
  BillingInfoSection,
  FullModePanel,
  MixedModePanel,
  SplitModePanel,
  type MixedLine,
} from "./TableSettlementModePanels";

type SettlementMode = "full" | "mixed" | "split";

interface TableSettlementModalProps {
  orderId: string | null;
  onClose: () => void;
  onSettled?: (message: string) => void;
}

export function TableSettlementModal({
  orderId,
  onClose,
  onSettled,
}: TableSettlementModalProps) {
  const t = useTranslations("dinein.cashier");
  const queryClient = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ["table-order-detail", orderId],
    queryFn: () => dineInApi.getOrderDetail(orderId!),
    enabled: Boolean(orderId),
  });

  const [mode, setMode] = useState<SettlementMode>("full");
  const [fullMethod, setFullMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
  const [fullCashReceived, setFullCashReceived] = useState("");
  const [mixedLines, setMixedLines] = useState<MixedLine[]>([
    { id: "line-1", paymentMethod: PaymentMethod.Cash, amount: "", cashReceived: "", payerLabel: "" },
    { id: "line-2", paymentMethod: PaymentMethod.CreditDebitCard, amount: "", cashReceived: "", payerLabel: "" },
  ]);
  const [splitMethod, setSplitMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
  const [splitCashReceived, setSplitCashReceived] = useState("");
  const [splitPayerLabel, setSplitPayerLabel] = useState("");
  const [splitQtyByItem, setSplitQtyByItem] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState("");
  const [idType, setIdType] = useState("Consumidor Final");
  const [idNumber, setIdNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [partialNotice, setPartialNotice] = useState<string | null>(null);

  const unpaidItems = useMemo(
    () =>
      (order?.items ?? []).filter(
        (i) => i.kitchenStatus !== OrderStatus.Cancelled && i.remainingQuantity > 0
      ),
    [order?.items]
  );

  const splitSubtotal = useMemo(() => {
    let sum = 0;
    for (const item of unpaidItems) {
      const qty = splitQtyByItem[item.itemId] ?? 0;
      if (qty > 0) sum += item.unitPrice * qty;
    }
    return Math.round(sum * 100) / 100;
  }, [unpaidItems, splitQtyByItem]);

  const mixedTotal = useMemo(
    () =>
      Math.round(
        mixedLines.reduce((acc, l) => acc + (parseFloat(l.amount) || 0), 0) * 100
      ) / 100,
    [mixedLines]
  );

  if (!orderId) return null;

  const balanceDue = order?.balanceDue ?? 0;
  const effectiveChargeAmount =
    mode === "full" ? balanceDue : mode === "mixed" ? mixedTotal : splitSubtotal;

  const fullChangeDue =
    fullMethod === PaymentMethod.Cash
      ? Math.max(0, (parseFloat(fullCashReceived) || 0) - balanceDue)
      : 0;

  const splitChangeDue =
    splitMethod === PaymentMethod.Cash
      ? Math.max(0, (parseFloat(splitCashReceived) || 0) - splitSubtotal)
      : 0;

  const methodOptions: { value: PaymentMethod; label: string }[] = [
    { value: PaymentMethod.Cash, label: t("methodCash") },
    { value: PaymentMethod.BankTransfer, label: t("methodTransfer") },
    { value: PaymentMethod.CreditDebitCard, label: t("methodCard") },
  ];

  const adjustSplitQty = (itemId: string, maxQty: number, delta: number) => {
    setSplitQtyByItem((prev) => {
      const next = Math.max(0, Math.min(maxQty, (prev[itemId] ?? 0) + delta));
      return { ...prev, [itemId]: next };
    });
  };

  const addMixedLine = () => {
    setMixedLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        paymentMethod: PaymentMethod.BankTransfer,
        amount: "",
        cashReceived: "",
        payerLabel: "",
      },
    ]);
  };

  const submitSettlement = async (closeEvenIfZero = false) => {
    if (!order) return;
    setErrorMsg(null);
    setPartialNotice(null);

    let payments: SettlePaymentLineRequest[] = [];
    if (!closeEvenIfZero) {
      if (mode === "full") {
        payments = [
          {
            paymentMethod: fullMethod,
            amount: balanceDue,
            cashReceived:
              fullMethod === PaymentMethod.Cash && fullCashReceived
                ? parseFloat(fullCashReceived)
                : null,
          },
        ];
      } else if (mode === "mixed") {
        payments = mixedLines
          .filter((l) => (parseFloat(l.amount) || 0) > 0)
          .map((l) => ({
            paymentMethod: l.paymentMethod,
            amount: Math.round((parseFloat(l.amount) || 0) * 100) / 100,
            cashReceived:
              l.paymentMethod === PaymentMethod.Cash && l.cashReceived
                ? parseFloat(l.cashReceived)
                : null,
            payerLabel: l.payerLabel.trim() || null,
          }));
      } else {
        const paidItems = unpaidItems
          .map((item) => ({
            orderItemId: item.itemId,
            quantity: splitQtyByItem[item.itemId] ?? 0,
          }))
          .filter((x) => x.quantity > 0);
        if (paidItems.length === 0 || splitSubtotal <= 0) return;
        payments = [
          {
            paymentMethod: splitMethod,
            amount: splitSubtotal,
            cashReceived:
              splitMethod === PaymentMethod.Cash && splitCashReceived
                ? parseFloat(splitCashReceived)
                : null,
            payerLabel: splitPayerLabel.trim() || null,
            paidItems,
          },
        ];
      }
      if (payments.length === 0) return;
    }

    const payload: SettleTableOrderRequest = {
      payments,
      customerName: customerName.trim() || null,
      identificationType: idNumber.trim() ? idType : null,
      identificationNumber: idNumber.trim() || null,
      closeEvenIfZero,
    };

    setIsSubmitting(true);
    try {
      const res = await dineInApi.settleOrder(order.orderId, payload);
      await queryClient.invalidateQueries({ queryKey: ["branch-tables"] });
      await queryClient.invalidateQueries({ queryKey: ["table-order-detail", order.orderId] });
      if (res.isClosed) {
        onSettled?.(t("settledSuccess"));
        onClose();
      } else {
        setSplitQtyByItem({});
        setSplitCashReceived("");
        setSplitPayerLabel("");
        setPartialNotice(t("partialSuccess", { balance: res.balanceDue.toFixed(2) }));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-surface-card border border-surface-border rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-surface-border flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-black text-xl uppercase tracking-tight text-text-strong">
              {order
                ? t("settleTitle", { tableName: order.tableName, orderNumber: order.orderNumber })
                : "..."}
            </h2>
            {order && (
              <p className="text-xs text-text-muted">
                {order.tableZone} · Total:{" "}
                <strong className="font-mono text-text-strong">{formatCurrency(order.total)}</strong> ·
                Saldo:{" "}
                <strong className="font-mono text-brand-primary">
                  {formatCurrency(order.balanceDue)}
                </strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-10 rounded-full hover:bg-surface-card-hover flex items-center justify-center text-text-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {isLoading || !order ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-brand-primary" />
            </div>
          ) : (
            <>
              {partialNotice && (
                <div className="p-3 rounded-2xl bg-status-success/15 border border-status-success/40 text-status-success text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{partialNotice}</span>
                </div>
              )}
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-status-danger/15 border border-status-danger/40 text-status-danger text-sm font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Selector de modo */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-surface-canvas border border-surface-border rounded-2xl">
                {(["full", "mixed", "split"] as SettlementMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-black uppercase font-display tracking-wide cursor-pointer ${
                      mode === m ? "bg-brand-primary text-white" : "text-text-muted hover:text-text-strong"
                    }`}
                  >
                    {m === "full" ? t("modeFull") : m === "mixed" ? t("modeMixed") : t("modeSplit")}
                  </button>
                ))}
              </div>

              {mode === "full" && (
                <FullModePanel
                  methodOptions={methodOptions}
                  fullMethod={fullMethod}
                  fullCashReceived={fullCashReceived}
                  balanceDue={balanceDue}
                  fullChangeDue={fullChangeDue}
                  onMethodChange={setFullMethod}
                  onCashReceivedChange={setFullCashReceived}
                />
              )}

              {mode === "mixed" && (
                <MixedModePanel
                  methodOptions={methodOptions}
                  mixedLines={mixedLines}
                  onUpdateLine={(id, patch) =>
                    setMixedLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))
                  }
                  onRemoveLine={(id) => setMixedLines((prev) => prev.filter((l) => l.id !== id))}
                  onAddLine={addMixedLine}
                />
              )}

              {mode === "split" && (
                <SplitModePanel
                  methodOptions={methodOptions}
                  unpaidItems={unpaidItems}
                  splitQtyByItem={splitQtyByItem}
                  splitMethod={splitMethod}
                  splitPayerLabel={splitPayerLabel}
                  splitCashReceived={splitCashReceived}
                  splitChangeDue={splitChangeDue}
                  onAdjustQty={adjustSplitQty}
                  onMethodChange={setSplitMethod}
                  onPayerLabelChange={setSplitPayerLabel}
                  onCashReceivedChange={setSplitCashReceived}
                />
              )}

              <BillingInfoSection
                customerName={customerName}
                idType={idType}
                idNumber={idNumber}
                onCustomerNameChange={setCustomerName}
                onIdTypeChange={setIdType}
                onIdNumberChange={setIdNumber}
              />

              {/* Historial de Pagos Parciales */}
              {order.payments.length > 0 && (
                <div className="pt-3 border-t border-surface-border space-y-1.5">
                  <p className="text-xs font-black uppercase tracking-wider text-text-muted font-display">
                    {t("paymentHistoryHeading")}
                  </p>
                  {order.payments.map((p) => (
                    <div key={p.paymentId} className="flex justify-between text-xs text-text-muted">
                      <span>
                        {p.payerLabel ? `${p.payerLabel} · ` : ""}
                        {p.paidItemsSummary || methodOptions.find((m) => m.value === p.paymentMethod)?.label}
                      </span>
                      <span className="font-mono font-bold text-status-success">
                        {formatCurrency(p.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {order && (
          <div className="px-6 py-4 border-t border-surface-border flex flex-wrap items-center justify-between gap-2.5">
            {order.total === 0 ? (
              <button
                type="button"
                onClick={() => submitSettlement(true)}
                disabled={isSubmitting}
                className="w-full min-h-[48px] rounded-full bg-surface-canvas border border-surface-border text-text-strong font-display font-black uppercase tracking-wider cursor-pointer"
              >
                {t("closeZeroCta")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => submitSettlement(false)}
                disabled={isSubmitting || effectiveChargeAmount <= 0}
                className="w-full min-h-[50px] rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white font-display font-black text-base uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isSubmitting
                    ? t("processingPayment")
                    : t("confirmPaymentCta", { amount: effectiveChargeAmount.toFixed(2) })}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
