import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { FutureMissions } from "@/components/future-missions";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import { getCountdownTarget } from "@/lib/launch-time";
import { getLaunchSchedule } from "@/lib/launches.server";
import { getFutureMissions } from "@/lib/missions/future-missions";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import "@/locales/texts/cities";
import "@/locales/texts/future-missions";
import "@/locales/texts/launches";

import { LaunchAnswer, MissingLaunches } from "./components/launch-answer";
import { LaunchCountdown } from "./components/launch-countdown";
import { LaunchFaq } from "./components/launch-faq";
import { LaunchList } from "./components/launch-list";
import { LaunchSource } from "./components/launch-source";
import { NextLaunchFacts } from "./components/next-launch-facts";
import { RecentLaunches } from "./components/recent-launches";
import { TaiwanSatellites } from "./components/taiwan-satellites";
import { getTaiwanSatellite } from "./taiwan-satellite";
import { useLaunchSchedule } from "./use-launch-schedule";

export async function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  return {
    city,
    now,
    schedule: await getLaunchSchedule(now),
    future: getFutureMissions("launches", now),
  };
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
  const { city } = loaderData;
  const { schedule, now, isLoading, isPending } = useLaunchSchedule(
    loaderData.schedule,
    loaderData.now,
  );
  const later = schedule?.upcoming.filter((launch) => launch !== schedule.next) ?? [];
  const countdownTarget = getCountdownTarget(schedule?.next ?? null);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div
        className={cn(
          "grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8",
          // 先讓下方的區塊留在畫面之外，補上資料時才不會跳動
          isPending && "min-h-svh content-start noscript:min-h-0",
        )}
      >
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          {schedule && <CityPicker cityId={city.id} label={t("cityLabel")} />}
        </div>
        <div>
          {schedule ? <LaunchAnswer next={schedule.next} city={city} /> : <MissingLaunches />}
          {/* 內容改變時才會報讀，所以沒有文字時也要保留 */}
          {loaderData.schedule === null && (
            <p role="status" className="mt-4 text-muted-foreground empty:mt-0">
              {isLoading && t("answer.loading")}
            </p>
          )}
        </div>
      </div>
      {countdownTarget && <LaunchCountdown target={countdownTarget} now={now} />}
      {schedule?.next && <NextLaunchFacts launch={schedule.next} />}
      {schedule && schedule.recent.length > 0 && (
        <RecentLaunches launches={schedule.recent} city={city} />
      )}
      {later.length > 0 && <LaunchList launches={later} city={city} />}
      <TaiwanSatellites satellite={getTaiwanSatellite(schedule, now)} city={city} />
      <FutureMissions topic="launches" ids={loaderData.future} />
      <LaunchFaq />
      {schedule && <LaunchSource updatedAt={schedule.updatedAt} city={city} />}
    </div>
  );
}
