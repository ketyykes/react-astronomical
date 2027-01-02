import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { ExperimentLinks } from "@/components/experiment-links";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/time-dilation";

import type { Route } from "./+types/route";
import { AcceleratedTrips } from "./components/accelerated-trips";
import { DilationCalculator } from "./components/dilation-calculator";
import { DilationFaq } from "./components/dilation-faq";
import { DilationMethod } from "./components/dilation-method";
import { SatelliteClocks } from "./components/satellite-clocks";
import { WindowView } from "./components/window-view";
import { getDilationResult } from "./dilation-format";
import { useDilationParams } from "./use-dilation-params";

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, "time-dilation": page } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/time-dilation";

  return buildMeta({
    origin,
    path,
    locale,
    title: page.meta.title,
    description: page.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.categories.lab, path: "/lab" },
      { name: page.name, path },
    ]),
  });
}

export default function TimeDilation() {
  const { t } = useTranslation(["time-dilation", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const state = useDilationParams();
  const { answer } = getDilationResult(t, state.params, locale);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-3 lg:pt-8">
        <Breadcrumbs
          parent={{ path: "/lab", name: t("common:nav.categories.lab") }}
          current={t("name")}
        />
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          <div className="max-w-prose space-y-4 lg:pt-2">
            {/* 依各語系與寬度最長的句子預留行數，拖曳滑桿時下方才不會跳動 */}
            <p className="min-h-[3lh] text-xl leading-relaxed text-pretty sm:min-h-[2lh] [&:lang(en)]:min-h-[5lh] max-[22.4rem]:[&:lang(en)]:min-h-[6lh] sm:[&:lang(en)]:min-h-[3lh]">
              {answer}
            </p>
            <p className="leading-relaxed text-pretty text-muted-foreground">
              <Trans
                t={t}
                i18nKey="intro"
                components={{
                  hole: (
                    <Link
                      to={getCityPath("/black-hole")}
                      className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    />
                  ),
                }}
              />
            </p>
          </div>
        </div>
      </div>
      <DilationCalculator state={state} />
      <WindowView trip={state.params.trip} beta={state.params.beta} />
      <AcceleratedTrips />
      <SatelliteClocks />
      <DilationFaq />
      <DilationMethod />
      <ExperimentLinks current="time-dilation" />
    </div>
  );
}
