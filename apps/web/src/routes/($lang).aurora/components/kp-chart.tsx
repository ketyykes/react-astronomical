import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { AuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import type { KpPeriod, KpStatus } from "@/lib/aurora/kp-forecast.server";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

import { formatShortDay, getActivityText, PAGE_TIME_ZONES } from "../aurora-format";

const DAY = 86_400_000;
const MAX_KP = 9;
const STORM_KP = 5;

// 直向尺寸（像素）；橫向以百分比排列，窄螢幕時文字大小不變。上方留兩列，放「現在」與磁暴等級
const LABEL_HEIGHT = 34;
const LEVEL_HEIGHT = 16;
const AXIS_HEIGHT = 24;
const PLOT_BOTTOM = LABEL_HEIGHT + MAX_KP * LEVEL_HEIGHT;
const HEIGHT = PLOT_BOTTOM + AXIS_HEIGHT;
// 日期所占的寬度不到這個百分比時不標示，避免和隔壁相黏
const MIN_DAY_WIDTH = 12;

// 圖與圖例共用同一組樣式：已觀測為實心，預報為淡色加外框
const BAR_STYLES = {
  observed: "fill-primary stroke-primary",
  forecast: "fill-primary/25 stroke-primary",
};
const STORM_DASHES = "5 3";

/** 現在的地磁活動，以及昨天起到預報結束每 3 小時的 Kp；只有三天預報取不到時沒有圖 */
export function KpChart({
  kp,
  nowcast,
  warnings,
  now,
}: Pick<AuroraForecast, "kp" | "nowcast" | "warnings"> & { now: Date }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("kp.title")} note={t(kp ? "kp.note" : "kp.noteWithoutChart")}>
      <p className="max-w-prose text-lg leading-relaxed text-pretty tabular-nums">
        {getActivityText(t, kp, { nowcast, warnings }, now, locale)}
      </p>
      {kp && <Forecast periods={kp.periods} now={now} />}
    </ContentSection>
  );
}

/** 長條圖與每天最高的 Kp */
function Forecast({ periods: allPeriods, now }: { periods: KpPeriod[]; now: Date }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const timeZone = PAGE_TIME_ZONES[locale];

  const yesterday = getLocalDate(new Date(now.getTime() - DAY), timeZone);
  const periods = allPeriods.filter(({ start }) => getLocalDate(start, timeZone) >= yesterday);
  const days = groupByDay(periods, timeZone);

  return (
    <>
      <div data-md-skip className="mt-6">
        <Chart periods={periods} days={days} now={now} />
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <LegendItem text={t("kp.observed")}>
            <path d="M6.5 1V13.5H17.5V1Z" className={BAR_STYLES.observed} />
          </LegendItem>
          <LegendItem text={t("kp.forecast")}>
            <path d="M6.5 1V13.5H17.5V1Z" className={BAR_STYLES.forecast} />
          </LegendItem>
          <LegendItem text={t("kp.stormLine")}>
            <path d="M0 7H24" strokeDasharray={STORM_DASHES} className="stroke-foreground" />
          </LegendItem>
        </ul>
      </div>
      <h3 className="mt-6 font-bold">{t("kp.daily")}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-3 sm:grid-cols-5">
        {days.map((dayPeriods) => (
          <DayPeak
            key={dayPeriods[0].start.toISOString()}
            periods={dayPeriods}
            timeZone={timeZone}
          />
        ))}
      </dl>
    </>
  );
}

/** 依開始時的日期分組；跨過午夜的時段算在前一天 */
function groupByDay(periods: KpPeriod[], timeZone: string): KpPeriod[][] {
  const days: KpPeriod[][] = [];
  for (const [index, period] of periods.entries()) {
    const previous = periods.at(index - 1)!;
    if (
      index > 0 &&
      getLocalDate(previous.start, timeZone) === getLocalDate(period.start, timeZone)
    ) {
      days.at(-1)!.push(period);
    } else {
      days.push([period]);
    }
  }
  return days;
}

// 今天的推估也算預報
function getKind(status: KpStatus) {
  return status === "observed" ? "observed" : "forecast";
}

function getHighest(periods: KpPeriod[]): KpPeriod {
  return periods.reduce((highest, period) => (period.kp > highest.kp ? period : highest));
}

function DayPeak({ periods, timeZone }: { periods: KpPeriod[]; timeZone: string }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const last = periods.at(-1)!;
  const { start, end, kp, stormScale, status } = getHighest(periods);
  const value = getDisplayKp(kp, stormScale);
  // 預報在一天的中途結束時，標出只到幾點
  const isPartial = getLocalDate(last.end, timeZone) === getLocalDate(last.start, timeZone);

  return (
    <div>
      <dt className="text-sm text-muted-foreground">
        {formatDate(last.start, locale, timeZone, "short")}
      </dt>
      <dd className="mt-1 tabular-nums">
        <span className="text-lg">
          Kp {stormScale ? t("nights.kpStorm", { kp: value, scale: stormScale }) : value}
        </span>{" "}
        <span className="block text-sm text-muted-foreground">
          {t("kp.dailyPeriod", {
            start: formatTime(start, locale, timeZone),
            end: formatTime(end, locale, timeZone),
          })}
        </span>{" "}
        <span className="block text-sm text-muted-foreground">
          {isPartial
            ? t("kp.dailyUntil", { time: formatTime(last.end, locale, timeZone) })
            : t(`kp.dailyStatus.${getKind(status)}`)}
        </span>
      </dd>
    </div>
  );
}

/** 每一段連續的磁暴中最高的時段，用來標示等級 */
function getStormPeaks(periods: KpPeriod[]): KpPeriod[] {
  const storms: KpPeriod[][] = [];
  for (const [index, period] of periods.entries()) {
    if (!period.stormScale) continue;
    if (periods[index - 1]?.stormScale) {
      storms.at(-1)!.push(period);
    } else {
      storms.push([period]);
    }
  }
  return storms.map(getHighest);
}

function Chart({ periods, days, now }: { periods: KpPeriod[]; days: KpPeriod[][]; now: Date }) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const timeZone = PAGE_TIME_ZONES[locale];

  const start = periods[0].start.getTime();
  const end = periods.at(-1)!.end.getTime();
  const toPercent = (date: Date) => ((date.getTime() - start) / (end - start)) * 100;
  const toY = (kp: number) => PLOT_BOTTOM - kp * LEVEL_HEIGHT;
  const getMoment = (date: Date) =>
    `${formatDate(date, locale, timeZone)} ${formatTime(date, locale, timeZone)}`;
  const nowX = `${toPercent(now)}%`;

  return (
    <div className="pl-5">
      <svg
        role="img"
        aria-label={t("kp.label", {
          from: getMoment(periods[0].start),
          to: getMoment(periods.at(-1)!.end),
        })}
        width="100%"
        height={HEIGHT}
        className="block overflow-visible fill-muted-foreground text-xs tabular-nums"
      >
        {[0, STORM_KP, MAX_KP].map((level) => (
          <text key={level} x="-0.75rem" y={toY(level)} dy="0.35em" textAnchor="middle">
            {level}
          </text>
        ))}
        <line x2="100%" y1={toY(MAX_KP)} y2={toY(MAX_KP)} className="stroke-foreground/20" />

        {days.map((dayPeriods, index) => {
          const from = toPercent(dayPeriods[0].start);
          const to = toPercent(dayPeriods.at(-1)!.end);
          return (
            <g key={dayPeriods[0].start.toISOString()}>
              {index > 0 && (
                <line
                  x1={`${from}%`}
                  x2={`${from}%`}
                  y1={toY(MAX_KP)}
                  y2={PLOT_BOTTOM + 6}
                  className="stroke-foreground/20"
                />
              )}
              {to - from >= MIN_DAY_WIDTH && (
                <text x={`${(from + to) / 2}%`} y={PLOT_BOTTOM + 18} textAnchor="middle">
                  {formatShortDay(dayPeriods[0].start, locale, timeZone)}
                </text>
              )}
            </g>
          );
        })}

        {periods.map((period) => (
          <Bar key={period.start.toISOString()} period={period} toPercent={toPercent} toY={toY} />
        ))}
        <line x2="100%" y1={PLOT_BOTTOM} y2={PLOT_BOTTOM} className="stroke-foreground" />
        <line
          x2="100%"
          y1={toY(STORM_KP)}
          y2={toY(STORM_KP)}
          strokeDasharray={STORM_DASHES}
          className="stroke-foreground"
        />
        <g data-testid="kp-now">
          <line
            x1={nowX}
            x2={nowX}
            y1="16"
            y2={PLOT_BOTTOM}
            strokeWidth="1.5"
            className="stroke-foreground"
          />
          <text x={nowX} y="12" textAnchor="middle" className="fill-foreground font-bold">
            {t("kp.now")}
          </text>
        </g>

        {getStormPeaks(periods).map((period) => (
          <text
            key={period.start.toISOString()}
            data-testid="kp-storm-label"
            x={`${(toPercent(period.start) + toPercent(period.end)) / 2}%`}
            y={toY(getDisplayKp(period.kp, period.stormScale)) - 5}
            textAnchor="middle"
            strokeWidth="3"
            className="fill-foreground stroke-background font-bold [paint-order:stroke]"
          >
            {period.stormScale}
          </text>
        ))}
      </svg>
    </div>
  );
}

function Bar({
  period: { start, end, kp, stormScale, status },
  toPercent,
  toY,
}: {
  period: KpPeriod;
  toPercent: (date: Date) => number;
  toY: (kp: number) => number;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const timeZone = PAGE_TIME_ZONES[locale];
  const kind = getKind(status);
  const left = toPercent(start);
  const value = getDisplayKp(kp, stormScale);
  // Kp 0 也留下一條細線，才不會被當成沒有資料
  const height = Math.max(PLOT_BOTTOM - toY(value), 1);

  return (
    <rect
      data-status={kind}
      x={`${left}%`}
      y={PLOT_BOTTOM - height}
      height={height}
      // 每條左右各留 1.5 像素的間隔
      style={{ width: `calc(${toPercent(end) - left}% - 3px)`, transform: "translateX(1.5px)" }}
      className={BAR_STYLES[kind]}
    >
      <title>
        {t("kp.bar", {
          date: formatDate(start, locale, timeZone),
          start: formatTime(start, locale, timeZone),
          end: formatTime(end, locale, timeZone),
          kp: value,
          status: t(`kp.${kind}`),
        })}
      </title>
    </rect>
  );
}

function LegendItem({ text, children }: { text: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="0 0 24 14" aria-hidden className="h-3.5 w-6 shrink-0">
        {children}
      </svg>
      {text}
    </li>
  );
}
