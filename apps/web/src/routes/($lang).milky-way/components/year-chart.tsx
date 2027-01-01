import { cn } from "@react-astronomical/ui/lib/utils";
import { type CSSProperties, type KeyboardEvent, memo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";
import type { MilkyWayNight } from "@/lib/astronomy/milky-way";
import { formatFullDate, getFormatter } from "@/lib/format-time";

import { CHART_MINUTES, getChartLabels, getColumns, getCoreLine, HOURS } from "../chart-geometry";
import { formatNightDate } from "../milky-way-format";
import type { SelectedNight } from "../use-selected-night";

// 圖上只有半個月左右可標示的頭尾月份，文字會和隔壁相黏
const MIN_MONTH_NIGHTS = 12;

/**
 * 以百分比定位的元素。--day 是日期、--time 是時刻的位置；
 * 寬螢幕的日期往右、時刻往下，手機的日期往下、時刻往右，因此由 CSS 決定各用在哪一邊
 */
function getPosition(day: number, time: number): CSSProperties {
  return { "--day": `${day * 100}%`, "--time": `${time * 100}%` } as CSSProperties;
}

/** 整年每一晚的圖，也是選擇日期的滑桿 */
export function YearChart({ selection }: { selection: SelectedNight }) {
  const { t } = useTranslation("milky-way");
  const { locale } = useLocale();
  const { nights, index, night, moveTo, moveMonth } = selection;

  function handleKeyDown(event: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => moveTo(index - 1),
      ArrowRight: () => moveTo(index + 1),
      ArrowDown: () => moveMonth(-1),
      ArrowUp: () => moveMonth(1),
      PageDown: () => moveMonth(-1),
      PageUp: () => moveMonth(1),
      Home: () => moveTo(0),
      End: () => moveTo(nights.length - 1),
    };
    const action = actions[event.key];
    if (!action || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    action();
  }

  function selectAt({ currentTarget, clientX, clientY }: MouseEvent) {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    // 直向的圖日期往下
    const ratio = height > width ? (clientY - top) / height : (clientX - left) / width;
    moveTo(Math.floor(ratio * nights.length));
  }

  return (
    <div data-md-skip className="pt-6 pl-10 sm:pt-0 sm:pb-7 sm:pl-13">
      <div className="relative h-144 text-xs tabular-nums sm:h-96">
        <Plot nights={nights} locale={locale} />
        <Marker index={index} night={night} count={nights.length} />
        <div
          role="slider"
          tabIndex={0}
          aria-label={t("chart.slider")}
          aria-valuemin={0}
          aria-valuemax={nights.length - 1}
          aria-valuenow={index}
          aria-valuetext={formatFullDate(new Date(night.date), locale, "UTC")}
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

/** 選取的那一晚；日期標在線的一側，前半年朝後、後半年朝前，才不會超出圖 */
function Marker({ index, night, count }: { index: number; night: MilkyWayNight; count: number }) {
  const { locale } = useLocale();
  const isFirstHalf = index < count / 2;

  return (
    <div
      aria-hidden
      style={getPosition((index + 0.5) / count, 0)}
      className="pointer-events-none absolute top-(--day) left-0 h-0.5 w-full -translate-y-1/2 bg-foreground outline outline-background sm:top-0 sm:left-(--day) sm:h-full sm:w-0.5 sm:-translate-x-1/2 sm:translate-y-0"
    >
      <span
        data-testid="selected-date"
        className={cn(
          "absolute right-0 bg-foreground px-1.5 py-0.5 leading-snug whitespace-nowrap text-background sm:top-auto sm:bottom-0",
          isFirstHalf ? "top-0 sm:right-auto sm:left-0" : "bottom-0",
        )}
      >
        {formatNightDate(night.date, locale, "short")}
      </span>
    </div>
  );
}

function getMonthStarts(nights: MilkyWayNight[], locale: Locale) {
  return nights.flatMap(({ date }, index) => {
    if (index > 0 && !date.endsWith("-01")) return [];
    const next = nights.findIndex((night, other) => other > index && night.date.endsWith("-01"));
    const isShort = (next === -1 ? nights.length : next) - index < MIN_MONTH_NIGHTS;
    const name = getFormatter(locale, { timeZone: "UTC", month: "short" }).format(new Date(date));
    return [{ index, name: isShort ? "" : name }];
  });
}

/** 圖的內容；選擇日期時不必重畫 */
const Plot = memo(function Plot({ nights, locale }: { nights: MilkyWayNight[]; locale: Locale }) {
  const { t } = useTranslation("milky-way");
  const months = getMonthStarts(nights, locale);
  const formatEnd = (night: MilkyWayNight) => formatFullDate(new Date(night.date), locale, "UTC");

  return (
    <>
      {/* 座標是（第幾晚, 分鐘），拉伸到整張圖；手機時對調兩軸，日期往下 */}
      <svg
        role="img"
        aria-label={t("chart.label", {
          from: formatEnd(nights[0]),
          to: formatEnd(nights.at(-1)!),
        })}
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        style={
          {
            "--day-scale": 1000 / nights.length,
            "--time-scale": 1000 / CHART_MINUTES,
          } as CSSProperties
        }
        className="block size-full overflow-hidden bg-background fill-none dark:bg-[color-mix(in_oklab,var(--foreground)_24%,var(--background))]"
      >
        <g className="[transform:matrix(0,var(--day-scale),var(--time-scale),0,0,0)] sm:[transform:matrix(var(--day-scale),0,0,var(--time-scale),0,0)]">
          {/* 每晚一條，略寬於間隔才不會露出縫隙 */}
          <g transform="translate(0.5 0)" strokeWidth="1.2">
            <path
              d={getColumns(nights, ({ sunDown }) => [sunDown])}
              className="stroke-[color-mix(in_oklab,var(--constellation)_22%,var(--background))] dark:stroke-[color-mix(in_oklab,var(--foreground)_12%,var(--background))]"
            />
            <path
              d={getColumns(nights, ({ dark }) => [dark])}
              className="stroke-[color-mix(in_oklab,var(--constellation)_50%,var(--background))] dark:stroke-sky"
            />
          </g>
          <path
            d={months.map(({ index }) => `M${index} 0V${CHART_MINUTES}`).join("")}
            vectorEffect="non-scaling-stroke"
            className="stroke-foreground/15"
          />
          <g transform="translate(0.5 0)" strokeWidth="1.1">
            <path
              data-testid="moonlit"
              d={getColumns(nights, ({ darkCore }) => darkCore)}
              className="stroke-[color-mix(in_oklab,var(--primary)_38%,color-mix(in_oklab,var(--constellation)_50%,var(--background)))] dark:stroke-[color-mix(in_oklab,var(--primary)_30%,var(--sky))]"
            />
            <path
              data-testid="visible"
              d={getColumns(nights, ({ windows }) => windows)}
              className="stroke-primary"
            />
            {(["start", "end"] as const).map((edge) => (
              <path
                key={edge}
                d={getCoreLine(nights, edge)}
                vectorEffect="non-scaling-stroke"
                strokeWidth="1"
                className="stroke-foreground/70"
              />
            ))}
          </g>
        </g>
      </svg>
      <div aria-hidden className="pointer-events-none absolute inset-0 border">
        {HOURS.map(({ hour, minute }) => (
          <span
            key={hour}
            style={getPosition(0, minute / CHART_MINUTES)}
            className="absolute -top-6 left-(--time) -translate-x-1/2 text-muted-foreground sm:top-(--time) sm:right-full sm:left-auto sm:translate-x-0 sm:-translate-y-1/2 sm:pr-2"
          >
            {String(hour).padStart(2, "0")}:00
          </span>
        ))}
        {months.map(({ index, name }) => (
          <span
            key={index}
            style={getPosition(index / nights.length, 0)}
            className="absolute top-(--day) right-full pr-2 whitespace-nowrap text-muted-foreground sm:top-full sm:right-auto sm:left-(--day) sm:pt-1.5 sm:pr-0"
          >
            {name}
          </span>
        ))}
        {getChartLabels(nights).map(({ key, index, minute }) => (
          <span
            key={key}
            data-testid="chart-label"
            style={getPosition((index + 0.5) / nights.length, minute / CHART_MINUTES)}
            className={
              key === "day"
                ? "absolute top-(--day) left-(--time) -translate-1/2 sm:top-(--time) sm:left-(--day)"
                : "absolute top-(--day) left-(--time) w-max max-w-24 -translate-1/2 rounded-sm bg-background px-1.5 py-0.5 text-center leading-snug sm:top-(--time) sm:left-(--day)"
            }
          >
            {t(`chart.${key}`)}
          </span>
        ))}
      </div>
    </>
  );
});
