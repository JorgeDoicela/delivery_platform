"use client";

import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useWatch, type UseFormRegister, type UseFormSetValue, type Control, type FieldErrors } from "react-hook-form";
import type { CheckoutFormData } from "../schemas/checkoutSchema";
import { Select, type SelectOption } from "@/shared/components";
import { User, FileText } from "lucide-react";

interface BillingInfoSectionProps {
  register: UseFormRegister<CheckoutFormData>;
  setValue: UseFormSetValue<CheckoutFormData>;
  control?: Control<CheckoutFormData>;
  errors: FieldErrors<CheckoutFormData>;
}

export function BillingInfoSection({
  register,
  setValue,
  control,
  errors,
}: BillingInfoSectionProps) {
  const t = useTranslations("checkout.billing");
  const billingOptions: SelectOption[] = useMemo(
    () => [
      { value: "CEDULA", label: t("idTypeCedula") },
      { value: "RUC", label: t("idTypeRuc"), badge: "SRI" },
    ],
    [t]
  );
  const currentIdentificationType = useWatch({
    control,
    name: "identificationType",
    defaultValue: "CONSUMIDOR_FINAL",
  });

  const [wantsCustomBilling, setWantsCustomBilling] = useState(
    currentIdentificationType !== "CONSUMIDOR_FINAL"
  );

  const handleToggleCustomBilling = (enabled: boolean) => {
    setWantsCustomBilling(enabled);
    if (!enabled) {
      setValue("identificationType", "CONSUMIDOR_FINAL");
      setValue("identificationNumber", "9999999999999");
    } else {
      setValue("identificationType", "CEDULA");
      setValue("identificationNumber", "");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold uppercase tracking-wider text-text-strong font-display">
          {t("title")}
        </h3>
        <p className="text-sm text-text-muted">
          {t("subtitle")}
        </p>
      </div>

      {/* Selector: Consumidor Final vs Con Datos */}
      <div className="grid grid-cols-2 rounded-xl overflow-hidden border border-surface-border bg-surface-card">
        <button
          type="button"
          onClick={() => handleToggleCustomBilling(false)}
          className={`py-3 px-3 sm:px-4 min-h-[56px] transition-colors flex flex-col items-center justify-center text-center gap-0.5 cursor-pointer border-r border-surface-border ${
            !wantsCustomBilling
              ? "bg-brand-primary text-white"
              : "bg-surface-card text-text-strong hover:bg-surface-canvas"
          }`}
        >
          <span className="flex items-center justify-center gap-1.5 text-sm sm:text-base font-bold font-display uppercase tracking-wide">
            <User className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${!wantsCustomBilling ? "text-white" : "text-text-muted"}`} />
            <span className="truncate">{t("finalConsumer")}</span>
          </span>
          <span className={`text-xs leading-tight ${!wantsCustomBilling ? "text-white/85" : "text-text-muted"}`}>
            {t("finalConsumerHint")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleToggleCustomBilling(true)}
          className={`py-3 px-3 sm:px-4 min-h-[56px] transition-colors flex flex-col items-center justify-center text-center gap-0.5 cursor-pointer ${
            wantsCustomBilling
              ? "bg-brand-primary text-white"
              : "bg-surface-card text-text-strong hover:bg-surface-canvas"
          }`}
        >
          <span className="flex items-center justify-center gap-1.5 text-sm sm:text-base font-bold font-display uppercase tracking-wide">
            <FileText className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${wantsCustomBilling ? "text-white" : "text-text-muted"}`} />
            <span className="truncate">{t("withTaxId")}</span>
          </span>
          <span className={`text-xs leading-tight ${wantsCustomBilling ? "text-white/85" : "text-text-muted"}`}>
            {t("withTaxIdHint")}
          </span>
        </button>
      </div>

      {/* Formulario Desplegable cuando solicita Factura con Datos */}
      {wantsCustomBilling && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 animate-in fade-in duration-200">
          <div>
            <Select
              label={t("idTypeLabel")}
              options={billingOptions}
              value={currentIdentificationType === "CONSUMIDOR_FINAL" ? "CEDULA" : currentIdentificationType}
              onChange={(val) => {
                const value = val as "CEDULA" | "RUC";
                setValue("identificationType", value);
              }}
              error={errors.identificationType?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-text-base mb-1.5">
              {t("idNumberLabel")}
            </label>
            <input
              {...register("identificationNumber")}
              placeholder={t("idNumberPlaceholder")}
              className="w-full text-base px-4 py-3 min-h-[48px] rounded-xl border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary"
            />
            {errors.identificationNumber && (
              <p className="text-sm text-status-danger mt-1 font-medium">
                {errors.identificationNumber.message}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
