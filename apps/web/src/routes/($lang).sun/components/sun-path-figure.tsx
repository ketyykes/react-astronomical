import { Fragment } from "react";
import { useTranslation } from "react-i18next";

import { ChartFrame } from "@/components/sky-chart/chart-frame";
import { ChartLabels } from "@/components/sky-chart/chart-labels";
import type { PlacedLabel } from "@/components/sky-chart/place-labels";
import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";
import type { SunDay, YearExtremes } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";

import { formatDirection } from "../sun-format";
import { getHourPoints, getSunPath, getSunPoint } from "../sun-path";

const MINUTE = 60_000;
// 和至日的路徑在正午相距不到這麼多時（圖的座標），兩條線幾乎重疊，不另外畫
const MIN_REFERENCE_GAP = 6;
// 文字離路徑的距離，與不超出圓形天空的半徑，以圖的座標為單位
const LABEL_GAP = 9;
const LABEL_RADIUS = 95;

const toPath = (points: ChartPoint[]) => `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`;
/** 某個高度上，圓形天空裡離左右邊緣最遠可以寫字的橫座標 */
const getLabelLimit = (y: number) => Math.sqrt(LABEL_RADIUS ** 2 - y ** 2);
/** 正午前後最高的點 */
const getMiddle = (points: ChartPoint[]) => points[Math.floor(points.length / 2)];

/** 太陽當天走過天空的路徑，畫在和星圖相同的圓形天空上 */
export function SunPathFigure({
  day,
  extremes,
  city,
  now,
  isToday,
}: {
  day: SunDay;
  extremes: YearExtremes;
  city: City;
  now: Date;
  isToday: boolean;
}) {
  const { t } = useTranslation(["sun", "cities", "common", "sky"]);
  const { locale } = useLocale();
  const format = (time: number) => formatTime(new Date(time), locale, city.timeZone);
  const formatDay = ({ date }: SunDay) => formatDate(new Date(date), locale, "UTC", "short");

  const path = getSunPath(day, city);
  const start = path[0];
  const end = path.at(-1)!;
  const middle = getMiddle(path);
  const { longestDay, shortestDay } = extremes;
  // 比較圖上的位置而不是仰角：赤道附近兩個至日的正午一樣高，但一個在北方、一個在南方
  const references = [longestDay, shortestDay]
    .map((reference) => ({ reference, points: getSunPath(reference, city) }))
    .filter(({ points }) => Math.abs(getMiddle(points).y - middle.y) > MIN_REFERENCE_GAP);

  // 路徑往南彎時文字放在上方，往北彎時放在下方，才不會壓在線上
  const side = middle.y > start.y ? -1 : 1;
  const labelY = start.y + side * LABEL_GAP;
  const labelX = Math.min(Math.abs(start.x) - 4, getLabelLimit(labelY));
  const labels: PlacedLabel[] = [
    {
      id: "sunrise",
      kind: "track",
      text: `${t("answer.sunrise")} ${format(day.morning.horizon)}`,
      x: -labelX,
      y: labelY,
      anchor: "start",
    },
    {
      id: "sunset",
      kind: "track",
      text: `${t("answer.sunset")} ${format(day.evening.horizon)}`,
      x: labelX,
      y: labelY,
      anchor: "end",
    },
    ...references.map(({ reference, points }): PlacedLabel => {
      const { x, y } = getMiddle(points);
      return {
        id: reference.date,
        kind: "constellation",
        text: formatDay(reference),
        x,
        // 寫在遠離當天路徑的一側
        y: y + Math.sign(y - middle.y) * 6,
        anchor: "middle",
      };
    }),
  ];

  const elapsedMs = useElapsedMs(now, MINUTE);
  const time = now.getTime() + elapsedMs;
  // 看的是今天而且太陽在地平線上時才有
  const current =
    isToday && time >= day.morning.horizon && time <= day.evening.horizon ? time : null;
  const direction = getNoonDirection(day, city);
  const values = {
    noon: format(day.noon),
    altitude: Math.round(day.noonAltitude),
    direction: t(`common:directions.${direction}`),
  };

  const captions = [
    t("path.caption", values),
    t("sky:orientation"),
    t(current === null ? "path.dots" : "path.dotsWithSun"),
    ...getReferenceText(),
  ];

  function getReferenceText(): string[] {
    const isDrawn = (reference: SunDay) => references.some((item) => item.reference === reference);
    const days = { longest: formatDay(longestDay), shortest: formatDay(shortestDay) };
    if (isDrawn(longestDay) && isDrawn(shortestDay)) return [t("path.references.both", days)];
    if (isDrawn(longestDay)) return [t("path.references.longest", days)];
    if (isDrawn(shortestDay)) return [t("path.references.shortest", days)];
    return [];
  }

  return (
    <figure className="@container mx-auto w-full max-w-160">
      <svg
        viewBox="-115 -115 230 230"
        role="img"
        aria-label={t("path.label", {
          ...values,
          city: t(`cities:${city.id}`),
          date: formatFullDate(new Date(day.date), locale, "UTC"),
          noonDirection: values.direction,
          sunrise: format(day.morning.horizon),
          sunset: format(day.evening.horizon),
          sunriseDirection: formatDirection(day.sunriseAzimuth, t),
          sunsetDirection: formatDirection(day.sunsetAzimuth, t),
        })}
        className="block w-full"
      >
        <ChartFrame />
        {references.map(({ reference, points }) => (
          <path
            key={reference.date}
            d={toPath(points)}
            vectorEffect="non-scaling-stroke"
            className="fill-none stroke-constellation"
          />
        ))}
        <path
          d={toPath(path)}
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-primary"
        />
        <g className="fill-primary">
          {getHourPoints(day, city).map(({ x, y }) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r="1.6" />
          ))}
          <circle cx={start.x} cy={start.y} r="2.4" />
          <circle cx={end.x} cy={end.y} r="2.4" />
        </g>
        {current !== null && <CurrentSun time={current} city={city} />}
        {/* 字級以圖的座標為單位，寬度不同時各用一組，與星圖相同 */}
        <ChartLabels labels={labels} fontSize={7.4} className="@min-[32.5rem]:hidden" />
        <ChartLabels labels={labels} fontSize={4.8} className="hidden @min-[32.5rem]:block" />
      </svg>
      <figcaption className="mt-3 text-center text-sm leading-relaxed text-balance text-muted-foreground">
        {/* 寬度不夠時在句子之間換行 */}
        {captions.map((caption, index) => (
          <Fragment key={caption}>
            {index > 0 && " "}
            <span className="inline-block">{caption}</span>
          </Fragment>
        ))}
      </figcaption>
    </figure>
  );
}

/** 中午的太陽在正南方或正北方；接近天頂時也依此判斷 */
function getNoonDirection(day: SunDay, city: City): "n" | "s" {
  return getSunPoint(day.noon, city).y > 0 ? "s" : "n";
}

/** 太陽現在的位置 */
function CurrentSun({ time, city }: { time: number; city: City }) {
  const { x, y } = getSunPoint(time, city);
  return (
    <circle
      data-testid="current-sun"
      cx={x}
      cy={y}
      r="5"
      strokeWidth="1.5"
      className="fill-moon stroke-sky"
    />
  );
}
