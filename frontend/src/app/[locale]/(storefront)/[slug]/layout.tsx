import type { Metadata } from "next";
import React from "react";
import { hasLocale } from "next-intl";
import { DynamicPwaManifest } from "@/features/tenant";
import { routing, type AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;

  return {
    manifest: `/manifest.json?slug=${encodeURIComponent(slug)}&locale=${locale}`,
    alternates: {
      languages: {
        es: `/${slug}`,
        en: `/en/${slug}`,
        "x-default": `/${slug}`,
      },
    },
  };
}

export default function TenantStorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <React.Suspense fallback={null}>
        <DynamicPwaManifest />
      </React.Suspense>
      {children}
    </>
  );
}
