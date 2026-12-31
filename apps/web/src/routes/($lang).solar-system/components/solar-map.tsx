import { cn } from "@react-astronomical/ui/lib/utils";
import { memo, type Ref, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { ECLIPTIC_CONSTELLATIONS } from "@/lib/astronomy/ecliptic-constellations";
import type { PlanetPosition, SolarSystemPlanetId } from "@/lib/astronomy/solar-system";

import {
  getMapPlanets,
  getMapVector,
  getMarkerRadius,
  getOrbitPath,
  type MapPlanet,
  type MapPoint,
  type PlanetOrbit,
  RING_RADIUS,
  round,
} from "../map-scale";
import { type Pose, project } from "../orrery/camera";
import { getBodyRadius, getSunRadius } from "../orrery/planet-bodies";
import {
  estimateWidth,
  LABEL_FONT_SIZES,
  type PlanetLabel,
  placePlanetLabels,
} from "../planet-labels";

// 鏡頭退到黃道圈外才標名稱；還在圈內時，有些點在鏡頭後面
const MIN_LABEL_DISTANCE = 160;
const VIEW_RADIUS = 104;
// 外圈的寬度：窄螢幕只有刻度，寬螢幕才放得下刻度外側的星座名稱
const NARROW_RING = 3;
const WIDE_RING = 9;
const NAME_RADIUS = RING_RADIUS + 5.8;
const RING_FONT_SIZE = 4.3;

// 播放時行星一個影格移動不到 1 個單位，超過這個距離代表換了日期
const JUMP_DISTANCE = 5;

/**
 * 太陽系俯瞰圖：從北方往下看，太陽在中央；切換距離比例時軌道平滑移動。
 * 有立體畫面時，圖本身變透明，名稱改依鏡頭 pose 排列
 */
export function SolarMap({
  ref,
  positions,
  orbits,
  nearest,
  trueness,
  pose,
  isCloseUp,
  label,
  descriptionId,
}: {
  ref: Ref<SVGSVGElement>;
  positions: PlanetPosition[];
  orbits: PlanetOrbit[];
  nearest: SolarSystemPlanetId;
  trueness: number;
  pose: Pose | null;
  isCloseUp: boolean;
  label: string;
  // 以文字說明各行星方向的元素
  descriptionId: string;
}) {
  return (
    <svg
      ref={ref}
      viewBox={`${-VIEW_RADIUS} ${-VIEW_RADIUS} ${2 * VIEW_RADIUS} ${2 * VIEW_RADIUS}`}
      role="img"
      aria-label={label}
      aria-describedby={descriptionId}
      className="block w-full overflow-visible @min-[32.5rem]:p-[2.4%]"
    >
      <g className="effects:transition-opacity effects:duration-700 group-data-live/orrery:opacity-0 print:opacity-100! print:transition-none!">
        <FlatMap positions={positions} orbits={orbits} nearest={nearest} trueness={trueness} />
      </g>
      {pose && !isCloseUp && pose.distance > MIN_LABEL_DISTANCE && (
        <g data-testid="live-labels" className="print:hidden">
          <PosedLabels positions={positions} nearest={nearest} trueness={trueness} pose={pose} />
        </g>
      )}
    </svg>
  );
}

// 環繞時每一格都會重畫，位置不變就不必重算
const FlatMap = memo(function FlatMap({
  positions,
  orbits,
  nearest,
  trueness,
}: {
  positions: PlanetPosition[];
  orbits: PlanetOrbit[];
  nearest: SolarSystemPlanetId;
  trueness: number;
}) {
  const planets = getMapPlanets(positions, trueness);
  const earth = planets.find(({ id }) => id === "earth")!;

  return (
    <>
      <MapFrame />
      <Orbits orbits={orbits} trueness={trueness} />
      <NearestLine planets={planets} nearest={nearest} />
      <Labels planets={planets} sunRadius={getMarkerRadius("sun", trueness)} />
      <Sun radius={getMarkerRadius("sun", trueness)} />
      {planets.map(({ id, x, y, radius }) => (
        <circle
          key={id}
          data-testid={`planet-${id}`}
          cx={round(x)}
          cy={round(y)}
          r={radius}
          className={id === "earth" ? "fill-foreground" : "fill-planet"}
        />
      ))}
      <EarthMark earth={earth} />
    </>
  );
});

/** 地球多畫一圈，夜視模式只有紅色時也分得出來 */
function EarthMark({ earth: { x, y, radius } }: { earth: MapPlanet }) {
  return (
    <circle
      cx={round(x)}
      cy={round(y)}
      r={round(radius * 1.9)}
      vectorEffect="non-scaling-stroke"
      className="fill-none stroke-foreground"
    />
  );
}

/** 疊在立體畫面上的名稱、黃道星座與連到最近行星的線 */
function PosedLabels({
  positions,
  nearest,
  trueness,
  pose,
}: {
  positions: PlanetPosition[];
  nearest: SolarSystemPlanetId;
  trueness: number;
  pose: Pose;
}) {
  const planets = positions.map((position) => {
    const { x, y, scale } = project(pose, getMapVector(position, trueness));
    return { id: position.id, x, y, radius: getBodyRadius(position.id, trueness) * scale };
  });

  const earth = planets.find(({ id }) => id === "earth")!;

  return (
    <>
      <PosedRing pose={pose} planets={planets} />
      <NearestLine planets={planets} nearest={nearest} />
      <EarthMark earth={earth} />
      <Labels planets={planets} sunRadius={getSunRadius(trueness)} />
    </>
  );
}

function toRingPoint(pose: Pose, longitude: number, radius: number) {
  const angle = (longitude * Math.PI) / 180;
  return project(pose, [Math.cos(angle) * radius, Math.sin(angle) * radius, 0]);
}

/** 離行星愈近愈淡，讓位給行星的名稱 */
function getRingNameOpacity({ x, y }: MapPoint, planets: MapPlanet[]): number {
  const nearest = Math.min(
    ...planets.map((planet) => Math.hypot((planet.x - x) / 24, (planet.y - y) / 16)),
  );
  return round(Math.min(1, Math.max(0, (nearest - 0.7) / 0.4)));
}

/** 立體畫面的黃道圈與星座名稱 */
function PosedRing({ pose, planets }: { pose: Pose; planets: MapPlanet[] }) {
  const { t } = useTranslation("sky");
  const line = Array.from({ length: 90 }, (_, index) => {
    const { x, y } = toRingPoint(pose, index * 4, RING_RADIUS);
    return `${round(x)} ${round(y)}`;
  });
  const ticks = ECLIPTIC_CONSTELLATIONS.map(({ start }) => {
    const [inner, outer] = [RING_RADIUS, RING_RADIUS + NARROW_RING].map((radius) =>
      toRingPoint(pose, start, radius),
    );
    return `M${round(inner.x)} ${round(inner.y)}L${round(outer.x)} ${round(outer.y)}`;
  });

  return (
    <>
      <path
        d={`M${line.join("L")}Z${ticks.join("")}`}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-constellation"
      />
      <g
        fontSize={RING_FONT_SIZE}
        textAnchor="middle"
        strokeWidth={RING_FONT_SIZE / 3}
        strokeLinejoin="round"
        className="hidden @min-[32.5rem]:block fill-muted-foreground stroke-sky [paint-order:stroke]"
      >
        {getConstellationLabels().map(({ id, longitude }) => {
          const name = t(`constellations.${id}`);
          const point = toRingPoint(pose, longitude, NAME_RADIUS + 1);
          // 兩側的名稱往內收，窄一點的螢幕才不會被切掉
          const limit = VIEW_RADIUS + 9 - estimateWidth(name, RING_FONT_SIZE) / 2;
          return (
            <text
              key={id}
              x={round(Math.min(limit, Math.max(-limit, point.x)))}
              y={round(point.y)}
              dy="0.36em"
              opacity={getRingNameOpacity(point, planets)}
            >
              {name}
            </text>
          );
        })}
      </g>
    </>
  );
}

function NearestLine({ planets, nearest }: { planets: MapPlanet[]; nearest: SolarSystemPlanetId }) {
  const earth = planets.find(({ id }) => id === "earth")!;
  const target = planets.find(({ id }) => id === nearest)!;
  return (
    <path
      d={`M${round(earth.x)} ${round(earth.y)}L${round(target.x)} ${round(target.y)}`}
      vectorEffect="non-scaling-stroke"
      strokeWidth="1.5"
      className="stroke-planet"
    />
  );
}

/** 字級以圖的座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */
function Labels({ planets, sunRadius }: { planets: MapPlanet[]; sunRadius: number }) {
  return (
    <>
      <MapLabels
        planets={planets}
        sunRadius={sunRadius}
        fontSize={LABEL_FONT_SIZES.narrow}
        className="@min-[32.5rem]:hidden"
      />
      <MapLabels
        planets={planets}
        sunRadius={sunRadius}
        fontSize={LABEL_FONT_SIZES.wide}
        className="hidden @min-[32.5rem]:block"
      />
    </>
  );
}

/** 外圈與黃道星座的分界；星座的方向是從太陽看出去 */
const MapFrame = memo(function MapFrame() {
  return (
    <>
      <circle r={RING_RADIUS} className="fill-sky" />
      <Ring width={NARROW_RING} className="@min-[32.5rem]:hidden" />
      <g className="hidden @min-[32.5rem]:block">
        <Ring width={WIDE_RING} />
        <ConstellationNames />
      </g>
    </>
  );
});

function Ring({ width, className }: { width: number; className?: string }) {
  const ticks = ECLIPTIC_CONSTELLATIONS.map(({ start }) => {
    const angle = (-start * Math.PI) / 180;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    const end = RING_RADIUS + NARROW_RING;
    return `M${round(x * RING_RADIUS)} ${round(y * RING_RADIUS)}L${round(x * end)} ${round(y * end)}`;
  });

  return (
    <g className={cn("fill-none stroke-foreground", className)}>
      <circle r={RING_RADIUS} vectorEffect="non-scaling-stroke" />
      <circle r={RING_RADIUS + width} vectorEffect="non-scaling-stroke" />
      <path d={ticks.join("")} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

/** 每個星座的名稱放在它那一段黃經的中間 */
function getConstellationLabels() {
  return ECLIPTIC_CONSTELLATIONS.map(({ id, start }, index) => {
    const next = ECLIPTIC_CONSTELLATIONS[(index + 1) % ECLIPTIC_CONSTELLATIONS.length].start;
    const width = (next - start + 360) % 360;
    return { id, longitude: (start + width / 2) % 360 };
  });
}

function ConstellationNames() {
  const { t } = useTranslation("sky");

  return (
    <g fontSize={RING_FONT_SIZE} textAnchor="middle" className="fill-muted-foreground">
      {getConstellationLabels().map(({ id, longitude }) => {
        // 文字沿著外圈排列，下半圈轉 180 度才不會上下顛倒
        const rotation = longitude > 180 ? 270 - longitude : 90 - longitude;
        const y = NAME_RADIUS * (longitude > 180 ? 1 : -1);
        return (
          <text key={id} transform={`rotate(${round(rotation)})`} y={y} dy="0.36em">
            {t(`constellations.${id}`)}
          </text>
        );
      })}
    </g>
  );
}

// 播放時每個影格都會重畫，軌道不變就不必重算
const Orbits = memo(function Orbits({
  orbits,
  trueness,
}: {
  orbits: PlanetOrbit[];
  trueness: number;
}) {
  return (
    <g className="fill-none stroke-constellation">
      {orbits.map((orbit) => (
        <path
          key={orbit.id}
          data-testid={`orbit-${orbit.id}`}
          d={getOrbitPath(orbit, trueness)}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  );
});

function Sun({ radius }: { radius: number }) {
  return <circle data-testid="sun" r={radius} className="fill-moon" />;
}

function MapLabels({
  planets,
  sunRadius,
  fontSize,
  className,
}: {
  planets: MapPlanet[];
  sunRadius: number;
  fontSize: number;
  className: string;
}) {
  const { t } = useTranslation("solar-system");
  const names = t("names", { returnObjects: true });
  // 名稱盡量留在上一次的位置，播放時才不會來回跳
  const previousRef = useRef<{ planets: MapPlanet[]; labels: PlanetLabel[] }>({
    planets,
    labels: [],
  });
  // 跳到別的日期時重新安排，否則名稱會留在不合適的舊位置
  const hasJumped = previousRef.current.planets.some(
    ({ x, y }, index) => Math.hypot(planets[index].x - x, planets[index].y - y) > JUMP_DISTANCE,
  );
  const labels = placePlanetLabels(
    planets,
    names,
    sunRadius,
    fontSize,
    hasJumped ? [] : previousRef.current.labels,
  );
  useEffect(() => {
    previousRef.current = { planets, labels };
  });

  return (
    <g fontSize={fontSize} className={className}>
      {labels.map(
        ({ id, leader }) =>
          leader && (
            <path
              key={id}
              d={`M${leader.map(({ x, y }) => `${round(x)} ${round(y)}`).join("L")}`}
              vectorEffect="non-scaling-stroke"
              className="stroke-muted-foreground"
            />
          ),
      )}
      {/* 文字外圍描一圈底色，壓在軌道上仍看得清楚 */}
      <g
        textAnchor="middle"
        strokeWidth={fontSize / 3}
        strokeLinejoin="round"
        className="fill-foreground stroke-sky [paint-order:stroke] group-data-live/orrery:[stroke-opacity:0.5]"
      >
        {labels.map(({ id, text, x, y }) => (
          <text
            key={id}
            x={round(x)}
            y={round(y)}
            dy="0.36em"
            className={id === "earth" ? "font-bold" : undefined}
          >
            {text}
          </text>
        ))}
      </g>
    </g>
  );
}
