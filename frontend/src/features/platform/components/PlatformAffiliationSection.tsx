"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";

export function PlatformAffiliationSection() {
  const t = useTranslations("platform.affiliation");
  const [leadForm, setLeadForm] = useState({
    businessName: "",
    contactName: "",
    phone: "",
  });
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLeadSubmitted(true);
  };

  return (
    <section
      id="afiliacion"
      className="max-w-[1240px] mx-auto scroll-mt-24 space-y-6"
    >
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-brand-primary block mb-1">
          {t("eyebrow")}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-text-strong uppercase tracking-tight font-display">
          {t("title")}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-brand-primary text-white rounded-3xl p-6 shadow-sm">
            <span className="text-xs font-bold tracking-widest uppercase text-brand-accent block mb-1">
              {t("cardEyebrow")}
            </span>
            <h3 className="text-xl font-black uppercase tracking-tight font-display leading-tight mb-2">
              {t("cardTitle")}
            </h3>
            <p className="text-sm text-white/90 leading-relaxed font-sans">
              {t("cardDesc")}
            </p>
          </div>

          <div className="bg-surface-card border border-surface-border rounded-3xl p-4 shadow-xs divide-y divide-surface-border text-sm">
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-text-strong font-display">
                {t("specIsolation")}
              </span>
              <span className="font-mono text-xs font-bold text-brand-primary">
                TenantId
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-text-strong font-display">
                {t("specTemplates")}
              </span>
              <span className="font-mono text-xs font-bold text-text-strong">
                {t("specTemplatesValue")}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-text-strong font-display">
                {t("specActivation")}
              </span>
              <span className="font-mono text-xs font-bold text-brand-primary">
                {t("specActivationValue")}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-surface-card border border-surface-border rounded-3xl p-5 sm:p-8 lg:p-12 shadow-sm">
          {leadSubmitted ? (
            <div className="py-8 text-center space-y-4">
              <h3 className="text-2xl font-black uppercase tracking-tight text-text-strong font-display">
                {t("successTitle")}
              </h3>
              <p className="text-sm text-text-muted max-w-md mx-auto">
                {t("successDesc")}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setLeadSubmitted(false)}
                  className="inline-flex items-center justify-center bg-brand-primary hover:bg-brand-primary-hover text-white font-black text-sm uppercase tracking-wider font-display px-8 py-3.5 min-h-[44px] rounded-full shadow-md transition-all cursor-pointer"
                >
                  {t("sendAnother")}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div className="pb-3 border-b border-surface-border flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black uppercase tracking-tight text-text-strong font-display">
                    {t("formTitle")}
                  </h3>
                  <p className="text-sm text-text-muted mt-0.5">
                    {t("formSubtitle")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold uppercase tracking-wider text-text-muted mb-1.5">
                    {t("businessNameLabel")}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t("businessNamePlaceholder")}
                    value={leadForm.businessName}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, businessName: e.target.value })
                    }
                    className="w-full bg-surface-canvas border border-surface-border rounded-xl min-h-[48px] px-4 py-2.5 text-base text-text-strong focus:outline-none focus:border-brand-primary focus:bg-surface-card transition-colors placeholder:text-text-muted"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-text-muted mb-1.5">
                    {t("contactNameLabel")}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t("contactNamePlaceholder")}
                    value={leadForm.contactName}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, contactName: e.target.value })
                    }
                    className="w-full bg-surface-canvas border border-surface-border rounded-xl min-h-[48px] px-4 py-2.5 text-base text-text-strong focus:outline-none focus:border-brand-primary focus:bg-surface-card transition-colors placeholder:text-text-muted"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-text-muted mb-1.5">
                    {t("phoneLabel")}
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder={t("phonePlaceholder")}
                    value={leadForm.phone}
                    onChange={(e) =>
                      setLeadForm({ ...leadForm, phone: e.target.value })
                    }
                    className="w-full bg-surface-canvas border border-surface-border rounded-xl min-h-[48px] px-4 py-2.5 text-base text-text-strong font-mono focus:outline-none focus:border-brand-primary focus:bg-surface-card transition-colors placeholder:text-text-muted"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full min-h-[50px] bg-brand-primary hover:bg-brand-primary-hover active:scale-95 text-white font-black text-base uppercase tracking-wider font-display rounded-full shadow-md shadow-brand-primary/20 transition-all cursor-pointer"
                >
                  {t("submitButton")}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
