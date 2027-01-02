import { Trans, useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { ExperimentLinks } from "@/components/experiment-links";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/gravity";

import type { Route } from "./+types/route";
import { GravityFaq } from "./components/gravity-faq";
import { GravityMethod } from "./components/gravity-method";
import { JumpContest } from "./components/jump-contest";
import { JumpThere } from "./components/jump-there";
import { WeightCalculator } from "./components/weight-calculator";

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, gravity } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/gravity";

  return buildMeta({
    origin,
    path,
    locale,
    title: gravity.meta.title,
    description: gravity.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.categories.lab, path: "/lab" },
      { name: gravity.name, path },
    ]),
  });
}

export default function Gravity() {
  const { t } = useTranslation(["gravity", "common"]);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-3 lg:pt-8">
        <Breadcrumbs
          parent={{ path: "/lab", name: t("common:nav.categories.lab") }}
          current={t("name")}
        />
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            <Trans t={t} i18nKey="title" components={{ part: <span className="inline-block" /> }} />
          </h1>
          <div className="max-w-prose space-y-4 lg:pt-2">
            <p className="text-xl leading-relaxed text-pretty">{t("answer")}</p>
            <p className="leading-relaxed text-pretty text-muted-foreground">{t("intro")}</p>
          </div>
        </div>
      </div>
      <JumpThere />
      <JumpContest />
      <WeightCalculator />
      <GravityFaq />
      <GravityMethod />
      <ExperimentLinks current="gravity" />
    </div>
  );
}
