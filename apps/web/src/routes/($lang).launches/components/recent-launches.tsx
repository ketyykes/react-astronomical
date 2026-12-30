import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { hasResult } from "@/lib/launch-time";
import { getLaunchPageUrl, type Launch, RECENT_DAYS } from "@/lib/launches";

import { formatLaunchTime, getSiteName } from "./format-launch";
import { LaunchStatus } from "./launch-status";
import { MissionName } from "./mission-name";

/** 最近幾天的發射與結果，由近到遠 */
export function RecentLaunches({ launches, city }: { launches: Launch[]; city: City }) {
  const { t } = useTranslation(["launches", "cities"]);
  const { locale } = useLocale();

  return (
    <ContentSection
      title={t("recent.title", { count: RECENT_DAYS })}
      note={t("recent.note", { city: t(`cities:${city.id}`) })}
    >
      <ul className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 border-t border-foreground sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-x-6">
        {launches.map((launch) => {
          const { date, time } = formatLaunchTime(t, launch, locale, city.timeZone);
          return (
            <li
              key={launch.id}
              className="col-span-full grid grid-cols-subgrid border-b py-3 *:min-w-0"
            >
              <p className="tabular-nums">
                {date} <span className="block text-sm text-muted-foreground">{time}</span>
              </p>
              <div className="wrap-anywhere">
                <p className="font-bold text-pretty">
                  <MissionName mission={launch.mission} />
                </p>
                <p className="flex flex-wrap gap-x-4 text-sm">
                  <span lang="en">{launch.rocket} </span>
                  <span className="text-muted-foreground">{getSiteName(t, launch.location)}</span>
                </p>
                <p className="text-sm">
                  <SourceLink href={getLaunchPageUrl(launch.id)}>
                    {t("recent.page")}
                    <span className="sr-only" lang="en">
                      {" "}
                      {launch.mission}
                    </span>
                  </SourceLink>
                </p>
              </div>
              <p className="col-start-2 mt-1 text-sm wrap-anywhere sm:col-start-3 sm:mt-0.5 sm:min-w-24">
                {hasResult(launch) || launch.status === "In Flight" ? (
                  <LaunchStatus status={launch.status} />
                ) : (
                  t("recent.waiting")
                )}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-sm">
        <SourceLink href="https://spacelaunchnow.app/launch/previous/">
          {t("recent.earlier")}
        </SourceLink>
      </p>
    </ContentSection>
  );
}
