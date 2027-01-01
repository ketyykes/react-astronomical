import { MakeTime, Observer, Rotation_EQJ_HOR } from "astronomy-engine";

import type { MeteorShower } from "@/lib/astronomy/meteor-showers";
import type { ShowerNight } from "@/lib/astronomy/meteor-showers.server";
import type { StarData } from "@/lib/astronomy/sky-frame";
import { toRowMajor } from "@/lib/astronomy/sky-frame.server";
import { rotate, toUnitVector, type Vector3 } from "@/lib/astronomy/sky-geometry";
// 恆星與星座資料取自 d3-celestial，授權見 star-data.LICENSE；座標為 J2000 赤道座標（度）
import starData from "@/lib/astronomy/star-data.json";
import type { City } from "@/lib/cities";

import {
  FOCAL,
  HOUR_SECONDS,
  type Meteor,
  type MeteorHour,
  packMeteors,
} from "./live-meteors/meteor-hour";

const DEGREE = Math.PI / 180;
// 看的方向比輻射點低一些，下方才看得到地面；太低時大半是地面，太高時不必仰到頭頂
const BELOW_RADIANT = 22;
const VIEW_ALTITUDE = { min: 26, max: 62 };
// 很寬的螢幕也夠用的範圍，超過的星星不傳給瀏覽器
const HALF_WIDTH = 225;
const HALF_HEIGHT = 75;
// 手機也看得到的範圍，上緣有淡出；流星都在這裡面，看到的顆數才會和文字相同
const METEOR_AREA = { halfWidth: 46, top: -41, bottom: 46 };
const STAR_MAGNITUDES = [0, 1, 2, 3, 4];

// 流星大約在離地 100 公里處發光
const METEOR_HEIGHT = 100;
// 離輻射點的角度；太近的幾乎是一個點，太遠的會跑出畫面
const DISTANCE = { min: 7, max: 46 };
const MIN_ALTITUDE = 4;

type View = [right: Vector3, up: Vector3, forward: Vector3];

const dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const round = (value: number) => Math.round(value * 10) / 10;

/** 地平座標的單位向量：x 朝北、y 朝西、z 朝天頂 */
function fromHorizontal(azimuth: number, altitude: number): Vector3 {
  const [a, h] = [azimuth * DEGREE, altitude * DEGREE];
  return { x: Math.cos(h) * Math.cos(a), y: -Math.cos(h) * Math.sin(a), z: Math.sin(h) };
}

// 從 center 往 bearing 走 distance（弧度）
function moveFrom(center: Vector3, bearing: number, distance: number): Vector3 {
  const length = Math.hypot(center.x, center.y) || 1;
  const side = { x: -center.y / length, y: center.x / length, z: 0 };
  const other = {
    x: -center.z * side.y,
    y: center.z * side.x,
    z: center.x * side.y - center.y * side.x,
  };
  const mix = (axis: keyof Vector3) =>
    Math.cos(distance) * center[axis] +
    Math.sin(distance) * (Math.cos(bearing) * side[axis] + Math.sin(bearing) * other[axis]);
  return { x: mix("x"), y: mix("y"), z: mix("z") };
}

/** 固定的亂數，同一個網址每次畫出來都相同，伺服器與瀏覽器也才一致 */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 2 ** 32;
  };
}

function project([right, up, forward]: View, vector: Vector3) {
  const depth = dot(vector, forward);
  if (depth < 0.1) return null;
  return {
    x: round((FOCAL * dot(vector, right)) / depth),
    y: round((-FOCAL * dot(vector, up)) / depth),
  };
}

const isVisible = ({ x, y }: { x: number; y: number }) =>
  Math.abs(x) <= METEOR_AREA.halfWidth && y >= METEOR_AREA.top && y <= METEOR_AREA.bottom;

const isInside = ({ x, y }: { x: number; y: number }) =>
  Math.abs(x) <= HALF_WIDTH && Math.abs(y) <= HALF_HEIGHT;

/**
 * 一小時的流星：方向從輻射點散開，角速度依流星的速度、離輻射點的角度與距離計算。
 * 出現的位置、先後與亮度是隨機的，愈暗的愈多（依 populationIndex）
 */
function createMeteors(
  { speed, populationIndex }: MeteorShower,
  radiant: Vector3,
  count: number,
  view: View,
): Meteor[] {
  const random = createRandom(20_270_101);
  return Array.from({ length: count }, (_, index) => {
    // 最暗的是 0，每亮一等，數量少 populationIndex 倍；亮 5 等以上都當作 1
    const brightness = Math.min(1, -Math.log(1 - random()) / Math.log(populationIndex) / 5);
    const duration = 0.35 + 0.35 * random() + 0.6 * brightness;
    // 每一段時間各有一顆，才不會全擠在一起
    const start = ((index + random()) / count) * (HOUR_SECONDS - 2);
    for (;;) {
      const bearing = random() * 2 * Math.PI;
      const distance = (DISTANCE.min + (DISTANCE.max - DISTANCE.min) * random()) * DEGREE;
      const from = moveFrom(radiant, bearing, distance);
      if (from.z < Math.sin(MIN_ALTITUDE * DEGREE)) continue;
      const range = METEOR_HEIGHT / from.z;
      const end = distance + ((speed * Math.sin(distance)) / range) * duration;
      const to = moveFrom(radiant, bearing, end);
      const [a, b] = [project(view, from), project(view, to)];
      if (to.z < Math.sin(MIN_ALTITUDE * DEGREE) || !a || !b || !isVisible(a) || !isVisible(b)) {
        continue;
      }
      return {
        from: [a.x, a.y],
        to: [b.x, b.y],
        start: round(start * 10) / 10,
        duration: round(duration * 10) / 10,
        brightness: round(brightness * 10) / 10,
      };
    }
  });
}

/** 顆數最多那一刻面向輻射點的天空，與那一小時的流星；當夜看不到時為 null */
export function getMeteorHour(
  shower: MeteorShower,
  best: ShowerNight["best"],
  city: City,
): MeteorHour | null {
  if (!best) return null;
  const rotation = toRowMajor(
    Rotation_EQJ_HOR(MakeTime(best.time), new Observer(city.latitude, city.longitude, 0)),
  );
  const azimuth = best.radiantAzimuth;
  const altitude = Math.min(
    VIEW_ALTITUDE.max,
    Math.max(VIEW_ALTITUDE.min, best.radiantAltitude - BELOW_RADIANT),
  );
  const view: View = [
    fromHorizontal(azimuth + 90, 0),
    fromHorizontal(azimuth, altitude + 90),
    fromHorizontal(azimuth, altitude),
  ];
  const place = (ra: number, dec: number) => {
    const vector = rotate(rotation, toUnitVector(ra, dec));
    return project(view, vector);
  };

  const { stars, constellationLines } = starData as unknown as StarData;
  const groups = STAR_MAGNITUDES.map(() => "");
  for (const [ra, dec, magnitude] of stars) {
    const point = place(ra, dec);
    if (point && isInside(point)) {
      groups[Math.max(0, Math.floor(magnitude))] += `M${point.x} ${point.y}h0`;
    }
  }
  let lines = "";
  for (const line of constellationLines) {
    for (const [index, [ra, dec]] of line.entries()) {
      if (index === 0) continue;
      const a = place(line[index - 1][0], line[index - 1][1]);
      const b = place(ra, dec);
      if (!a || !b || !(isInside(a) || isInside(b))) continue;
      // 和前一段相連時接著畫
      const start = `${a.x} ${a.y}`;
      lines += `${lines.endsWith(start) ? "" : `M${start}`}L${b.x} ${b.y}`;
    }
  }

  const radiant = rotate(rotation, toUnitVector(shower.radiant.ra, shower.radiant.dec));
  return {
    altitude: Math.round(altitude),
    stars: groups,
    lines,
    // 地平線是大圓，投影後是直線
    horizon: round(FOCAL * Math.tan(altitude * DEGREE)),
    radiant: project(view, radiant)!,
    meteors: packMeteors(createMeteors(shower, radiant, best.rate, view)),
    // 矩陣反過來乘，把地平座標換回赤道座標；即時畫面的第三個方向是背後
    axes: [view[0], view[1], { x: -view[2].x, y: -view[2].y, z: -view[2].z }].flatMap(
      ({ x, y, z }) =>
        [0, 1, 2].map((column) =>
          Number(
            (x * rotation[column] + y * rotation[3 + column] + z * rotation[6 + column]).toFixed(6),
          ),
        ),
    ),
  };
}
