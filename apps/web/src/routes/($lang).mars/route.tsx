import { useTranslation } from "react-i18next";

import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import {
  getLaunchWindows,
  getMarsStatus,
  getNextOppositions,
  getOrbitPath,
  getOrbitSamples,
} from "@/lib/astronomy/mars.server";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/mars";
import "@/locales/texts/mars-landings";

import type { Route } from "./+types/route";
import { DistanceScale } from "./components/distance-scale";
import { LaunchWindows } from "./components/launch-windows";
import { MarsAnswer } from "./components/mars-answer";
import { MarsCalculator } from "./components/mars-calculator";
import { MarsClock } from "./components/mars-clock";
import { MarsFaq } from "./components/mars-faq";
import { MarsNow } from "./components/mars-now";
import { MarsSources } from "./components/mars-sources";
import { OppositionTable } from "./components/opposition-table";
import { OrbitExplorer } from "./components/orbit-explorer";
import { getMarsViewing } from "./mars-viewing.server";

const DAY = 86_400_000;
// 五次才會包含 2035 年特別近的那次
const OPPOSITION_COUNT = 5;
const WINDOW_COUNT = 4;
// 窗口是理想估計，剛過的這段期間仍要提到，否則會讓人以為這次還沒到
const RECENT_WINDOW_DAYS = 90;
const ORBIT_YEARS = 3;
const ORBIT_STEP_DAYS = 5;

export function loader() {
  const now = new Date();
  const status = getMarsStatus(now);
  const oppositions = getNextOppositions(now, OPPOSITION_COUNT);
  const windows = getLaunchWindows(
    new Date(now.getTime() - RECENT_WINDOW_DAYS * DAY),
    WINDOW_COUNT + 1,
  );
  const upcomingWindows = windows.filter(({ date }) => date > now);

  return {
    status,
    viewing: getMarsViewing(now, status, oppositions[0]),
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
  const { t } = useTranslation("mars");
  const { status, viewing, oppositions, recentWindow, launchWindows, orbit } = loaderData;
  const [nextOpposition] = oppositions;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-10 lg:pt-8">
        <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          <MarsAnswer status={status} nextOpposition={nextOpposition} />
        </div>
        <DistanceScale status={status} nextOpposition={nextOpposition} />
      </div>
      <MarsNow status={status} viewing={viewing} nextOpposition={nextOpposition} />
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
      <MarsSources />
    </div>
  );
}
