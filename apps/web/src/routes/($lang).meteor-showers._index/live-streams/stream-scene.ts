import { KM_PER_AU } from "@/lib/astronomy/constants";
import {
  getPlanetOrbit,
  getPlanetPositions,
  type HeliocentricPoint,
} from "@/lib/astronomy/solar-system";
import { type GeoPoint, getAxes, getTurnedFront } from "@/lib/webgl/globe-view";
import { projectToScreen, type SpaceCamera } from "@/lib/webgl/space-painter";

import { STREAM_ORBITS, type StreamId, type StreamOrbit } from "./stream-orbits";

export type Vector = [number, number, number];

const DEGREE = Math.PI / 180;
const DAY = 86_400_000;
// 太陽的重力參數（AU³／日²）
const SUN_GRAVITY = 0.01720209895 ** 2;
const KM_PER_SECOND = KM_PER_AU / 86_400;
// 離地表不遠處的脫離速度（公里／秒）；塵埃被地球的重力拉快一點
const ESCAPE_SPEED = 11.1;
// 塵埃帶畫到離太陽多遠（AU）
const REACH = 4.4;
// 沿軌道取幾點；單數，正中間是近日點
const TABLE_SIZE = 257;

const [TILT_COS, TILT_SIN] = [Math.cos(23.43928 * DEGREE), Math.sin(23.43928 * DEGREE)];
/** 黃道座標換成赤道座標 */
const toEquatorial = ([x, y, z]: Vector): Vector => [
  x,
  TILT_COS * y - TILT_SIN * z,
  TILT_SIN * y + TILT_COS * z,
];
const normalize = (vector: Vector): Vector => {
  const length = Math.hypot(...vector);
  return vector.map((value) => value / length) as Vector;
};

/** 軌道面上的向量轉到赤道座標 */
function orient({ inclination, node, argument }: StreamOrbit, x: number, y: number): Vector {
  const [cosW, sinW] = [Math.cos(argument * DEGREE), Math.sin(argument * DEGREE)];
  const [cosN, sinN] = [Math.cos(node * DEGREE), Math.sin(node * DEGREE)];
  const along = x * cosW - y * sinW;
  const across = x * sinW + y * cosW;
  const flat = across * Math.cos(inclination * DEGREE);
  return toEquatorial([
    along * cosN - flat * sinN,
    along * sinN + flat * cosN,
    across * Math.sin(inclination * DEGREE),
  ]);
}

const getParameter = ({ perihelion, eccentricity }: StreamOrbit) => perihelion * (1 + eccentricity);

/** 真近點角（弧度）對應的位置（AU） */
function getPoint(orbit: StreamOrbit, anomaly: number): Vector {
  const distance = getParameter(orbit) / (1 + orbit.eccentricity * Math.cos(anomaly));
  return orient(orbit, distance * Math.cos(anomaly), distance * Math.sin(anomaly));
}

/** 真近點角對應的速度（公里／秒） */
function getVelocity(orbit: StreamOrbit, anomaly: number): Vector {
  const pace = Math.sqrt(SUN_GRAVITY / getParameter(orbit)) * KM_PER_SECOND;
  return orient(orbit, -pace * Math.sin(anomaly), pace * (orbit.eccentricity + Math.cos(anomaly)));
}

/** 過近日點之後幾天走到這個真近點角 */
function getDays({ perihelion, eccentricity }: StreamOrbit, anomaly: number): number {
  const semiMajor = perihelion / (1 - eccentricity);
  const eccentric =
    2 * Math.atan(Math.sqrt((1 - eccentricity) / (1 + eccentricity)) * Math.tan(anomaly / 2));
  return (eccentric - eccentricity * Math.sin(eccentric)) * Math.sqrt(semiMajor ** 3 / SUN_GRAVITY);
}

/** 從近日點之前到之後，每隔相同時間的位置；塵埃照這張表往前走，離太陽近的時候自然比較快 */
export function getStreamTable(id: StreamId): { points: Vector[]; days: number } {
  const orbit: StreamOrbit = STREAM_ORBITS[id];
  const aphelion = (orbit.perihelion * (1 + orbit.eccentricity)) / (1 - orbit.eccentricity);
  // 整個軌道都在範圍內時走完一圈，否則走到範圍的邊緣
  const edge =
    aphelion <= REACH
      ? Math.PI - 1e-6
      : Math.acos((getParameter(orbit) / REACH - 1) / orbit.eccentricity);
  const half = getDays(orbit, edge);
  const points = Array.from({ length: TABLE_SIZE }, (_, index) => {
    const target = (index / (TABLE_SIZE - 1)) * 2 * half - half;
    // 時間隨真近點角一路增加，用二分法找
    let [low, high] = [-edge, edge];
    for (let step = 0; step < 40; step++) {
      const middle = (low + high) / 2;
      if (getDays(orbit, middle) < target) low = middle;
      else high = middle;
    }
    return getPoint(orbit, (low + high) / 2);
  });
  return { points, days: 2 * half };
}

const toVector = ({ x, y, latitude, sunDistanceAu }: HeliocentricPoint): Vector =>
  toEquatorial([x, y, sunDistanceAu * Math.sin(latitude * DEGREE)]);

/** 地球的日心位置（AU）與速度（公里／秒） */
export function getEarth(time: number): { at: Vector; velocity: Vector } {
  const [before, at, after] = [-DAY, 0, DAY].map((shift) =>
    toVector(getPlanetPositions(new Date(time + shift)).find(({ id }) => id === "earth")!),
  );
  return {
    at,
    velocity: after.map((value, axis) => ((value - before[axis]) / 2) * KM_PER_SECOND) as Vector,
  };
}

export const getSunDirection = (time: number): Vector =>
  normalize(getEarth(time).at.map((value) => -value) as Vector);

interface Crossing {
  // 塵埃帶離地球最近的地方有多遠（AU）
  gap: number;
  // 從地球看，塵埃從哪個方向飛來（赤道座標的單位向量）
  radiant: Vector;
  // 撞進大氣的速度（公里／秒）
  speed: number;
}

/** 某個時刻，地球與塵埃帶最接近的地方 */
export function getCrossing(id: StreamId, time: number): Crossing {
  const orbit: StreamOrbit = STREAM_ORBITS[id];
  const earth = getEarth(time);
  const getGap = (anomaly: number) =>
    Math.hypot(...getPoint(orbit, anomaly).map((value, axis) => value - earth.at[axis]));
  let best = 0;
  let step = 1;
  // 先每隔 1 度找，再愈找愈細
  const limit = Math.acos(-1 / (orbit.eccentricity + 0.05)) / DEGREE || 178;
  for (let degree = -limit; degree <= limit; degree += step) {
    if (getGap(degree * DEGREE) < getGap(best * DEGREE)) best = degree;
  }
  while (step > 1e-4) {
    step /= 2;
    for (const degree of [best - step, best + step]) {
      if (getGap(degree * DEGREE) < getGap(best * DEGREE)) best = degree;
    }
  }
  const relative = getVelocity(orbit, best * DEGREE).map(
    (value, axis) => value - earth.velocity[axis],
  ) as Vector;
  return {
    gap: getGap(best * DEGREE),
    radiant: normalize(relative.map((value) => -value) as Vector),
    speed: Math.hypot(...relative, ESCAPE_SPEED),
  };
}

/** 內側行星與木星的軌道，頭尾相接 */
export const ORBIT_PLANETS = ["mercury", "venus", "earth", "mars", "jupiter"] as const;
export type OrbitPlanetId = (typeof ORBIT_PLANETS)[number];

export const getOrbits = (time: number): { id: OrbitPlanetId; points: Vector[] }[] =>
  ORBIT_PLANETS.map((id) => {
    const points = getPlanetOrbit(id, new Date(time)).map(toVector);
    return { id, points: [...points, points[0]] };
  });

export const getPlanets = (time: number): { id: OrbitPlanetId; at: Vector }[] =>
  getPlanetPositions(new Date(time)).flatMap((planet) => {
    const id = ORBIT_PLANETS.find((item) => item === planet.id);
    return id ? [{ id, at: toVector(planet) }] : [];
  });

/** 從遠處看整個內太陽系，或停在地球旁邊看塵埃飛來 */
export type ViewMode = "far" | "earth";

const FIELD = 36;
const FAR_LATITUDE = 27;
// 鏡頭在地球前方偏一邊，地球留在靠近鏡頭的這一側
const LEAD = 52;
// 畫面的短邊至少看得到離太陽多遠（AU）
const FAR_REACH = 1.42;

const getEarthLongitude = (time: number) =>
  getPlanetPositions(new Date(time)).find(({ id }) => id === "earth")!.longitude;

/** 從遠處看時，訪客還沒轉動的方向；跟著地球繞太陽 */
export const getFront = (time: number): GeoPoint => ({
  latitude: FAR_LATITUDE,
  longitude: getEarthLongitude(time) + LEAD,
});

/** 從遠處看整個內太陽系 */
export function getCamera(time: number, turn: GeoPoint, aspect: number): SpaceCamera {
  const { right, up, toward } = getAxes(getTurnedFront(getFront(time), turn));
  const distance = FAR_REACH / Math.min(1, aspect) / Math.tan((FIELD / 2) * DEGREE);
  return {
    axes: [right, up, toward].flatMap(toEquatorial),
    position: toEquatorial(toward).map((value) => value * distance) as Vector,
    field: FIELD,
    center: [0, 0],
  };
}

const dot = (a: Vector, b: Vector) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
export const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mix = (a: Vector, by: number, b: Vector, to: number) =>
  a.map((value, axis) => value * by + b[axis] * to) as Vector;

const EARTH_FIELD = 40;
// 鏡頭離地球中心幾個地球半徑
const EARTH_DISTANCE = 3.9;
// 塵埃稍微從鏡頭後方飛來（和視線的夾角餘弦），在畫面上由左上往右下
const TOWARD_RADIANT = 0.3;
const SCREEN_ANGLE = 148 * DEGREE;
// 太陽和鏡頭方向的夾角餘弦，地球才會一部分是白天、一部分是晚上
const TOWARD_SUN = 0.22;

/** 停在地球旁邊的鏡頭；以地球中心為原點、地球半徑為單位 */
export function getEarthCamera(
  radiant: Vector,
  sun: Vector,
  turn: GeoPoint,
  aspect: number,
): SpaceCamera {
  // 和輻射點垂直、最靠近太陽的方向，以及和兩者都垂直的方向
  const height = dot(sun, radiant);
  const nearSun = normalize(mix(sun, 1, radiant, -height));
  const aside = cross(radiant, nearSun);
  const rest = Math.sqrt(1 - TOWARD_RADIANT ** 2);
  const wanted = (TOWARD_SUN - TOWARD_RADIANT * height) / (rest * Math.sqrt(1 - height ** 2));
  const cos = Math.max(-0.95, Math.min(0.95, wanted));
  // 兩邊都可以，選離兩極較遠的一邊；地圖在兩極附近拉得很長，不好看
  const [toward] = [1, -1]
    .map((side) =>
      mix(radiant, TOWARD_RADIANT, mix(nearSun, cos, aside, side * Math.sqrt(1 - cos ** 2)), rest),
    )
    .sort((a, b) => Math.abs(a[2]) - Math.abs(b[2]));
  // 輻射點投影在畫面上的方向，和它逆時針轉 90 度的方向
  const along = normalize(mix(radiant, 1, toward, -TOWARD_RADIANT));
  const across = cross(toward, along);
  const right = mix(along, Math.cos(SCREEN_ANGLE), across, -Math.sin(SCREEN_ANGLE));
  const up = mix(along, Math.sin(SCREEN_ANGLE), across, Math.cos(SCREEN_ANGLE));
  // 訪客轉動時繞著地球走
  const front = getAxes(getTurnedFront({ latitude: 0, longitude: 0 }, turn));
  const axes = [front.right, front.up, front.toward].map(([x, y, z]) =>
    mix(mix(toward, x, right, y), 1, up, z),
  );
  return {
    axes: axes.flat(),
    position: axes[2].map((value) => value * EARTH_DISTANCE) as Vector,
    field: EARTH_FIELD,
    // 寬螢幕的地球偏右，左邊留給飛來的塵埃
    center: [Math.max(0, 0.42 - 0.42 / aspect), -0.1],
  };
}

/** 塵埃帶的名稱寫在哪裡：畫面裡離太陽與地球都最遠的一點 */
export function getLabelPoint(
  id: StreamId,
  camera: SpaceCamera,
  earth: Vector,
  aspect: number,
): Vector {
  const { points } = getLabelTable(id);
  const [sunSpot, earthSpot] = [[0, 0, 0] as Vector, earth].map((point) =>
    projectToScreen(point, camera, aspect),
  );
  let best = points[0];
  let most = -1;
  for (const point of points) {
    const spot = projectToScreen(point, camera, aspect);
    // 四周留空間給文字
    if (!spot || Math.abs(spot.x) > 1 - 0.45 / aspect || Math.abs(spot.y) > 0.72) continue;
    const room = Math.min(
      ...[sunSpot, earthSpot].map((other) =>
        other ? Math.hypot((spot.x - other.x) * aspect, spot.y - other.y) : 9,
      ),
    );
    if (room > most) [best, most] = [point, room];
  }
  return best;
}

// 每格都要用到，算過一次就留著
const tables = new Map<StreamId, ReturnType<typeof getStreamTable>>();
function getLabelTable(id: StreamId) {
  const table = tables.get(id) ?? getStreamTable(id);
  tables.set(id, table);
  return table;
}
