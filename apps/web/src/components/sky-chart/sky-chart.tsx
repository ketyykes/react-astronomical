import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type {
  ChartTrack,
  ConstellationId,
  NamedStarId,
  SkyChart,
} from "@/lib/astronomy/sky-chart.server";
import type { Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import { ChartLabels } from "./chart-labels";
import { CHART_CAPTION_ID, ChartLinks } from "./chart-links";
import { ChartStars, getVisibleStars } from "./chart-stars";
import { TURN_STYLE } from "./chart-turn";
import { type ChartLabel, type PlacedLabel, placeLabels } from "./place-labels";
import { getTurningLabels } from "./turning-labels";

// 仰角 30 與 60 度在立體投影上的半徑：100 × tan(天頂距 / 2)
const ALTITUDE_RADII = [57.7, 26.8];

const MOON_RADIUS = 2.6;

const ARROW_LENGTH = 8;

// 星圖太窄時只標示容易辨認的星座與亮星
const PROMINENT_NAMES = new Set<ConstellationId | NamedStarId>([
  "ori",
  "uma",
  "cas",
  "cyg",
  "leo",
  "sco",
  "sgr",
  "peg",
  "cru",
  "polaris",
  "sirius",
  "vega",
  "arcturus",
  "canopus",
]);

/**
 * 仰望的全天星圖。label 為圖的無障礙名稱，caption 為圖說的第一句（後面會接方位說明）；
 * track 為過境路徑，時刻以 city 的當地時間標示，文字等價內容由頁面提供。
 * isTurning 時星圖依 chartRef 上的 CSS 變數 CHART_TURN_VARIABLE 轉動，名稱保持正立。
 */
export function SkyChartFigure({
  chart,
  moon,
  city,
  label,
  caption,
  track,
  chartRef,
  isTurning = false,
}: {
  chart: SkyChart;
  moon: Tonight["moon"];
  city: City;
  label: string;
  caption: string;
  track?: ChartTrack;
  chartRef?: Ref<HTMLDivElement>;
  isTurning?: boolean;
}) {
  const { t } = useTranslation("sky");
  const { locale } = useLocale();

  // 依重要性排列，位置不夠時後面的會被省略
  const labels: ChartLabel[] = [
    ...chart.planets.map((item) => ({
      ...item,
      kind: "body" as const,
      text: t(`planets.${item.id}`),
    })),
    ...chart.namedStars.map((item) => ({
      ...item,
      kind: "star" as const,
      text: t(`stars.${item.id}`),
    })),
    ...chart.constellationLabels.map((item) => ({
      ...item,
      kind: "constellation" as const,
      text: t(`constellations.${item.id}`),
    })),
  ];
  if (chart.moon) {
    labels.unshift({ id: "moon", kind: "body", text: t("moon"), ...chart.moon });
  }
  if (track) {
    const { start, peak, end } = track;
    // 最高點夾在路徑中間，能放文字的位置最少，因此排在最前面
    const markers = [
      { id: "track-peak", marker: peak },
      { id: "track-start", marker: start },
      { id: "track-end", marker: end },
    ];
    labels.unshift(
      ...markers.flatMap(({ id, marker }) => {
        if (!marker) return [];
        const { time, x, y } = marker;
        return [
          { id, kind: "track" as const, text: formatTime(time, locale, city.timeZone), x, y },
        ];
      }),
    );
  }
  const visibleStars = getVisibleStars(chart.stars);
  const isProminent = ({ id, kind }: ChartLabel) =>
    kind === "track" || kind === "body" || (PROMINENT_NAMES as Set<string>).has(id);
  const prominentLabels = labels.filter(isProminent);
  const getPlacedLabels = (items: ChartLabel[], fontSize: number) => {
    let placed = placeLabels(items, visibleStars, fontSize, track?.points);
    if (isTurning) {
      // 轉動時放得下的名稱較少，優先保留容易辨認的；星座名稱能放的位置較少，排在可以換邊的恆星前面
      const getRank = (item: PlacedLabel) =>
        (isProminent(item) ? 0 : 2) + (item.kind === "star" ? 1 : 0);
      placed.sort((a, b) => getRank(a) - getRank(b));
      placed = getTurningLabels(items, placed, fontSize);
    }
    return { labels: placed, fontSize, isTurning };
  };
  const narrow = getPlacedLabels(prominentLabels, 7.4);
  const wide = getPlacedLabels(labels, 4.5);

  return (
    <figure className="@container mx-auto w-full max-w-160">
      {/* 轉動時連結的外框會超出四角，裁掉才不會讓頁面可以橫向捲動 */}
      <div ref={chartRef} className={cn("relative", isTurning && "overflow-clip")}>
        <svg viewBox="-115 -115 230 230" role="img" aria-label={label} className="block w-full">
          <TurningGroup isTurning={isTurning}>
            <ChartFrame />
            <path
              d={chart.constellationLines}
              vectorEffect="non-scaling-stroke"
              className="fill-none stroke-constellation"
            />
            <ChartStars stars={chart.stars} />
            {track && <TrackLine {...track} />}
            {chart.planets.map(({ id, x, y }) => (
              <circle key={id} cx={x} cy={y} r="2" className="fill-planet stroke-sky" />
            ))}
            {chart.moon && <MoonMarker {...chart.moon} {...moon} />}
            {/* 字級以星圖座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */}
            <ChartLabels {...narrow} className="@min-[32.5rem]:hidden" />
            <ChartLabels {...wide} className="hidden @min-[32.5rem]:block" />
          </TurningGroup>
        </svg>
        <ChartLinks {...narrow} className="@min-[32.5rem]:hidden" />
        <ChartLinks {...wide} className="hidden @min-[32.5rem]:block" />
      </div>
      <figcaption
        id={CHART_CAPTION_ID}
        tabIndex={-1}
        className="mt-3 outline-none text-center text-sm text-balance text-muted-foreground"
      >
        {/* 寬度不夠時在兩句之間換行 */}
        <span className="inline-block">{caption}</span>{" "}
        <span className="inline-block">{t(isTurning ? "turningOrientation" : "orientation")}</span>
      </figcaption>
    </figure>
  );
}

function TurningGroup({ isTurning, children }: { isTurning: boolean; children: ReactNode }) {
  return isTurning ? <g style={TURN_STYLE}>{children}</g> : children;
}

/** 星圖底色、仰角同心圓、外圈雙線與每 10 度的方位刻度 */
function ChartFrame() {
  return (
    <>
      <circle r="100" className="fill-sky" />
      <g className="fill-none stroke-constellation/45">
        {ALTITUDE_RADII.map((radius) => (
          <circle key={radius} r={radius} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <g className="fill-none stroke-foreground">
        <circle r="100" vectorEffect="non-scaling-stroke" />
        <circle r="103" vectorEffect="non-scaling-stroke" />
        {/* 以虛線畫刻度：一圈長度設為 360，每 10 度與每 30 度各一短線。
            起點移到兩個刻度之間，避免接縫處出現重複的短線 */}
        <circle
          r="101.5"
          strokeWidth="3"
          pathLength="360"
          strokeDasharray="0.25 9.75"
          strokeDashoffset="-4.875"
          transform="rotate(5)"
        />
        <circle
          r="104"
          strokeWidth="2"
          pathLength="360"
          strokeDasharray="0.25 29.75"
          strokeDashoffset="-24.875"
          transform="rotate(5)"
        />
      </g>
    </>
  );
}

/** 過境路徑：起點與最高點為圓點，終點為箭頭，指向行進方向 */
function TrackLine({ points, start, peak, end }: ChartTrack) {
  // 線身只畫到箭尾；終點附近的點相距太近，也算不出方向
  const shaft = points.filter(({ x, y }) => Math.hypot(end.x - x, end.y - y) >= ARROW_LENGTH);
  const tail = shaft.at(-1) ?? start;
  const angle = Math.atan2(end.y - tail.y, end.x - tail.x);
  const base = {
    x: end.x - Math.cos(angle) * ARROW_LENGTH * 0.8,
    y: end.y - Math.sin(angle) * ARROW_LENGTH * 0.8,
  };
  const line = `M${[...shaft, base].map(({ x, y }) => `${x} ${y}`).join(" ")}`;
  const arrow = {
    d: `M0 0L${-ARROW_LENGTH} -3.2L${-ARROW_LENGTH * 0.75} 0L${-ARROW_LENGTH} 3.2Z`,
    transform: `translate(${end.x} ${end.y}) rotate(${(angle * 180) / Math.PI})`,
  };

  return (
    <>
      {/* 先描一圈底色，與底下的星座線分開 */}
      <g className="fill-none stroke-sky">
        <path d={line} strokeWidth="5" vectorEffect="non-scaling-stroke" />
        <path {...arrow} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </g>
      <path
        d={line}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-primary"
      />
      <g className="fill-primary">
        <circle cx={start.x} cy={start.y} r="2" />
        {peak && <circle cx={peak.x} cy={peak.y} r="2.2" className="stroke-sky" />}
        <path {...arrow} />
      </g>
    </>
  );
}

/** 月相以受光面表示：盈月亮在西側（圖的右邊），虧月相反 */
function MoonMarker({ x, y, phase, illumination }: { x: number; y: number } & Tonight["moon"]) {
  const isWaning = phase.startsWith("waning") || phase === "lastQuarter";
  const terminator = MOON_RADIUS * Math.abs(1 - 2 * illumination);
  const sweep = illumination > 0.5 ? 1 : 0;

  return (
    <g transform={`translate(${x} ${y})${isWaning ? " scale(-1 1)" : ""}`}>
      <circle r={MOON_RADIUS} vectorEffect="non-scaling-stroke" className="fill-sky stroke-moon" />
      <path
        d={`M0 ${-MOON_RADIUS}A${MOON_RADIUS} ${MOON_RADIUS} 0 0 1 0 ${MOON_RADIUS}A${terminator} ${MOON_RADIUS} 0 0 ${sweep} 0 ${-MOON_RADIUS}`}
        className="fill-moon"
      />
    </g>
  );
}
