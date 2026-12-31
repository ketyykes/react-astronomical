import { cn } from "@react-astronomical/ui/lib/utils";
import { memo, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { hasEffects } from "@/hooks/use-effects";
import { ECLIPTIC_CONSTELLATIONS } from "@/lib/astronomy/ecliptic-constellations";
import type { PlanetPosition, SolarSystemPlanetId } from "@/lib/astronomy/solar-system";

import {
  getMapPlanets,
  getMarkerRadius,
  getOrbitPath,
  type MapPlanet,
  type PlanetOrbit,
  RING_RADIUS,
  round,
} from "../map-scale";
import { LABEL_FONT_SIZES, type PlanetLabel, placePlanetLabels } from "../planet-labels";

const VIEW_RADIUS = 104;
// 外圈的寬度：窄螢幕只有刻度，寬螢幕才放得下刻度外側的星座名稱
const NARROW_RING = 3;
const WIDE_RING = 9;
const NAME_RADIUS = RING_RADIUS + 5.8;
const RING_FONT_SIZE = 4.3;
// 切換距離比例的時間
const SCALE_DURATION = 700;

// 播放時行星一個影格移動不到 1 個單位，超過這個距離代表換了日期
const JUMP_DISTANCE = 5;

/** 太陽系俯瞰圖：從北方往下看，太陽在中央；切換距離比例時軌道平滑移動 */
export function SolarMap({
  positions,
  orbits,
  nearest,
  isTrueScale,
  label,
  descriptionId,
}: {
  positions: PlanetPosition[];
  orbits: PlanetOrbit[];
  nearest: SolarSystemPlanetId;
  isTrueScale: boolean;
  label: string;
  // 以文字說明各行星方向的元素
  descriptionId: string;
}) {
  const trueness = useTrueness(isTrueScale);
  const planets = getMapPlanets(positions, trueness);
  const earth = planets.find(({ id }) => id === "earth")!;
  const target = planets.find(({ id }) => id === nearest)!;

  return (
    <svg
      viewBox={`${-VIEW_RADIUS} ${-VIEW_RADIUS} ${2 * VIEW_RADIUS} ${2 * VIEW_RADIUS}`}
      role="img"
      aria-label={label}
      aria-describedby={descriptionId}
      className="block w-full overflow-visible @min-[32.5rem]:p-[2.4%]"
    >
      <MapFrame />
      <Orbits orbits={orbits} trueness={trueness} />
      <path
        d={`M${round(earth.x)} ${round(earth.y)}L${round(target.x)} ${round(target.y)}`}
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.5"
        className="stroke-planet"
      />
      {/* 字級以圖的座標為單位，寬度不同時各用一組，確保文字夠大且不重疊 */}
      <MapLabels
        planets={planets}
        trueness={trueness}
        fontSize={LABEL_FONT_SIZES.narrow}
        className="@min-[32.5rem]:hidden"
      />
      <MapLabels
        planets={planets}
        trueness={trueness}
        fontSize={LABEL_FONT_SIZES.wide}
        className="hidden @min-[32.5rem]:block"
      />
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
      {/* 地球多畫一圈，夜視模式只有紅色時也分得出來 */}
      <circle
        cx={round(earth.x)}
        cy={round(earth.y)}
        r={round(earth.radius * 1.9)}
        vectorEffect="non-scaling-stroke"
        className="fill-none stroke-foreground"
      />
    </svg>
  );
}

/** 0 是壓縮距離，1 是真實距離；特效關閉時直接切換 */
function useTrueness(isTrueScale: boolean): number {
  const target = isTrueScale ? 1 : 0;
  const [progress, setProgress] = useState<number>(target);

  useEffect(() => {
    if (!hasEffects()) {
      setProgress(target);
    }
  }, [target]);

  useAnimationFrame(progress !== target, (elapsed) => {
    const step = elapsed / SCALE_DURATION;
    setProgress((value) =>
      target > value ? Math.min(target, value + step) : Math.max(target, value - step),
    );
  });

  // 起步與停止時放慢
  return progress * progress * (3 - 2 * progress);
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

function ConstellationNames() {
  const { t } = useTranslation("sky");

  return (
    <g fontSize={RING_FONT_SIZE} textAnchor="middle" className="fill-muted-foreground">
      {ECLIPTIC_CONSTELLATIONS.map(({ id, start }, index) => {
        const next = ECLIPTIC_CONSTELLATIONS[(index + 1) % ECLIPTIC_CONSTELLATIONS.length].start;
        const width = (next - start + 360) % 360;
        const longitude = (start + width / 2) % 360;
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
  trueness,
  fontSize,
  className,
}: {
  planets: MapPlanet[];
  trueness: number;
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
    getMarkerRadius("sun", trueness),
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
        className="fill-foreground stroke-sky [paint-order:stroke]"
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
