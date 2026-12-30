import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";
import type {
  SpotForecast,
  SpotNight,
  SpotNights,
} from "@/lib/stargazing-spots/spot-nights.server";
import { type SpotAccess, SPOTS_CHECKED_ON } from "@/lib/stargazing-spots/spots";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";

import { getSpotNotice } from "../spot-notice";

const toNoon = (date: string) => new Date(`${date}T12:00:00+08:00`);

/** 一組地點，今晚最適合的在前：每一晚的判斷、時段與雲量，以及出發前要知道的事 */
export function SpotsList({
  access,
  nights: { startsTonight, spots },
}: {
  access: SpotAccess;
  nights: SpotNights;
}) {
  const { t } = useTranslation("stargazing-spots");
  const { locale } = useLocale();

  return (
    <ContentSection
      title={t(`list.${access}`)}
      note={
        access === "open"
          ? t("list.note", {
              date: formatFullDate(toNoon(SPOTS_CHECKED_ON), locale, TAIWAN_TIME_ZONE),
            })
          : undefined
      }
    >
      <ul data-testid={`spots-${access}`} className="border-t border-foreground">
        {spots
          .filter((item) => item.access === access)
          .map((item) => (
            <SpotRow key={item.spot.id} item={item} startsTonight={startsTonight} />
          ))}
      </ul>
    </ContentSection>
  );
}

function SpotRow({ item, startsTonight }: { item: SpotForecast; startsTonight: boolean }) {
  const { t } = useTranslation("stargazing-spots");
  const { locale } = useLocale();
  const { spot, nights } = item;
  const name = t(`spots.${spot.id}.name`);

  return (
    <li className="space-y-3 border-b py-5">
      <div>
        <h3 className="text-lg font-bold">{name}</h3>
        <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground tabular-nums">
          <span>{t(`spots.${spot.id}.place`)}</span>{" "}
          {spot.elevation !== null && (
            <span>{t("list.elevation", { elevation: spot.elevation })}</span>
          )}
        </p>
      </div>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(5.25rem,1fr))] gap-x-2 gap-y-3 tabular-nums sm:gap-x-4">
        {nights.map((night, index) => (
          <NightCell key={night.date} night={night} isTonight={startsTonight && index === 0} />
        ))}
      </dl>
      <p className="text-sm leading-relaxed text-pretty">{getSpotNotice(t, item, locale)}</p>
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <SourceLink href={spot.noticeUrl}>
          {t("list.official")}
          <span className="sr-only"> {name}</span>
        </SourceLink>{" "}
        {spot.sourceUrl !== spot.noticeUrl && (
          <SourceLink href={spot.sourceUrl}>
            {t("list.source")}
            <span className="sr-only"> {name}</span>
          </SourceLink>
        )}
      </p>
    </li>
  );
}

function NightCell({
  night: { date, rating, window, minCloud },
  isTonight,
}: {
  night: SpotNight;
  isTonight: boolean;
}) {
  const { t } = useTranslation("stargazing-spots");
  const { locale } = useLocale();
  const format = (time: Date) => formatTime(time, locale, TAIWAN_TIME_ZONE);

  return (
    <div>
      <dt className="text-sm text-muted-foreground">
        {isTonight
          ? t("list.tonight")
          : formatDate(toNoon(date), locale, TAIWAN_TIME_ZONE, "short")}
      </dt>{" "}
      <dd>
        <span className={cn("block", rating === "good" && "font-bold")}>
          {t(`list.ratings.${rating}`)}
        </span>{" "}
        {window && (
          <span className="block text-sm whitespace-nowrap">
            {format(window.start)}–{format(window.end)}
          </span>
        )}{" "}
        {window && (
          <span className="block text-sm">
            {t("list.cloud", { cloud: Math.round(window.cloud) })}
          </span>
        )}
        {rating === "poor" && minCloud !== null && (
          <span className="block text-sm">
            {minCloud === 100
              ? t("list.cloud", { cloud: 100 })
              : t("list.cloudAbove", { cloud: Math.floor(minCloud) })}
          </span>
        )}
      </dd>
    </div>
  );
}
