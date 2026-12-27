import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type {
  ChartPoint,
  ConstellationId,
  NamedStarId,
  SkyChart,
} from "@/lib/astronomy/sky-chart.server";
import type { Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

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

export function SkyChartFigure({
  chart,
  moon,
  city,
}: {
  chart: SkyChart;
  moon: Tonight["moon"];
  city: City;
}) {
  const { t } = useTranslation(["home", "sky", "cities"]);
  const { locale } = useLocale();

  const moment = {
    date: formatDate(chart.time, locale, city.timeZone),
    time: formatTime(chart.time, locale, city.timeZone),
  };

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
  // 亮於 4 等的恆星（最暗的一級除外）；路徑格式為 `M x y h0`
  const visibleStars = chart.stars
    .slice(0, -1)
    .flatMap(({ path }) => [...path.matchAll(/M(\S+) (\S+)h0/g)])
    .map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
  const prominentLabels = labels.filter(
    ({ id, kind }) => kind === "body" || (PROMINENT_NAMES as Set<string>).has(id),
  );

  return (
    <figure className="@container mx-auto w-full max-w-160">
      <svg
        viewBox="-115 -115 230 230"
        role="img"
        aria-label={t("chart.label", { city: t(`cities:${city.id}`), ...moment })}
        className="block w-full"
      >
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
        {chart.planets.map(({ id, x, y }) => (
          <circle key={id} cx={x} cy={y} r="2" className="fill-planet stroke-sky" />
        ))}
        {chart.moon && <MoonMarker {...chart.moon} {...moon} />}
        {/* 字級以星圖座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */}
        <ChartLabels
          labels={prominentLabels}
          stars={visibleStars}
          fontSize={7.4}
          className="@min-[32.5rem]:hidden"
        />
        <ChartLabels
          labels={labels}
          stars={visibleStars}
          fontSize={4.5}
          className="hidden @min-[32.5rem]:block"
        />
      </svg>
      <figcaption className="mt-3 text-center text-sm text-balance text-muted-foreground">
        {/* 寬度不夠時在兩句之間換行 */}
        <span className="inline-block">{t("chart.moment", moment)}</span>{" "}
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
  fontSize,
  className,
}: {
  labels: ChartLabel[];
  stars: ChartPoint[];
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
        {placeLabels(labels, stars, fontSize).map(({ id, text, x, y, anchor, kind }) => (
          <text
            key={id}
            x={x}
            y={y}
            dy="0.36em"
            textAnchor={anchor}
            className={cn(
              "fill-foreground",
              kind === "body" && "font-bold",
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
