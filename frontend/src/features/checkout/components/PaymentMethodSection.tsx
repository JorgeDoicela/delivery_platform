"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { UseFormSetValue } from "react-hook-form";
import type { CheckoutFormData } from "../schemas/checkoutSchema";
import { Copy, Check, Banknote, ArrowLeftRight } from "lucide-react";
import { useCurrentTenantQuery } from "@/features/tenant";
import { useCartStore } from "@/features/cart";
import { resolvePaymentQrsForBranch } from "../lib/resolvePaymentQrs";
import { CheckoutPaymentQrBlock } from "./CheckoutPaymentQrBlock";

interface PaymentMethodSectionProps {
  setValue: UseFormSetValue<CheckoutFormData>;
  selectedPaymentMethod: number;
}

export function PaymentMethodSection({
  setValue,
  selectedPaymentMethod,
}: PaymentMethodSectionProps) {
  const t = useTranslations("checkout.payment");
  const getTaxIdLabel = (taxId?: string | null): string => {
    const digits = (taxId || "").replace(/\D/g, "");
    if (digits.length === 10) return t("taxIdCedula");
    if (digits.length === 13) return t("taxIdRuc");
    return t("taxIdGeneric");
  };
  const tenantSlug = useCartStore((s) => s.tenantSlug);
  const branchId = useCartStore((s) => s.branchId);
  const { data: tenant } = useCurrentTenantQuery(tenantSlug);
  const bankAccounts =
    tenant?.bankAccounts && tenant.bankAccounts.length > 0
      ? tenant.bankAccounts
      : tenant?.bankDetails && (tenant.bankDetails.bankName || tenant.bankDetails.accountNumber)
        ? [tenant.bankDetails]
        : [];
  const applicableQrCodes = resolvePaymentQrsForBranch(tenant?.paymentQrCodes, branchId);
  const allowCustomBilling = tenant?.allowCustomBilling ?? true;
  const acceptsCash = tenant?.acceptsCash ?? true;
  const acceptsBankTransfer = tenant?.acceptsBankTransfer ?? true;

  const [selectedAccountIndex, setSelectedAccountIndex] = useState(0);
  const [copiedAccount, setCopiedAccount] = useState(false);

  const activeAccount = bankAccounts[selectedAccountIndex] ?? bankAccounts[0] ?? null;

  const handleCopyAccount = (accountNumber: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(accountNumber);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    }
  };

  const handleSelectPaymentMethod = (method: 1 | 2) => {
    setValue("paymentMethod", method);
    if (method === 1) {
      setValue("cashAmountPaid", undefined);
    }
  };

  const showSelector = acceptsCash && acceptsBankTransfer;
  const showBankDetails = acceptsBankTransfer && (selectedPaymentMethod === 2 || !acceptsCash);

  // Si el establecimiento solo acepta Efectivo, no mostramos selector redundante
  if (acceptsCash && !acceptsBankTransfer) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold uppercase tracking-wider text-text-strong font-display">
          {showSelector ? t("titleSelector") : t("titleTransferOnly")}
        </h3>
        <p className="text-sm text-text-muted">
          {showSelector
            ? t("subtitleSelector", { tenant: tenant?.name || t("restaurantFallback") })
            : t("subtitleTransferOnly", { tenant: tenant?.name || t("restaurantFallback") })}
        </p>
      </div>

      {showSelector && (
        <div className="grid grid-cols-2 rounded-xl overflow-hidden border border-surface-border bg-surface-card">
          <button
            type="button"
            onClick={() => handleSelectPaymentMethod(1)}
            className={`py-3 px-3 sm:px-4 min-h-[56px] transition-colors flex flex-col items-center justify-center text-center gap-0.5 cursor-pointer border-r border-surface-border ${
              selectedPaymentMethod === 1
                ? "bg-brand-primary text-white"
                : "bg-surface-card text-text-strong hover:bg-surface-canvas"
            }`}
          >
            <span className="flex items-center justify-center gap-1.5 text-sm sm:text-base font-bold font-display uppercase tracking-wide">
              <Banknote className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${selectedPaymentMethod === 1 ? "text-white" : "text-text-muted"}`} />
              <span className="truncate">{t("cash")}</span>
            </span>
            <span className={`text-xs leading-tight ${selectedPaymentMethod === 1 ? "text-white/85" : "text-text-muted"}`}>
              {t("cashHint")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectPaymentMethod(2)}
            className={`py-3 px-3 sm:px-4 min-h-[56px] transition-colors flex flex-col items-center justify-center text-center gap-0.5 cursor-pointer ${
              selectedPaymentMethod === 2
                ? "bg-brand-primary text-white"
                : "bg-surface-card text-text-strong hover:bg-surface-canvas"
            }`}
          >
            <span className="flex items-center justify-center gap-1.5 text-sm sm:text-base font-bold font-display uppercase tracking-wide">
              <ArrowLeftRight className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${selectedPaymentMethod === 2 ? "text-white" : "text-text-muted"}`} />
              <span className="truncate">{t("transfer")}</span>
            </span>
            <span className={`text-xs leading-tight ${selectedPaymentMethod === 2 ? "text-white/85" : "text-text-muted"}`}>
              {t("transferHint")}
            </span>
          </button>
        </div>
      )}

      {/* Subsección Informativa: Transferencia Bancaria */}
      {showBankDetails && (
        <div className="p-4 bg-surface-canvas border border-surface-border/80 rounded-xl space-y-3 text-sm animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold uppercase tracking-wide font-display text-base text-text-strong">
              {t("bankDetailsTitle", { tenant: tenant?.name || t("restaurantFallback") })}
            </p>
            {activeAccount?.accountNumber && (
              <button
                type="button"
                onClick={() => handleCopyAccount(activeAccount.accountNumber)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-primary hover:underline cursor-pointer shrink-0"
              >
                {copiedAccount ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedAccount ? t("copied") : t("copyAccount")}</span>
              </button>
            )}
          </div>

          {bankAccounts.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {bankAccounts.map((acc, idx) => {
                const isSelected = idx === (selectedAccountIndex < bankAccounts.length ? selectedAccountIndex : 0);
                return (
                  <button
                    key={`${acc.bankName}-${acc.accountNumber}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedAccountIndex(idx);
                      setCopiedAccount(false);
                    }}
                    className={`px-3.5 py-1.5 min-h-[38px] rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-brand-primary text-white"
                        : "bg-surface-card border border-surface-border text-text-base hover:text-text-strong"
                    }`}
                  >
                    {acc.bankName || t("accountFallback", { index: idx + 1 })}
                  </button>
                );
              })}
            </div>
          )}

          {activeAccount ? (
            <div className="space-y-1.5 text-sm leading-relaxed text-text-strong">
              {activeAccount.bankName && (
                <p>
                  <span className="font-semibold text-text-muted">{t("bankLabel")}</span> {activeAccount.bankName}
                </p>
              )}
              {(activeAccount.accountType || activeAccount.accountNumber) && (
                <p>
                  <span className="font-semibold text-text-muted">{t("accountTypeNumberLabel")}</span>{" "}
                  {[activeAccount.accountType, activeAccount.accountNumber].filter(Boolean).join(" • ")}
                </p>
              )}
              {activeAccount.accountHolder && (
                <p>
                  <span className="font-semibold text-text-muted">{t("holderLabel")}</span> {activeAccount.accountHolder}
                </p>
              )}
              {allowCustomBilling && activeAccount.taxId && (
                <p>
                  <span className="font-semibold text-text-muted">{getTaxIdLabel(activeAccount.taxId)}:</span>{" "}
                  {activeAccount.taxId}
                </p>
              )}
            </div>
          ) : applicableQrCodes.length === 0 ? (
            <p className="text-sm text-text-muted">
              {t("requestBankDetailsFallback")}
            </p>
          ) : null}

          <CheckoutPaymentQrBlock
            qrCodes={applicableQrCodes}
            tenantName={tenant?.name}
            existingAccountHolder={activeAccount?.accountHolder}
          />

          <p className="text-xs text-text-muted pt-2 border-t border-surface-border/70">
            {t("shareReceiptNote")}
          </p>
        </div>
      )}
    </div>
  );
}
