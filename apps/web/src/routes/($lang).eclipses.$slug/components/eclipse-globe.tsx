import { cn } from "@react-astronomical/ui/lib/utils";
import {
  type KeyboardEvent,
  memo,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useId,
  useMemo,
} from "react";
import { useTranslation } from "react-i18next";

import type { GeoPoint } from "@/lib/astronomy/iss-track";
import type { City } from "@/lib/cities";
import { formatDuration } from "@/lib/eclipse-format";
import { getShadowOutline } from "@/lib/eclipse-map/besselian";
import type { EclipseMapView } from "@/lib/eclipse-map/eclipse-map.server";
import { createGlobeProjection, GLOBE_RADIUS } from "@/lib/eclipse-map/globe-projection";

import { layoutLabels, type MapLabel } from "../map-labels";

// 邊緣的線寬與標記不要被裁掉
const HALF_VIEW = GLOBE_RADIUS + 10;
export const ZOOM = 4;

const ARROW_STEPS: Record<string, [latitude: number, longitude: number]> = {
  ArrowUp: [1, 0],
  ArrowDown: [-1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

// 有即時的地球時，由它畫出陸地
const STATIC_LAYER =
  "effects:transition-opacity effects:duration-700 group-data-live/space:opacity-0 print:opacity-100! print:transition-none!";

// 地圖與圖例共用同一組樣式
const BAND_STYLE = "fill-planet/80";
const LEVEL_STYLE = "fill-none stroke-foreground/45";
// 即時的地面有亮有暗，線條要亮一點並加上深色的邊；列印時維持靜態版的樣子
const LIVE_LINE_STYLE =
  "group-data-live/space:not-print:drop-shadow-[0_0_1.5px_rgb(0_0_0)] group-data-live/space:not-print:stroke-foreground/80";
const PENUMBRA_STYLE = "fill-foreground/20 stroke-foreground/60 dark:fill-black/45";
const UMBRA_STYLE = "fill-foreground stroke-foreground dark:fill-black dark:stroke-black";

/** 地圖目前看得到的範圍：左上角與邊長，地球半徑是 GLOBE_RADIUS；focus 是放大時的中心 */
export function getMapArea(center: GeoPoint, focus: GeoPoint | null) {
  if (!focus) return { x: -HALF_VIEW, y: -HALF_VIEW, size: 2 * HALF_VIEW };
  const { x, y } = createGlobeProjection(center).project(focus);
  const half = HALF_VIEW / ZOOM;
  const clamp = (value: number) =>
    Math.round(Math.min(HALF_VIEW - half, Math.max(half - HALF_VIEW, value)) - half);
  return { x: clamp(x), y: clamp(y), size: 2 * half };
}

type Projection = ReturnType<typeof createGlobeProjection>;

function toPath(points: GeoPoint[], project: Projection["project"]): string {
  const steps = points.map((point) => {
    const { x, y } = project(point);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${steps.join("L")}Z`;
}

/** 朝向日食的半個地球：全食帶、等遮蔽線、月影與可移動的標記；stageRef 是底下放即時地球的地方 */
export function EclipseGlobe({
  stageRef,
  map,
  city,
  minute,
  place,
  focus,
  label,
  markerLabel,
  onPlaceChange,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  map: EclipseMapView;
  city: City;
  minute: number;
  place: GeoPoint;
  focus: GeoPoint | null;
  label: string;
  markerLabel: string;
  onPlaceChange: (place: GeoPoint) => void;
}) {
  const clipId = useId();
  const { center } = map;
  const projection = useMemo(() => createGlobeProjection(center), [center]);
  const { project, unproject } = projection;
  const marker = project(place);
  const scale = focus ? 1 / ZOOM : 1;
  const view = getMapArea(center, focus);

  function handleClick(event: MouseEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const point = unproject({
      x: view.x + ((event.clientX - box.left) / box.width) * view.size,
      y: view.y + ((event.clientY - box.top) / box.height) * view.size,
    });
    if (point) {
      onPlaceChange(point);
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    // 標記在地球背面時看不到怎麼移動，由地圖中央開始
    const from = marker.isFront ? place : center;
    const degrees = event.shiftKey ? 5 : 1;
    const longitude = from.longitude + step[1] * degrees;
    onPlaceChange({
      latitude: Math.min(90, Math.max(-90, from.latitude + step[0] * degrees)),
      longitude: longitude - 360 * Math.round(longitude / 360),
    });
  }

  return (
    <div className="@container relative mx-auto max-w-160">
      {/* 光暈比地圖寬一點；放大時只留地圖的範圍 */}
      <div
        ref={stageRef}
        className={cn(
          "pointer-events-none absolute -inset-[16px] print:hidden",
          focus && "[clip-path:inset(16px)]",
        )}
      />
      {/* 點選只是捷徑，鍵盤以標記操作 */}
      <svg
        data-testid="globe"
        role="group"
        aria-label={label}
        viewBox={`${view.x} ${view.y} ${view.size} ${view.size}`}
        onClick={handleClick}
        className={cn(
          "relative block w-full cursor-crosshair touch-manipulation",
          // 城市在地球邊緣時，標記會超出一點
          !focus && "overflow-visible",
        )}
      >
        <defs>
          <clipPath id={clipId}>
            <circle r={GLOBE_RADIUS} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <g data-testid="land" className={STATIC_LAYER}>
            <Land land={map.land} />
          </g>
          <Coverage map={map} />
          <Shadow map={map} projection={projection} minute={minute} />
        </g>
        <circle
          r={GLOBE_RADIUS}
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-foreground"
        />
        <Labels map={map} city={city} projection={projection} scale={scale} />
        <g
          tabIndex={0}
          role="application"
          aria-label={markerLabel}
          onKeyDown={handleKeyDown}
          transform={`translate(${marker.x.toFixed(1)} ${marker.y.toFixed(1)}) scale(${scale})`}
          className="group outline-none"
        >
          <MarkerRing className={cn("@min-[26rem]:scale-70", !marker.isFront && "opacity-50")} />
        </g>
      </svg>
    </div>
  );
}

// 不隨月影改變，播放時不必重畫
const Land = memo(function Land({ land }: { land: string }) {
  return (
    <>
      <circle r={GLOBE_RADIUS} className="fill-background dark:fill-constellation/45" />
      <path
        d={land}
        fillRule="evenodd"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        className="fill-constellation/25 stroke-muted-foreground/50 dark:fill-constellation/40"
      />
    </>
  );
});

const Coverage = memo(function Coverage({ map: { areas, path } }: { map: EclipseMapView }) {
  return (
    <>
      {areas.map(({ minObscuration, path: outline }) => (
        <path
          key={minObscuration}
          data-testid="partial-area"
          d={outline}
          fillRule="evenodd"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          className={cn(
            LEVEL_STYLE,
            LIVE_LINE_STYLE,
            minObscuration === 0 &&
              "fill-planet/10 stroke-foreground/70 group-data-live/space:not-print:fill-none",
          )}
        />
      ))}
      {path && (
        <>
          {/* 很窄的帶加上同色的外框，縮小後才看得到 */}
          <path
            data-testid="eclipse-band"
            d={path.band}
            fillRule="evenodd"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            className={cn(
              BAND_STYLE,
              "stroke-planet group-data-live/space:not-print:fill-planet/35",
            )}
          />
          <path
            d={path.centerPath}
            vectorEffect="non-scaling-stroke"
            strokeWidth="0.75"
            className="fill-none stroke-background/70"
          />
        </>
      )}
    </>
  );
});

function Shadow({
  map: { elements },
  projection: { project },
  minute,
}: {
  map: EclipseMapView;
  projection: Projection;
  minute: number;
}) {
  const penumbra = getShadowOutline(elements, minute / 60, "penumbra");
  const umbra = getShadowOutline(elements, minute / 60, "umbra");
  return (
    <>
      {penumbra.length > 0 && (
        <path
          data-testid="penumbra"
          d={toPath(penumbra, project)}
          vectorEffect="non-scaling-stroke"
          className={cn(
            PENUMBRA_STYLE,
            LIVE_LINE_STYLE,
            "group-data-live/space:not-print:fill-none!",
          )}
        />
      )}
      {/* 本影常常只有一兩百公里寬，以較粗的外框確保看得到 */}
      {umbra.length > 0 && (
        <path
          data-testid="umbra"
          d={toPath(umbra, project)}
          vectorEffect="non-scaling-stroke"
          strokeWidth="4"
          strokeLinejoin="round"
          className={UMBRA_STYLE}
        />
      )}
    </>
  );
}

const Labels = memo(function Labels({
  map: { path, areas },
  city,
  projection: { project },
  scale,
}: {
  map: EclipseMapView;
  city: City;
  projection: Projection;
  scale: number;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const longest = path?.longest && {
    ...project(path.longest),
    radius: 24,
    text: t("detail.map.longest", {
      duration: formatDuration(t, "solar", path.longest.durationSeconds),
    }),
  };
  // 標記一開始就在所選城市，名稱要避開外圈
  const cityPoint = { ...project(city), radius: 58, text: t(`cities:${city.id}`) };
  const { names, numbers } = layoutLabels(
    [longest, cityPoint.isFront && cityPoint].filter((marker) => !!marker),
    areas.flatMap(({ minObscuration, label }) =>
      label ? [{ ...label, text: `${minObscuration * 100}%` }] : [],
    ),
  );

  return (
    <g className="pointer-events-none text-[84px] tabular-nums @min-[26rem]:text-[58px] @min-[34rem]:text-[46px]">
      {longest && (
        <g
          data-testid="longest"
          transform={`translate(${longest.x.toFixed(1)} ${longest.y.toFixed(1)}) scale(${scale})`}
          className="pointer-events-auto"
        >
          <circle
            r="16"
            vectorEffect="non-scaling-stroke"
            strokeWidth="2"
            className="fill-background stroke-planet"
          />
        </g>
      )}
      {cityPoint.isFront && (
        <g
          transform={`translate(${cityPoint.x.toFixed(1)} ${cityPoint.y.toFixed(1)}) scale(${scale})`}
        >
          <CityDot className="@min-[26rem]:scale-70" />
        </g>
      )}
      {numbers.map((number) => (
        <LabelText key={number.text} label={number} origin={number} scale={scale} isMuted />
      ))}
      {names.map((name, index) => {
        const origin = index === 0 && longest ? longest : cityPoint;
        return <LabelText key={name.text} label={name} origin={origin} scale={scale} />;
      })}
    </g>
  );
});

/** 放大時文字與標記的距離也要跟著縮，因此以標記的位置為原點 */
function LabelText({
  label,
  origin,
  scale,
  isMuted = false,
}: {
  label: MapLabel;
  origin: { x: number; y: number };
  scale: number;
  isMuted?: boolean;
}) {
  return (
    <text
      transform={`translate(${origin.x.toFixed(1)} ${origin.y.toFixed(1)}) scale(${scale})`}
      x={(label.x - origin.x).toFixed(1)}
      y={(label.y - origin.y).toFixed(1)}
      textAnchor={label.textAnchor}
      paintOrder="stroke"
      strokeWidth="16"
      strokeLinejoin="round"
      className={cn(
        "stroke-background",
        isMuted ? "fill-muted-foreground" : "fill-foreground font-bold",
      )}
    >
      {label.text}
    </text>
  );
}

function CityDot({ className }: { className?: string }) {
  return (
    <path
      d="M0 -24L24 0L0 24L-24 0Z"
      strokeWidth="7"
      className={cn("fill-secondary stroke-foreground", className)}
    />
  );
}

function MarkerRing({ className }: { className?: string }) {
  return (
    <g className={className}>
      <circle r="70" className="fill-transparent" />
      <circle r="46" strokeWidth="22" className="fill-none stroke-background" />
      <circle
        r="46"
        strokeWidth="10"
        className="fill-none stroke-foreground group-focus-visible:stroke-ring group-focus-visible:stroke-[18]"
      />
      <path
        d="M0 -46V-20M0 46V20M-46 0H-20M46 0H20"
        strokeWidth="8"
        className="stroke-foreground"
      />
    </g>
  );
}

/** 圖例；日偏食沒有全食帶 */
export function GlobeLegend({ bandName }: { bandName: string | null }) {
  const { t } = useTranslation("eclipses");
  return (
    <ul
      data-md-skip
      aria-label={t("detail.map.legend.label")}
      className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
    >
      {bandName && (
        <LegendItem text={bandName}>
          <path d="M1 9L23 3V6L1 12Z" className={cn(BAND_STYLE, "stroke-planet")} />
        </LegendItem>
      )}
      <LegendItem text={t("detail.map.legend.level")}>
        <path d="M1 11C7 3 17 3 23 11" className={LEVEL_STYLE} />
      </LegendItem>
      <LegendItem text={t("detail.map.legend.shadow")}>
        <circle cx="12" cy="7" r="6.5" className={PENUMBRA_STYLE} />
        {bandName && <circle cx="12" cy="7" r="1.5" className={UMBRA_STYLE} />}
      </LegendItem>
    </ul>
  );
}

function LegendItem({ text, children }: { text: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="0 0 24 14" aria-hidden className="h-3.5 w-6 shrink-0">
        {children}
      </svg>
      {text}
    </li>
  );
}
