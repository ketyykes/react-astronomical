import { initReactI18next } from "react-i18next";
import { createI18nextMiddleware } from "remix-i18next";

import resources from "@/locales/all.server";

import { DEFAULT_LOCALE, getLocaleFromPathname, SUPPORTED_LOCALES } from "./config";

export const [i18nextMiddleware, , getI18nInstance] = createI18nextMiddleware({
  detection: {
    supportedLanguages: [...SUPPORTED_LOCALES],
    fallbackLanguage: DEFAULT_LOCALE,
    // 語系只由網址決定，不看 cookie 或瀏覽器設定
    order: ["custom"],
    findLocale: async ({ request }) => getLocaleFromPathname(new URL(request.url).pathname),
  },
  i18next: {
    resources,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: "common",
    interpolation: { escapeValue: false },
  },
  plugins: [initReactI18next],
});
