import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatMonth } from "@/lib/format-time";
import { getLaunchTimePrecision } from "@/lib/launch-time";
import { getLaunchPageUrl, type Launch } from "@/lib/launches";

import { groupLaunches } from "../launch-groups";
import { carriesTaiwanSatellite } from "../taiwan-satellite";
import { formatLaunchTime, getOrbitName, getSiteName } from "./format-launch";
import { LaunchStatus } from "./launch-status";
import { MissionName } from "./mission-name";

export function LaunchList({ launches, city }: { launches: Launch[]; city: City }) {
  const { t } = useTranslation(["launches", "cities"]);

  return (
    <ContentSection title={t("list.title")} note={t("list.note", { city: t(`cities:${city.id}`) })}>
      <p className="mb-8 text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("list.statusNote")}
      </p>
      <div className="space-y-10">
        {groupLaunches(launches, city.timeZone).map((group) => (
          <LaunchGroup key={group[0].id} launches={group} city={city} />
        ))}
      </div>
    </ContentSection>
  );
}

function LaunchGroup({ launches, city }: { launches: Launch[]; city: City }) {
  const { t } = useTranslation("launches");
  const { locale } = useLocale();
  const [first] = launches;

  let title: string;
  switch (getLaunchTimePrecision(first.precision)) {
    case "exact":
    case "hour":
      title = formatMonth(first.net, locale, city.timeZone, "short");
      break;
    case "date":
      title = formatMonth(first.net, locale, "UTC", "short");
      break;
    default:
      title = formatLaunchTime(t, first, locale, city.timeZone).date;
  }

  return (
    <div>
      <h3 className="border-b border-foreground pb-2 text-lg font-bold tabular-nums">{title}</h3>
      <ul className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-x-6">
        {launches.map((launch) => (
          <LaunchRow key={launch.id} launch={launch} city={city} />
        ))}
      </ul>
    </div>
  );
}

function LaunchRow({ launch, city }: { launch: Launch; city: City }) {
  const { t } = useTranslation("launches");
  const { locale } = useLocale();
  const { mission, rocket, provider, location, orbit, status } = launch;
  const { date, time } = formatLaunchTime(t, launch, locale, city.timeZone);

  return (
    <li className="col-span-full grid grid-cols-subgrid border-b py-4">
      <p className="tabular-nums">
        {date} <span className="block text-sm text-muted-foreground">{time}</span>
      </p>
      <div className="min-w-0 space-y-1 wrap-anywhere">
        <p className="font-bold text-pretty">
          <MissionName mission={mission} />
        </p>
        <p lang="en" className="flex flex-wrap gap-x-4 text-sm">
          <span>{rocket} </span>
          <span>{provider}</span>
        </p>
        <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
          <span>{getSiteName(t, location)} </span>
          {orbit && <span>{getOrbitName(t, orbit)}</span>}
        </p>
        {status === "In Flight" && (
          <p className="text-sm">
            <SourceLink href={getLaunchPageUrl(launch.id)}>{t("list.follow")}</SourceLink>
          </p>
        )}
        {carriesTaiwanSatellite(launch) && <p className="text-sm">{t("list.taiwan")}</p>}
      </div>
      <p className="col-start-2 mt-2 text-sm wrap-anywhere sm:col-start-3 sm:mt-0.5 sm:min-w-24">
        <LaunchStatus status={status} />
      </p>
    </li>
  );
}
