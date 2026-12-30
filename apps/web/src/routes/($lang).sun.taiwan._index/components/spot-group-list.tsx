import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SkylineTerrain } from "@/components/skyline-terrain";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import {
  formatBearing,
  formatSpotTime,
  formatWhenWithDate,
  getSpotPath,
  NOTABLE_DELAY,
} from "@/lib/sun-spots/spot-format";
import type { SunSpotKind } from "@/lib/sun-spots/sun-spots";

import type { SpotGroup, SpotItem } from "../spot-list.server";

/** 看日出或看日落的地點，由早到晚；每一列連到專頁，並保留選擇的日期 */
export function SpotGroupList({
  group: { kind, date, items },
  today,
  selectedDate,
}: {
  group: SpotGroup;
  today: string;
  selectedDate: string | null;
}) {
  const { t } = useTranslation(["sun-spots", "common"]);
  const { locale } = useLocale();

  return (
    <ContentSection
      title={t(`list.${kind}.title`)}
      note={t(`list.${kind}.note`, { date: formatWhenWithDate(date, today, t, locale) })}
    >
      <ol data-testid={`spots-${kind}`} className="border-t border-foreground">
        {items.map((item) => (
          <li key={item.id} className="border-b">
            <SpotRow item={item} kind={kind} date={selectedDate} />
          </li>
        ))}
      </ol>
    </ContentSection>
  );
}

function getDelayKey(kind: SunSpotKind, delay: number) {
  if (delay >= NOTABLE_DELAY) return kind === "sunrise" ? "late" : "early";
  if (delay <= -NOTABLE_DELAY) return kind === "sunrise" ? "highEarly" : "highLate";
  return "similar";
}

function SpotRow({
  item: { id, time, azimuth, delay, skyline, clouds, access, notices },
  kind,
  date,
}: {
  item: SpotItem;
  kind: SunSpotKind;
  date: string | null;
}) {
  const { t } = useTranslation(["sun-spots", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <Link
      to={getCityPath(getSpotPath(date, id))}
      className="group grid grid-cols-[4rem_1fr_5rem] max-[20rem]:grid-cols-1 items-center gap-x-3 py-3 outline-ring focus-visible:outline-2 sm:grid-cols-[5rem_1fr_7.5rem] sm:gap-x-4"
    >
      <time
        dateTime={new Date(time).toISOString()}
        className="self-start text-xl leading-snug font-bold tabular-nums sm:text-2xl"
      >
        {formatSpotTime(time, locale)}
      </time>{" "}
      <span className="min-w-0">
        <span className="font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current">
          {t(`spots.${id}.name`)}
        </span>{" "}
        <span className="text-sm text-muted-foreground">{t(`spots.${id}.place`)}</span>{" "}
        <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm tabular-nums">
          <span>{formatBearing(azimuth, t)}</span>{" "}
          <span>{t(`list.${getDelayKey(kind, delay)}`, { minutes: Math.abs(delay) })}</span>{" "}
          {clouds && access !== "closed" && (
            <span className={clouds.rating === "clear" ? "font-bold" : undefined}>
              {t("list.cloud", { cover: clouds.cover })}
            </span>
          )}
        </span>
        {notices.length > 0 && (
          <span className={cn("mt-0.5 block text-sm", access === "closed" && "font-bold")}>
            {notices.map((notice) => t(`notices.${notice}.short`)).join(t("list.noticeSeparator"))}
          </span>
        )}
      </span>{" "}
      <MiniSkyline path={skyline} />
    </Link>
  );
}

/** 那裡看過去的天際線，太陽露出一半；文字已經寫出時刻、方向與遮擋，因此只是裝飾 */
function MiniSkyline({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 120 44"
      aria-hidden
      data-md-skip
      className="block w-full bg-sky max-[20rem]:hidden"
    >
      <circle cx="60" cy="21" r="4.5" className="fill-moon" />
      <SkylineTerrain path={path} />
    </svg>
  );
}
