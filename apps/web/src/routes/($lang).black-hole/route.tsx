import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { ExperimentLinks } from "@/components/experiment-links";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/black-hole";

import type { Route } from "./+types/route";
import { BlackHoleFaq } from "./components/black-hole-faq";
import { BlackHoleView } from "./components/black-hole-view";
import { FallSection } from "./components/fall-section";

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, "black-hole": blackHole } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/black-hole";

  return buildMeta({
    origin,
    path,
    locale,
    title: blackHole.meta.title,
    description: blackHole.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.categories.lab, path: "/lab" },
      { name: blackHole.name, path },
    ]),
  });
}

export default function BlackHole() {
  const { t } = useTranslation(["black-hole", "common"]);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-10 lg:pt-8">
        <div className="space-y-3">
          <Breadcrumbs
            parent={{ path: "/lab", name: t("common:nav.categories.lab") }}
            current={t("name")}
          />
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]">
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
            <div className="max-w-prose space-y-4 lg:pt-2">
              <p className="text-xl leading-relaxed text-pretty">{t("definition")}</p>
              <p className="leading-relaxed text-pretty text-muted-foreground">{t("intro")}</p>
            </div>
          </div>
        </div>
        <BlackHoleView />
      </div>
      <FallSection />
      <BlackHoleFaq />
      <ExperimentLinks current="black-hole" />
    </div>
  );
}
