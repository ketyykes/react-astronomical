import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { NightModeButton } from "@/components/night-mode-button";
import { TonightOutlook } from "@/components/tonight-outlook";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, localizePath, parseLocalePrefix, SUPPORTED_LOCALES } from "@/i18n/config";
import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getSkyChart } from "@/lib/astronomy/sky-chart.server";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import { getPlanetsTonight, getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { getTonightMoon } from "@/lib/astronomy/tonight.server";
import { getUpcomingItems } from "@/lib/astronomy/upcoming-items.server";
import { getCalendarYear } from "@/lib/astronomy/year-events";
import { resolveCity } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";
import { getTodaysHistory } from "@/lib/history/history.server";
import { getNakedEyePlanets } from "@/lib/naked-eye-planets";
import { buildMeta, getOrigin } from "@/lib/seo";
import { WARM_UP_ORIGIN } from "@/lib/warm-up-origin";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/eclipses";
import "@/locales/texts/events";
import "@/locales/texts/home";
import "@/locales/texts/lab";
import "@/locales/texts/meteors";
import "@/locales/texts/sky";
import "@/locales/texts/tonight";

import type { Route } from "./+types/route";
import { ExperimentLinks } from "./components/experiment-links";
import { HistoryLine } from "./components/history-line";
import { PlanetTable } from "./components/planet-table";
import { SpaceMaps } from "./components/space-maps";
import { TonightSummary } from "./components/tonight-summary";
import { TonightTimes } from "./components/tonight-times";
import { UpcomingEvents } from "./components/upcoming-events";
import { WellChart } from "./components/well-chart";

const EVENT_COUNT = 5;
const DAY_MS = 86_400_000;

export async function loader({ url, params }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const now = new Date();
  // 先送出請求，等待期間完成天文計算；啟動時的預先渲染不能連外
  const pendingForecast =
    url.origin === WARM_UP_ORIGIN ? null : getForecast(city, now, QUICK_WAIT_MS);

  const night = getPlanetNight(now, city);
  const history = getTodaysHistory(now, city);
  const isToday = history.events.length > 0;
  // 同一天有多則時，首頁只放最早的一則
  const [event] = isToday ? history.events : history.next.events;
  const chart = getSkyChart(now, city);
  const chartStart = chart.time.getTime();
  const events = getUpcomingItems(now, city, night.sunrise, EVENT_COUNT);

  const forecast = await pendingForecast;
  const outlook = getTonightOutlook(now, city, forecast, night);
  const planets = getPlanetsTonight(now, city, night.planets, outlook, forecast);

  return {
    city,
    tonight: {
      sunset: night.sunset,
      duskEnd: night.duskEnd,
      dawnStart: night.dawnStart,
      sunrise: night.sunrise,
      moon: getTonightMoon(now, city),
    },
    outlook,
    planets: getNakedEyePlanets(planets),
    chart,
    frame: createSkyFrame(chartStart, chartStart + DAY_MS, city),
    events,
    calendarYear: getCalendarYear(now, city),
    history: { isToday, id: event.id, date: event.date, title: event.text[locale].title },
  };
}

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

export default function Home({ loaderData, matches }: Route.ComponentProps) {
  const { t } = useTranslation(["home", "cities"]);
  const { city, tonight, outlook, planets, chart, frame, events, calendarYear, history } =
    loaderData;
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const chartMoment = {
    date: formatDate(chart.time, locale, city.timeZone),
    time: formatTime(chart.time, locale, city.timeZone),
  };
  const titleKey = chart.isLive ? "title.live" : "title.tonight";

  return (
    <div className="space-y-12 lg:space-y-16">
      {/* 手機先說結論，再看井口，最後是摘要；桌機的文字分成上下兩塊，都在星圖左邊 */}
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-y-6">
        <div className="space-y-6 lg:row-start-2">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t(titleKey, { city: t(`cities:${city.id}`) })}
          </h1>
          <CityPicker cityId={city.id} />
          <TonightOutlook outlook={outlook} planets={planets} city={city} />
          {chart.isLive && <NightModeButton />}
        </div>
        <div className="max-sm:-mx-3 lg:col-start-2 lg:row-span-4 lg:row-start-1">
          <WellChart
            chart={chart}
            frame={frame}
            cloud={chart.isLive ? outlook.cloud : null}
            moon={tonight.moon}
            city={city}
            label={t("chart.label", { city: t(`cities:${city.id}`), ...chartMoment })}
            caption={t("chart.moment", chartMoment)}
          />
        </div>
        <div className="space-y-6 lg:row-start-3">
          <TonightSummary tonight={tonight} city={city} />
          <p>
            <Trans
              t={t}
              i18nKey="more"
              components={{
                constellations: (
                  <Link
                    to={getCityPath("/constellations")}
                    className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                  />
                ),
                milkyWay: (
                  <Link
                    to={getCityPath("/milky-way")}
                    className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                  />
                ),
                birthday: (
                  <Link
                    to={getCityPath("/birthday")}
                    className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                  />
                ),
              }}
            />
          </p>
        </div>
      </div>
      <TonightTimes tonight={tonight} city={city} />
      <PlanetTable planets={planets} city={city} />
      <UpcomingEvents
        events={events}
        calendarYear={calendarYear}
        city={city}
        origin={getOrigin(matches)}
      />
      <HistoryLine event={history} />
      <ExperimentLinks />
      <SpaceMaps />
    </div>
  );
}
