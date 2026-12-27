import {
  Body,
  Constellation,
  Ecliptic,
  EquatorFromVector,
  GeoVector,
  HelioVector,
  Illumination,
  PlanetOrbitalPeriod,
  SearchRelativeLongitude,
} from "astronomy-engine";

import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import type { OrbitPoint, OrbitSample } from "@/lib/astronomy/mars";

export interface MarsStatus {
  distanceKm: number;
  lightTimeSeconds: number;
  magnitude: number;
  angularDiameterArcsec: number;
  // IAU 小寫三碼
  constellation: string;
}

export interface MarsOpposition {
  time: Date;
  distanceKm: number;
  magnitude: number;
  angularDiameterArcsec: number;
}

// 霍曼轉移的理想估計
export interface LaunchWindow {
  date: Date;
  arrival: Date;
  flightDays: number;
  // 出發時的地球與抵達時的火星，即轉移軌道的兩端
  earth: OrbitPoint;
  mars: OrbitPoint;
}

const DAY = 86_400_000;
const MARS_RADIUS_KM = 3389.5;
const EARTH_YEAR_DAYS = 365.256;
const PATH_POINTS = 120;
const BODIES = { earth: Body.Earth, mars: Body.Mars };

const TRANSFER_ITERATIONS = 6;
// 約等於窗口日期差 1 小時
const MAX_OFFSET_DEG = 0.02;
// 地球平均每天比火星多走的角度
const LEAD_LOSS_DEG_PER_DAY = 360 / EARTH_YEAR_DAYS - 360 / PlanetOrbitalPeriod(Body.Mars);

function getAppearance(date: Date) {
  const { geo_dist, mag } = Illumination(Body.Mars, date);
  const distanceKm = geo_dist * KM_PER_AU;
  return {
    distanceKm,
    magnitude: mag,
    angularDiameterArcsec: 2 * Math.asin(MARS_RADIUS_KM / distanceKm) * (180 / Math.PI) * 3600,
  };
}

export function getMarsStatus(date: Date): MarsStatus {
  const appearance = getAppearance(date);
  const { ra, dec } = EquatorFromVector(GeoVector(Body.Mars, date, true));

  return {
    ...appearance,
    lightTimeSeconds: appearance.distanceKm / SPEED_OF_LIGHT_KM_S,
    constellation: Constellation(ra, dec).symbol.toLowerCase(),
  };
}

export function getNextOppositions(from: Date, count: number): MarsOpposition[] {
  const oppositions: MarsOpposition[] = [];
  let start = from;

  while (oppositions.length < count) {
    const time = SearchRelativeLongitude(Body.Mars, 0, start).date;
    oppositions.push({ time, ...getAppearance(time) });
    start = new Date(time.getTime() + 100 * DAY);
  }
  return oppositions;
}

function getOrbitPoint(body: Body, date: Date): OrbitPoint {
  const vector = HelioVector(body, date);
  return { longitude: Ecliptic(vector).elon, distanceAu: vector.Length() };
}

// 四捨五入以控制傳給前端的資料量
function roundPoint({ longitude, distanceAu }: OrbitPoint): OrbitPoint {
  return {
    longitude: Math.round(longitude * 10) / 10,
    distanceAu: Math.round(distanceAu * 1000) / 1000,
  };
}

// 該時刻出發的霍曼轉移：軌道兩端是地球出發時與火星抵達時的實際日距
function getTransfer(time: number) {
  const date = new Date(time);
  const earth = getOrbitPoint(Body.Earth, date);
  let arrival = date;
  let mars = getOrbitPoint(Body.Mars, date);

  // 飛行時間取決於抵達時的火星日距，兩者互相影響；每次疊代誤差約縮為五分之一
  for (let i = 0; i < TRANSFER_ITERATIONS; i++) {
    const semiMajorAu = (earth.distanceAu + mars.distanceAu) / 2;
    // 飛行時間是橢圓軌道週期的一半，依克卜勒第三定律計算
    arrival = new Date(time + (EARTH_YEAR_DAYS / 2) * semiMajorAu ** 1.5 * DAY);
    mars = getOrbitPoint(Body.Mars, arrival);
  }
  // 抵達時的火星超前轉移軌道終點幾度，範圍 0 至 360
  const lead = (mars.longitude - earth.longitude + 180 + 360) % 360;
  return { date, arrival, earth, mars, lead };
}

// 找出火星抵達時剛好在出發時地球正對面的日期
export function getLaunchWindows(from: Date, count: number): LaunchWindow[] {
  const windows: LaunchWindow[] = [];
  let start = from.getTime();

  while (windows.length < count) {
    // 出發日愈晚超前愈少，先以平均速度估計歸零的日期，再逐步修正
    let transfer = getTransfer(start);
    let offset = transfer.lead;
    while (Math.abs(offset) > MAX_OFFSET_DEG) {
      transfer = getTransfer(transfer.date.getTime() + (offset / LEAD_LOSS_DEG_PER_DAY) * DAY);
      offset = ((transfer.lead + 180) % 360) - 180;
    }

    const { date, arrival, earth, mars } = transfer;
    windows.push({
      date,
      arrival,
      flightDays: Math.round((arrival.getTime() - date.getTime()) / DAY),
      earth: roundPoint(earth),
      mars: roundPoint(mars),
    });
    start = date.getTime() + 100 * DAY;
  }
  return windows;
}

export function getOrbitSamples(from: Date, years: number, stepDays: number): OrbitSample[] {
  const start = Math.floor(from.getTime() / DAY) * DAY;
  const count = Math.floor((years * 365.25) / stepDays) + 1;

  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start + i * stepDays * DAY);
    return {
      time: date.toISOString().slice(0, 10),
      earth: roundPoint(getOrbitPoint(Body.Earth, date)),
      mars: roundPoint(getOrbitPoint(Body.Mars, date)),
    };
  });
}

// 一個公轉週期的取樣點，供畫出封閉的橢圓軌道
export function getOrbitPath(planet: "earth" | "mars", date: Date): OrbitPoint[] {
  const body = BODIES[planet];
  const step = (PlanetOrbitalPeriod(body) * DAY) / PATH_POINTS;

  return Array.from({ length: PATH_POINTS }, (_, i) =>
    roundPoint(getOrbitPoint(body, new Date(date.getTime() + i * step))),
  );
}
