import React from "react";
import { NextIntlClientProvider } from "next-intl";
import { DEFAULT_LOCALE, type AppLocale } from "@/i18n/routing";
import { getLocaleMessages } from "@/i18n/messages";

export function withIntlProvider(
  ui: React.ReactElement,
  locale: AppLocale = DEFAULT_LOCALE
): React.ReactElement {
  return (
    <NextIntlClientProvider locale={locale} messages={getLocaleMessages(locale)}>
      {ui}
    </NextIntlClientProvider>
  );
}
