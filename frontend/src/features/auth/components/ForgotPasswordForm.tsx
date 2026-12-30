"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import { forgotPasswordSchema, type ForgotPasswordFormData } from "../schemas/forgotPasswordSchema";
import { useAuthStore } from "../store/useAuthStore";
import { useCurrentTenantQuery, useTenantStore } from "@/features/tenant";
import { useTenantRoutes } from "@/shared/lib/tenant-routing";

interface ForgotPasswordFormProps {
  redirectUrl?: string;
  embedded?: boolean;
  initialEmail?: string;
  onSwitchToLogin?: () => void;
}

export function ForgotPasswordForm({
  redirectUrl,
  embedded = false,
  initialEmail = "",
  onSwitchToLogin,
}: ForgotPasswordFormProps) {
  const t = useTranslations("auth.forgot");
  const tLogin = useTranslations("auth.login");
  const forgotPasswordAction = useAuthStore((s) => s.forgotPassword);
  const { data: tenant } = useCurrentTenantQuery();
  const routes = useTenantRoutes(tenant?.slug);
  const brandName = routes.isPlatformRoot ? "Mesafy" : (tenant?.name || "Mesafy");
  const brandTagline = routes.isPlatformRoot
    ? tLogin("platformTagline")
    : (tenant?.tagline || tLogin("onlineOrdersFallback"));
  const brandLogo = routes.isPlatformRoot
    ? "/images/shared/placeholders/logo-default.png"
    : (tenant?.logoUrl || "/images/shared/placeholders/logo-default.png");

  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: initialEmail,
    },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setFormError(null);
    setSuccessMessage(null);

    const activeTenantSlug = routes.isPlatformRoot
      ? undefined
      : (tenant?.slug || useTenantStore.getState().tenantSlug || undefined);

    const result = await forgotPasswordAction({
      email: data.email,
      tenantSlug: activeTenantSlug,
    });

    if (result.success) {
      setSuccessMessage(result.message);
    } else {
      setFormError(result.message);
    }
  };

  const containerClasses = embedded
    ? "space-y-5 w-full max-w-md mx-auto"
    : "space-y-6 w-full max-w-md bg-surface-card border border-surface-border text-text-strong rounded-3xl p-7 sm:p-9 shadow-xl shadow-black/10 mx-auto";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className={containerClasses}>
      {/* Cabecera independiente */}
      {!embedded && (
        <>
          <div className="flex flex-col items-center text-center">
            <div className="relative w-14 h-14 mb-3 drop-shadow-sm">
              <Image
                src={brandLogo}
                alt={`Logo ${brandName}`}
                width={56}
                height={56}
                priority
                className="w-full h-full object-contain"
              />
            </div>
            <h1
              data-display-brand
              className="text-3xl font-extrabold text-text-strong uppercase tracking-normal font-display leading-[1.05]"
            >
              {brandName}
            </h1>
            <span className="text-xs font-bold text-text-subtle uppercase tracking-widest block mt-1 font-mono">
              {brandTagline} • {t("recoveryTag")}
            </span>
            <p className="text-sm text-text-muted mt-2 leading-relaxed">
              {t("subtitle")}
            </p>
          </div>
        </>
      )}

      {/* Alerta de Error */}
      {formError && (
        <div
          role="alert"
          aria-live="polite"
          className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-sm p-3.5 rounded-2xl flex items-start gap-2.5 animate-fadeIn"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          <div className="leading-relaxed font-medium">{formError}</div>
        </div>
      )}

      {/* Pantalla de Éxito */}
      {successMessage ? (
        <div className="space-y-4 py-2 text-center animate-fadeIn">
          <CheckCircle2 className="w-8 h-8 stroke-[2.2] text-green-600 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-text-strong uppercase font-display tracking-normal">
              {t("checkEmailTitle")}
            </h3>
            <p className="text-sm text-text-muted leading-relaxed max-w-sm mx-auto">
              {successMessage}
            </p>
          </div>

          <div className="pt-3">
            {onSwitchToLogin ? (
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="w-full min-h-[44px] bg-surface-canvas hover:bg-surface-card-hover border border-surface-border text-text-strong font-bold text-sm uppercase tracking-wider rounded-full transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t("backToLogin")}</span>
              </button>
            ) : (
              <Link
                href={routes.getLoginHref({ redirect: redirectUrl })}
                className="w-full min-h-[44px] bg-surface-canvas hover:bg-surface-card-hover border border-surface-border text-text-strong font-bold text-sm uppercase tracking-wider rounded-full transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t("backToLogin")}</span>
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Campo Correo Electrónico */}
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
              className="block text-sm font-bold text-text-base uppercase tracking-wider"
            >
              {t("registeredEmailLabel")}
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "forgot-email-error" : undefined}
              {...register("email")}
              placeholder={tLogin("emailPlaceholder")}
              className="w-full min-h-[48px] px-4 py-2.5 bg-surface-canvas border border-surface-border hover:border-surface-border/80 focus:bg-surface-card focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none rounded-xl text-base text-text-strong placeholder:text-text-subtle transition-all disabled:opacity-50 shadow-2xs outline-none"
            />
            {errors.email && (
              <p id="forgot-email-error" className="text-sm text-red-600 font-medium">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Botón de Envío */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] bg-brand-primary hover:bg-brand-primary-hover active:scale-95 text-white font-bold text-base uppercase tracking-wider font-sans rounded-full shadow-md shadow-brand-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer pt-0.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>{t("sending")}</span>
              </>
            ) : (
              <span>{t("submitButton")}</span>
            )}
          </button>

          {/* Enlace para volver */}
          <div className="pt-2 text-center">
            {onSwitchToLogin ? (
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-sm font-bold text-text-muted hover:text-text-strong hover:underline cursor-pointer inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t("rememberedPassword")}</span>
              </button>
            ) : (
              <Link
                href={routes.getLoginHref({ redirect: redirectUrl })}
                className="text-sm font-bold text-text-muted hover:text-text-strong hover:underline inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t("rememberedPassword")}</span>
              </Link>
            )}
          </div>
        </>
      )}
    </form>
  );
}

