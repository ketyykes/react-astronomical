import { cn } from "@react-astronomical/ui/lib/utils";
import { type KeyboardEvent, memo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { SunDay, SunYear, YearDay, YearExtremes } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime, getFormatter } from "@/lib/format-time";

import { addMonths } from "../month";
import { formatDuration } from "../sun-format";
import { CHART_MINUTES, getArea } from "../year-geometry";

const HOURS = [0, 6, 12, 18, 24];

/** 一整年的日出日落：圖同時是選日期的滑桿，下方列出最早、最晚與最長、最短 */
export function YearSection({
  year,
  date,
  city,
  onChange,
}: {
  year: SunYear;
  date: string;
  city: City;
  onChange: (date: string) => void;
}) {
  const { t } = useTranslation(["sun", "cities"]);
  const { days, extremes, hasClockChange } = year;

  return (
    <ContentSection
      title={t("year.title", { year: date.slice(0, 4) })}
      note={[t("year.note"), hasClockChange && t("year.clock")].filter(Boolean).join(" ")}
    >
      <YearChart days={days} date={date} city={city} onChange={onChange} />
      <p
        data-md-skip
        className="mt-3 text-sm leading-relaxed text-muted-foreground noscript:hidden print:hidden"
      >
        {t("year.hint")}
      </p>
      <Extremes extremes={extremes} city={city} />
    </ContentSection>
  );
}

function YearChart({
  days,
  date,
  city,
  onChange,
}: {
  days: YearDay[];
  date: string;
  city: City;
  onChange: (date: string) => void;
}) {
  const { t } = useTranslation(["sun", "cities"]);
  const { locale } = useLocale();
  const index = days.findIndex((day) => day.date === date);
  const isFirstHalf = index < days.length / 2;

  function moveTo(target: number) {
    onChange(days[Math.min(Math.max(target, 0), days.length - 1)].date);
  }

  function moveMonth(step: 1 | -1) {
    const target = addMonths(date, step);
    // 滑桿只在這一年之內移動
    if (target.slice(0, 4) === date.slice(0, 4)) onChange(target);
  }

  function handleKeyDown(event: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => moveTo(index - 1),
      ArrowRight: () => moveTo(index + 1),
      ArrowDown: () => moveTo(index - 1),
      ArrowUp: () => moveTo(index + 1),
      PageDown: () => moveMonth(-1),
      PageUp: () => moveMonth(1),
      Home: () => moveTo(0),
      End: () => moveTo(days.length - 1),
    };
    const action = actions[event.key];
    if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    action();
  }

  function selectAt({ currentTarget, clientX }: MouseEvent) {
    const { left, width } = currentTarget.getBoundingClientRect();
    moveTo(Math.floor(((clientX - left) / width) * days.length));
  }

  return (
    <div data-md-skip className="pb-6 pl-11 text-xs tabular-nums">
      <div className="relative h-72 sm:h-88">
        {/* 標籤寫在選取線的另一半，才不會重疊 */}
        <Plot days={days} city={city} labelPosition={isFirstHalf ? 0.75 : 0.25} />
        <div
          aria-hidden
          style={{ left: `${((index + 0.5) / days.length) * 100}%` }}
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground outline outline-background"
        >
          <span
            data-testid="selected-date"
            className={cn(
              "absolute top-0 bg-foreground px-1.5 py-0.5 whitespace-nowrap text-background",
              // 前半年寫在線的右邊、後半年寫在左邊，才不會超出圖
              isFirstHalf ? "left-0" : "right-0",
            )}
          >
            {formatDate(new Date(date), locale, "UTC", "short")}
          </span>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label={t("year.slider")}
          aria-valuemin={0}
          aria-valuemax={days.length - 1}
          aria-valuenow={index}
          aria-valuetext={formatFullDate(new Date(date), locale, "UTC")}
          onKeyDown={handleKeyDown}
          onClick={selectAt}
          // 滑鼠可以按著拖曳；觸控拖曳要留給頁面捲動
          onPointerMove={(event) => {
            if (event.pointerType === "mouse" && event.buttons === 1) selectAt(event);
          }}
          className="absolute inset-0 cursor-pointer touch-manipulation outline-offset-2 outline-ring select-none focus-visible:outline-2 noscript:hidden"
        />
      </div>
    </div>
  );
}

/** 圖的內容；選擇日期時不必重畫 */
const Plot = memo(function Plot({
  days,
  city,
  labelPosition,
}: {
  days: YearDay[];
  city: City;
  // 標籤在一年裡的位置，0 到 1
  labelPosition: number;
}) {
  const { t } = useTranslation(["sun", "cities"]);
  const { locale } = useLocale();
  const monthFormatter = getFormatter(locale, { timeZone: "UTC", month: "narrow" });
  const months = days.flatMap(({ date }, index) => (date.endsWith("-01") ? [{ date, index }] : []));
  const labelDay = days[Math.floor(days.length * labelPosition)];
  const labelLeft = `${labelPosition * 100}%`;
  const toPercent = (minute: number) => `${(minute / CHART_MINUTES) * 100}%`;

  return (
    <>
      <svg
        role="img"
        aria-label={t("year.label", {
          city: t(`cities:${city.id}`),
          year: days[0].date.slice(0, 4),
        })}
        viewBox={`0 0 ${days.length} ${CHART_MINUTES}`}
        preserveAspectRatio="none"
        className="block size-full overflow-hidden border bg-[color-mix(in_oklab,var(--constellation)_70%,var(--background))] dark:bg-sky"
      >
        {/* 整夜不會全黑的日子，曙暮光一直延伸到圖的上下緣 */}
        <path
          d={getArea(
            days,
            ({ darkEnd }) => darkEnd ?? 0,
            ({ darkStart }) => darkStart ?? CHART_MINUTES,
          )}
          className="fill-[color-mix(in_oklab,var(--constellation)_34%,var(--background))] dark:fill-[color-mix(in_oklab,var(--foreground)_14%,var(--background))]"
        />
        <path
          d={getArea(
            days,
            ({ sunrise }) => sunrise,
            ({ sunset }) => sunset,
          )}
          className="fill-background dark:fill-[color-mix(in_oklab,var(--foreground)_40%,var(--background))]"
        />
        <path
          d={[
            ...months.slice(1).map(({ index }) => `M${index} 0V${CHART_MINUTES}`),
            ...HOURS.slice(1, -1).map((hour) => `M0 ${hour * 60}H${days.length}`),
          ].join("")}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-foreground/12"
        />
      </svg>
      <div aria-hidden className="pointer-events-none absolute inset-0 text-muted-foreground">
        {HOURS.map((hour) => (
          <span
            key={hour}
            style={{ top: `${(hour / 24) * 100}%` }}
            className="absolute right-full -translate-y-1/2 pr-2"
          >
            {String(hour).padStart(2, "0")}:00
          </span>
        ))}
        {months.map(({ date, index }) => (
          <span
            key={date}
            style={{ left: `${((index + 15) / days.length) * 100}%` }}
            className="absolute top-full -translate-x-1/2 pt-1.5"
          >
            {monthFormatter.format(new Date(date)).replace("月", "")}
          </span>
        ))}
        <span
          style={{ left: labelLeft, top: toPercent((labelDay.sunrise + labelDay.sunset) / 2) }}
          className="absolute -translate-1/2 text-sm text-foreground"
        >
          {t("year.day")}
        </span>
        {/* 緊貼在曲線外側 */}
        <span
          style={{ left: labelLeft, top: toPercent(labelDay.sunrise) }}
          className="absolute -translate-x-1/2 -translate-y-full bg-background px-1.5 py-0.5 text-foreground"
        >
          {t("answer.sunrise")}
        </span>
        <span
          style={{ left: labelLeft, top: toPercent(labelDay.sunset) }}
          className="absolute -translate-x-1/2 bg-background px-1.5 py-0.5 text-foreground"
        >
          {t("answer.sunset")}
        </span>
      </div>
    </>
  );
});

function Extremes({ extremes, city }: { extremes: YearExtremes; city: City }) {
  const { t } = useTranslation(["sun", "cities", "common"]);
  const { locale } = useLocale();
  const format = (time: number) => formatTime(new Date(time), locale, city.timeZone);
  const getSunrise = ({ morning }: SunDay) => format(morning.horizon);
  const getSunset = ({ evening }: SunDay) => format(evening.horizon);
  const getLength = ({ daylight }: SunDay) => formatDuration(daylight, t);
  const items = [
    { key: "earliestSunrise", getValue: getSunrise },
    { key: "latestSunrise", getValue: getSunrise },
    { key: "earliestSunset", getValue: getSunset },
    { key: "latestSunset", getValue: getSunset },
    { key: "longestDay", getValue: getLength },
    { key: "shortestDay", getValue: getLength },
  ] as const;

  return (
    <dl
      data-testid="sun-extremes"
      className="mt-6 grid grid-cols-2 gap-x-6 border-t border-foreground tabular-nums max-[22.4rem]:grid-cols-1"
    >
      {items.map(({ key, getValue }) => {
        const day = extremes[key];
        return (
          <div key={key} className="border-b py-3">
            <dt className="text-sm text-muted-foreground">{t(`year.extremes.${key}`)}</dt>{" "}
            <dd className="mt-1">
              <span className="block text-lg font-bold whitespace-nowrap">{getValue(day)}</span>{" "}
              <time dateTime={day.date} className="text-sm">
                {formatDate(new Date(day.date), locale, "UTC", "short")}
              </time>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
