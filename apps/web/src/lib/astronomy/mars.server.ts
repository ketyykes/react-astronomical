import {
  AngleFromSun,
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

import { KM_PER_AU } from "@/lib/astronomy/probes";

export interface MarsStatus {
  distanceKm: number;
  lightTimeSeconds: number;
  magnitude: number;
  angularDiameterArcsec: number;
  // IAU 小寫三碼
  constellation: string;
  elongationDeg: number;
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
}

export interface OrbitPoint {
  // 日心黃經（度）
  longitude: number;
  distanceAu: number;
}

export interface OrbitSample {
  // YYYY-MM-DD，該日 00:00 UTC
  time: string;
  earth: OrbitPoint;
  mars: OrbitPoint;
}

const DAY = 86_400_000;
const SPEED_OF_LIGHT_KM_S = 299_792.458;
const MARS_RADIUS_KM = 3389.5;
const EARTH_SEMI_MAJOR_AU = 1;
const MARS_SEMI_MAJOR_AU = 1.523679;
const EARTH_YEAR_DAYS = 365.256;
const PATH_POINTS = 120;
const BODIES = { earth: Body.Earth, mars: Body.Mars };

// 霍曼轉移為橢圓軌道的一半，依克卜勒第三定律計算飛行天數
const TRANSFER_AU = (EARTH_SEMI_MAJOR_AU + MARS_SEMI_MAJOR_AU) / 2;
export const TRANSFER_DAYS = Math.round((EARTH_YEAR_DAYS / 2) * TRANSFER_AU ** 1.5);

// 發射時火星需領先地球的日心黃經（約 44.3 度），抵達時才會剛好在轉移軌道對面
const LAUNCH_PHASE_DEG = 180 - (360 / PlanetOrbitalPeriod(Body.Mars)) * TRANSFER_DAYS;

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
    elongationDeg: AngleFromSun(Body.Mars, date),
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

// 火星領先地球的角度與發射相位的差，範圍 -180 至 180
function getPhaseOffset(date: Date): number {
  const lead = getOrbitPoint(Body.Mars, date).longitude - getOrbitPoint(Body.Earth, date).longitude;
  return ((((lead - LAUNCH_PHASE_DEG + 180) % 360) + 360) % 360) - 180;
}

export function getLaunchWindows(from: Date, count: number): LaunchWindow[] {
  const windows: LaunchWindow[] = [];
  let time = from.getTime();
  let previous = getPhaseOffset(from);

  while (windows.length < count) {
    time += DAY;
    const current = getPhaseOffset(new Date(time));

    // 地球比火星快，差值由正轉負的那天即為窗口，再線性內插
    if (previous > 0 && current <= 0) {
      const date = new Date(time - DAY + (DAY * previous) / (previous - current));
      windows.push({ date, arrival: new Date(date.getTime() + TRANSFER_DAYS * DAY) });
      // 會合週期約 780 天，直接跳過前段不必逐日掃描
      time += 700 * DAY;
      previous = getPhaseOffset(new Date(time));
    } else {
      previous = current;
    }
  }
  return windows;
}

// 四捨五入以控制傳給前端的資料量
function roundPoint({ longitude, distanceAu }: OrbitPoint): OrbitPoint {
  return {
    longitude: Math.round(longitude * 10) / 10,
    distanceAu: Math.round(distanceAu * 1000) / 1000,
  };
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
