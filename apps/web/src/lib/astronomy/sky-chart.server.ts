import {
  Body,
  MakeTime,
  Observer,
  RotateVector,
  Rotation_EQJ_HOR,
  SearchAltitude,
  SearchHourAngle,
  Spherical,
  type Vector,
  VectorFromSphere,
} from "astronomy-engine";

// 恆星與星座資料取自 d3-celestial，授權見 star-data.LICENSE；座標為 J2000 赤道座標（度）
import starData from "@/lib/astronomy/star-data.json";
import {
  DARK_SKY_SUN_ALTITUDE,
  getHorizontalPosition,
  type NakedEyePlanet,
  PLANETS,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

export type ConstellationId =
  | "and"
  | "aqr"
  | "aql"
  | "ari"
  | "aur"
  | "boo"
  | "cnc"
  | "cma"
  | "cap"
  | "cas"
  | "cen"
  | "cru"
  | "cyg"
  | "gem"
  | "her"
  | "leo"
  | "lib"
  | "lyr"
  | "oph"
  | "ori"
  | "peg"
  | "per"
  | "psc"
  | "sgr"
  | "sco"
  | "tau"
  | "uma"
  | "umi"
  | "vir";

export type NamedStarId =
  | "achernar"
  | "polaris"
  | "aldebaran"
  | "rigel"
  | "capella"
  | "betelgeuse"
  | "canopus"
  | "sirius"
  | "procyon"
  | "pollux"
  | "regulus"
  | "spica"
  | "arcturus"
  | "antares"
  | "vega"
  | "altair"
  | "deneb"
  | "fomalhaut";

// 圓心 (0, 0) 為天頂、半徑 100 為地平線；x 向右、y 向下，北在上、東在左
export interface ChartPoint {
  x: number;
  y: number;
}

export interface SkyChart {
  time: Date;
  isLive: boolean;
  // 每顆星是長度為零的線段（`M x y h0`），需以 stroke 搭配 stroke-linecap="round" 畫出圓點，
  // 圓點直徑即 stroke-width；magnitude 為該級最亮的視星等，由亮到暗排列
  stars: { magnitude: number; path: string }[];
  constellationLines: string;
  constellationLabels: ({ id: ConstellationId } & ChartPoint)[];
  namedStars: ({ id: NamedStarId } & ChartPoint)[];
  planets: ({ id: NakedEyePlanet } & ChartPoint)[];
  moon: ChartPoint | null;
}

// 白天造訪時，改畫太陽降到此仰角（度）時的星空
const EVENING_CHART_SUN_ALTITUDE = -12;
// 比 1 等亮的星都併入第一級
const STAR_MAGNITUDES = [0, 1, 2, 3, 4];

const CHART_RADIUS = 100;

// 地平座標的單位向量：x 為北、y 為西、z 為天頂
type HorizontalVector = Pick<Vector, "x" | "y" | "z">;

type ToHorizontal = (ra: number, dec: number) => HorizontalVector;

function getChartTime(now: Date, observer: Observer): { time: Date; isLive: boolean } {
  if (getHorizontalPosition(Body.Sun, now, observer).altitude < DARK_SKY_SUN_ALTITUDE) {
    return { time: now, isLive: true };
  }

  // 從現在往後找，早晨造訪時才會是即將到來的晚上，而不是剛結束的那一夜。
  // 高緯度夏季的太陽可能降不到該仰角，改用太陽最低（時角 12 小時）的時刻
  const evening =
    SearchAltitude(Body.Sun, observer, -1, now, 1, EVENING_CHART_SUN_ALTITUDE) ??
    SearchHourAngle(Body.Sun, observer, 12, now).time;
  return { time: evening.date, isLive: false };
}

// 取到小數一位以縮小 HTML；無條件捨去可確保不會因進位而超出圓周
function truncate(value: number): number {
  return Math.trunc(value * 10) / 10;
}

// 立體投影 r = tan(天頂距 / 2)，對單位向量等同於除以 1 + z；只能用於地平線以上
function project({ x, y, z }: HorizontalVector): ChartPoint {
  const scale = CHART_RADIUS / (1 + z);
  return { x: truncate(y * scale), y: truncate(-x * scale) };
}

// 線段與地平線的交點；仍為單位向量，才能套用同一個投影
function findHorizonCrossing(from: HorizontalVector, to: HorizontalVector): HorizontalVector {
  const ratio = from.z / (from.z - to.z);
  const x = from.x + ratio * (to.x - from.x);
  const y = from.y + ratio * (to.y - from.y);
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length, z: 0 };
}

function buildStarGroups(toHorizontal: ToHorizontal): SkyChart["stars"] {
  const groups = STAR_MAGNITUDES.map((magnitude) => ({ magnitude, path: "" }));
  for (const [ra, dec, magnitude] of starData.stars) {
    const vector = toHorizontal(ra, dec);
    if (vector.z >= 0) {
      const { x, y } = project(vector);
      groups[Math.max(0, Math.floor(magnitude))].path += `M${x} ${y}h0`;
    }
  }
  return groups;
}

function buildConstellationLines(toHorizontal: ToHorizontal): string {
  let path = "";
  for (const line of starData.constellationLines) {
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
        const start = project(from.z < 0 ? findHorizonCrossing(from, to) : from);
        path += `M${start.x} ${start.y}`;
      }
      // M 之後接續的座標視為 L，可省略指令
      const end = project(to.z < 0 ? findHorizonCrossing(from, to) : to);
      path += ` ${end.x} ${end.y}`;
      isDrawing = to.z >= 0;
    }
  }
  return path;
}

export function getSkyChart(now: Date, city: City): SkyChart {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const { time, isLive } = getChartTime(now, observer);

  const astroTime = MakeTime(time);
  const rotation = Rotation_EQJ_HOR(astroTime, observer);
  const toHorizontal: ToHorizontal = (ra, dec) =>
    RotateVector(rotation, VectorFromSphere(new Spherical(dec, ra, 1), astroTime));

  function placeCatalogItems<Id extends string>(items: [Id, number, number][]) {
    return items.flatMap(([id, ra, dec]) => {
      const vector = toHorizontal(ra, dec);
      return vector.z >= 0 ? [{ id, ...project(vector) }] : [];
    });
  }

  // 太陽系天體需計入觀測地視差（月球可達 1 度），不能只用旋轉矩陣換算
  function placeBody(body: Body): ChartPoint | null {
    const { altitude, azimuth } = getHorizontalPosition(body, time, observer);
    if (altitude < 0) {
      return null;
    }
    // Spherical 的經度為逆時針，方位角為順時針，因此取負值
    return project(VectorFromSphere(new Spherical(altitude, -azimuth, 1), astroTime));
  }

  return {
    time,
    isLive,
    stars: buildStarGroups(toHorizontal),
    constellationLines: buildConstellationLines(toHorizontal),
    constellationLabels: placeCatalogItems(
      starData.constellationLabels as [ConstellationId, number, number][],
    ),
    namedStars: placeCatalogItems(starData.namedStars as [NamedStarId, number, number][]),
    planets: PLANETS.flatMap(({ id, body }) => {
      const point = placeBody(body);
      return point ? [{ id, ...point }] : [];
    }),
    moon: placeBody(Body.Moon),
  };
}
