import { Trans, useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { ConstellationSources } from "@/components/constellation-sources";
import { TonightOutlook } from "@/components/tonight-outlook";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/constellations";
import "@/locales/texts/star-guide";
import "@/locales/texts/sky";
import "@/locales/texts/tonight";

import type { Route } from "./+types/route";
import { ConstellationBrowser } from "./components/constellation-browser";
import { ListAnswer } from "./components/list-answer";
import { StarPatterns } from "./components/star-patterns";
import { TonightObjects } from "./components/tonight-objects";
import { getConstellationList } from "./constellation-list.server";
import { getStarGuide } from "./star-guide.server";

export async function loader({ url, params }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const now = new Date();

  const forecast = await getForecast(city, now, QUICK_WAIT_MS);
  const outlook = getTonightOutlook(now, city, forecast);
  return {
    city,
    outlook,
    list: getConstellationList(now, city, locale, outlook),
    guide: getStarGuide(now, city, locale),
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, constellations } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/constellations";

  return buildMeta({
    origin,
    path,
    locale,
    title: constellations.meta.title,
    description: constellations.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: constellations.name, path },
    ]),
  });
}

export default function Constellations({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["constellations", "cities"]);
  const { city, outlook, list, guide } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance min-[22.4rem]:break-keep sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey="title"
              values={{ city: t(`cities:${city.id}`) }}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
        </div>
        <div className="space-y-4">
          <TonightOutlook outlook={outlook} city={city} />
          <ListAnswer list={list} city={city} />
        </div>
      </div>
      <StarPatterns patterns={guide.patterns} city={city} />
      <ConstellationBrowser list={list} city={city} />
      <TonightObjects objects={guide.objects} city={city} />
      <ConstellationSources />
    </div>
  );
}
