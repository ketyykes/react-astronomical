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
  ORBIT_MS,
  projectToMap,
  splitTrack,
} from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import land from "@/lib/world/land-path.json";

import { useStation } from "../station-context";
import { getRemainingMs } from "../track-range";

// 標記以外的部分每秒的變化小到看不出來，隔一段時間才重畫
const NIGHT_INTERVAL = 60_000;
const TRACK_INTERVAL = 10_000;

// 經線與緯線每 30 度一條
const GRID_STEP = MAP_HEIGHT / 6;
const GRID_PATH = [
  ...Array.from({ length: 11 }, (_, index) => `M${(index + 1) * GRID_STEP} 0V${MAP_HEIGHT}`),
  ...Array.from({ length: 5 }, (_, index) => `M0 ${(index + 1) * GRID_STEP}H${MAP_WIDTH}`),
].join("");

// 地圖與圖例共用同一組樣式
const DAY_STYLE = "fill-background dark:fill-constellation/60";
const NIGHT_STYLE = "fill-foreground/25 dark:fill-background";
const TRACK_STYLE = "fill-none stroke-planet";
const PAST_DASHES = "2 4";
const SWATCH_PATH = "M-11.5 -6.5H11.5V6.5H-11.5Z";

function getTransform(point: MapPoint) {
  // 各瀏覽器與伺服器的三角函數末位可能不同，取到小數兩位才不會造成 hydration 不一致
  // 太空站每秒約移動 0.1 至 0.2 個單位，換算後不到一個像素，因此不需要補間動畫
  return `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`;
}

function getPathData(segments: MapPoint[][]): string {
  return segments.map((segment) => `M${segment.map(({ x, y }) => `${x} ${y}`).join("L")}`).join("");
}

function floorTime(time: number, interval: number) {
  return Math.floor(time / interval) * interval;
}

/** 由軌跡與時刻（毫秒）畫出太空站的位置、前後各一圈的軌跡與夜晚的範圍；時刻超出軌跡時不畫太空站 */
export function WorldMap({ track, time, city }: { track: IssTrack; time: number; city: City }) {
  const { t } = useTranslation(["iss", "cities"]);
  const station = useStation();
  const hasStation = getRemainingMs(track, time) >= 0;

  return (
    <figure className="@container">
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={t(hasStation ? "now.map.label" : "now.map.labelWithoutStation", {
          station: station.name,
          city: t(`cities:${city.id}`),
        })}
        className="block w-full border border-foreground bg-background"
      >
        <path d={`M0 0H${MAP_WIDTH}V${MAP_HEIGHT}H0Z`} className={DAY_STYLE} />
        {/* 夜晚畫在陸地底下，深色主題的夜側才看得清楚外框 */}
        <Night time={floorTime(time, NIGHT_INTERVAL)} />
        <Land />
        {hasStation && <Tracks track={track} time={floorTime(time, TRACK_INTERVAL)} />}
        <g transform={getTransform(projectToMap(city))}>
          <CityMarker className="@min-[32rem]:scale-55" />
        </g>
        {hasStation && (
          <g
            data-testid="iss-marker"
            transform={getTransform(projectToMap(getIssPosition(track, time)))}
          >
            <IssMarker className="@min-[32rem]:scale-55" />
          </g>
        )}
      </svg>
      <figcaption data-md-skip>
        <ul
          aria-label={t("now.map.legend")}
          className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
        >
          {hasStation && (
            <LegendItem text={t("now.map.station", { station: station.name })}>
              <IssMarker className="scale-50" />
            </LegendItem>
          )}
          <LegendItem text={t(`cities:${city.id}`)}>
            <CityMarker className="scale-50" />
          </LegendItem>
          {hasStation && (
            <>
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
            </>
          )}
          <LegendItem text={t("now.map.day")}>
            <path d={SWATCH_PATH} className={cn(DAY_STYLE, "stroke-muted-foreground")} />
          </LegendItem>
          <LegendItem text={t("now.map.night")}>
            <path d={SWATCH_PATH} className={cn(NIGHT_STYLE, "stroke-muted-foreground")} />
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
        className="fill-constellation/20 stroke-muted-foreground/70"
      />
    </>
  );
});

const Night = memo(function Night({ time }: { time: number }) {
  return <path data-testid="night-area" d={getNightArea(time)} className={NIGHT_STYLE} />;
});

const Tracks = memo(function Tracks({ track, time }: { track: IssTrack; time: number }) {
  return (
    <>
      <TrackLine testId="past-track" segments={splitTrack(track, time - ORBIT_MS, time)} isPast />
      <TrackLine testId="next-track" segments={splitTrack(track, time, time + ORBIT_MS)} />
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
