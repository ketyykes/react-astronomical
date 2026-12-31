import { cn } from "@react-astronomical/ui/lib/utils";
import type { ReactNode } from "react";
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

import { ChartFrame } from "./chart-frame";
import { ChartLabels, WELL_GROUP_STYLE } from "./chart-labels";
import { CHART_CAPTION_ID, ChartLinks } from "./chart-links";
import { ChartStars, getBrightStars, getVisibleStars } from "./chart-stars";
import { TURN_STYLE } from "./chart-turn";
import { type ChartLabel, MARKER_RADIUS, type PlacedLabel, placeLabels } from "./place-labels";
import { getTurningLabels } from "./turning-labels";

const MOON_RADIUS = 2.6;

const ARROW_LENGTH = 8;

// 輻射點的短線由內到外的半徑
const RADIANT_RADII = [3, 7];
const RADIANT_EXTRA_RADIUS = RADIANT_RADII[1] - MARKER_RADIUS;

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
 * radiant 為流星雨的輻射點，star 是文字用來說明位置的亮星，圖上一定會標名稱。
 * isInWell 時疊在首頁的井口上：不畫底色與外圈，固定使用深色；外層的 group/well 有 data-live 時恆星由即時畫面繪製，
 * 有 data-playing 時隱藏圖上的標示。
 * isTurning 時星圖依外層的 CSS 變數 CHART_TURN_VARIABLE 轉動，名稱保持正立。
 */
export function SkyChartFigure({
  chart,
  moon,
  city,
  label,
  caption,
  track,
  radiant,
  isInWell = false,
  isTurning = false,
}: {
  chart: SkyChart;
  moon: Pick<Tonight["moon"], "phase" | "illumination">;
  city: City;
  label: string;
  caption: string;
  track?: ChartTrack;
  radiant?: ChartPoint & { text: string; star?: ChartPoint & { id: string; text: string } };
  isInWell?: boolean;
  isTurning?: boolean;
}) {
  const { t } = useTranslation("sky");
  const { locale } = useLocale();

  const guideStar = radiant?.star;

  // 依重要性排列，位置不夠時後面的會被省略
  const labels: ChartLabel[] = [
    ...chart.planets.map((item) => ({
      ...item,
      kind: "body" as const,
      text: t(`planets.${item.id}`),
    })),
    ...(guideStar ? [{ ...guideStar, kind: "star" as const, isRequired: true }] : []),
    ...chart.namedStars
      .filter(({ id }) => id !== guideStar?.id)
      .map((item) => ({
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
  if (radiant) {
    const { x, y, text } = radiant;
    const extraRadius = RADIANT_EXTRA_RADIUS;
    labels.unshift({ id: "radiant", kind: "body", text, x, y, extraRadius });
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
  const brightStars = getBrightStars(chart.stars);
  const isProminent = ({ id, kind }: ChartLabel) =>
    kind === "track" ||
    kind === "body" ||
    id === guideStar?.id ||
    (PROMINENT_NAMES as Set<string>).has(id);
  const prominentLabels = labels.filter(isProminent);
  const getPlacedLabels = (items: ChartLabel[], fontSize: number) => {
    let placed = placeLabels(items, visibleStars, fontSize, track?.points, brightStars);
    if (isTurning) {
      // 轉動時放得下的名稱較少，優先保留容易辨認的；星座名稱能放的位置較少，排在可以換邊的恆星前面
      const getRank = (item: PlacedLabel) =>
        (isProminent(item) ? 0 : 2) + (item.kind === "star" ? 1 : 0);
      placed.sort((a, b) => getRank(a) - getRank(b));
      placed = getTurningLabels(items, placed, fontSize);
    }
    return { labels: placed, fontSize, isTurning, isInWell };
  };
  const narrow = getPlacedLabels(prominentLabels, 7.4);
  const wide = getPlacedLabels(labels, 4.5);

  return (
    <figure className="@container mx-auto w-full max-w-160">
      {/* 轉動時連結的外框會超出四角，裁掉才不會讓頁面可以橫向捲動 */}
      <div className={cn("relative", isTurning && "overflow-clip")}>
        <svg viewBox="-115 -115 230 230" role="img" aria-label={label} className="block w-full">
          <TurningGroup isTurning={isTurning}>
            {!isInWell && <ChartFrame />}
            <NightGroup isInWell={isInWell}>
              <path
                d={chart.constellationLines}
                vectorEffect="non-scaling-stroke"
                className={cn(
                  "fill-none stroke-constellation",
                  isInWell && "opacity-(--line-opacity)",
                )}
              />
              <ChartStars stars={chart.stars} />
              {track && <TrackLine {...track} />}
              {chart.planets.map(({ id, x, y }) => (
                <circle key={id} cx={x} cy={y} r="2" className="fill-planet stroke-sky" />
              ))}
              {chart.moon && <MoonMarker {...chart.moon} {...moon} />}
              {radiant && <RadiantMarker {...radiant} />}
              {/* 路標緊鄰輻射點時，不能被標記的短線蓋住 */}
              {guideStar && (
                <circle
                  cx={guideStar.x}
                  cy={guideStar.y}
                  r="1.7"
                  strokeWidth="4"
                  vectorEffect="non-scaling-stroke"
                  className="fill-star stroke-sky [paint-order:stroke]"
                />
              )}
            </NightGroup>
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
        <span className="inline-block group-data-playing/well:invisible print:visible!">
          {caption}
        </span>{" "}
        <span className="inline-block">{t(isTurning ? "turningOrientation" : "orientation")}</span>
      </figcaption>
    </figure>
  );
}

function TurningGroup({ isTurning, children }: { isTurning: boolean; children: ReactNode }) {
  return isTurning ? <g style={TURN_STYLE}>{children}</g> : children;
}

/** 井口裡的標示，固定使用深色主題 */
function NightGroup({ isInWell, children }: { isInWell: boolean; children: ReactNode }) {
  return isInWell ? <g className={WELL_GROUP_STYLE}>{children}</g> : children;
}

/** 過境路徑：起點與最高點為圓點，終點為箭頭，指向行進方向 */
function TrackLine({ points, start, peak, end }: ChartTrack) {
  // 線身只畫到箭尾；終點附近的點相距太近，也算不出方向
  const shaft = points.filter(({ x, y }) => Math.hypot(end.x - x, end.y - y) >= ARROW_LENGTH);
  const tail = shaft.at(-1) ?? start;
  const angle = Math.atan2(end.y - tail.y, end.x - tail.x);
  // 各瀏覽器與伺服器的三角函數末位可能不同，取到小數三位才不會造成 hydration 不一致
  const base = {
    x: (end.x - Math.cos(angle) * ARROW_LENGTH * 0.8).toFixed(3),
    y: (end.y - Math.sin(angle) * ARROW_LENGTH * 0.8).toFixed(3),
  };
  const line = `M${[...shaft, base].map(({ x, y }) => `${x} ${y}`).join(" ")}`;
  const arrow = {
    d: `M0 0L${-ARROW_LENGTH} -3.2L${-ARROW_LENGTH * 0.75} 0L${-ARROW_LENGTH} 3.2Z`,
    transform: `translate(${end.x} ${end.y}) rotate(${((angle * 180) / Math.PI).toFixed(3)})`,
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

/** 流星雨的輻射點：八條向外的短線，中間留空，看得到底下的星 */
function RadiantMarker({ x, y }: ChartPoint) {
  const [inner, outer] = RADIANT_RADII;
  const lines = `M0 ${-outer}V${-inner}M0 ${inner}V${outer}M${-outer} 0H${-inner}M${inner} 0H${outer}`;
  return (
    <g transform={`translate(${x} ${y})`} className="fill-none">
      {["stroke-sky", "stroke-primary"].map((className, index) => (
        <g key={className} strokeWidth={index === 0 ? 5 : 2.5} className={className}>
          <path d={lines} vectorEffect="non-scaling-stroke" />
          <path d={lines} transform="rotate(45)" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </g>
  );
}

/** 月相以受光面表示：盈月亮在西側（圖的右邊），虧月相反 */
function MoonMarker({
  x,
  y,
  phase,
  illumination,
}: { x: number; y: number } & Pick<Tonight["moon"], "phase" | "illumination">) {
  const isWaning = phase.startsWith("waning") || phase === "lastQuarter";
  // 伺服器與瀏覽器算出的末位小數可能不同，取三位才會一致
  const terminator = (MOON_RADIUS * Math.abs(1 - 2 * illumination)).toFixed(3);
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
