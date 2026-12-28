import {
  Body,
  GeoMoon,
  GeoVector,
  KM_PER_AU,
  RotateVector,
  Rotation_EQJ_EQD,
  SiderealTime,
} from "astronomy-engine";

import type { SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import type { GeoPoint, MapPoint } from "@/lib/astronomy/iss-track";
import {
  type BesselianElements,
  createObserver,
  getAxisPoint,
  getLocalCircumstances,
  getShadowEdge,
  getShadowOutline,
} from "@/lib/eclipse-map/besselian";
import { createGlobeProjection, GLOBE_RADIUS } from "@/lib/eclipse-map/globe-projection";

// 只供 scripts/generate-eclipse-maps.ts 使用；執行期請讀 eclipse-map-data.json，並只以 import type 引用型別

export interface PartialArea {
  // 遮蔽比例達到 minObscuration 的所有範圍，包含更高的級距；0 表示看得到偏食的全部範圍
  minObscuration: number;
  path: string;
  // 直接標在線上的文字位置；放不下時為 null
  label: MapPoint | null;
}

export interface EclipsePath {
  // 中心線與南北界線，經緯度依時間排列，例如 `35.36 5.11 35.23 6.35`；沒有碰到地面的那一條為 null
  center: string | null;
  north: string | null;
  south: string | null;
  // 全食帶或環食帶與中心線在地圖上的路徑
  band: string;
  centerPath: string;
  // 全食或環食最久的地點；中心線沒有碰到地面時為 null
  longest: (GeoPoint & { durationSeconds: number }) | null;
}

export interface EclipseMapData {
  slug: string;
  elements: BesselianElements;
  // 半影在地球上的時段，以食甚前後的分鐘數表示
  begin: number;
  end: number;
  // 地圖正中央，也就是食甚時最接近月影軸線的地點
  center: GeoPoint;
  // 日偏食沒有全食帶或環食帶
  path: EclipsePath | null;
  areas: PartialArea[];
}

const HOUR = 3_600_000;
const RADIANS = Math.PI / 180;

// 日月半徑與地球大小和 eclipse-catalog-builder.ts 相同，頁面上的數字才會一致
const EARTH_RADIUS_KM = 6378.1366;
const SUN_RADIUS = 695_990 / EARTH_RADIUS_KM;
const MOON_RADIUS = 1736.65 / EARTH_RADIUS_KM;
const UNITS_PER_AU = KM_PER_AU / EARTH_RADIUS_KM;

// 半影掃過地球前後最多約 3 小時
const FIT_HOURS = 3.25;
const FIT_SAMPLES = 40;
const DEGREE = 3;

const AREA_LEVELS = [0, 0.25, 0.5, 0.75];
const LINE_POINTS = 80;
const LIMIT_SAMPLES = 36;
const SAME_DURATION_SECONDS = 5;
// 間隔夠放一行字以後，能多標一條線比離得更開重要
const ENOUGH_LABEL_GAP = 130;
// 比這窄的帶以南北界線相連，兩端經過中心線的端點；較寬的帶在日出日落的兩端呈弧形，改以網格描出外框
const MIN_TRACED_WIDTH_KM = 150;

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits)) + 0;
}

// --- 貝塞耳要素 ---

type Vector3 = [number, number, number];

/** 某一刻的貝塞耳要素，由日月的地心視位置直接推導 */
function computeElements(time: number) {
  const date = new Date(time);
  const rotation = Rotation_EQJ_EQD(date);
  const [sun, moon] = [GeoVector(Body.Sun, date, true), GeoMoon(date)].map((vector): Vector3 => {
    const { x, y, z } = RotateVector(rotation, vector);
    return [x * UNITS_PER_AU, y * UNITS_PER_AU, z * UNITS_PER_AU];
  });
  // 月影軸線由月球指向太陽
  const axis = sun.map((value, index) => value - moon[index]);
  const distance = Math.hypot(...axis);
  const rightAscension = Math.atan2(axis[1], axis[0]);
  const d = Math.asin(axis[2] / distance);
  const [sinA, cosA, sinD, cosD] = [
    Math.sin(rightAscension),
    Math.cos(rightAscension),
    Math.sin(d),
    Math.cos(d),
  ];
  const [mx, my, mz] = moon;
  const z = mx * cosD * cosA + my * cosD * sinA + mz * sinD;

  // 半影錐的頂點在月球與太陽之間，本影錐的頂點在月球背向太陽的一側
  const sinF1 = (SUN_RADIUS + MOON_RADIUS) / distance;
  const sinF2 = (SUN_RADIUS - MOON_RADIUS) / distance;
  const tanF1 = Math.tan(Math.asin(sinF1));
  const tanF2 = Math.tan(Math.asin(sinF2));
  return {
    x: my * cosA - mx * sinA,
    y: mz * cosD - mx * sinD * cosA - my * sinD * sinA,
    d: d / RADIANS,
    mu: SiderealTime(date) * 15 - rightAscension / RADIANS,
    l1: (z + MOON_RADIUS / sinF1) * tanF1,
    l2: (z - MOON_RADIUS / sinF2) * tanF2,
    tanF1,
    tanF2,
  };
}

/** 最小平方法的多項式係數，以高斯消去法解正規方程式 */
function fitPolynomial(hours: number[], values: number[]): number[] {
  const size = DEGREE + 1;
  const matrix = Array.from({ length: size }, (_, row) => [
    ...Array.from({ length: size }, (_, column) =>
      hours.reduce((sum, hour) => sum + hour ** (row + column), 0),
    ),
    hours.reduce((sum, hour, index) => sum + hour ** row * values[index], 0),
  ]);
  for (let pivot = 0; pivot < size; pivot += 1) {
    for (let row = 0; row < size; row += 1) {
      if (row === pivot) continue;
      const factor = matrix[row][pivot] / matrix[pivot][pivot];
      matrix[row] = matrix[row].map((value, column) => value - factor * matrix[pivot][column]);
    }
  }
  return matrix.map((row, index) => row[size] / row[index]);
}

function fitElements(peak: string): BesselianElements {
  const time = Date.parse(peak);
  // 取樣點在兩端較密，誤差才會平均分布
  const hours = Array.from(
    { length: FIT_SAMPLES },
    (_, index) => FIT_HOURS * Math.cos(((index + 0.5) / FIT_SAMPLES) * Math.PI),
  );
  const samples = hours.map((hour) => computeElements(time + hour * HOUR));
  const center = computeElements(time);
  // 時角跨過 360 度時接續下去
  const angles = samples.map(({ mu }, index) => {
    const expected = center.mu + 15 * hours[index];
    return mu + 360 * Math.round((expected - mu) / 360);
  });
  const fit = (values: number[]) => fitPolynomial(hours, values).map((value) => round(value, 8));
  return {
    peak,
    x: fit(samples.map(({ x }) => x)),
    y: fit(samples.map(({ y }) => y)),
    d: fit(samples.map(({ d }) => d)),
    mu: fit(angles),
    l1: fit(samples.map(({ l1 }) => l1)),
    l2: fit(samples.map(({ l2 }) => l2)),
    tanF1: round(center.tanF1, 8),
    tanF2: round(center.tanF2, 8),
  };
}

// --- 中心線與南北界線 ---

type TimedPoint = GeoPoint | null;

/**
 * 某一刻的界線位置：本影邊緣上，與地面的相對速度平行於邊緣的那一點，也就是當地恰好擦過本影的地方。
 * side 為 1 是前進方向的左側（北），-1 是右側（南）
 */
function getLimitPoint(elements: BesselianElements, hours: number, side: 1 | -1): TimedPoint {
  const step = 1 / 3600;
  // 正在靠近本影為負，正在離開為正
  const getTrend = (angle: number) => {
    const point = getShadowEdge(elements, hours, "umbra", angle);
    if (!point.isOnEarth) return null;
    const observe = createObserver(elements, point);
    const getGap = (at: number) => {
      const { separation, umbra } = observe(at);
      return separation - Math.abs(umbra);
    };
    return { point, trend: getGap(hours + step) - getGap(hours - step) };
  };

  // 影子相對於地面的前進方向，由基本平面的北方往東量
  const observe = createObserver(elements, getAxisPoint(elements, hours));
  const [before, after] = [observe(hours - step), observe(hours + step)];
  const heading = Math.atan2(after.u - before.u, after.v - before.v);

  // 只看碰到地球的那一段邊緣；影子有一部分落在地球外時，界線可能就在那一段的盡頭附近
  const angles = Array.from(
    { length: LIMIT_SAMPLES + 1 },
    (_, index) => heading - side * (index / LIMIT_SAMPLES) * Math.PI,
  );
  const isOnEarth = (angle: number) => getTrend(angle) !== null;
  const first = angles.findIndex(isOnEarth);
  const last = angles.map(isOnEarth).lastIndexOf(true);
  if (first === -1) return null;
  const begin = first === 0 ? angles[0] : bisect(isOnEarth, angles[first], angles[first - 1]);
  const end =
    last === LIMIT_SAMPLES ? angles[last] : bisect(isOnEarth, angles[last], angles[last + 1]);

  const isApproaching = (angle: number) => (getTrend(angle)?.trend ?? 0) < 0;
  if (!isApproaching(begin) || isApproaching(end)) return null;
  return getTrend(bisect(isApproaching, begin, end))?.point ?? null;
}

/** 以二分法找出條件由成立變成不成立的位置，回傳仍成立的一側 */
function bisect(isInside: (value: number) => boolean, inside: number, outside: number): number {
  for (let step = 0; step < 30; step += 1) {
    const middle = (inside + outside) / 2;
    if (isInside(middle)) {
      inside = middle;
    } else {
      outside = middle;
    }
  }
  return inside;
}

/** 沿時間取樣成一條線，兩端以二分法找到日出與日落；取樣點在兩端較密，影子在那裡移動最快 */
function traceLine(getPoint: (hours: number) => TimedPoint): GeoPoint[] | null {
  const minutes = Array.from({ length: 1681 }, (_, index) => (index - 840) / 240);
  const hasPoint = (hours: number) => getPoint(hours) !== null;
  const valid = minutes.filter(hasPoint);
  if (valid.length === 0) {
    return null;
  }
  const [first] = valid;
  const last = valid[valid.length - 1];
  const begin = bisect(hasPoint, first, first - 1 / 240);
  const end = bisect(hasPoint, last, last + 1 / 240);
  return Array.from({ length: LINE_POINTS }, (_, index) => {
    const ratio = (1 - Math.cos((index / (LINE_POINTS - 1)) * Math.PI)) / 2;
    return getPoint(begin + (end - begin) * ratio);
  }).filter((point) => point !== null);
}

function toLineText(line: GeoPoint[] | null): string | null {
  return (
    line &&
    line.map(({ latitude, longitude }) => `${round(latitude, 2)} ${round(longitude, 2)}`).join(" ")
  );
}

function getDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const half = (degrees: number) => Math.sin((degrees * RADIANS) / 2) ** 2;
  const chord =
    half(b.latitude - a.latitude) +
    Math.cos(a.latitude * RADIANS) *
      Math.cos(b.latitude * RADIANS) *
      half(b.longitude - a.longitude);
  return 2 * 6371 * Math.asin(Math.sqrt(chord));
}

function getLongest(
  elements: BesselianElements,
  greatest: NonNullable<SolarEclipse["greatest"]>,
): EclipsePath["longest"] {
  const { latitude, longitude, durationSeconds } = greatest;
  if (durationSeconds === undefined) return null;

  const getDuration = (hours: number) => {
    const point = getAxisPoint(elements, hours);
    const view = getLocalCircumstances(elements, point.latitude, point.longitude);
    if (!point.isOnEarth || view.kind === "none" || !view.totalBegin || !view.totalEnd) {
      return null;
    }
    return {
      latitude: round(point.latitude, 2),
      longitude: round(point.longitude, 2),
      durationSeconds: Math.round((view.totalEnd - view.totalBegin) / 1000),
      kind: view.kind,
    };
  };
  const samples = Array.from({ length: 1681 }, (_, index) => getDuration((index - 840) / 240));
  // 全環食以全食段為準
  const candidates = samples.filter((sample) => sample !== null);
  const total = candidates.filter(({ kind }) => kind === "total");
  const [best] = (total.length > 0 ? total : candidates).sort(
    (a, b) => b.durationSeconds - a.durationSeconds,
  );
  // 多半和食甚地點只差幾秒，沿用食甚地點，頁面上的數字才會一致；有些環食在兩端明顯較久
  return best.durationSeconds - durationSeconds <= SAME_DURATION_SECONDS
    ? { latitude, longitude, durationSeconds }
    : {
        latitude: best.latitude,
        longitude: best.longitude,
        durationSeconds: best.durationSeconds,
      };
}

// --- 地圖上的外框 ---

/** Douglas–Peucker：保留離首尾連線最遠的點，直到偏差都在容許範圍內 */
function simplify(points: MapPoint[], tolerance: number): MapPoint[] {
  const start = points[0];
  const end = points[points.length - 1];
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  let farthest = 0;
  let farthestDistance = 0;
  for (const [index, { x, y }] of points.entries()) {
    const distance =
      length === 0
        ? Math.hypot(x - start.x, y - start.y)
        : Math.abs((end.y - start.y) * (x - start.x) - (end.x - start.x) * (y - start.y)) / length;
    if (distance > farthestDistance) {
      farthest = index;
      farthestDistance = distance;
    }
  }
  if (farthestDistance <= tolerance) {
    return [start, end];
  }
  return [
    ...simplify(points.slice(0, farthest + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(farthest), tolerance),
  ];
}

/** 相對位移的路徑，座標取到整數 */
function toPath(points: MapPoint[], isClosed: boolean): string {
  const rounded = points
    .map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }))
    .filter(
      ({ x, y }, index, all) => index === 0 || x !== all[index - 1].x || y !== all[index - 1].y,
    );
  if (rounded.length < 2) return "";
  const steps = rounded
    .slice(1)
    .map(({ x, y }, index) => `${x - rounded[index].x} ${y - rounded[index].y}`);
  return `M${rounded[0].x} ${rounded[0].y}l${steps.join(" ").replaceAll(" -", "-")}${isClosed ? "z" : ""}`;
}

/**
 * 條件成立的範圍外框，在地圖座標上以網格描出（marching squares），邊界以二分法求到小數位。
 * 球面以外取最近的邊緣，外框才會延伸到地球邊緣，由畫面裁切。
 */
function traceRegion(isInside: (point: MapPoint) => boolean, cells: number): MapPoint[][] {
  const size = cells + 5;
  const step = (2 * GLOBE_RADIUS) / cells;
  const toPoint = (column: number, row: number) => ({
    x: -GLOBE_RADIUS + (column - 2) * step,
    y: -GLOBE_RADIUS + (row - 2) * step,
  });
  const clamp = ({ x, y }: MapPoint) => {
    const scale = Math.max(1, Math.hypot(x, y) / (GLOBE_RADIUS * 0.99999));
    return { x: x / scale, y: y / scale };
  };
  const inside = Array.from({ length: size * size }, (_, index) => {
    const column = index % size;
    const row = Math.floor(index / size);
    // 最外圈一律不成立，外框才會封閉
    if (column === 0 || row === 0 || column === size - 1 || row === size - 1) return false;
    return isInside(clamp(toPoint(column, row)));
  });

  // 每個格點有兩條邊：往右（偶數）與往下（奇數）；外框由 entry 進入一格、從 exit 離開
  const exits = new Map<number, number>();
  for (let row = 0; row < size - 1; row += 1) {
    for (let column = 0; column < size - 1; column += 1) {
      const node = row * size + column;
      const corners = [
        inside[node],
        inside[node + 1],
        inside[node + size + 1],
        inside[node + size],
      ];
      const edges = [node * 2, (node + 1) * 2 + 1, (node + size) * 2, node * 2 + 1];
      for (let entry = 0; entry < 4; entry += 1) {
        if (corners[entry] || !corners[(entry + 1) % 4]) continue;
        let exit = (entry + 1) % 4;
        while (corners[(exit + 1) % 4]) {
          exit = (exit + 1) % 4;
        }
        exits.set(edges[entry], edges[exit]);
      }
    }
  }

  const getCrossing = (edge: number) => {
    const node = Math.floor(edge / 2);
    const from = toPoint(node % size, Math.floor(node / size));
    const to = edge % 2 === 0 ? { x: from.x + step, y: from.y } : { x: from.x, y: from.y + step };
    let [low, high] = inside[node] ? [from, to] : [to, from];
    for (let iteration = 0; iteration < 12; iteration += 1) {
      const middle = { x: (low.x + high.x) / 2, y: (low.y + high.y) / 2 };
      if (isInside(clamp(middle))) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return low;
  };

  const rings: MapPoint[][] = [];
  while (exits.size > 0) {
    const [first] = exits.keys();
    const ring: MapPoint[] = [];
    let edge: number | undefined = first;
    while (edge !== undefined && exits.has(edge)) {
      ring.push(getCrossing(edge));
      const next: number = exits.get(edge)!;
      exits.delete(edge);
      edge = next;
    }
    rings.push(ring);
  }
  return rings;
}

function toRegionPath(rings: MapPoint[][], tolerance: number): string {
  return rings
    .filter((ring) => ring.length > 3)
    .map((ring) => toPath(simplify([...ring, ring[0]], tolerance).slice(0, -1), true))
    .join("");
}

/**
 * 等遮蔽線的文字位置：由地圖中央往某個方向走，與每一條線相交的地方。
 * 試過各個方向，優先標出最多條線，其次讓文字之間、文字與中央之間的空間夠大
 */
function getLabelPositions(getValue: (point: MapPoint) => number, levels: number[]) {
  const step = 10;
  const limit = GLOBE_RADIUS * 0.9;
  let best: { gap: number; points: (MapPoint | null)[] } = {
    gap: 0,
    points: levels.map(() => null),
  };
  for (let angle = 0; angle < 360; angle += 10) {
    const [dx, dy] = [Math.cos(angle * RADIANS), Math.sin(angle * RADIANS)];
    const distances = levels.map((level) => {
      let crossing: number | null = null;
      for (let distance = step; distance <= limit; distance += step) {
        const isBefore =
          getValue({ x: dx * (distance - step), y: dy * (distance - step) }) >= level;
        if (isBefore && getValue({ x: dx * distance, y: dy * distance }) < level) {
          crossing = distance;
        }
      }
      return crossing;
    });
    const found = distances.filter((distance) => distance !== null).sort((a, b) => a - b);
    if (found.length === 0) continue;
    // 直向的文字較矮，可以排得比橫向近
    const gaps = found.map((distance, index) => distance - (found[index - 1] ?? 0));
    const gap =
      Math.min(ENOUGH_LABEL_GAP, Math.min(...gaps) * (0.6 + 0.4 * Math.abs(dy))) * found.length;
    if (gap > best.gap) {
      best = {
        gap,
        points: distances.map((distance) =>
          distance === null ? null : { x: Math.round(dx * distance), y: Math.round(dy * distance) },
        ),
      };
    }
  }
  return best.points;
}

export function buildEclipseMap(eclipse: SolarEclipse): EclipseMapData {
  const elements = fitElements(eclipse.peak);
  const minutes = Array.from({ length: 421 }, (_, index) => index - 210).filter(
    (minute) => getShadowOutline(elements, minute / 60, "penumbra").length > 0,
  );
  const peakPoint = getAxisPoint(elements, 0);
  const center = {
    latitude: round(peakPoint.latitude, 2),
    longitude: round(peakPoint.longitude, 2),
  };
  const { project, unproject } = createGlobeProjection(center);

  const getView = (point: MapPoint) => {
    const { latitude, longitude } = unproject(point)!;
    return getLocalCircumstances(elements, latitude, longitude);
  };
  const getObscuration = (point: MapPoint) => {
    const view = getView(point);
    return view.kind === "none" ? -1 : view.obscuration;
  };

  let path: EclipsePath | null = null;
  if (eclipse.kind !== "partial") {
    const centerLine = traceLine((hours) => {
      const point = getAxisPoint(elements, hours);
      return point.isOnEarth ? point : null;
    });
    const north = traceLine((hours) => getLimitPoint(elements, hours, 1));
    const south = traceLine((hours) => getLimitPoint(elements, hours, -1));

    const isNarrow =
      centerLine !== null &&
      north !== null &&
      south !== null &&
      getDistanceKm(north[LINE_POINTS / 2], south[LINE_POINTS / 2]) < MIN_TRACED_WIDTH_KM;
    const band = isNarrow
      ? toPath(
          [...north, ...centerLine.slice(-1), ...[...south].reverse(), centerLine[0]].map(project),
          true,
        )
      : toRegionPath(
          traceRegion((point) => !["none", "partial"].includes(getView(point).kind), 250),
          1,
        );
    path = {
      center: toLineText(centerLine),
      north: toLineText(north),
      south: toLineText(south),
      band,
      centerPath: centerLine ? toPath(simplify(centerLine.map(project), 0.5), false) : "",
      longest: getLongest(elements, eclipse.greatest!),
    };
  }

  const areas = AREA_LEVELS.map((minObscuration) => ({
    minObscuration,
    path: toRegionPath(
      traceRegion((point) => getObscuration(point) >= minObscuration, 100),
      1.5,
    ),
  })).filter((area) => area.path);
  const labels = getLabelPositions(
    getObscuration,
    areas.map(({ minObscuration }) => minObscuration),
  );

  return {
    slug: eclipse.slug,
    elements,
    begin: minutes[0],
    end: minutes[minutes.length - 1],
    center,
    path,
    areas: areas.map((area, index) => ({ ...area, label: labels[index] })),
  };
}
