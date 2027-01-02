import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import type { ProbeId } from "@/lib/astronomy/probes";
import {
  getPlanetOrbit,
  getPlanetPositions,
  type HeliocentricPoint,
  SOLAR_SYSTEM_PLANETS,
  type SolarSystemPlanetId,
} from "@/lib/astronomy/solar-system";
import { type GeoPoint, getAxes, getTurnedFront } from "@/lib/webgl/globe-view";
import type { SpaceCamera } from "@/lib/webgl/space-painter";

import tracks from "./probe-tracks.json";

export type Vector = [number, number, number];

const DEGREE = Math.PI / 180;
const DAY = 86_400_000;
export const PROBE_IDS = Object.keys(tracks) as ProbeId[];
/** 航海家一號發射的隔天，也是可以看的第一天 */
export const START_TIME = tracks["voyager-1"][0][0] * DAY;
/** 日球層頂離太陽的大約距離（AU），實際形狀不是正圓 */
export const HELIOPAUSE = 120;

const [TILT_COS, TILT_SIN] = [Math.cos(23.43928 * DEGREE), Math.sin(23.43928 * DEGREE)];
/** 黃道座標換成赤道座標 */
const toEquatorial = ([x, y, z]: Vector): Vector => [
  x,
  TILT_COS * y - TILT_SIN * z,
  TILT_SIN * y + TILT_COS * z,
];
const toEcliptic = ([x, y, z]: Vector): Vector => [
  x,
  TILT_COS * y + TILT_SIN * z,
  TILT_COS * z - TILT_SIN * y,
];

/** 探測器的日心位置（AU）與速度（AU／日）；發射之前停在出發的地方 */
export function getProbeMotion(id: ProbeId, time: number): { at: Vector; speed: Vector } {
  const states = tracks[id];
  const day = Math.max(states[0][0], time / DAY);
  let index = 0;
  while (index < states.length - 2 && states[index + 1][0] <= day) index++;
  const [from, to] = [states[index], states[index + 1]];
  const span = to[0] - from[0];
  const s = (day - from[0]) / span;
  const at = [1, 2, 3].map(
    (axis) =>
      (2 * s ** 3 - 3 * s ** 2 + 1) * from[axis] +
      (s ** 3 - 2 * s ** 2 + s) * span * from[axis + 3] +
      (3 * s ** 2 - 2 * s ** 3) * to[axis] +
      (s ** 3 - s ** 2) * span * to[axis + 3],
  );
  const speed = [1, 2, 3].map(
    (axis) =>
      ((6 * s - 6 * s ** 2) * (to[axis] - from[axis])) / span +
      (3 * s ** 2 - 4 * s + 1) * from[axis + 3] +
      (3 * s ** 2 - 2 * s) * to[axis + 3],
  );
  return { at: at as Vector, speed: speed as Vector };
}

export const getProbePosition = (id: ProbeId, time: number): Vector => getProbeMotion(id, time).at;
export const getLaunchTime = (id: ProbeId): number => tracks[id][0][0] * DAY;

/** 航海家一號離太陽多遠（AU）、光要走幾秒，以及相對太陽的速度（公里／秒） */
export function getFacts(time: number) {
  const { at, speed } = getProbeMotion("voyager-1", time);
  const distance = Math.hypot(...at);
  return {
    distance,
    lightSeconds: (distance * KM_PER_AU) / SPEED_OF_LIGHT_KM_S,
    speed: (Math.hypot(...speed) * KM_PER_AU) / (DAY / 1000),
  };
}

const toVector = ({ x, y, latitude, sunDistanceAu }: HeliocentricPoint): Vector =>
  toEquatorial([x, y, sunDistanceAu * Math.sin(latitude * DEGREE)]);

export const getPlanets = (time: number): { id: SolarSystemPlanetId; at: Vector }[] =>
  getPlanetPositions(new Date(time)).map((planet) => ({ id: planet.id, at: toVector(planet) }));

/** 行星的軌道，頭尾相接；50 年間幾乎不變 */
export const getOrbits = (): { id: SolarSystemPlanetId; points: Vector[] }[] =>
  SOLAR_SYSTEM_PLANETS.map((id) => {
    const points = getPlanetOrbit(id, new Date(Date.UTC(2000, 0, 1))).map(toVector);
    return { id, points: [...points, points[0]] };
  });

// 一條路線取這麼多點；剛出發時轉彎多，取得密一些
const TRACK_POINTS = 240;

export const getTracks = (end: number) =>
  PROBE_IDS.map((id) => {
    const start = getLaunchTime(id);
    const points = Array.from({ length: TRACK_POINTS }, (_, index) => {
      const time = start + (end - start) * (index / (TRACK_POINTS - 1)) ** 2;
      return { time, at: getProbePosition(id, time) };
    });
    return { id, points };
  });

/** 從遠處看整個太陽系，或陪在航海家一號旁邊 */
export type ViewMode = "far" | "beside";

// 鏡頭的方向以黃道座標表示；這個方向看得到五條路線分開
const FAR_POINT: GeoPoint = { latitude: 24, longitude: 168 };
const FAR_FIELD = 30;
const BESIDE_FIELD = 44;
// 寬螢幕的畫面至少是 640 × 448，比它窄的改用窄螢幕的構圖，和靜態圖換圖的時機相同
const WIDE_ASPECT = 640 / 448;

/** 訪客還沒轉動時鏡頭的方向；陪在旁邊時從航海家一號的外側往太陽看，太陽在畫面右上方 */
export function getFront(mode: ViewMode, time: number, aspect: number): GeoPoint {
  if (mode === "far") return FAR_POINT;
  const isWide = aspect >= WIDE_ASPECT;
  const [x, y, z] = toEcliptic(getProbePosition("voyager-1", time));
  return {
    latitude: Math.asin(z / Math.hypot(x, y, z)) / DEGREE + (isWide ? 7 : 22),
    longitude: Math.atan2(y, x) / DEGREE + (isWide ? 40 : 9),
  };
}

/** turn 是訪客轉動的角度 */
export function getCamera(
  mode: ViewMode,
  time: number,
  turn: GeoPoint,
  aspect: number,
): SpaceCamera {
  const { right, up, toward } = getAxes(getTurnedFront(getFront(mode, time, aspect), turn));
  const axes = [right, up, toward].flatMap(toEquatorial);
  if (mode === "beside") {
    return {
      axes,
      position: getProbePosition("voyager-1", time),
      field: BESIDE_FIELD,
      // 左右的距離跟著高度算，寬度改變時才和靜態圖對得上
      center: aspect >= WIDE_ASPECT ? [-0.855 / aspect, -0.14] : [-0.134 / aspect, -0.38],
    };
  }
  // 範圍跟著航海家一號變大，飛掠行星時才看得清楚；最早出發的先鋒十號要到 1990 年代才在畫面裡
  const voyager = Math.hypot(...getProbePosition("voyager-1", time));
  const reach = (1.18 * voyager) / Math.min(1, aspect);
  const distance = reach / Math.tan((FAR_FIELD / 2) * DEGREE);
  return {
    axes,
    position: toEquatorial(toward).map((value) => value * distance) as Vector,
    field: FAR_FIELD,
    center: [0, 0],
  };
}

/** 播放時每秒過幾天：剛出發時慢，離開行星之後愈來愈快 */
export const getPlayRate = (time: number): number =>
  230 + 12 * Math.max(0, Math.hypot(...getProbePosition("voyager-1", time)) - 5);

/** 航海家一號的重要時刻（世界時），依先後順序 */
export const EVENT_TIMES = {
  launch: START_TIME,
  jupiter: Date.parse("1979-03-05"),
  saturn: Date.parse("1980-11-12"),
  portrait: Date.parse("1990-02-14"),
  interstellar: Date.parse("2012-08-25"),
  lightDay: Date.parse("2026-11-18"),
};

export type EventId = keyof typeof EVENT_TIMES;

/** 最近一次發生的重要時刻；舊版瀏覽器沒有 findLast */
export function getLastEvent(time: number): EventId {
  const ids = Object.keys(EVENT_TIMES) as EventId[];
  return ids.filter((id) => EVENT_TIMES[id] <= time).at(-1) ?? "launch";
}

const NEAR_PLANETS = ["earth", "jupiter", "saturn", "neptune"] as const;
// 從遠處看時只寫飛掠過的兩顆；愈飛愈遠之後行星都擠在太陽旁邊，就不寫
const FAR_PLANETS = ["jupiter", "saturn"] as const;

type Label =
  | { kind: "probe"; id: ProbeId; at: Vector }
  | { kind: "place"; id: "sun" | (typeof NEAR_PLANETS)[number]; at: Vector };

/** 要寫出名稱的天體與探測器，重要的在前 */
export function getLabelSpots(mode: ViewMode, time: number): Label[] {
  const sun: Label = { kind: "place", id: "sun", at: [0, 0, 0] };
  const positions = getPlanets(time);
  const getPlanetLabels = (ids: readonly (typeof NEAR_PLANETS)[number][]) =>
    ids.map((id): Label => ({
      kind: "place",
      id,
      at: positions.find((planet) => planet.id === id)!.at,
    }));
  if (mode === "beside") return [sun, ...getPlanetLabels(NEAR_PLANETS)];

  const [voyager, ...others] = PROBE_IDS.filter((id) => getLaunchTime(id) <= time).map(
    (id): Label => ({ kind: "probe", id, at: getProbePosition(id, time) }),
  );
  const planets = time < EVENT_TIMES.portrait ? getPlanetLabels(FAR_PLANETS) : [];
  // 正在飛掠的那一顆先寫
  const getGap = ({ at }: Label) =>
    Math.hypot(...at.map((value, axis) => value - voyager.at[axis]));
  planets.sort((a, b) => getGap(a) - getGap(b));
  return [voyager, ...planets, ...others, sun];
}
