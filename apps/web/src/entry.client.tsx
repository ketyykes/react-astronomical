import i18next from "i18next";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { HydratedRouter } from "react-router/dom";

import { DEFAULT_LOCALE } from "@/i18n/config";
import resources from "@/locales";
import "@/locales/texts/common";

async function main() {
  await i18next.use(initReactI18next).init({
    resources,
    // 與伺服器端渲染的語系一致，避免 hydration 不符
    lng: document.documentElement.lang,
    fallbackLng: DEFAULT_LOCALE,
    defaultNS: "common",
    interpolation: { escapeValue: false },
  });

  startTransition(() => {
    hydrateRoot(
      document,
      <I18nextProvider i18n={i18next}>
        <StrictMode>
          <HydratedRouter />
        </StrictMode>
      </I18nextProvider>,
    );
  });
}

main().catch(console.error);
