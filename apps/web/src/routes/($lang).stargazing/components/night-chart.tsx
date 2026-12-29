import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { StargazingHour, StargazingNight } from "@/lib/astronomy/stargazing.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import { type ChartAxis, toPercent } from "../stargazing-format";

const HOUR = 3_600_000;

// 直向尺寸（像素）；橫向以百分比排列，窄螢幕時文字大小不變。
// 由上到下：雲最少的時段、長條（上方留一行給 100% 的數字）、月亮、時刻
const PLOT_TOP = 20;
const BAR_TOP = PLOT_TOP + 18;
const BAR_HEIGHT = 64;
const PLOT_BOTTOM = BAR_TOP + BAR_HEIGHT;
const MOON_Y = PLOT_BOTTOM + 14;
const HEIGHT = MOON_Y + 28;
// 長條左右的間隔，占一小時的比例
const BAR_GAP = 0.12;
// 標示時刻的間隔（小時）
const TICK_HOURS = 3;
// 空白至少這麼多小時，才放得下說明
const MIN_PAST_HOURS = 3;
// 建議時段靠近頭尾時，文字改為對齊時段的邊緣，才不會超出圖
const LABEL_EDGE = 30;

/** 一晚從日落到日出的逐時雲量；時間往右，三晚共用同一個橫軸 */
export function NightChart({
  night,
  index,
  axis,
  city,
}: {
  night: StargazingNight;
  index: number;
  axis: ChartAxis;
  city: City;
}) {
  const { t } = useTranslation("stargazing");
  const { locale } = useLocale();
  const { hours, dark, hasDarkness, window } = night;
  const getX = (time: Date) => toPercent(axis, index, time);
  const hourWidth = (HOUR / axis.length) * 100;
  const hasCloud = hours.some(({ cloud }) => cloud !== null);
  // 來源不提供過去的雲量，入夜後才開啟時前面會空白
  const pastCount = Math.max(
    hours.findIndex(({ cloud }) => cloud !== null),
    0,
  );
  const firstX = getX(hours[0].time);
  const lastX = getX(hours.at(-1)!.time) + hourWidth;

  return (
    <div data-md-skip className="pl-11">
      <svg
        role="img"
        aria-label={t("chart.label", { date: formatDate(new Date(night.date), locale, "UTC") })}
        width="100%"
        height={HEIGHT}
        className="block overflow-visible fill-foreground text-xs tabular-nums"
      >
        <rect
          x={`${firstX}%`}
          y={PLOT_TOP}
          width={`${lastX - firstX}%`}
          height={PLOT_BOTTOM - PLOT_TOP}
          className="fill-[color-mix(in_oklab,var(--constellation)_12%,var(--background))] dark:fill-[color-mix(in_oklab,var(--foreground)_14%,var(--background))]"
        />
        {hasDarkness && (
          <rect
            data-testid="dark"
            x={`${getX(dark.start)}%`}
            y={PLOT_TOP}
            width={`${getX(dark.end) - getX(dark.start)}%`}
            height={PLOT_BOTTOM - PLOT_TOP}
            className="fill-[color-mix(in_oklab,var(--constellation)_40%,var(--background))] dark:fill-sky"
          />
        )}

        {/* 窄螢幕隔一個整點標一個數字，長條仍然每小時一條 */}
        <g className="max-sm:[&>g:nth-child(even)>text]:hidden">
          {hours.map(({ time, cloud }) => (
            <g key={time.toISOString()}>
              {cloud !== null && (
                <CloudBar
                  x={getX(time)}
                  width={hourWidth}
                  cloud={cloud}
                  isBest={
                    window !== null &&
                    time.getTime() + HOUR > window.start.getTime() &&
                    time < window.end
                  }
                />
              )}
            </g>
          ))}
        </g>
        {!hasCloud && (
          <text x="50%" y={(PLOT_TOP + PLOT_BOTTOM) / 2} dy="0.35em" textAnchor="middle">
            {t("chart.noForecast")}
          </text>
        )}
        {pastCount >= MIN_PAST_HOURS && (
          <text
            x={`${firstX + (pastCount * hourWidth) / 2}%`}
            y={(PLOT_TOP + PLOT_BOTTOM) / 2}
            dy="0.35em"
            textAnchor="middle"
          >
            {t("chart.past")}
          </text>
        )}
        <line
          x1={`${firstX}%`}
          x2={`${lastX}%`}
          y1={PLOT_BOTTOM}
          y2={PLOT_BOTTOM}
          className="stroke-foreground"
        />
        {window && <BestWindow window={window} getX={getX} city={city} />}

        <g className="fill-muted-foreground">
          <text x="-0.75rem" y={BAR_TOP + BAR_HEIGHT / 2} dy="0.35em" textAnchor="end">
            {t("nights.cloud")}
          </text>
          <text x="-0.75rem" y={MOON_Y} dy="0.35em" textAnchor="end">
            {t("nights.moon")}
          </text>
          {hours
            .filter(
              ({ time }) =>
                Number(formatTime(time, "en", city.timeZone).slice(0, 2)) % TICK_HOURS === 0,
            )
            .map(({ time }) => (
              <g key={time.toISOString()}>
                <line
                  x1={`${getX(time)}%`}
                  x2={`${getX(time)}%`}
                  y1={PLOT_BOTTOM}
                  y2={PLOT_BOTTOM + 5}
                  className="stroke-foreground"
                />
                <text x={`${getX(time)}%`} y={HEIGHT - 2} textAnchor="middle">
                  {formatTime(time, locale, city.timeZone)}
                </text>
              </g>
            ))}
        </g>
        <line
          x1={`${firstX}%`}
          x2={`${lastX}%`}
          y1={MOON_Y}
          y2={MOON_Y}
          className="stroke-foreground/20"
        />
        {getMoonRuns(hours).map(({ start, count }) => (
          <rect
            key={start.toISOString()}
            x={`${getX(start)}%`}
            y={MOON_Y - 2.5}
            width={`${count * hourWidth}%`}
            height="5"
            className="fill-moon"
          />
        ))}
      </svg>
    </div>
  );
}

/** 月亮連續在天上的每一段；合併成一條，相鄰的方塊之間才不會露出縫隙 */
function getMoonRuns(hours: StargazingHour[]): { start: Date; count: number }[] {
  const runs: { start: Date; count: number }[] = [];
  for (const [index, { time, isMoonUp }] of hours.entries()) {
    if (!isMoonUp) continue;
    if (index > 0 && hours[index - 1].isMoonUp) {
      runs[runs.length - 1].count += 1;
    } else {
      runs.push({ start: time, count: 1 });
    }
  }
  return runs;
}

function CloudBar({
  x,
  width,
  cloud,
  isBest,
}: {
  x: number;
  width: number;
  cloud: number;
  isBest: boolean;
}) {
  // 沒有雲也留下一條細線，才不會被當成沒有資料
  const height = Math.max((cloud / 100) * BAR_HEIGHT, 1);
  const top = PLOT_BOTTOM - height;

  return (
    <>
      <rect
        x={`${x + width * BAR_GAP}%`}
        y={top}
        width={`${width * (1 - 2 * BAR_GAP)}%`}
        height={height}
        className={isBest ? "fill-primary" : "fill-muted-foreground"}
      />
      <text
        data-testid="cloud-label"
        x={`${x + width / 2}%`}
        y={top - 5}
        textAnchor="middle"
        className="max-sm:text-[0.6875rem]"
      >
        {Math.round(cloud)}
      </text>
    </>
  );
}

/** 雲最少的時段：框起來，並在上方標出起訖 */
function BestWindow({
  window: { start, end },
  getX,
  city,
}: {
  window: { start: Date; end: Date };
  getX: (time: Date) => number;
  city: City;
}) {
  const { t } = useTranslation("stargazing");
  const { locale } = useLocale();
  const left = getX(start);
  const right = getX(end);
  const label = getLabelPosition(left, right);

  return (
    <g data-testid="best-window">
      <rect
        x={`${left}%`}
        y={PLOT_TOP}
        width={`${right - left}%`}
        height={PLOT_BOTTOM - PLOT_TOP}
        strokeWidth="2"
        className="fill-none stroke-primary"
      />
      <text {...label} y={PLOT_TOP - 7} className="fill-primary font-bold">
        {t("chart.best", {
          start: formatTime(start, locale, city.timeZone),
          end: formatTime(end, locale, city.timeZone),
        })}
      </text>
    </g>
  );
}

function getLabelPosition(left: number, right: number) {
  const middle = (left + right) / 2;
  if (middle < LABEL_EDGE) return { x: `${left}%`, textAnchor: "start" } as const;
  if (middle > 100 - LABEL_EDGE) return { x: `${right}%`, textAnchor: "end" } as const;
  return { x: `${middle}%`, textAnchor: "middle" } as const;
}
