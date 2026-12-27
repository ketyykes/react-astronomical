import { useTranslation } from "react-i18next";

import { DEFAULT_LOCALE, localizePath, parseLocalePrefix, SUPPORTED_LOCALES } from "@/i18n/config";
import { buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const otherLocale = SUPPORTED_LOCALES.find((item) => item !== locale) ?? DEFAULT_LOCALE;
  const { title, description } = resources[locale].home.meta;
  const origin = getOrigin(matches);
  const path = "/";

  return buildMeta({
    origin,
    path,
    locale,
    title,
    description,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: resources[locale].common.site.name,
      alternateName: resources[otherLocale].common.site.name,
      url: `${origin}${localizePath(path, locale)}`,
      inLanguage: locale,
      description,
    },
  });
}

export default function Home() {
  const { t } = useTranslation("home");

  return (
    <div>
      <h1>{t("greeting")}</h1>
    </div>
  );
}
