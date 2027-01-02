import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { TonightOutlook } from "@/components/tonight-outlook";
import { useCityPath } from "@/hooks/use-city-path";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getTonightDate } from "@/lib/astronomy/moon.server";
import { getNextApproaches } from "@/lib/astronomy/next-approaches.server";
import { getUpcomingPlanetEvents } from "@/lib/astronomy/planet-events.server";
import { getPlanetParades } from "@/lib/astronomy/planet-parades.server";
import { getNextSeasons, getPlanetSeasons } from "@/lib/astronomy/planet-seasons.server";
import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getRetrogrades } from "@/lib/astronomy/retrogrades.server";
import {
  getPlanetsTonight,
  getPlanetsWithoutState,
  getTonightOutlook,
} from "@/lib/astronomy/tonight-outlook.server";
import { getAfternoon } from "@/lib/astronomy/tonight.server";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { type City, resolveCity } from "@/lib/cities";
import { formatDate, formatFullDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import "@/locales/texts/cities";
import "@/locales/texts/planets";
import "@/locales/texts/sky";
import "@/locales/texts/tonight";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { MoonApproaches } from "./components/moon-approaches";
import { NightTimeline } from "./components/night-timeline";
import { PlanetEvents } from "./components/planet-events";
import { PlanetFaq } from "./components/planet-faq";
import { PlanetList } from "./components/planet-list";
import { PlanetParades } from "./components/planet-parades";
import { PlanetSeasons } from "./components/planet-seasons";
import { PlanetSources } from "./components/planet-sources";
import { PlanetsAnswer } from "./components/planets-answer";
import { Retrogrades } from "./components/retrogrades";
import { PlanetLineup } from "./lineup/planet-lineup";
import { getPlanetLooks } from "./lineup/planet-looks.server";

// 水星一年逆行三、四次，列出約一年
const MERCURY_RETROGRADES = 4;
const PARADE_COUNT = 4;
const LINK_CLASS =
  "inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

/** 由那天日落起一年，行星從望遠鏡看過去的樣子 */
const getLineup = (start: Date, city: City) => ({ start, looks: getPlanetLooks(start, city) });

export async function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  const tonight = getTonightDate(now, city);
  const param = url.searchParams.get("date");
  const date = param !== null && isSelectableDate(param) ? param : tonight;
  if (date !== tonight) {
    const night = getPlanetNight(getAfternoon(date, city), city);
    return {
      city,
      now,
      tonight,
      date,
      night,
      // 雲量只有未來幾天的預報，其他日期不寫
      outlook: null,
      planets: getPlanetsWithoutState(night.planets),
      approaches: getNextApproaches(now, city),
      events: getUpcomingPlanetEvents(now, city),
      retrogrades: getRetrogrades(now, MERCURY_RETROGRADES),
      parades: getPlanetParades(now, city, PARADE_COUNT),
      seasons: getPlanetSeasons(tonight, city),
      nextSeasons: getNextSeasons(night, date, city),
      lineup: getLineup(night.sunset ?? getAfternoon(date, city), city),
    };
  }

  // 先送出請求，等待期間完成天文計算
  const pendingForecast = getForecast(city, now, QUICK_WAIT_MS);

  const night = getPlanetNight(now, city);
  const events = getUpcomingPlanetEvents(now, city);

  const forecast = await pendingForecast;
  const outlook = getTonightOutlook(now, city, forecast, night);
  return {
    city,
    now,
    tonight,
    date,
    night,
    outlook,
    planets: getPlanetsTonight(now, city, night.planets, outlook, forecast),
    approaches: getNextApproaches(now, city),
    events,
    retrogrades: getRetrogrades(now, MERCURY_RETROGRADES),
    parades: getPlanetParades(now, city, PARADE_COUNT),
    seasons: getPlanetSeasons(tonight, city),
    nextSeasons: getNextSeasons(night, date, city),
    lineup: getLineup(night.sunset ?? now, city),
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
  const { locale } = useLocale();
  const {
    city,
    now,
    tonight,
    date,
    night,
    outlook,
    planets,
    approaches,
    events,
    retrogrades,
    parades,
    seasons,
    nextSeasons,
    lineup,
  } = loaderData;
  const getCityPath = useCityPath();
  const [selected, setDate] = useDateParam(date, tonight);

  function formatTitleDate(): string {
    const isThisYear = date.slice(0, 4) === tonight.slice(0, 4);
    return (isThisYear ? formatDate : formatFullDate)(new Date(date), locale, "UTC");
  }

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance break-keep wrap-anywhere sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey={outlook ? "title.tonight" : "title.other"}
              values={{ city: t(`cities:${city.id}`), date: formatTitleDate() }}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
          <DateField
            date={selected}
            first={FIRST_DATE}
            last={LAST_DATE}
            current={tonight}
            labels={{
              group: t("controls.label"),
              date: t("controls.date"),
              previous: t("controls.previous"),
              next: t("controls.next"),
              current: t("controls.current"),
              submit: t("controls.submit"),
            }}
            onChange={setDate}
          />
        </div>
        <div>
          <div className="space-y-3">
            {outlook && <TonightOutlook outlook={outlook} planets={planets} city={city} />}
            {/* 夜裡的預告已經逐一說了現在與接下來的行星，不再重複 */}
            {outlook?.stage !== "during" && (
              <PlanetsAnswer night={night} now={now} isHeadline={!outlook} city={city} />
            )}
          </div>
          <div className="mt-3 flex flex-col items-start">
            <Link to={getCityPath(outlook ? "/sky" : `/sky?date=${date}`)} className={LINK_CLASS}>
              {t("sky")}
            </Link>
            <Link to={getCityPath("/solar-system")} className={LINK_CLASS}>
              {t("map")}
            </Link>
            <Link to={getCityPath("/exoplanets")} className={LINK_CLASS}>
              {t("exoplanets")}
            </Link>
          </div>
        </div>
      </div>
      <PlanetLineup key={`${date} ${city.id}`} {...lineup} timeZone={city.timeZone} />
      <NightTimeline night={night} now={now} city={city} />
      <PlanetList
        planets={planets}
        nextSeasons={nextSeasons}
        isTonight={outlook !== null}
        nightDate={date}
        city={city}
      />
      {seasons && <PlanetSeasons seasons={seasons} city={city} />}
      <MoonApproaches approaches={approaches} city={city} />
      <PlanetEvents events={events} city={city} />
      <PlanetParades parades={parades} now={now} city={city} />
      <Retrogrades retrogrades={retrogrades} now={now} city={city} />
      <PlanetFaq />
      <PlanetSources />
    </div>
  );
}
