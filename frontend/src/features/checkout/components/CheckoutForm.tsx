"use client";

import { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm, useWatch, type SubmitErrorHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createCheckoutSchema, type CheckoutFormData } from "../schemas/checkoutSchema";
import { OrderSummary } from "./OrderSummary";
import { DeliveryInfoSection } from "./DeliveryInfoSection";
import { BillingInfoSection } from "./BillingInfoSection";
import { PaymentMethodSection } from "./PaymentMethodSection";
import { useCartStore } from "@/features/cart";
import { useAuthStore } from "@/features/auth";
import { useAccountStore } from "@/features/account";
import { useCurrentTenantQuery } from "@/features/tenant";
import { apiClient } from "@/shared/lib/api-client";
import { trackActiveTenantMetaEvent } from "@/shared/lib/meta-pixel";
import { formatCurrency } from "@/shared/lib/utils";
import { scrollToFormField } from "@/shared/lib/scroll-to-field";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";
import { LogIn, Loader2 } from "lucide-react";
import { CheckoutAuthGate } from "./CheckoutAuthGate";

const emptySubscribe = () => () => {};

export function CheckoutForm() {
  const tForm = useTranslations("checkout.form");
  const tVal = useTranslations("checkout.validation");
  const localizedCheckoutSchema = useMemo(
    () =>
      createCheckoutSchema({
        customerNameMin: tVal("customerNameMin"),
        customerPhoneMin: tVal("customerPhoneMin"),
        customerPhoneMax: tVal("customerPhoneMax"),
        customerPhoneFormat: tVal("customerPhoneFormat"),
        customerEmailInvalid: tVal("customerEmailInvalid"),
        identificationMin: tVal("identificationMin"),
        addressStreetMin: tVal("addressStreetMin"),
      }),
    [tVal]
  );
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const router = useRouter();
  const routes = useTenantRoutes();
  const items = useCartStore((s) => s.items);
  const branchId = useCartStore((s) => s.branchId);
  const setBranch = useCartStore((s) => s.setBranch);
  const deliveryType = useCartStore((s) => s.deliveryType);
  const getTotal = useCartStore((s) => s.getTotal);
  const clearCart = useCartStore((s) => s.clearCart);
  const tenantSlug = useCartStore((s) => s.tenantSlug);

  const { data: tenant } = useCurrentTenantQuery(tenantSlug);
  const branches = useMemo(() => tenant?.branches ?? [], [tenant?.branches]);

  // Coordenadas dinámicas derivadas de la sucursal del restaurante actual o selección de usuario
  const firstBranch = branches[0];
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const coords = useMemo(() => {
    if (userCoords) return userCoords;
    if (firstBranch) return { lat: firstBranch.latitude, lng: firstBranch.longitude };
    return null;
  }, [userCoords, firstBranch]);

  // Si solo hay una sucursal y no está asignada en el carrito, se asigna automáticamente
  const singleBranchId = branches.length === 1 ? branches[0].id : undefined;
  const singleBranchName = branches.length === 1 ? branches[0].name : undefined;

  useEffect(() => {
    if (singleBranchId && singleBranchName && !branchId) {
      setBranch(singleBranchId, singleBranchName);
    }
  }, [singleBranchId, singleBranchName, branchId, setBranch]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const total = getTotal();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const profile = useAccountStore((s) => s.profile);
  const fetchProfile = useAccountStore((s) => s.fetchProfile);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(localizedCheckoutSchema),
    shouldFocusError: false,
    defaultValues: {
      customerName: user?.fullName || "",
      customerPhone: "",
      customerEmail: user?.email || "",
      identificationType: "CONSUMIDOR_FINAL",
      identificationNumber: "9999999999999",
      addressStreet: deliveryType === "takeout" ? tForm("takeoutDefaultAddress") : "",
      addressReference: "",
      deliveryType: deliveryType === "delivery" ? 1 : 2,
      paymentMethod: 1, // Efectivo por defecto
      cashAmountPaid: undefined,
    },
  });

  useEffect(() => {
    if (isAuthenticated && !profile) {
      fetchProfile();
    }
  }, [isAuthenticated, profile, fetchProfile]);

  const allowCustomBilling = tenant?.allowCustomBilling ?? true;
  const acceptsCash = tenant?.acceptsCash ?? true;
  const acceptsBankTransfer = tenant?.acceptsBankTransfer ?? true;
  const showPaymentSection = acceptsBankTransfer;

  useEffect(() => {
    if (user?.fullName) {
      setValue("customerName", user.fullName);
    }
    if (user?.email) {
      setValue("customerEmail", user.email);
    }
    if (profile) {
      if (profile.fullName) setValue("customerName", profile.fullName);
      if (profile.phone) setValue("customerPhone", profile.phone);
      if (
        allowCustomBilling &&
        (profile.identificationType === "CEDULA" || profile.identificationType === "RUC")
      ) {
        setValue("identificationType", profile.identificationType);
        if (profile.identificationNumber) {
          setValue("identificationNumber", profile.identificationNumber);
        }
      }
    }
  }, [user, profile, allowCustomBilling, setValue]);

  useEffect(() => {
    if (!allowCustomBilling) {
      setValue("identificationType", "CONSUMIDOR_FINAL");
      setValue("identificationNumber", "9999999999999");
    }
  }, [allowCustomBilling, setValue]);

  useEffect(() => {
    if (acceptsCash && !acceptsBankTransfer) {
      setValue("paymentMethod", 1);
      setValue("cashAmountPaid", undefined);
    } else if (!acceptsCash && acceptsBankTransfer) {
      setValue("paymentMethod", 2);
    }
  }, [acceptsCash, acceptsBankTransfer, setValue]);

  const selectedPaymentMethod = useWatch({ control, name: "paymentMethod" });

  const handleLocationResolved = (lat: number, lng: number) => {
    setUserCoords({ lat, lng });
    setValue("deliveryLatitude", lat);
    setValue("deliveryLongitude", lng);
  };

  const onSubmit = async (data: CheckoutFormData) => {
    if (!isAuthenticated) {
      setSubmitError(tForm("authRequiredError"));
      document.getElementById("checkout-auth-section")?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    if (items.length === 0) {
      setSubmitError(tForm("emptyCartError"));
      return;
    }

    // Resolución de sucursal de respaldo para monosucursal
    const targetBranchId = branchId || branches[0]?.id;
    if (!targetBranchId) {
      setSubmitError(tForm("branchResolutionError"));
      return;
    }

    // Ajuste de dirección para modalidad Retiro en Local
    let resolvedStreet = data.addressStreet;
    if (data.deliveryType === 2 && (!resolvedStreet || resolvedStreet.trim().length < 5)) {
      const activeBranch = branches.find((b) => b.id === targetBranchId) || branches[0];
      resolvedStreet = tForm("takeoutCounterPrefix", {
        branch: activeBranch?.name || tForm("mainBranchFallback"),
      });
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const idempotencyKey = crypto.randomUUID();

    try {
      const response = await apiClient.createOrder(
        {
          branchId: targetBranchId,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail || undefined,
          identificationType: data.identificationType,
          identificationNumber: data.identificationNumber,
          addressStreet: resolvedStreet,
          addressReference: data.addressReference || undefined,
          deliveryLatitude: data.deliveryType === 1 ? coords?.lat : undefined,
          deliveryLongitude: data.deliveryType === 1 ? coords?.lng : undefined,
          deliveryType: data.deliveryType === 1 ? 1 : 2,
          paymentMethod: data.paymentMethod,
          cashAmountPaid: data.paymentMethod === 1 ? data.cashAmountPaid : undefined,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedModifierOptionIds: i.selectedModifiers.map((m) => m.id),
          })),
        },
        idempotencyKey
      );

      const orderTotal = getTotal();
      const totalItemsCount = items.reduce((acc, item) => acc + item.quantity, 0);
      const productContentIds = items.map((item) => String(item.productId));

      trackActiveTenantMetaEvent(
        tenant,
        targetBranchId,
        "Purchase",
        {
          value: Number(orderTotal.toFixed(2)),
          currency: tenant?.currencyCode || "USD",
          content_ids: productContentIds,
          content_type: "product",
          num_items: totalItemsCount,
        },
        response.orderId
      );

      // Limpiar carrito y redirigir al seguimiento del pedido
      clearCart();
      router.push(routes.getRastreoHref(response.orderId));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : tForm("submitGenericError");
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onInvalid: SubmitErrorHandler<CheckoutFormData> = (formErrors) => {
    if (typeof document === "undefined") {
      return;
    }

    const orderedFields: (keyof CheckoutFormData)[] = [
      "addressStreet",
      "customerName",
      "customerPhone",
      "customerEmail",
      "identificationNumber",
      "cashAmountPaid",
    ];

    const invalidFields = [
      ...orderedFields.filter((field) => Boolean(formErrors[field])),
      ...(Object.keys(formErrors) as (keyof CheckoutFormData)[]).filter(
        (field) => !orderedFields.includes(field)
      ),
    ];

    requestAnimationFrame(() => {
      let target: HTMLElement | null = null;

      for (const field of invalidFields) {
        const el = document.querySelector<HTMLElement>(
          `[data-field="${field}"], [name="${field}"]`
        );
        if (el) {
          target = el;
          break;
        }
      }

      if (!target) {
        target = document.getElementById("checkout-form-top");
      }

      if (!target) {
        return;
      }

      scrollToFormField(target);
    });
  };

  if (!isMounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-pulse">
        <div className="lg:col-span-7 bg-transparent sm:bg-surface-card rounded-none sm:rounded-3xl border-0 sm:border border-surface-border p-0 sm:p-7 space-y-6 shadow-none sm:shadow-xs">
          <div className="h-5 w-48 bg-neutral-200 rounded-md" />
          <div className="h-11 w-full bg-neutral-100 rounded-xl" />
          <div className="h-28 w-full bg-neutral-100 rounded-xl" />
          <div className="h-32 w-full bg-neutral-100 rounded-xl" />
        </div>
        <div className="lg:col-span-5 bg-surface-card rounded-2xl sm:rounded-3xl border border-surface-border p-5 sm:p-7 space-y-4">
          <div className="h-5 w-36 bg-neutral-200 rounded-md" />
          <div className="h-24 w-full bg-neutral-100 rounded-xl" />
          <div className="h-12 w-full bg-neutral-100 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <form
      id="checkout-form-top"
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      className="pb-28 lg:pb-0"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna Izquierda: Formulario Unificado sin cuadros anidados en móvil */}
        <div className="lg:col-span-7 bg-transparent sm:bg-surface-card rounded-none sm:rounded-3xl border-0 sm:border border-surface-border p-0 sm:p-7 space-y-7 shadow-none sm:shadow-xs">
          <DeliveryInfoSection
            register={register}
            setValue={setValue}
            watch={watch}
            control={control}
            errors={errors}
            coords={coords}
            onLocationResolved={handleLocationResolved}
          />

          {allowCustomBilling && (
            <>
              <div className="border-t border-surface-border/80" />

              <BillingInfoSection
                register={register}
                setValue={setValue}
                control={control}
                errors={errors}
              />
            </>
          )}

          {showPaymentSection && (
            <>
              <div className="border-t border-surface-border/80" />

              <PaymentMethodSection
                setValue={setValue}
                selectedPaymentMethod={selectedPaymentMethod}
              />
            </>
          )}
        </div>

        {/* Columna Derecha: Resumen de Pedido y Autenticación Sticky */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <OrderSummary />

          {/* Autenticación Requerida cuando no hay sesión iniciada */}
          {!isAuthenticated && (
            <div id="checkout-auth-section">
              <CheckoutAuthGate />
            </div>
          )}

          {submitError && (
            <div className="p-4 rounded-2xl bg-status-danger-bg border border-status-danger-border text-sm text-status-danger font-medium leading-relaxed animate-in fade-in">
              {submitError}
            </div>
          )}

          {isAuthenticated && (
            <button
              type="submit"
              disabled={isSubmitting || items.length === 0}
              className="w-full hidden lg:flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary-hover disabled:bg-surface-border disabled:text-text-muted text-white font-black text-base uppercase tracking-wider py-4 px-8 min-h-[54px] rounded-full shadow-xl transition-all hover:scale-[1.01] active:scale-95 disabled:active:scale-100 disabled:hover:scale-100 cursor-pointer font-display"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{tForm("submittingDesktop")}</span>
                </>
              ) : (
                <span suppressHydrationWarning>
                  {tForm("confirmDesktop", { total: formatCurrency(total) })}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Barra Fija Inferior Móvil para Confirmar Pedido (< lg) */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 bg-surface-card/95 backdrop-blur-md border-t border-surface-border p-3.5 sm:p-4 lg:hidden shadow-2xl flex items-center justify-between gap-3 transition-transform"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="min-w-0">
          <span className="text-xs uppercase tracking-wider font-bold text-text-muted block font-display" suppressHydrationWarning>
            {tForm("totalItemsLabel", {
              count: items.reduce((acc, i) => acc + i.quantity, 0),
              unit:
                items.reduce((acc, i) => acc + i.quantity, 0) === 1
                  ? tForm("itemSingular")
                  : tForm("itemPlural"),
            })}
          </span>
          <span className="text-2xl font-black text-brand-primary font-mono tabular-nums leading-none" suppressHydrationWarning>
            {formatCurrency(total)}
          </span>
        </div>

        {isAuthenticated ? (
          <button
            type="submit"
            disabled={isSubmitting || items.length === 0}
            className="flex-1 max-w-[250px] flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary-hover disabled:bg-surface-border disabled:text-text-muted text-white font-black text-base uppercase tracking-wider py-3.5 px-5 rounded-full shadow-lg transition-all active:scale-95 disabled:active:scale-100 cursor-pointer font-display min-h-[48px]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{tForm("sendingShort")}</span>
              </>
            ) : (
              <span>{tForm("confirmMobile")}</span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              document.getElementById("checkout-auth-section")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="flex-1 max-w-[250px] flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-base uppercase tracking-wider py-3.5 px-5 rounded-full shadow-lg transition-all active:scale-95 cursor-pointer font-display min-h-[48px]"
          >
            <LogIn className="w-5 h-5" />
            <span>{tForm("signIn")}</span>
          </button>
        )}
      </div>
    </form>
  );
}
