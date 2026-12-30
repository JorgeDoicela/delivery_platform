import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import {
  Barlow_Condensed,
  Bricolage_Grotesque,
  DM_Sans,
  Fraunces,
  Inter,
  Oswald,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { getLocaleMessages } from "@/i18n/messages";
import { Providers } from "../providers";
import "../globals.css";

const barlowCondensed = Barlow_Condensed({
  weight: ["600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const fraunces = Fraunces({
  weight: ["600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const oswald = Oswald({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-oswald",
  display: "swap",
});

const dmSans = DM_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  weight: ["600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-bricolage-grotesque",
  display: "swap",
});

const fontVariablesClass = [
  barlowCondensed.variable,
  inter.variable,
  plusJakartaSans.variable,
  fraunces.variable,
  oswald.variable,
  dmSans.variable,
  bricolageGrotesque.variable,
].join(" ");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale: AppLocale = hasLocale(routing.locales, rawLocale)
    ? rawLocale
    : routing.defaultLocale;
  const messages = getLocaleMessages(locale);

  return {
    title: messages.metadata.title,
    description: messages.metadata.description,
    manifest: "/manifest.json",
    alternates: {
      languages: {
        es: "/",
        en: "/en",
        "x-default": "/",
      },
    },
    icons: {
      icon: [
        {
          url: "/images/platform/logo.png",
          type: "image/png",
        },
      ],
      apple: "/images/platform/logo.png",
      shortcut: "/images/platform/logo.png",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = getLocaleMessages(locale);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${fontVariablesClass} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-surface-canvas text-text-strong font-sans transition-colors duration-200">
        <Script id="delivery-theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('delivery_theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}catch(e){}})()`}
        </Script>
        <Script id="mesafy-pwa-prompt-init" strategy="beforeInteractive">
          {`(function(){try{window.__deferredPwaPrompt=null;window.__pwaInstalled=false;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredPwaPrompt=e;window.dispatchEvent(new Event('mesafy:pwa-prompt-ready'));});window.addEventListener('appinstalled',function(){window.__pwaInstalled=true;window.__deferredPwaPrompt=null;window.dispatchEvent(new Event('mesafy:pwa-installed'));});}catch(e){}})()`}
        </Script>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers locale={locale}>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
