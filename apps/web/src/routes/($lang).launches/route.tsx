import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import { getCountdownTarget, getNextLaunch, getUpcomingLaunches } from "@/lib/launch-time";
import { getLaunchData } from "@/lib/launches.server";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { LaunchAnswer, MissingLaunches } from "./components/launch-answer";
import { LaunchCountdown } from "./components/launch-countdown";
import { LaunchFaq } from "./components/launch-faq";
import { LaunchList } from "./components/launch-list";
import { LaunchSource } from "./components/launch-source";
import { NextLaunchFacts } from "./components/next-launch-facts";

async function getSchedule(now: Date) {
  const data = await getLaunchData(now);
  const upcoming = data ? getUpcomingLaunches(data.launches, now) : [];
  // 來源失效太久時，舊資料可能全部過期，視同沒有資料
  if (!data || upcoming.length === 0) {
    return null;
  }

  const next = getNextLaunch(upcoming, now);
  return {
    next,
    later: upcoming.filter((launch) => launch !== next),
    updatedAt: data.updatedAt,
  };
}

export async function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  return { city, now, schedule: await getSchedule(now) };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, launches } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/launches";

  return buildMeta({
    origin,
    path,
    locale,
    title: launches.meta.title,
    description: launches.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: launches.title, path },
    ]),
  });
}

export default function Launches({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("launches");
  const { city, now, schedule } = loaderData;
  const countdownTarget = getCountdownTarget(schedule?.next ?? null);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          {schedule && <CityPicker cityId={city.id} />}
        </div>
        <div className="space-y-8">
          {schedule ? <LaunchAnswer next={schedule.next} city={city} /> : <MissingLaunches />}
          {schedule?.next && <NextLaunchFacts launch={schedule.next} />}
        </div>
      </div>
      {countdownTarget && <LaunchCountdown target={countdownTarget} now={now} />}
      {schedule && schedule.later.length > 0 && (
        <LaunchList launches={schedule.later} city={city} />
      )}
      <LaunchFaq />
      {schedule && <LaunchSource updatedAt={schedule.updatedAt} city={city} />}
    </div>
  );
}
