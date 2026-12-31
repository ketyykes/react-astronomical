// 一天之內任何時刻的天空，由伺服器給的基準推算；瀏覽器拖曳時間時使用，不可匯入天文函式庫
import type { ConstellationId, NamedStarId, SkyChart } from "@/lib/astronomy/sky-chart.server";
import {
  advanceRotation,
  getDirection,
  projectToChart,
  rotate,
  type SkyDirection,
  type SkyRotation,
  toUnitVector,
  type Vector3,
} from "@/lib/astronomy/sky-geometry";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";

export type SkyBody = NakedEyePlanet | "sun" | "moon";

/** 恆星與星座的 J2000 赤道座標（度），內容是 star-data.json */
export interface StarData {
  // 赤經、赤緯、視星等，由亮到暗
  stars: number[][];
  constellationLines: number[][][];
  constellationLabels: [string, number, number][];
  namedStars: [string, number, number][];
}

/** 某個城市一整天的天空：起點的旋轉矩陣，以及天體在這段時間的位置 */
export interface SkyFrame {
  latitude: number;
  // 毫秒
  start: number;
  end: number;
  // 起點的旋轉矩陣
  rotation: SkyRotation;
  // 從地心看的 J2000 赤道座標（天文單位），從起點到終點等距取樣
  bodies: Record<SkyBody, Vector3[]>;
  // 起點與終點的視星等
  magnitudes: Record<NakedEyePlanet, [number, number]>;
  // 起點與終點的月相角（度，0 新月、180 滿月）；終點可能超過 360
  moonPhase: [number, number];
}

const DEGREE = Math.PI / 180;
const EARTH_RADIUS_AU = 6378.14 / 149_597_870.7;
// 比 1 等亮的星都併入第一級
const STAR_MAGNITUDES = [0, 1, 2, 3, 4];

/** 通過所有取樣點的多項式（Lagrange），place 是在第幾個取樣點，可以有小數 */
function interpolate(samples: Vector3[], place: number): Vector3 {
  const result = { x: 0, y: 0, z: 0 };
  for (const [index, sample] of samples.entries()) {
    let weight = 1;
    for (let other = 0; other < samples.length; other += 1) {
      if (other !== index) weight *= (place - other) / (index - other);
    }
    result.x += weight * sample.x;
    result.y += weight * sample.y;
    result.z += weight * sample.z;
  }
  return result;
}

/** 某個時刻的旋轉矩陣 */
export function getRotation({ rotation, latitude, start }: SkyFrame, time: number): SkyRotation {
  return advanceRotation(rotation, latitude, time - start);
}

/** 從地面看，天體在地平座標的方向；月亮離地球近，要扣掉觀測者離地心的距離 */
function getBodyVector(frame: SkyFrame, body: SkyBody, time: number, rotation: SkyRotation) {
  const samples = frame.bodies[body];
  const place = ((time - frame.start) / (frame.end - frame.start)) * (samples.length - 1);
  const { x, y, z } = rotate(rotation, interpolate(samples, place));
  const length = Math.hypot(x, y, z - EARTH_RADIUS_AU);
  return { x: x / length, y: y / length, z: (z - EARTH_RADIUS_AU) / length };
}

/** 天體某個時刻的位置，不含大氣折射 */
export function getBodyPosition(frame: SkyFrame, body: SkyBody, time: number): SkyDirection {
  return getDirection(getBodyVector(frame, body, time, getRotation(frame, time)));
}

/** 恆星或星座某個時刻的位置；ra 與 dec 是 J2000 赤道座標（度） */
export function getStarPosition(
  frame: SkyFrame,
  ra: number,
  dec: number,
  time: number,
): SkyDirection {
  return getDirection(rotate(getRotation(frame, time), toUnitVector(ra, dec)));
}

// 線段與地平線的交點；仍為單位向量，才能套用同一個投影
function findHorizonCrossing(from: Vector3, to: Vector3): Vector3 {
  const ratio = from.z / (from.z - to.z);
  const x = from.x + ratio * (to.x - from.x);
  const y = from.y + ratio * (to.y - from.y);
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length, z: 0 };
}

/** 恆星、星座連線與名稱的位置 */
export function drawStars(data: StarData, rotation: SkyRotation) {
  const toHorizontal = (ra: number, dec: number) => rotate(rotation, toUnitVector(ra, dec));

  const stars = STAR_MAGNITUDES.map((magnitude) => ({ magnitude, path: "" }));
  for (const [ra, dec, magnitude] of data.stars) {
    const vector = toHorizontal(ra, dec);
    if (vector.z >= 0) {
      const { x, y } = projectToChart(vector);
      stars[Math.max(0, Math.floor(magnitude))].path += `M${x} ${y}h0`;
    }
  }

  let constellationLines = "";
  for (const line of data.constellationLines) {
    const vectors = line.map(([ra, dec]) => toHorizontal(ra, dec));
    let isDrawing = false;

    for (let index = 1; index < vectors.length; index++) {
      const from = vectors[index - 1];
      const to = vectors[index];
      if (from.z < 0 && to.z < 0) {
        continue;
      }

      // 跨越地平線的線段只畫到交點
      if (!isDrawing) {
        const start = projectToChart(from.z < 0 ? findHorizonCrossing(from, to) : from);
        constellationLines += `M${start.x} ${start.y}`;
      }
      // M 之後接續的座標視為 L，可省略指令
      const end = projectToChart(to.z < 0 ? findHorizonCrossing(from, to) : to);
      constellationLines += ` ${end.x} ${end.y}`;
      isDrawing = to.z >= 0;
    }
  }

  const placeItems = <Id extends string>(items: [string, number, number][]) =>
    items.flatMap(([id, ra, dec]) => {
      const vector = toHorizontal(ra, dec);
      return vector.z >= 0 ? [{ id: id as Id, ...projectToChart(vector) }] : [];
    });

  return {
    stars,
    constellationLines,
    constellationLabels: placeItems<ConstellationId>(data.constellationLabels),
    namedStars: placeItems<NamedStarId>(data.namedStars),
  };
}

/** 某個時刻的月相角（度，0 至 360）與照亮比例 */
export function getMoonLight({ start, end, moonPhase }: SkyFrame, time: number) {
  const [from, to] = moonPhase;
  const phaseAngle = (from + ((to - from) * (time - start)) / (end - start)) % 360;
  return { phaseAngle, illumination: (1 - Math.cos(phaseAngle * DEGREE)) / 2 };
}

/** 行星某個時刻的視星等 */
export function getPlanetMagnitude(
  { start, end, magnitudes }: SkyFrame,
  id: NakedEyePlanet,
  time: number,
): number {
  const [from, to] = magnitudes[id];
  return from + ((to - from) * (time - start)) / (end - start);
}

export const PLANETS: NakedEyePlanet[] = ["mercury", "venus", "mars", "jupiter", "saturn"];

/** 某個時刻的星圖 */
export function drawSky(data: StarData, frame: SkyFrame, time: number): SkyChart {
  const rotation = getRotation(frame, time);
  const placeBody = (body: SkyBody) => {
    const vector = getBodyVector(frame, body, time, rotation);
    return vector.z >= 0 ? projectToChart(vector) : null;
  };

  return {
    time: new Date(time),
    ...drawStars(data, rotation),
    planets: PLANETS.flatMap((id) => {
      const point = placeBody(id);
      return point ? [{ id, ...point }] : [];
    }),
    moon: placeBody("moon"),
  };
}
