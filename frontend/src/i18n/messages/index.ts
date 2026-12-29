import type { AppLocale } from "../routing";

import esCommon from "./es/common.json";
import esNavigation from "./es/navigation.json";
import esMetadata from "./es/metadata.json";
import esErrors from "./es/errors.json";
import esStorefront from "./es/storefront.json";
import esPlatform from "./es/platform.json";
import esCatalog from "./es/catalog.json";
import esCart from "./es/cart.json";
import esCheckout from "./es/checkout.json";
import esTracking from "./es/tracking.json";
import esAuth from "./es/auth.json";
import esAccount from "./es/account.json";
import esKitchen from "./es/kitchen.json";
import esDriver from "./es/driver.json";
import esAdmin from "./es/admin.json";
import esDinein from "./es/dinein.json";

import enCommon from "./en/common.json";
import enNavigation from "./en/navigation.json";
import enMetadata from "./en/metadata.json";
import enErrors from "./en/errors.json";
import enStorefront from "./en/storefront.json";
import enPlatform from "./en/platform.json";
import enCatalog from "./en/catalog.json";
import enCart from "./en/cart.json";
import enCheckout from "./en/checkout.json";
import enTracking from "./en/tracking.json";
import enAuth from "./en/auth.json";
import enAccount from "./en/account.json";
import enKitchen from "./en/kitchen.json";
import enDriver from "./en/driver.json";
import enAdmin from "./en/admin.json";
import enDinein from "./en/dinein.json";

export const esMessages = {
  common: esCommon,
  navigation: esNavigation,
  metadata: esMetadata,
  errors: esErrors,
  storefront: esStorefront,
  platform: esPlatform,
  catalog: esCatalog,
  cart: esCart,
  checkout: esCheckout,
  tracking: esTracking,
  auth: esAuth,
  account: esAccount,
  kitchen: esKitchen,
  driver: esDriver,
  admin: esAdmin,
  dinein: esDinein,
} as const;

export const enMessages: typeof esMessages = {
  common: enCommon,
  navigation: enNavigation,
  metadata: enMetadata,
  errors: enErrors,
  storefront: enStorefront,
  platform: enPlatform,
  catalog: enCatalog,
  cart: enCart,
  checkout: enCheckout,
  tracking: enTracking,
  auth: enAuth,
  account: enAccount,
  kitchen: enKitchen,
  driver: enDriver,
  admin: enAdmin,
  dinein: enDinein,
};

export type AppMessages = typeof esMessages;

export const MESSAGES_BY_LOCALE: Record<AppLocale, AppMessages> = {
  es: esMessages,
  en: enMessages,
};

export function getLocaleMessages(locale: AppLocale): AppMessages {
  return MESSAGES_BY_LOCALE[locale] ?? esMessages;
}
