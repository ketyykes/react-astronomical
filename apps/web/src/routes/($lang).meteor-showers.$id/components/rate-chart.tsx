import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import type { ShowerDetails, ShowerHour } from "../shower-details.server";

const HOUR = 3_600_000;
const HOUR_LABEL_INTERVAL = 3;

// 直向尺寸（像素）；橫向以百分比排列，窄螢幕時文字大小不變
const PLOT_TOP = 24;
const PLOT_HEIGHT = 192;
const BASELINE = PLOT_TOP + PLOT_HEIGHT;
const MOON_TOP = BASELINE + 6;
const CHART_HEIGHT = BASELINE + 32;
const BAR_RADIUS = 4;

/** 刻度間距取容易讀的整數，刻度不超過 4 條 */
function getTickStep(max: number): number {
  return [1, 2, 5, 10, 20, 50].find((step) => max / step <= 4) ?? 100;
}

/** 最高的整點，同值時取最接近最佳時刻的 */
function getHighest(hours: ShowerHour[], bestTime: Date): ShowerHour {
  const getDistance = ({ time }: ShowerHour) => Math.abs(time.getTime() - bestTime.getTime());
  const [highest] = [...hours].sort((a, b) => b.rate - a.rate || getDistance(a) - getDistance(b));
  return highest;
}

/** 當夜每個整點的預估流星數：長條圖與同資料的表格 */
export function RateChart({ details, city }: { details: ShowerDetails; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);
  const { locale } = useLocale();
  const { hours, best, moonlit } = details;
  const cityName = t(`cities:${city.id}`);

  if (!best || hours.every(({ rate }) => rate === 0)) {
    return (
      <ContentSection title={t("detail.chart.title")}>
        <p className="leading-relaxed text-pretty">{t("detail.chart.empty", { city: cityName })}</p>
      </ContentSection>
    );
  }

  const highest = getHighest(hours, best.time);

  return (
    <ContentSection
      title={t("detail.chart.title")}
      note={t("detail.chart.note", {
        city: cityName,
        from: formatDate(hours[0].time, locale, city.timeZone),
        to: formatDate(hours.at(-1)!.time, locale, city.timeZone),
      })}
    >
      <Bars hours={hours} highest={highest} moonlit={moonlit} city={city} />
      <ChartLegend hasMoon={moonlit.length > 0} />
      {highest.rate < best.rate && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground tabular-nums">
          {t("detail.chart.halfHour", {
            rate: best.rate,
            time: formatTime(best.time, locale, city.timeZone),
          })}
        </p>
      )}
      <details className="mt-4 border-t pt-4">
        <summary className="w-fit cursor-pointer py-1 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2">
          {t("detail.chart.details")}
        </summary>
        <RateTable hours={hours} city={city} />
      </details>
    </ContentSection>
  );
}

function Bars({
  hours,
  highest,
  moonlit,
  city,
}: Pick<ShowerDetails, "hours" | "moonlit"> & { highest: ShowerHour; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);
  const { locale } = useLocale();
  const step = getTickStep(highest.rate);
  const ticks = Array.from({ length: Math.floor(highest.rate / step) + 1 }, (_, i) => i * step);

  // 每個整點佔一欄，長條在欄的正中央，因此橫軸從第一個整點的前半小時開始
  const start = hours[0].time.getTime() - HOUR / 2;
  const end = hours.at(-1)!.time.getTime() + HOUR / 2;
  const toPercent = (time: number) => ((time - start) / (end - start)) * 100;
  const columnWidth = 100 / hours.length;
  const toHeight = (rate: number) => (rate / highest.rate) * PLOT_HEIGHT;

  return (
    <div className="pl-7">
      <svg
        role="img"
        aria-label={t("detail.chart.label", {
          city: t(`cities:${city.id}`),
          time: formatTime(highest.time, locale, city.timeZone),
          rate: highest.rate,
        })}
        width="100%"
        height={CHART_HEIGHT}
        className="group/chart block overflow-visible text-xs tabular-nums"
      >
        {ticks.map((tick) => {
          const y = BASELINE - toHeight(tick);
          return (
            <g key={tick}>
              <line x2="100%" y1={y} y2={y} className="stroke-border" />
              <text x="-8" y={y} dy="0.35em" textAnchor="end" className="fill-muted-foreground">
                {tick}
              </text>
            </g>
          );
        })}
        {hours.map((hour) => {
          const { time, rate, isBest } = hour;
          const center = toPercent(time.getTime());
          const height = toHeight(rate);
          const text = formatTime(time, locale, city.timeZone);
          return (
            <g key={time.toISOString()} className="group/hour">
              <title>{t("detail.chart.hour", { time: text, rate })}</title>
              {/* 整欄都可以停留，不必對準長條 */}
              <rect
                x={`${center - columnWidth / 2}%`}
                y={PLOT_TOP}
                width={`${columnWidth}%`}
                height={PLOT_HEIGHT}
                className="fill-transparent"
              />
              {/* 圓角長條往下多畫一段再裁掉，讓底部維持直角 */}
              <svg y={PLOT_TOP} width="100%" height={PLOT_HEIGHT}>
                <rect
                  data-testid="rate-bar"
                  x={`${center}%`}
                  y={PLOT_HEIGHT - height}
                  height={rate === 0 ? 0 : height + BAR_RADIUS}
                  rx={BAR_RADIUS}
                  style={{ width: `min(1.5rem, ${columnWidth * 0.7}%)` }}
                  className={cn(
                    "-translate-x-1/2 [transform-box:fill-box] group-hover/hour:opacity-80",
                    isBest ? "fill-primary" : "fill-constellation",
                  )}
                />
              </svg>
              {/* 平常只標最高值，停留時改標該整點的數值 */}
              <text
                x={`${center}%`}
                y={BASELINE - height - 7}
                textAnchor="middle"
                className={cn(
                  "pointer-events-none fill-foreground text-sm font-bold group-hover/hour:opacity-100",
                  hour === highest
                    ? "group-hover/chart:not-group-hover/hour:opacity-0"
                    : "opacity-0",
                )}
              >
                {rate}
              </text>
              {Number(text.slice(0, 2)) % HOUR_LABEL_INTERVAL === 0 && (
                <text
                  x={`${center}%`}
                  y={CHART_HEIGHT - 2}
                  textAnchor="middle"
                  className="fill-muted-foreground"
                >
                  {text}
                </text>
              )}
            </g>
          );
        })}
        <line x2="100%" y1={BASELINE} y2={BASELINE} className="stroke-foreground" />
        {/* 月亮在地平線上的時段；用巢狀 svg 裁掉超出橫軸的部分 */}
        <svg y={MOON_TOP} width="100%" height="4">
          {moonlit.map(({ from, to }) => (
            <rect
              key={from.toISOString()}
              x={`${toPercent(from.getTime())}%`}
              width={`${toPercent(to.getTime()) - toPercent(from.getTime())}%`}
              height="4"
              className="fill-moon"
            />
          ))}
        </svg>
      </svg>
    </div>
  );
}

function ChartLegend({ hasMoon }: { hasMoon: boolean }) {
  const { t } = useTranslation("meteors");

  return (
    <ul
      data-md-skip
      className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground *:flex *:items-center *:gap-2"
    >
      <li>
        <span aria-hidden className="size-3 rounded-xs bg-primary" />
        {t("detail.chart.best")}
      </li>
      <li>
        <span aria-hidden className="size-3 rounded-xs bg-constellation" />
        {t("detail.chart.other")}
      </li>
      {hasMoon && (
        <li>
          <span aria-hidden className="h-1 w-4 bg-moon" />
          {t("detail.chart.moon")}
        </li>
      )}
    </ul>
  );
}

function RateTable({ hours, city }: { hours: ShowerHour[]; city: City }) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();

  function getAltitude(altitude: number): string {
    return altitude > 0 ? `${Math.round(altitude)}°` : t("detail.chart.belowHorizon");
  }

  return (
    <table
      aria-label={t("detail.chart.table")}
      className="mt-4 w-full text-left text-sm tabular-nums"
    >
      <thead className="text-xs text-muted-foreground sm:text-sm">
        <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:not-first:text-right *:not-last:pr-3">
          <th scope="col">{t("detail.chart.time")}</th>
          <th scope="col">{t("detail.chart.rate")}</th>
          <th scope="col">{t("detail.chart.radiantAltitude")}</th>
          <th scope="col">{t("detail.chart.moonAltitude")}</th>
        </tr>
      </thead>
      <tbody>
        {hours.map(({ time, rate, radiantAltitude, moonAltitude, isBest }) => (
          <tr
            key={time.toISOString()}
            className={cn(
              "border-b *:py-2 *:not-first:text-right *:not-last:pr-3",
              isBest && "font-bold",
            )}
          >
            <th scope="row" className={isBest ? "font-bold" : "font-normal"}>
              <time dateTime={time.toISOString()}>{formatTime(time, locale, city.timeZone)}</time>
            </th>
            <td>{rate}</td>
            <td>{getAltitude(radiantAltitude)}</td>
            <td>{getAltitude(moonAltitude)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
