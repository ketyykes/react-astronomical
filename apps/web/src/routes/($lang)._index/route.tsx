import { useTranslation } from "react-i18next";

import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import resources from "@/locales";

import type { Route } from "./+types/route";

export function meta({ params }: Route.MetaArgs) {
  const { meta } = resources[parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE].home;

  return [{ title: meta.title }, { name: "description", content: meta.description }];
}

export default function Home() {
  const { t } = useTranslation("home");

  return (
    <main className="p-4">
      <h1>{t("greeting")}</h1>
    </main>
  );
}
