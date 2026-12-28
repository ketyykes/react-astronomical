import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import {
  type AsteroidApproach,
  getSizeClass,
  getTimePrecision,
  hasWideRange,
} from "@/lib/asteroids/asteroid";
import { formatNumber } from "@/lib/format-number";
import { formatDate, formatTime } from "@/lib/format-time";

import {
  formatDiameter,
  formatKm,
  formatLunar,
  getMarkId,
  getRowId,
  joinChineseUnit,
  PAGE_TIME_ZONES,
} from "../asteroid-format";
import { getJplUrl } from "../sources";
import { SizeDot } from "./size-dot";

const HOURS_PER_DAY = 24;

export function ApproachList({
  approaches,
  activeId,
  onActivate,
}: {
  approaches: AsteroidApproach[];
  activeId: string | null;
  onActivate: (designation: string | null) => void;
}) {
  const { t } = useTranslation("asteroids");

  return (
    <ContentSection title={t("list.title")} note={t("list.note")}>
      <ul className="border-t border-foreground">
        {approaches.map((approach) => (
          <ApproachRow
            key={approach.designation}
            approach={approach}
            isActive={approach.designation === activeId}
            onActivate={onActivate}
          />
        ))}
      </ul>
    </ContentSection>
  );
}

function ApproachRow({
  approach,
  isActive,
  onActivate,
}: {
  approach: AsteroidApproach;
  isActive: boolean;
  onActivate: (designation: string | null) => void;
}) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  const { designation, name, distanceKm, speedKmPerSecond, diameterMeters } = approach;
  const sizeClass = diameterMeters && getSizeClass(diameterMeters);
  const isWide = hasWideRange(distanceKm);
  const formatDistance = (format: typeof formatKm) =>
    isWide
      ? t("list.range", {
          min: format(distanceKm.min, locale),
          max: format(distanceKm.max, locale),
        })
      : format(distanceKm.nominal, locale);

  return (
    <li
      id={getRowId(designation)}
      data-active={isActive || undefined}
      onFocus={() => onActivate(designation)}
      onBlur={() => onActivate(null)}
      // 標示時底色比文字寬一點，但線條仍與其他區塊對齊
      className="relative isolate grid scroll-mt-4 gap-x-6 gap-y-2 border-b py-4 break-inside-avoid tabular-nums before:absolute before:-inset-x-2 before:inset-y-0 before:-z-10 target:before:bg-secondary data-active:before:bg-secondary sm:grid-cols-[8.5rem_1fr]"
    >
      <ApproachTime approach={approach} />
      <div className="min-w-0">
        <p className="flex items-center gap-2">
          <a
            href={`#${getMarkId(designation)}`}
            aria-label={t("list.showInChart", { name })}
            data-md-skip
            className="-m-1 grid size-7 shrink-0 place-items-center outline-ring focus-visible:outline-2 print:hidden"
          >
            <svg viewBox="-10 -10 20 20" aria-hidden className="size-5">
              <SizeDot sizeClass={sizeClass} />
            </svg>
          </a>
          <strong className="text-lg">
            <SourceLink href={getJplUrl(designation)}>{name}</SourceLink>
          </strong>
        </p>
        <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-3 text-sm *:min-w-0 sm:grid-cols-[1.4fr_1.2fr_1fr]">
          <div className="max-sm:col-span-2">
            <dt className="text-muted-foreground">{t("list.distance")}</dt>
            <dd>
              {t("list.lunar", { value: formatDistance(formatLunar) })}{" "}
              <span className="block text-muted-foreground">
                {joinChineseUnit(t("list.km", { value: formatDistance(formatKm) }))}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("list.size")}</dt>
            <dd>
              {diameterMeters && sizeClass ? (
                <>
                  {formatDiameter(t, diameterMeters, locale)}{" "}
                  <span className="block text-muted-foreground">{t(`objects.${sizeClass}`)}</span>
                </>
              ) : (
                t("list.sizeUnknown")
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("list.speed")}</dt>
            <dd>{t("list.speedValue", { value: formatNumber(speedKmPerSecond, locale, 1) })}</dd>
          </div>
        </dl>
      </div>
    </li>
  );
}

/** 最近的日期與時刻；誤差大時只有日期，並寫出前後差多少 */
function ApproachTime({ approach }: { approach: AsteroidApproach }) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  const { time, timeUncertaintyMinutes } = approach;
  const timeZone = PAGE_TIME_ZONES[locale];
  const precision = getTimePrecision(approach);
  const date = formatDate(time, locale, timeZone, "short");
  const clock = formatTime(time, locale, timeZone);
  const hours = Math.ceil(timeUncertaintyMinutes / 60);

  let title = date;
  let detail = clock;
  if (precision === "approximate") {
    detail = t("list.approximateTime", { time: clock });
  } else if (precision === "day") {
    title = t("list.day", { date });
    detail =
      hours < HOURS_PER_DAY
        ? t("list.withinHours", { count: hours })
        : t("list.withinDays", { count: Math.ceil(hours / HOURS_PER_DAY) });
  }

  return (
    <p className="flex flex-wrap items-baseline gap-x-3 sm:block">
      <span className="font-bold">{title}</span>{" "}
      <span className="text-sm text-muted-foreground sm:block">{detail}</span>
    </p>
  );
}
