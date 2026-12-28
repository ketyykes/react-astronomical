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

export interface PolarMapData {
  areas: ProbabilityArea[];
  coastline: string;
  darkArea: string;
}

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

// 名稱放在標記的哪一側：斯堪地那維亞的三個地點靠得很近，要錯開；南半球的靠近地圖右緣，放左側。
// dy 以字級為單位
const LABELS: Record<AuroraPlaceId, { side: "left" | "right"; dy: number }> = {
  yellowknife: { side: "right", dy: 0 },
  fairbanks: { side: "right", dy: 0 },
  reykjavik: { side: "left", dy: 0.5 },
  tromso: { side: "right", dy: -0.4 },
  abisko: { side: "left", dy: -0.2 },
  rovaniemi: { side: "right", dy: 0.5 },
  queenstown: { side: "left", dy: 0 },
  hobart: { side: "left", dy: 0 },
};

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
          {places.map((place) => (
            <PlaceMarker
              key={place.id}
              place={place}
              hemisphere={hemisphere}
              isSelected={place.id === placeId}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

function PlaceMarker({
  place,
  hemisphere,
  isSelected,
}: {
  place: (typeof AURORA_PLACES)[number];
  hemisphere: Hemisphere;
  isSelected: boolean;
}) {
  const { t } = useTranslation("aurora");
  // 取整後，各瀏覽器與伺服器的三角函數末位不同也不會造成 hydration 不一致
  const { x, y } = projectToPolarMap(place, hemisphere);
  const { side, dy } = LABELS[place.id];
  const isLeft = side === "left";

  return (
    <g transform={`translate(${Math.round(x)} ${Math.round(y)})`}>
      {isSelected && (
        <g className="fill-none">
          <circle r="0.55em" strokeWidth="0.3em" className="stroke-background" />
          <circle r="0.55em" strokeWidth="0.1em" className="stroke-foreground" />
        </g>
      )}
      <circle
        r="0.27em"
        strokeWidth="0.1em"
        className="fill-foreground stroke-background [paint-order:stroke]"
      />
      <text
        x={isLeft ? "-0.75em" : "0.75em"}
        dy={`${dy + 0.35}em`}
        textAnchor={isLeft ? "end" : "start"}
        strokeWidth="0.25em"
        strokeLinejoin="round"
        className={cn(
          "fill-foreground stroke-background/80 [paint-order:stroke]",
          isSelected && "font-bold",
        )}
      >
        {t(`places.${place.id}`)}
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
