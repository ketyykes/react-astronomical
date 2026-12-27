import { cn } from "@react-astronomical/ui/lib/utils";
import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import {
  getIssPosition,
  getNightArea,
  type IssTrack,
  MAP_HEIGHT,
  MAP_WIDTH,
  type MapPoint,
  projectToMap,
  splitTrack,
} from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import land from "@/lib/world/land-path.json";

// 繞地球一圈的時間
const ORBIT_MS = 93 * 60_000;

// 經線與緯線每 30 度一條
const GRID_STEP = MAP_HEIGHT / 6;
const GRID_PATH = [
  ...Array.from({ length: 11 }, (_, index) => `M${(index + 1) * GRID_STEP} 0V${MAP_HEIGHT}`),
  ...Array.from({ length: 5 }, (_, index) => `M0 ${(index + 1) * GRID_STEP}H${MAP_WIDTH}`),
].join("");

// 地圖與圖例共用同一組樣式
const NIGHT_STYLE = "fill-constellation/30 dark:fill-background/75";
const TRACK_STYLE = "fill-none stroke-planet";
const PAST_DASHES = "2 4";

function getTransform(point: MapPoint) {
  // 各瀏覽器與伺服器的三角函數末位可能不同，取到小數一位才不會造成 hydration 不一致
  return `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`;
}

function getPathData(segments: MapPoint[][]): string {
  return segments.map((segment) => `M${segment.map(({ x, y }) => `${x} ${y}`).join("L")}`).join("");
}

/** 由軌跡與時刻（毫秒）畫出太空站的位置、前後各一圈的軌跡與夜晚的範圍 */
export function WorldMap({ track, time, city }: { track: IssTrack; time: number; city: City }) {
  const { t } = useTranslation(["iss", "cities"]);

  return (
    <figure className="@container">
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={t("now.map.label", { city: t(`cities:${city.id}`) })}
        className="block w-full border border-foreground"
      >
        <path d={`M0 0H${MAP_WIDTH}V${MAP_HEIGHT}H0Z`} className="fill-secondary" />
        {/* 夜晚畫在陸地底下，深色主題的夜側才看得清楚外框 */}
        <path d={getNightArea(time)} className={NIGHT_STYLE} />
        <Land />
        <TrackLine testId="past-track" segments={splitTrack(track, time - ORBIT_MS, time)} isPast />
        <TrackLine testId="next-track" segments={splitTrack(track, time, time + ORBIT_MS)} />
        <g transform={getTransform(projectToMap(city))}>
          <CityMarker className="@min-[32rem]:scale-55" />
        </g>
        <g
          data-testid="iss-marker"
          transform={getTransform(projectToMap(getIssPosition(track, time)))}
        >
          <IssMarker className="@min-[32rem]:scale-55" />
        </g>
      </svg>
      <figcaption data-md-skip>
        <ul
          aria-label={t("now.map.legend")}
          className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
        >
          <LegendItem text={t("now.map.station")}>
            <IssMarker className="scale-50" />
          </LegendItem>
          <LegendItem text={t(`cities:${city.id}`)}>
            <CityMarker className="scale-50" />
          </LegendItem>
          <LegendItem text={t("now.map.past")}>
            <path
              d="M-12 0H12"
              strokeWidth="1.5"
              strokeDasharray={PAST_DASHES}
              className={TRACK_STYLE}
            />
          </LegendItem>
          <LegendItem text={t("now.map.next")}>
            <path d="M-12 0H12" strokeWidth="1.5" className={TRACK_STYLE} />
          </LegendItem>
          <LegendItem text={t("now.map.night")}>
            <path d="M-11.5 -6.5H11.5V6.5H-11.5Z" className="fill-secondary" />
            <path d="M-11.5 -6.5H11.5V6.5H-11.5Z" className={cn(NIGHT_STYLE, "stroke-border")} />
          </LegendItem>
        </ul>
      </figcaption>
    </figure>
  );
}

// 陸地不隨時間改變，時刻更新時不必重畫
const Land = memo(function Land() {
  return (
    <>
      <path
        d={GRID_PATH}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-constellation/25"
      />
      <path
        d={land.path}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        className="fill-constellation/20 stroke-constellation"
      />
    </>
  );
});

function TrackLine({
  testId,
  segments,
  isPast = false,
}: {
  testId: string;
  segments: MapPoint[][];
  isPast?: boolean;
}) {
  return (
    <path
      data-testid={testId}
      d={getPathData(segments)}
      vectorEffect="non-scaling-stroke"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeDasharray={isPast ? PAST_DASHES : undefined}
      className={TRACK_STYLE}
    />
  );
}

// 標記的原尺寸供窄螢幕的地圖使用，寬地圖與圖例再縮小，實際看到的大小才會相近

function IssMarker({ className }: { className: string }) {
  return (
    <g className={className}>
      <circle r="17" strokeWidth="2.5" className="fill-planet/20 stroke-planet" />
      <circle r="8" className="fill-planet" />
    </g>
  );
}

function CityMarker({ className }: { className: string }) {
  return (
    <path
      d="M0 -11L11 0L0 11L-11 0Z"
      strokeWidth="3.5"
      className={cn("fill-secondary stroke-foreground", className)}
    />
  );
}

function LegendItem({ text, children }: { text: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="-12 -10 24 20" aria-hidden="true" className="h-5 w-6 shrink-0">
        {children}
      </svg>
      {text}
    </li>
  );
}
