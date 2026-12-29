import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { TonightOutlook } from "@/components/tonight-outlook";
import { useCityPath } from "@/hooks/use-city-path";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getUpcomingPlanetEvents } from "@/lib/astronomy/planet-events.server";
import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getPlanetsTonight, getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/planets";
import "@/locales/texts/sky";
import "@/locales/texts/tonight";

import type { Route } from "./+types/route";
import { NightTimeline } from "./components/night-timeline";
import { PlanetEvents } from "./components/planet-events";
import { PlanetFaq } from "./components/planet-faq";
import { PlanetList } from "./components/planet-list";
import { PlanetSources } from "./components/planet-sources";
import { PlanetsAnswer } from "./components/planets-answer";

const LINK_CLASS =
  "inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

export async function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  // 先送出請求，等待期間完成天文計算
  const pendingForecast = getForecast(city, now, QUICK_WAIT_MS);

  const night = getPlanetNight(now, city);
  const events = getUpcomingPlanetEvents(now, city);

  const forecast = await pendingForecast;
  const outlook = getTonightOutlook(now, city, forecast, night);
  return {
    city,
    now,
    night,
    outlook,
    planets: getPlanetsTonight(now, city, night.planets, outlook, forecast),
    events,
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, planets } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/planets";

  return buildMeta({
    origin,
    path,
    locale,
    title: planets.meta.title,
    description: planets.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: planets.name, path },
    ]),
  });
}

export default function Planets({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["planets", "cities"]);
  const { city, now, night, outlook, planets, events } = loaderData;
  const getCityPath = useCityPath();

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance break-keep sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey="title"
              values={{ city: t(`cities:${city.id}`) }}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
        </div>
        <div>
          <div className="space-y-3">
            <TonightOutlook outlook={outlook} planets={planets} city={city} />
            <PlanetsAnswer night={night} now={now} city={city} />
          </div>
          <div className="mt-3 flex flex-col items-start">
            <Link to={getCityPath("/solar-system")} className={LINK_CLASS}>
              {t("map")}
            </Link>
            <Link to={getCityPath("/exoplanets")} className={LINK_CLASS}>
              {t("exoplanets")}
            </Link>
          </div>
        </div>
      </div>
      <NightTimeline night={night} now={now} city={city} />
      <PlanetList planets={planets} city={city} />
      <PlanetEvents events={events} city={city} />
      <PlanetFaq />
      <PlanetSources />
    </div>
  );
}
