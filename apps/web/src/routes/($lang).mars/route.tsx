import { useTranslation } from "react-i18next";

import { AdjacentLinks } from "@/components/adjacent-links";
import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import {
  getLaunchWindows,
  getMarsStatus,
  getNextOppositions,
  getOrbitPath,
  getOrbitSamples,
} from "@/lib/astronomy/mars.server";
import { resolveCity } from "@/lib/cities";
import { getPlanetPath } from "@/lib/planet-path";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/mars";
import "@/locales/texts/mars-landings";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { DistanceScale } from "./components/distance-scale";
import { LaunchWindows } from "./components/launch-windows";
import { MarsAnswer } from "./components/mars-answer";
import { MarsCalculator } from "./components/mars-calculator";
import { MarsClock } from "./components/mars-clock";
import { MarsFaq } from "./components/mars-faq";
import { MarsNow } from "./components/mars-now";
import { MarsPhoto } from "./components/mars-photo";
import { MarsSources } from "./components/mars-sources";
import { OppositionTable } from "./components/opposition-table";
import { OrbitExplorer } from "./components/orbit-explorer";
import { getMarsNights, getMarsViewing } from "./mars-viewing.server";

const DAY = 86_400_000;
// 五次才會包含 2035 年特別近的那次
const OPPOSITION_COUNT = 5;
const WINDOW_COUNT = 4;
// 窗口是理想估計，剛過的這段期間仍要提到，否則會讓人以為這次還沒到
const RECENT_WINDOW_DAYS = 90;
const ORBIT_YEARS = 3;
const ORBIT_STEP_DAYS = 5;

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  const status = getMarsStatus(now);
  const oppositions = getNextOppositions(now, OPPOSITION_COUNT);
  const nights = getMarsNights(now, oppositions[0].time, city);
  const windows = getLaunchWindows(
    new Date(now.getTime() - RECENT_WINDOW_DAYS * DAY),
    WINDOW_COUNT + 1,
  );
  const upcomingWindows = windows.filter(({ date }) => date > now);

  return {
    city,
    status,
    now,
    viewing: getMarsViewing(now, status, oppositions[0], nights.tonight.planet.isVisible),
    nights,
    oppositions,
    recentWindow: windows.find(({ date }) => date <= now),
    launchWindows: upcomingWindows.slice(0, WINDOW_COUNT),
    orbit: {
      now,
      samples: getOrbitSamples(now, ORBIT_YEARS, ORBIT_STEP_DAYS),
      earthPath: getOrbitPath("earth", now),
      marsPath: getOrbitPath("mars", now),
    },
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, mars } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/mars";

  return buildMeta({
    origin,
    path,
    locale,
    title: mars.meta.title,
    description: mars.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: mars.name, path },
    ]),
  });
}

export default function Mars({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["mars", "sky", "common"]);
  const { city, status, viewing, nights, oppositions, recentWindow, launchWindows, orbit } =
    loaderData;
  const [nextOpposition] = oppositions;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-10 lg:pt-8">
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr]">
          <div className="space-y-6">
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
            <CityPicker cityId={city.id} />
          </div>
          <MarsAnswer status={status} nextOpposition={nextOpposition} />
          <MarsPhoto />
        </div>
        <DistanceScale status={status} nextOpposition={nextOpposition} />
      </div>
      <MarsNow
        status={status}
        viewing={viewing}
        nights={nights}
        nextOpposition={nextOpposition}
        now={loaderData.now}
        city={city}
      />
      <OrbitExplorer
        orbit={orbit}
        currentDistanceKm={status.distanceKm}
        oppositions={oppositions}
        nextWindow={launchWindows[0]}
      />
      <OppositionTable oppositions={oppositions} />
      <LaunchWindows windows={launchWindows} recentWindow={recentWindow} />
      <MarsCalculator />
      <MarsClock now={orbit.now} />
      <MarsFaq />
      <AdjacentLinks
        label={t("common:adjacentPlanets.label")}
        previous={{
          path: getPlanetPath("venus"),
          label: t("common:adjacentPlanets.previous"),
          name: t("sky:planets.venus"),
        }}
        next={{
          path: getPlanetPath("jupiter"),
          label: t("common:adjacentPlanets.next"),
          name: t("sky:planets.jupiter"),
        }}
      />
      <MarsSources />
    </div>
  );
}
