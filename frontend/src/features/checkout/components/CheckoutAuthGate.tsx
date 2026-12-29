"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/features/auth";
import { useTenantStore } from "@/features/tenant";
import { GoogleSignInButton } from "@/features/auth/components/GoogleSignInButton";
import { PasskeySignInButton } from "@/features/auth/components/PasskeySignInButton";
import { Lock, UserPlus, LogIn, AlertCircle, Loader2 } from "lucide-react";

export function CheckoutAuthGate() {
  const t = useTranslations("checkout.authGate");
  const [tab, setTab] = useState<"login" | "register">("login");

  // Estados de Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Estados de Registro
  const [registerName, setRegisterName] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const [localError, setLocalError] = useState<string | null>(null);

  const login = useAuthStore((s) => s.login);
  const registerUser = useAuthStore((s) => s.register);
  const authLoading = useAuthStore((s) => s.status === "loading");
  const tenantSlug = useTenantStore((s) => s.tenantSlug);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLocalError(t("errorLoginRequired"));
      return;
    }

    try {
      await login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("errorInvalidCredentials");
      setLocalError(msg);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!registerName.trim() || !registerPhone.trim() || !registerEmail.trim() || !registerPassword.trim()) {
      setLocalError(t("errorRegisterRequired"));
      return;
    }

    if (registerPassword.length < 6) {
      setLocalError(t("errorPasswordMin"));
      return;
    }

    try {
      await registerUser({
        fullName: registerName.trim(),
        phone: registerPhone.trim(),
        email: registerEmail.trim(),
        password: registerPassword,
        tenantSlug: tenantSlug || undefined,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("errorRegisterFailed");
      setLocalError(msg);
    }
  };

  return (
    <div className="bg-surface-card border-2 border-brand-primary/30 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-md sm:shadow-lg space-y-5 sm:space-y-6">
      {/* Encabezado con Regla de Negocio */}
      <div className="flex items-start gap-3.5">
        <div className="p-2.5 rounded-2xl bg-brand-primary/10 text-brand-primary shrink-0 mt-0.5">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-brand-primary font-display block">
            {t("eyebrow")}
          </span>
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-text-strong font-display">
            {t("title")}
          </h3>
          <p className="text-sm text-text-muted mt-1 leading-relaxed">
            {t("subtitle")}
          </p>
        </div>
      </div>

      {/* Selector de Pestañas: Iniciar Sesión vs Crear Cuenta */}
      <div className="flex rounded-full bg-surface-canvas p-1 border border-surface-border">
        <button
          type="button"
          onClick={() => {
            setTab("login");
            setLocalError(null);
          }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-3 min-h-[44px] text-sm font-bold uppercase tracking-wider rounded-full transition-all cursor-pointer ${
            tab === "login"
              ? "bg-brand-primary text-white shadow-sm"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <LogIn className="w-4 h-4" />
          <span>{t("tabLogin")}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("register");
            setLocalError(null);
          }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-3 min-h-[44px] text-sm font-bold uppercase tracking-wider rounded-full transition-all cursor-pointer ${
            tab === "register"
              ? "bg-brand-primary text-white shadow-sm"
              : "text-text-muted hover:text-text-strong"
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>{t("tabRegister")}</span>
        </button>
      </div>

      {localError && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-status-danger-bg border border-status-danger-border text-sm text-status-danger">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{localError}</span>
        </div>
      )}

      {/* Formulario de Login */}
      {tab === "login" ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-bold uppercase tracking-wider text-text-strong">
              {t("emailLabel")}
            </label>
            <input
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
              className="w-full text-base px-4 py-3 min-h-[48px] rounded-full border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-bold uppercase tracking-wider text-text-strong">
              {t("passwordLabel")}
            </label>
            <input
              type="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full text-base px-4 py-3 min-h-[48px] rounded-full border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary"
            />
          </div>

          <button
            type="button"
            onClick={handleLoginSubmit}
            disabled={authLoading}
            className="w-full flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary-hover disabled:bg-surface-border text-white font-black text-base uppercase tracking-wider py-3.5 px-6 rounded-full shadow-md transition-all active:scale-95 cursor-pointer font-display min-h-[50px]"
          >
            {authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("validating")}</span>
              </>
            ) : (
              <span>{t("loginCta")}</span>
            )}
          </button>
        </div>
      ) : (
        /* Formulario de Registro Rápido */
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-bold uppercase tracking-wider text-text-strong">
                {t("fullNameLabel")}
              </label>
              <input
                type="text"
                value={registerName}
                onChange={(e) => setRegisterName(e.target.value)}
                placeholder={t("fullNamePlaceholder")}
                className="w-full text-base px-4 py-3 min-h-[48px] rounded-full border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-bold uppercase tracking-wider text-text-strong">
                {t("phoneLabel")}
              </label>
              <input
                type="tel"
                value={registerPhone}
                onChange={(e) => setRegisterPhone(e.target.value)}
                placeholder={t("phonePlaceholder")}
                className="w-full text-base px-4 py-3 min-h-[48px] rounded-full border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-bold uppercase tracking-wider text-text-strong">
              {t("emailLabel")}
            </label>
            <input
              type="email"
              value={registerEmail}
              onChange={(e) => setRegisterEmail(e.target.value)}
              placeholder={t("emailPlaceholder")}
              className="w-full text-base px-4 py-3 min-h-[48px] rounded-full border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-bold uppercase tracking-wider text-text-strong">
              {t("securePasswordLabel")}
            </label>
            <input
              type="password"
              value={registerPassword}
              onChange={(e) => setRegisterPassword(e.target.value)}
              placeholder={t("securePasswordPlaceholder")}
              className="w-full text-base px-4 py-3 min-h-[48px] rounded-full border border-surface-border bg-surface-card text-text-strong focus:outline-none focus:ring-1 focus:ring-brand-primary"
            />
          </div>

          <button
            type="button"
            onClick={handleRegisterSubmit}
            disabled={authLoading}
            className="w-full flex items-center justify-center gap-2 bg-brand-primary hover:bg-brand-primary-hover disabled:bg-surface-border text-white font-black text-base uppercase tracking-wider py-3.5 px-6 rounded-full shadow-md transition-all active:scale-95 cursor-pointer font-display min-h-[50px]"
          >
            {authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("registering")}</span>
              </>
            ) : (
              <span>{t("registerCta")}</span>
            )}
          </button>
        </div>
      )}

      {/* Separador y Google Auth */}
      <div className="relative pt-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-surface-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase font-bold tracking-wider">
          <span className="bg-surface-card px-3 text-text-muted">{t("orInstant")}</span>
        </div>
      </div>

      <div className="pt-1 flex flex-col gap-2 justify-center">
        <GoogleSignInButton />
        <PasskeySignInButton emailHint={tab === "login" && loginEmail ? loginEmail : undefined} />
      </div>
    </div>
  );
}
