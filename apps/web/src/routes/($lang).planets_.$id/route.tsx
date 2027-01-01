import { Trans, useTranslation } from "react-i18next";
import { data, redirect } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, localizePath, parseLocalePrefix } from "@/i18n/config";
import { getTonightDate } from "@/lib/astronomy/moon.server";
import type { PlanetId } from "@/lib/astronomy/planets.server";
import { getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { formatDate, formatFullDate } from "@/lib/format-time";
import { getPlanetPath } from "@/lib/planet-path";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/planet-pages";
import "@/locales/texts/planets";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { HighlightTable } from "./components/highlight-table";
import { PlanetAnswer } from "./components/planet-answer";
import { PlanetFacts } from "./components/planet-facts";
import { PlanetFigure } from "./components/planet-figure";
import { PlanetQuestions } from "./components/planet-questions";
import { PlanetSources } from "./components/planet-sources";
import { PlanetTools } from "./components/planet-tools";
import { getPlanetDetails, isTelescopePlanet } from "./planet-details.server";

export async function loader({ url, params }: Route.LoaderArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { id } = params;
  if (id === "mars") {
    throw redirect(`${localizePath("/mars", locale)}${url.search}`);
  }
  if (!isTelescopePlanet(id)) throw data(null, { status: 404 });

  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  const tonight = getTonightDate(now, city);
  const param = url.searchParams.get("date");
  const date = param !== null && isSelectableDate(param) ? param : tonight;
  // 雲量只有未來幾天的預報，其他日期不寫
  const isTonight = date === tonight;
  const forecast = isTonight ? await getForecast(city, now, QUICK_WAIT_MS) : null;
  const outlook = isTonight ? getTonightOutlook(now, city, forecast) : null;

  return {
    city,
    now,
    tonight,
    date,
    outlook,
    details: getPlanetDetails(id, { now, night: date, outlook, forecast }, city, locale),
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, planets, "planet-pages": pages } = resources[locale];
  const origin = getOrigin(matches);
  const { id } = loaderData.details;
  const path = `/planets/${id}`;

  return buildMeta({
    origin,
    path,
    locale,
    ...pages.meta[id],
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: planets.name, path: "/planets" },
      { name: planets.names[id], path },
    ]),
  });
}

export default function PlanetDetail({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["planet-pages", "planets", "cities", "common"]);
  const { locale } = useLocale();
  const { city, now, tonight, date, outlook, details } = loaderData;
  const { id, inner, outer } = details;
  const [selected, setDate] = useDateParam(date, tonight);
  const name = t(`planets:names.${id}`);

  const isThisYear = date.slice(0, 4) === tonight.slice(0, 4);
  const titleDate = (isThisYear ? formatDate : formatFullDate)(new Date(date), locale, "UTC");
  const getAdjacent = (planet: PlanetId | null, label: string) =>
    planet && { path: getPlanetPath(planet), label, name: t(`planets:names.${planet}`) };

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs parent={{ path: "/planets", name: t("planets:name") }} current={name} />
            <h1 className="text-4xl leading-tight font-bold text-balance break-keep wrap-anywhere sm:text-5xl sm:leading-tight">
              <Trans
                t={t}
                i18nKey={outlook ? "title.tonight" : "title.other"}
                values={{ city: t(`cities:${city.id}`), planet: name, date: titleDate }}
                components={{ wbr: <wbr /> }}
              />
            </h1>
          </div>
          <PlanetAnswer details={details} outlook={outlook} night={date} now={now} city={city} />
          <CityPicker cityId={city.id} />
          <DateField
            date={selected}
            first={FIRST_DATE}
            last={LAST_DATE}
            current={tonight}
            labels={{
              group: t("planets:controls.label"),
              date: t("planets:controls.date"),
              previous: t("planets:controls.previous"),
              next: t("planets:controls.next"),
              current: t("planets:controls.current"),
              submit: t("planets:controls.submit"),
            }}
            onChange={setDate}
          />
        </div>
        {details.figure && <PlanetFigure key={id} id={id} figure={details.figure} city={city} />}
      </div>
      <PlanetTools id={id} />
      {details.highlights.length > 0 && (
        <HighlightTable id={id} highlights={details.highlights} city={city} />
      )}
      <PlanetFacts id={id} facts={details.facts} isTonight={outlook !== null} />
      <PlanetQuestions id={id} />
      <AdjacentLinks
        label={t("common:adjacentPlanets.label")}
        previous={getAdjacent(inner, t("common:adjacentPlanets.previous"))}
        next={getAdjacent(outer, t("common:adjacentPlanets.next"))}
      />
      <PlanetSources id={id} isTonight={outlook !== null} />
    </div>
  );
}
