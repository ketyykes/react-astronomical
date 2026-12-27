import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type {
  ChartPoint,
  ChartTrack,
  ConstellationId,
  NamedStarId,
  SkyChart,
} from "@/lib/astronomy/sky-chart.server";
import type { Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import { type ChartLabel, placeLabels } from "./place-labels";

// 仰角 30 與 60 度在立體投影上的半徑：100 × tan(天頂距 / 2)
const ALTITUDE_RADII = [57.7, 26.8];

const CARDINALS = [
  { id: "n", x: 0, y: -109.5 },
  { id: "e", x: -109.5, y: 0 },
  { id: "s", x: 0, y: 109.5 },
  { id: "w", x: 109.5, y: 0 },
] as const;

// 各級恆星的直徑，順序與 chart.stars 相同（由亮到暗）
const STAR_DIAMETERS = [3.4, 2.5, 1.7, 1.15, 0.75];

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
 */
export function SkyChartFigure({
  chart,
  moon,
  city,
  label,
  caption,
  track,
}: {
  chart: SkyChart;
  moon: Tonight["moon"];
  city: City;
  label: string;
  caption: string;
  track?: ChartTrack;
}) {
  const { t } = useTranslation(["home", "sky"]);
  const { locale } = useLocale();

  // 依重要性排列，位置不夠時後面的會被省略
  const labels: ChartLabel[] = [
    ...chart.planets.map((item) => ({
      ...item,
      kind: "body" as const,
      text: t(`sky:planets.${item.id}`),
    })),
    ...chart.namedStars.map((item) => ({
      ...item,
      kind: "star" as const,
      text: t(`sky:stars.${item.id}`),
    })),
    ...chart.constellationLabels.map((item) => ({
      ...item,
      kind: "constellation" as const,
      text: t(`sky:constellations.${item.id}`),
    })),
  ];
  if (chart.moon) {
    labels.unshift({ id: "moon", kind: "body", text: t("sky:moon"), ...chart.moon });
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
  // 亮於 4 等的恆星（最暗的一級除外）；路徑格式為 `M x y h0`
  const visibleStars = chart.stars
    .slice(0, -1)
    .flatMap(({ path }) => [...path.matchAll(/M(\S+) (\S+)h0/g)])
    .map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
  const prominentLabels = labels.filter(
    ({ id, kind }) =>
      kind === "track" || kind === "body" || (PROMINENT_NAMES as Set<string>).has(id),
  );

  return (
    <figure className="@container mx-auto w-full max-w-160">
      <svg viewBox="-115 -115 230 230" role="img" aria-label={label} className="block w-full">
        <ChartFrame />
        <path
          d={chart.constellationLines}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-constellation"
        />
        <g className="fill-none stroke-star" strokeLinecap="round">
          {chart.stars.map(({ magnitude, path }, index) => (
            <path key={magnitude} d={path} strokeWidth={STAR_DIAMETERS[index]} />
          ))}
        </g>
        {track && <TrackLine {...track} />}
        {chart.planets.map(({ id, x, y }) => (
          <circle key={id} cx={x} cy={y} r="2" className="fill-planet stroke-sky" />
        ))}
        {chart.moon && <MoonMarker {...chart.moon} {...moon} />}
        {/* 字級以星圖座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */}
        <ChartLabels
          labels={prominentLabels}
          stars={visibleStars}
          track={track?.points}
          fontSize={7.4}
          className="@min-[32.5rem]:hidden"
        />
        <ChartLabels
          labels={labels}
          stars={visibleStars}
          track={track?.points}
          fontSize={4.5}
          className="hidden @min-[32.5rem]:block"
        />
      </svg>
      <figcaption className="mt-3 text-center text-sm text-balance text-muted-foreground">
        {/* 寬度不夠時在兩句之間換行 */}
        <span className="inline-block">{caption}</span>{" "}
        <span className="inline-block">{t("chart.orientation")}</span>
      </figcaption>
    </figure>
  );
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

function ChartLabels({
  labels,
  stars,
  track,
  fontSize,
  className,
}: {
  labels: ChartLabel[];
  stars: ChartPoint[];
  track?: ChartPoint[];
  fontSize: number;
  className: string;
}) {
  const { t } = useTranslation("sky");

  return (
    <g fontSize={fontSize} className={className}>
      {CARDINALS.map(({ id, x, y }) => (
        <text key={id} x={x} y={y} dy="0.36em" textAnchor="middle" className="fill-foreground">
          {t(`directions.${id}`)}
        </text>
      ))}
      {/* 文字外圍描一圈底色，壓在連線上仍看得清楚 */}
      <g
        strokeWidth={fontSize / 4}
        strokeLinejoin="round"
        className="stroke-sky [paint-order:stroke]"
      >
        {placeLabels(labels, stars, fontSize, track).map(({ id, text, x, y, anchor, kind }) => (
          <text
            key={id}
            x={x}
            y={y}
            dy="0.36em"
            textAnchor={anchor}
            className={cn(
              "fill-foreground",
              (kind === "track" || kind === "body") && "font-bold",
              kind === "constellation" && "fill-muted-foreground",
            )}
          >
            {text}
          </text>
        ))}
      </g>
    </g>
  );
}
