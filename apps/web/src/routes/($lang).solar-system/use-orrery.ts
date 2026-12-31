import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { PlanetPosition, SolarSystemPlanetId } from "@/lib/astronomy/solar-system";

import { getMapVector, type PlanetOrbit } from "./map-scale";
import {
  clampPitch,
  closeUpPose,
  initialTurn,
  mixPose,
  overheadPose,
  panoramaPose,
  type Pose,
  project,
  type Turn,
} from "./orrery/camera";
import type { OrreryRenderer } from "./orrery/orrery-renderer";
import { getBodyRadius, getSunRadius } from "./orrery/planet-bodies";

// 從正上方放低、與靠近行星的時間
const INTRO_MS = 2600;
const FLIGHT_MS = 1700;
// 剛淡入時先停在正上方，看得出和俯瞰圖是同一張
const INTRO_DELAY = 0.7;
// 點在行星附近這麼多單位內就算點到
const TAP_DISTANCE = 9;
// 放大過的行星靠近看會像近在眼前，因此靠近一顆時，其他的縮小成這個倍數
const ASIDE_SCALE = 0.1;

export type OrreryFocus = SolarSystemPlanetId | null;

async function createOrrery(canvas: HTMLCanvasElement, isForced: boolean) {
  const [{ createOrreryRenderer, loadSurfaces }, { loadSkyAssets }] = await Promise.all([
    import("./orrery/orrery-renderer"),
    import("@/lib/live-sky/sky-assets"),
  ]);
  const [surfaces, sky] = await Promise.all([loadSurfaces(), loadSkyAssets()]);
  return createOrreryRenderer(canvas, { ...surfaces, ...sky }, isForced);
}

const ease = (value: number) => value * value * (3 - 2 * value);

interface Flight {
  from: Pose;
  // 出發時靠近行星的程度
  closeness: number;
  // 出發時各行星縮小的倍數，沒有列出的是 1
  scales: Partial<Record<SolarSystemPlanetId, number>>;
  progress: number;
  duration: number;
}

const INTRO: Flight = {
  from: overheadPose,
  closeness: 0,
  scales: {},
  progress: 0,
  duration: INTRO_MS,
};

/**
 * 特效開啟時，在 stageRef 裡畫立體的太陽系，與 mapRef 的俯瞰圖對齊。
 * pose 是目前的鏡頭，名稱依它排列；沒有立體畫面時為 null
 */
export function useOrrery(
  stageRef: RefObject<HTMLElement | null>,
  mapRef: RefObject<SVGSVGElement | null>,
  {
    positions,
    orbits,
    trueness,
    isPlaying,
  }: {
    positions: PlanetPosition[];
    orbits: PlanetOrbit[];
    trueness: number;
    isPlaying: boolean;
  },
) {
  const [focus, setFocus] = useState<OrreryFocus>(null);
  const [pose, setPose] = useState(overheadPose);
  const turnRef = useRef<Turn>(initialTurn);
  const flightRef = useRef<Flight>({ ...INTRO });
  const isTurningRef = useRef(false);

  const planets = positions.map((position) => ({
    id: position.id,
    position: getMapVector(position, trueness),
    radius: getBodyRadius(position.id, trueness),
  }));

  function getDestination(): Pose {
    const planet = planets.find(({ id }) => id === focus);
    return planet
      ? closeUpPose(planet.position, planet.radius, turnRef.current)
      : panoramaPose(turnRef.current);
  }

  function getCloseness(): number {
    const { closeness, progress } = flightRef.current;
    return closeness + ((focus ? 1 : 0) - closeness) * ease(progress);
  }

  function getScale(id: SolarSystemPlanetId): number {
    const { scales, progress } = flightRef.current;
    const from = scales[id] ?? 1;
    const to = focus && focus !== id ? ASIDE_SCALE : 1;
    return from + (to - from) * ease(progress);
  }

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    create(canvas, isForced) {
      // 每次開啟特效都從俯瞰圖開始
      flightRef.current = { ...INTRO };
      turnRef.current = initialTurn;
      return createOrrery(canvas, isForced);
    },
    isBusy: () =>
      isPlaying ||
      flightRef.current.progress < 1 ||
      isTurningRef.current ||
      // 正在切換距離的比例
      (trueness > 0 && trueness < 1),
    draw(renderer: OrreryRenderer, clock, elapsed) {
      const flight = flightRef.current;
      if (clock > INTRO_DELAY) {
        flight.progress = Math.min(1, flight.progress + elapsed / flight.duration);
      }
      isTurningRef.current = false;
      const closeness = getCloseness();
      const next = mixPose(flight.from, getDestination(), ease(flight.progress));
      if (!isSamePose(pose, next)) setPose(next);

      // 俯瞰圖的座標換到畫布上，捲動時兩者一起移動，因此相減就好
      const matrix = mapRef.current!.getScreenCTM()!;
      const stage = stageRef.current!.getBoundingClientRect();
      renderer.draw({
        pose: next,
        closeness,
        trueness,
        sunRadius: getSunRadius(trueness, closeness),
        planets: planets.map((planet) => ({
          ...planet,
          radius: planet.radius * getScale(planet.id),
        })),
        orbits,
        frame: { x: matrix.e - stage.left, y: matrix.f - stage.top, unit: matrix.a },
        clock,
      });
    },
  });

  const [wasLive, setWasLive] = useState(isLive);
  if (wasLive !== isLive) {
    setWasLive(isLive);
    if (!isLive) {
      setFocus(null);
      setPose(overheadPose);
    }
  }

  function changeFocus(next: OrreryFocus) {
    if (next === focus) return;
    flightRef.current = {
      from: pose,
      closeness: getCloseness(),
      scales: Object.fromEntries(planets.map(({ id }) => [id, getScale(id)])),
      progress: 0,
      duration: FLIGHT_MS,
    };
    turnRef.current = next ? { yaw: 0, pitch: 0 } : initialTurn;
    setFocus(next);
  }

  return {
    isLive,
    isUnavailable,
    focus,
    pose: isLive ? pose : null,
    changeFocus,
    turn(yaw: number, pitch: number) {
      const { current } = turnRef;
      // 靠近時的俯仰是相對於預設角度，範圍由鏡頭本身限制
      const limit = focus ? (value: number) => Math.min(1, Math.max(-0.9, value)) : clampPitch;
      turnRef.current = { yaw: current.yaw + yaw, pitch: limit(current.pitch + pitch) };
      isTurningRef.current = true;
    },
    /** 點在圖上的位置（圖的座標）時，靠近最近的行星 */
    tap(x: number, y: number) {
      if (focus) return;
      const [nearest] = planets
        .map(({ id, position, radius }) => {
          const point = project(pose, position);
          return { id, distance: Math.hypot(point.x - x, point.y - y) - radius * point.scale };
        })
        .sort((a, b) => a.distance - b.distance);
      if (nearest.distance < TAP_DISTANCE) changeFocus(nearest.id);
    },
  };
}

export type Orrery = ReturnType<typeof useOrrery>;

function isSamePose(a: Pose, b: Pose): boolean {
  return (
    a.yaw === b.yaw &&
    a.pitch === b.pitch &&
    a.distance === b.distance &&
    a.target.every((value, axis) => value === b.target[axis])
  );
}
