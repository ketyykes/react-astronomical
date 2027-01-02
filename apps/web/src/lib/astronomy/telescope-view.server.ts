import {
  Body,
  EquatorFromVector,
  GeoVector,
  HelioVector,
  Illumination,
  JupiterMoons,
  MakeTime,
  Observer,
  RotateVector,
  RotationAxis,
  Rotation_EQJ_HOR,
  Vector,
} from "astronomy-engine";

import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import type { Vector3 } from "@/lib/astronomy/sky-geometry";
import type { City } from "@/lib/cities";

/** 有專頁的行星；火星的頁面是 /mars */
export type TelescopePlanet = "mercury" | "venus" | "jupiter" | "saturn" | "uranus" | "neptune";

export type JupiterMoonId = "io" | "europa" | "ganymede" | "callisto";

// transit：在木星前方；hidden：在木星後面；eclipsed：在木星的影子裡，也看不到
export type MoonState = "clear" | "transit" | "hidden" | "eclipsed";

/** 地心看去的位置，單位為角秒，以木星中心為原點 */
export interface JupiterMoon {
  id: JupiterMoonId;
  east: number;
  north: number;
  state: MoonState;
}

/** 從城市看出去的樣子。角度從正上方（天頂的方向）順時針算，單位為度 */
export interface TelescopeView {
  // 赤道半徑
  radiusKm: number;
  distanceKm: number;
  lightMinutes: number;
  magnitude: number;
  // 赤道的視直徑（角秒）
  diameter: number;
  // 照亮的比例，0 到 1
  illumination: number;
  // 亮的一側
  sunAngle: number;
  // 行星的北極
  axisAngle: number;
  // 北極朝地球傾斜的角度，南極朝地球時為負；土星的環和赤道在同一個平面
  axisTilt: number;
  celestialNorthAngle: number;
  // 正對地球的經度，往東為正；木星與土星用磁場的自轉（系統三），雲的轉速略有不同
  facingLongitude: number;
}

const BODIES: Record<TelescopePlanet | "mars", { body: Body; radiusKm: number }> = {
  mercury: { body: Body.Mercury, radiusKm: 2440.5 },
  venus: { body: Body.Venus, radiusKm: 6051.8 },
  mars: { body: Body.Mars, radiusKm: 3396.2 },
  jupiter: { body: Body.Jupiter, radiusKm: 71_492 },
  saturn: { body: Body.Saturn, radiusKm: 60_268 },
  uranus: { body: Body.Uranus, radiusKm: 25_559 },
  neptune: { body: Body.Neptune, radiusKm: 24_764 },
};
// 木星的極半徑比赤道半徑短的比例
const JUPITER_FLATTENING = 0.06487;
const DEGREE = Math.PI / 180;
const ARCSEC = DEGREE / 3600;
const DAY = 86_400;
const MOON_IDS: JupiterMoonId[] = ["io", "europa", "ganymede", "callisto"];

const dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const scale = ({ x, y, z }: Vector3, ratio: number) => ({
  x: x * ratio,
  y: y * ratio,
  z: z * ratio,
});
const add = (a: Vector3, b: Vector3) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const cross = (a: Vector3, b: Vector3) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const normalize = (vector: Vector3) => scale(vector, 1 / Math.sqrt(dot(vector, vector)));

/** 從地心看，行星的位置與光離開行星的時刻 */
function getLightPath(body: Body, date: Date) {
  const position = GeoVector(body, date, true);
  const distanceKm = position.Length() * KM_PER_AU;
  const lightSeconds = distanceKm / SPEED_OF_LIGHT_KM_S;
  return {
    distanceKm,
    lightSeconds,
    direction: normalize(position),
    departure: MakeTime(date).AddDays(-lightSeconds / DAY),
  };
}

/** 木星的四顆大衛星，由離木星近到遠；影子只看衛星的中心，進出的時刻可能差幾分鐘 */
export function getJupiterMoons(date: Date): JupiterMoon[] {
  const { direction, departure, distanceKm } = getLightPath(Body.Jupiter, date);
  const { radiusKm } = BODIES.jupiter;
  const { north: pole } = RotationAxis(Body.Jupiter, departure);
  const sunlight = HelioVector(Body.Jupiter, departure);
  const moons = JupiterMoons(departure);

  // 把扁球拉回正球，只要和半徑比較就知道有沒有被擋住
  const toSphere = (vector: Vector3) =>
    add(vector, scale(pole, dot(vector, pole) * (1 / (1 - JUPITER_FLATTENING) - 1)));
  // 沿著一個方向看過去，衛星和木星有沒有重疊；isBehind 是衛星在比較遠的那一側
  function getOverlap(moon: Vector3, line: Vector3) {
    const position = toSphere(moon);
    const axis = normalize(toSphere(line));
    const depth = dot(position, axis);
    const offset = add(position, scale(axis, -depth));
    return { isOver: Math.sqrt(dot(offset, offset)) < radiusKm, isBehind: depth > 0 };
  }

  const east = normalize({ x: -direction.y, y: direction.x, z: 0 });
  const north = cross(direction, east);
  const toArcsec = (km: number) => km / distanceKm / ARCSEC;

  return MOON_IDS.map((id) => {
    const moon = scale(moons[id], KM_PER_AU);
    const seen = getOverlap(moon, direction);
    const lit = getOverlap(moon, sunlight);
    let state: MoonState = "clear";
    if (seen.isOver) state = seen.isBehind ? "hidden" : "transit";
    else if (lit.isOver && lit.isBehind) state = "eclipsed";
    return { id, east: toArcsec(dot(moon, east)), north: toArcsec(dot(moon, north)), state };
  });
}

/** 以天體為中心，從城市看出去的上方與右方；右方是方位角增加的方向 */
function createScreen(direction: Vector3, date: Date, city: City) {
  const rotation = Rotation_EQJ_HOR(date, new Observer(city.latitude, city.longitude, 0));
  const time = MakeTime(date);
  const toHorizon = ({ x, y, z }: Vector3) => RotateVector(rotation, new Vector(x, y, z, time));
  // 地平座標的 x 為北、y 為西、z 為天頂
  const forward = toHorizon(direction);
  const up = normalize(add({ x: 0, y: 0, z: 1 }, scale(forward, -forward.z)));
  const right = cross(forward, up);
  return (vector: Vector3): number => {
    const horizontal = toHorizon(vector);
    return (Math.atan2(dot(horizontal, right), dot(horizontal, up)) / DEGREE + 360) % 360;
  };
}

/** 從地心看，行星在天上的位置（度，J2000） */
export function getSkyPosition(planet: TelescopePlanet, date: Date) {
  const { ra, dec } = EquatorFromVector(GeoVector(BODIES[planet].body, date, true));
  return { rightAscension: ra * 15, declination: dec };
}

/** 一個方向正對著行星上的哪個經度；本初子午線由赤道的升交點往東 spin 度 */
function getFacingLongitude(toward: Vector3, pole: Vector3, spin: number): number {
  const node = normalize({ x: -pole.y, y: pole.x, z: 0 });
  const angle = Math.atan2(dot(toward, cross(pole, node)), dot(toward, node)) / DEGREE;
  return (((angle - spin) % 360) + 360) % 360;
}

/** 那個時刻從城市看，行星在望遠鏡裡的大小、盈虧與方向 */
export function getTelescopeView(
  planet: TelescopePlanet | "mars",
  date: Date,
  city: City,
): TelescopeView {
  const { body, radiusKm } = BODIES[planet];
  const { direction, departure, distanceKm, lightSeconds } = getLightPath(body, date);
  const { mag, phase_fraction } = Illumination(body, date);
  const { north: pole, spin } = RotationAxis(body, departure);
  const getAngle = createScreen(direction, date, city);

  return {
    radiusKm,
    distanceKm,
    lightMinutes: lightSeconds / 60,
    magnitude: mag,
    diameter: (2 * Math.asin(radiusKm / distanceKm)) / ARCSEC,
    illumination: phase_fraction,
    sunAngle: getAngle(scale(HelioVector(body, departure), -1)),
    axisAngle: getAngle(pole),
    axisTilt: Math.asin(-dot(pole, direction)) / DEGREE,
    celestialNorthAngle: getAngle({ x: 0, y: 0, z: 1 }),
    facingLongitude: getFacingLongitude(scale(direction, -1), pole, spin),
  };
}
