"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Plus, Trash2, Minus } from "lucide-react";
import { PaymentMethod, type TableOrderItemDto } from "@/shared/types/api";
import { formatCurrency } from "@/shared/lib/utils";

export interface MixedLine {
  id: string;
  paymentMethod: PaymentMethod;
  amount: string;
  cashReceived: string;
  payerLabel: string;
}

interface MethodOption {
  value: PaymentMethod;
  label: string;
}

interface FullModePanelProps {
  methodOptions: MethodOption[];
  fullMethod: PaymentMethod;
  fullCashReceived: string;
  balanceDue: number;
  fullChangeDue: number;
  onMethodChange: (method: PaymentMethod) => void;
  onCashReceivedChange: (value: string) => void;
}

export function FullModePanel({
  methodOptions,
  fullMethod,
  fullCashReceived,
  balanceDue,
  fullChangeDue,
  onMethodChange,
  onCashReceivedChange,
}: FullModePanelProps) {
  const t = useTranslations("dinein.cashier");
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {methodOptions.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onMethodChange(opt.value)}
            className={`min-h-[46px] px-3 rounded-2xl border text-xs sm:text-sm font-bold cursor-pointer ${
              fullMethod === opt.value
                ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                : "border-surface-border bg-surface-canvas text-text-strong"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {fullMethod === PaymentMethod.Cash && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-surface-canvas border border-surface-border">
          <div>
            <label className="text-xs font-bold uppercase text-text-muted block mb-1">
              {t("cashReceivedLabel")}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={fullCashReceived}
              onChange={(e) => onCashReceivedChange(e.target.value)}
              placeholder={balanceDue.toFixed(2)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-card border border-surface-border font-mono font-bold text-text-strong"
            />
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-xs font-bold uppercase text-text-muted">
              {t("changeDueLabel")}
            </span>
            <span className="font-mono font-black text-2xl text-status-success tabular-nums">
              {formatCurrency(fullChangeDue)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

interface MixedModePanelProps {
  methodOptions: MethodOption[];
  mixedLines: MixedLine[];
  onUpdateLine: (id: string, patch: Partial<MixedLine>) => void;
  onRemoveLine: (id: string) => void;
  onAddLine: () => void;
}

export function MixedModePanel({
  methodOptions,
  mixedLines,
  onUpdateLine,
  onRemoveLine,
  onAddLine,
}: MixedModePanelProps) {
  const t = useTranslations("dinein.cashier");
  return (
    <div className="space-y-3">
      {mixedLines.map((line, idx) => (
        <div
          key={line.id}
          className="p-3.5 rounded-2xl bg-surface-canvas border border-surface-border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
        >
          <select
            value={line.paymentMethod}
            onChange={(e) =>
              onUpdateLine(line.id, { paymentMethod: Number(e.target.value) as PaymentMethod })
            }
            className="sm:col-span-4 min-h-[42px] px-3 rounded-xl bg-surface-card border border-surface-border text-sm text-text-strong"
          >
            {methodOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.01"
            min="0"
            value={line.amount}
            onChange={(e) => onUpdateLine(line.id, { amount: e.target.value })}
            placeholder={t("amountLabel")}
            className="sm:col-span-3 min-h-[42px] px-3 rounded-xl bg-surface-card border border-surface-border font-mono text-sm text-text-strong"
          />
          <input
            type="text"
            value={line.payerLabel}
            onChange={(e) => onUpdateLine(line.id, { payerLabel: e.target.value })}
            placeholder={t("payerPlaceholder")}
            className="sm:col-span-4 min-h-[42px] px-3 rounded-xl bg-surface-card border border-surface-border text-sm text-text-strong"
          />
          {idx > 0 && (
            <button
              type="button"
              onClick={() => onRemoveLine(line.id)}
              className="sm:col-span-1 h-9 w-9 rounded-full hover:bg-status-danger/15 text-text-muted hover:text-status-danger flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={onAddLine}
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-primary cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>{t("addPaymentLine")}</span>
      </button>
    </div>
  );
}

interface SplitModePanelProps {
  methodOptions: MethodOption[];
  unpaidItems: TableOrderItemDto[];
  splitQtyByItem: Record<string, number>;
  splitMethod: PaymentMethod;
  splitPayerLabel: string;
  splitCashReceived: string;
  splitChangeDue: number;
  onAdjustQty: (itemId: string, maxQty: number, delta: number) => void;
  onMethodChange: (method: PaymentMethod) => void;
  onPayerLabelChange: (value: string) => void;
  onCashReceivedChange: (value: string) => void;
}

export function SplitModePanel({
  methodOptions,
  unpaidItems,
  splitQtyByItem,
  splitMethod,
  splitPayerLabel,
  splitCashReceived,
  splitChangeDue,
  onAdjustQty,
  onMethodChange,
  onPayerLabelChange,
  onCashReceivedChange,
}: SplitModePanelProps) {
  const t = useTranslations("dinein.cashier");
  return (
    <div className="space-y-3">
      <p className="text-xs text-text-muted">{t("splitSelectHint")}</p>
      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
        {unpaidItems.map((item) => {
          const selected = splitQtyByItem[item.itemId] ?? 0;
          return (
            <div
              key={item.itemId}
              className="p-3 rounded-2xl bg-surface-canvas border border-surface-border flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-strong truncate">{item.productName}</p>
                <p className="text-xs text-text-muted">
                  {formatCurrency(item.unitPrice)} · disp: {item.remainingQuantity}
                  {item.guestLabel ? ` · ${item.guestLabel}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onAdjustQty(item.itemId, item.remainingQuantity, -1)}
                  className="h-8 w-8 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono font-bold text-sm w-6 text-center">{selected}</span>
                <button
                  type="button"
                  onClick={() => onAdjustQty(item.itemId, item.remainingQuantity, 1)}
                  className="h-8 w-8 rounded-full bg-surface-card border border-surface-border flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <select
          value={splitMethod}
          onChange={(e) => onMethodChange(Number(e.target.value) as PaymentMethod)}
          className="min-h-[42px] px-3 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
        >
          {methodOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={splitPayerLabel}
          onChange={(e) => onPayerLabelChange(e.target.value)}
          placeholder={t("payerPlaceholder")}
          className="min-h-[42px] px-3 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
        />
        {splitMethod === PaymentMethod.Cash && (
          <input
            type="number"
            step="0.01"
            min="0"
            value={splitCashReceived}
            onChange={(e) => onCashReceivedChange(e.target.value)}
            placeholder={`${t("cashReceivedLabel")} (${formatCurrency(splitChangeDue)})`}
            className="min-h-[42px] px-3 rounded-xl bg-surface-canvas border border-surface-border font-mono text-sm text-text-strong"
          />
        )}
      </div>
    </div>
  );
}

interface BillingInfoSectionProps {
  customerName: string;
  idType: string;
  idNumber: string;
  onCustomerNameChange: (value: string) => void;
  onIdTypeChange: (value: string) => void;
  onIdNumberChange: (value: string) => void;
}

export function BillingInfoSection({
  customerName,
  idType,
  idNumber,
  onCustomerNameChange,
  onIdTypeChange,
  onIdNumberChange,
}: BillingInfoSectionProps) {
  const t = useTranslations("dinein.cashier");
  return (
    <div className="pt-3 border-t border-surface-border space-y-2.5">
      <p className="text-xs font-black uppercase tracking-wider text-text-muted font-display">
        {t("billingSectionTitle")}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={customerName}
          onChange={(e) => onCustomerNameChange(e.target.value)}
          placeholder={t("customerNameLabel")}
          className="min-h-[42px] px-3 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
        />
        <select
          value={idType}
          onChange={(e) => onIdTypeChange(e.target.value)}
          className="min-h-[42px] px-3 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
        >
          <option value="Consumidor Final">Consumidor Final</option>
          <option value="Cédula">Cédula</option>
          <option value="RUC">RUC</option>
          <option value="Pasaporte">Pasaporte</option>
        </select>
        <input
          type="text"
          value={idNumber}
          onChange={(e) => onIdNumberChange(e.target.value)}
          placeholder={t("idNumberLabel")}
          className="min-h-[42px] px-3 rounded-xl bg-surface-canvas border border-surface-border text-sm text-text-strong"
        />
      </div>
    </div>
  );
}
