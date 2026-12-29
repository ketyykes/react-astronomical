import { cn } from "@react-astronomical/ui/lib/utils";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import type { ProbabilityArea } from "@/lib/aurora/aurora-map.server";
import { AURORA_PLACES, type AuroraPlaceId } from "@/lib/aurora/places";
import {
  type Hemisphere,
  POLAR_MAP_RADIUS,
  PROBABILITY_LEVELS,
  projectToPolarMap,
} from "@/lib/aurora/polar-map";

import { placeNames } from "../place-names";

export interface PolarMapData {
  areas: ProbabilityArea[];
  coastline: string;
  darkArea: string;
}

// 名稱移到標記的斜上方或斜下方時，引線的水平長度（地圖的單位）
const LEADER_WIDTH = 28;
// 緯度 50、60、70、80 度
const LATITUDE_RADII = [400, 300, 200, 100];

// 地圖與圖例共用同一組樣式：亮色主題機率愈高顏色愈深，深色主題則愈亮；夜視模式只能用紅色
const PALETTE =
  "[--aurora-low:oklch(0.82_0.11_165)] [--aurora-high:oklch(0.32_0.1_165)] dark:[--aurora-low:oklch(0.47_0.1_165)] dark:[--aurora-high:oklch(0.96_0.13_140)] [.night_&]:[--aurora-low:rgb(125_0_0)] [.night_&]:[--aurora-high:rgb(255_0_0)]";
const DAY_STYLE = "fill-background dark:fill-constellation/45 [.night_&]:fill-constellation/20";
const DARK_STYLE = "fill-foreground/20 dark:fill-background";

function getLevelColor(level: number) {
  const ratio = PROBABILITY_LEVELS.indexOf(level) / (PROBABILITY_LEVELS.length - 1);
  return `color-mix(in oklab, var(--aurora-high) ${ratio * 100}%, var(--aurora-low))`;
}

// 斯堪地那維亞的 7 個地點擠在一起，全部寫上名稱會互相遮住，因此只寫所選的地點，以及這幾個放得下的；其他只有標記
const LANDMARKS: AuroraPlaceId[] = [
  "yellowknife",
  "fairbanks",
  "reykjavik",
  "tromso",
  "queenstown",
  "hobart",
];

/** 以極點為中心的極光機率地圖；time 是機率對應的時刻，只用在替代文字 */
export function PolarMap({
  map,
  hemisphere,
  placeId,
  time,
}: {
  map: PolarMapData;
  hemisphere: Hemisphere;
  placeId: AuroraPlaceId;
  time: string;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();
  const id = useId();
  const clipId = `${id}-clip`;
  const coastlineId = `${id}-coastline`;
  const { areas, coastline, darkArea } = map;

  const places = AURORA_PLACES.filter(({ latitude }) => latitude > 0 === (hemisphere === "north"));
  const label = t(`map.label.${hemisphere}`, {
    time,
    places: new Intl.ListFormat(locale).format(places.map((place) => t(`places.${place.id}`))),
  });
  // 取整後，各瀏覽器與伺服器的三角函數末位不同也不會造成 hydration 不一致
  const points = places.map((place) => {
    const { x, y } = projectToPolarMap(place, hemisphere);
    return { id: place.id, x: Math.round(x), y: Math.round(y) };
  });
  const names = placeNames(
    points.map((point) => ({ ...point, name: t(`places.${point.id}`) })),
    [placeId, ...LANDMARKS.filter((id) => id !== placeId)],
  );
  const highest = areas.at(-1)?.minProbability;
  const summary = highest ? t("map.highest", { percent: highest }) : t("map.low");

  return (
    <div className="@container">
      <svg
        viewBox={`${-POLAR_MAP_RADIUS} ${-POLAR_MAP_RADIUS} ${POLAR_MAP_RADIUS * 2} ${POLAR_MAP_RADIUS * 2}`}
        role="img"
        aria-label={`${label} ${summary}`}
        className={cn("block w-full overflow-visible", PALETTE)}
      >
        <defs>
          <clipPath id={clipId}>
            <circle r={POLAR_MAP_RADIUS} />
          </clipPath>
          <path id={coastlineId} d={coastline} />
        </defs>
        <circle r={POLAR_MAP_RADIUS} className="fill-background" />
        <g clipPath={`url(#${clipId})`}>
          <circle r={POLAR_MAP_RADIUS} className={DAY_STYLE} />
          <path data-testid="dark-area" d={darkArea} fillRule="evenodd" className={DARK_STYLE} />
          <use href={`#${coastlineId}`} className="fill-constellation/25" />
          {/* 高級距的範圍包含在低級距之內，由低到高疊上去 */}
          {areas.map(({ minProbability, path }) => (
            <path
              key={minProbability}
              data-probability={minProbability}
              d={path}
              fillRule="evenodd"
              style={{ fill: getLevelColor(minProbability) }}
              className="opacity-85"
            />
          ))}
          <use
            href={`#${coastlineId}`}
            className="fill-none stroke-foreground/55 stroke-[2.5] @min-[26rem]:stroke-[1.6]"
          />
          <g className="fill-none stroke-foreground/15 stroke-[2.5] @min-[26rem]:stroke-[1.6]">
            {LATITUDE_RADII.map((radius) => (
              <circle key={radius} r={radius} />
            ))}
          </g>
        </g>
        <circle
          r={POLAR_MAP_RADIUS}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-foreground"
        />
        {/* 字級是地圖座標的單位，依地圖寬度調整後，實際看到的大小才會相近 */}
        <g className="text-[42px] @min-[26rem]:text-[29px] @min-[34rem]:text-[24px]">
          {points.map((point) => (
            <PlaceMarker key={point.id} {...point} isSelected={point.id === placeId} />
          ))}
          {/* 名稱最後畫，才不會被旁邊的標記蓋住 */}
          {names.map((name) => (
            <PlaceName key={name.id} {...name} isSelected={name.id === placeId} />
          ))}
        </g>
      </svg>
    </div>
  );
}

function PlaceMarker({ x, y, isSelected }: { x: number; y: number; isSelected: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {isSelected && (
        <g className="fill-none">
          <circle r="0.55em" strokeWidth="0.3em" className="stroke-background" />
          <circle r="0.55em" strokeWidth="0.1em" className="stroke-foreground" />
        </g>
      )}
      <circle
        data-testid="place-marker"
        r="0.27em"
        strokeWidth="0.1em"
        className="fill-foreground stroke-background [paint-order:stroke]"
      />
    </g>
  );
}

function PlaceName({
  name,
  x,
  y,
  side,
  shift,
  isSelected,
}: ReturnType<typeof placeNames>[number] & { isSelected: boolean }) {
  const direction = side === "left" ? -1 : 1;

  return (
    <g transform={`translate(${x} ${y})`}>
      {shift !== 0 && (
        <line
          // 從所選地點的外圈開始
          x1={direction * LEADER_WIDTH * 0.35}
          y1={shift * 0.35}
          x2={direction * LEADER_WIDTH}
          y2={shift}
          strokeWidth="3"
          className="stroke-foreground"
        />
      )}
      <text
        // 有引線時接在引線的末端，不隨字級移動
        x={shift === 0 ? `${direction * 0.75}em` : direction * (LEADER_WIDTH + 6)}
        y={shift}
        dy="0.35em"
        textAnchor={side === "left" ? "end" : "start"}
        strokeWidth="0.25em"
        strokeLinejoin="round"
        className={cn(
          "fill-foreground stroke-background/80 [paint-order:stroke]",
          isSelected && "font-bold",
        )}
      >
        {name}
      </text>
    </g>
  );
}

/** 色階標出每一級的最低機率 */
export function PolarMapLegend() {
  const { t } = useTranslation("aurora");

  return (
    <div data-md-skip className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div className="grow">
        <p>{t("map.probability")}</p>
        <ul className={cn("mt-1 flex max-w-80 tabular-nums", PALETTE)}>
          {PROBABILITY_LEVELS.map((level) => (
            <li key={level} className="flex-1">
              <span
                aria-hidden
                className="block h-3"
                style={{ backgroundColor: getLevelColor(level) }}
              />
              <span className="mt-1 block text-xs">{level}+</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="flex items-center gap-2">
        <svg viewBox="0 0 24 14" aria-hidden className="h-3.5 w-6">
          <path d="M0.5 0.5H23.5V13.5H0.5Z" className={cn(DARK_STYLE, "stroke-muted-foreground")} />
        </svg>
        {t("map.dark")}
      </p>
    </div>
  );
}
