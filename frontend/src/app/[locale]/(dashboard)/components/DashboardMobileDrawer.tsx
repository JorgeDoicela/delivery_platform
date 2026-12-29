"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Volume2,
  ShieldCheck,
  X,
  Store,
  ExternalLink,
  Settings2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { TenantSwitcher } from "@/features/tenant";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { LanguageSwitcher } from "@/shared/components/LanguageSwitcher";

interface DashboardMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  brandName: string;
  brandLogo: string;
  canManageFranchise?: boolean;
  isSuperAdmin: boolean;
  storefrontHref: string;
}

export function DashboardMobileDrawer({
  isOpen,
  onClose,
  brandName,
  brandLogo,
  canManageFranchise = false,
  isSuperAdmin,
  storefrontHref,
}: DashboardMobileDrawerProps) {
  const t = useTranslations("admin.drawer");

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("ariaLabel")}
      className="fixed inset-0 z-50 md:hidden animate-in fade-in duration-200"
    >
      <div
        className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 w-[85vw] max-w-sm bg-surface-card border-l border-surface-border shadow-2xl flex flex-col justify-between p-5 sm:p-6 z-10 animate-in slide-in-from-right duration-300 overflow-y-auto">
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-surface-border">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-8 h-8 shrink-0">
                <Image
                  src={brandLogo}
                  alt={`Logo ${brandName}`}
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <span className="font-display font-black text-xl uppercase tracking-tight text-text-strong block leading-none truncate">
                  {brandName}
                </span>
                <span className="text-xs tracking-wider text-brand-primary font-bold uppercase block mt-0.5 truncate">
                  {t("subtitle")}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 rounded-full flex items-center justify-center text-text-muted hover:text-text-strong hover:bg-surface-card-hover transition-colors cursor-pointer shrink-0"
              aria-label={t("closeAria")}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isSuperAdmin && (
            <div className="p-4 bg-surface-canvas rounded-2xl border border-surface-border space-y-2">
              <div className="flex items-center gap-2 text-text-strong text-sm font-bold uppercase tracking-wider font-display">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{t("switchBrandTitle")}</span>
              </div>
              <p className="text-xs text-text-muted">
                {t("switchBrandHint")}
              </p>
              <TenantSwitcher variant="auto" />
            </div>
          )}

          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-text-muted block px-1">
              {t("terminalPrefs")}
            </span>

            <div className="p-4 bg-surface-canvas rounded-2xl border border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-brand-accent shrink-0" />
                <div>
                  <span className="text-sm font-bold text-text-strong block">{t("kdsSoundTitle")}</span>
                  <span className="text-xs text-text-muted block">{t("kdsSoundDesc")}</span>
                </div>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-status-success font-mono">
                {t("activeStatus")}
              </span>
            </div>

            <div className="p-4 bg-surface-canvas rounded-2xl border border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Settings2 className="w-5 h-5 text-text-muted shrink-0" />
                <div>
                  <span className="text-sm font-bold text-text-strong block">{t("fullscreenTitle")}</span>
                  <span className="text-xs text-text-muted block">{t("fullscreenDesc")}</span>
                </div>
              </div>
              <span className="text-xs font-mono text-text-muted">
                F11
              </span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-surface-border space-y-3">
          {canManageFranchise && (
            <Link
              href={storefrontHref}
              onClick={onClose}
              className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-surface-canvas hover:bg-surface-card-hover border border-surface-border text-text-strong text-sm font-bold uppercase tracking-wider font-display transition-colors min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <Store className="w-5 h-5 text-brand-primary" />
                <span>{t("viewPublicStore")}</span>
              </div>
              <ExternalLink className="w-4 h-4 text-text-muted" />
            </Link>
          )}

          <div className="flex items-center justify-between px-2 pt-1">
            <span className="text-sm text-text-muted font-medium">{t("languageLabel")}</span>
            <LanguageSwitcher variant="segmented" />
          </div>

          <div className="flex items-center justify-between px-2 pt-1">
            <span className="text-sm text-text-muted font-medium">{t("themeLabel")}</span>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </div>
  );
}
