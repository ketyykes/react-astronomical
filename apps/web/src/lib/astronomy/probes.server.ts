import {
  Body,
  Constellation,
  EquatorFromVector,
  HelioState,
  MakeTime,
  RotateVector,
  Rotation_EQJ_ECL,
  SphereFromVector,
  Vector,
} from "astronomy-engine";

import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import {
  PROBES,
  type Probe,
  type ProbeId,
  type ProbeState,
  type Vector3,
} from "@/lib/astronomy/probes";

export interface ProbeStatus {
  id: ProbeId;
  sunDistanceKm: number;
  earthDistanceKm: number;
  // 地球到探測器的訊號單程時間
  lightTimeSeconds: number;
  // 相對太陽
  speedKmS: number;
  // 與太陽、地球距離的變化率，前端每秒更新用
  sunRateKmS: number;
  earthRateKmS: number;
  // 從太陽看的 J2000 黃道座標（度），畫方向圖用
  direction: { longitude: number; latitude: number };
  // 從地球看所在星座的 IAU 小寫三碼
  constellation: string;
}

const SECONDS_PER_DAY = 86_400;
const MS_PER_DAY = SECONDS_PER_DAY * 1000;
// Horizons 的時刻是 TDB，2017 年以後比 UTC 快 69.184 秒
const TDB_MINUS_UTC_MS = 69_184;

function getEpochDay({ date }: ProbeState): number {
  return Date.parse(date) / MS_PER_DAY;
}

// 以兩點三次埃爾米特內插取得日心位置（AU）與速度（AU/日）；區間外以端點速度直線外推
function getProbeMotion({ states }: Probe, day: number) {
  const [start, end] = states;
  const startDay = getEpochDay(start);
  const endDay = getEpochDay(end);

  if (day < startDay || day > endDay) {
    const anchor = day < startDay ? start : end;
    const elapsed = day - getEpochDay(anchor);
    return {
      position: anchor.position.map((p, i) => p + anchor.velocity[i] * elapsed) as Vector3,
      velocity: anchor.velocity,
    };
  }

  const span = endDay - startDay;
  const s = (day - startDay) / span;
  const position = start.position.map(
    (p, i) =>
      (2 * s ** 3 - 3 * s ** 2 + 1) * p +
      (s ** 3 - 2 * s ** 2 + s) * span * start.velocity[i] +
      (-2 * s ** 3 + 3 * s ** 2) * end.position[i] +
      (s ** 3 - s ** 2) * span * end.velocity[i],
  ) as Vector3;
  const velocity = start.position.map(
    (p, i) =>
      ((6 * s ** 2 - 6 * s) * (p - end.position[i])) / span +
      (3 * s ** 2 - 4 * s + 1) * start.velocity[i] +
      (3 * s ** 2 - 2 * s) * end.velocity[i],
  ) as Vector3;

  return { position, velocity };
}

// 距離變化率：速度在位置方向上的分量
function getRadialRate(position: Vector3, velocity: Vector3): number {
  const dot = position.reduce((sum, p, i) => sum + p * velocity[i], 0);
  return dot / Math.hypot(...position);
}

function toKmPerSecond(auPerDay: number): number {
  return (auPerDay * KM_PER_AU) / SECONDS_PER_DAY;
}

// 依與地球距離由遠到近
export function getProbeStatuses(date: Date): ProbeStatus[] {
  const time = MakeTime(date);
  const earth = HelioState(Body.Earth, time);
  const toEcliptic = Rotation_EQJ_ECL();
  const day = (date.getTime() + TDB_MINUS_UTC_MS) / MS_PER_DAY;

  return PROBES.map((probe) => {
    const { position, velocity } = getProbeMotion(probe, day);
    const fromEarth: Vector3 = [
      position[0] - earth.x,
      position[1] - earth.y,
      position[2] - earth.z,
    ];
    const relativeVelocity: Vector3 = [
      velocity[0] - earth.vx,
      velocity[1] - earth.vy,
      velocity[2] - earth.vz,
    ];
    const earthDistanceKm = Math.hypot(...fromEarth) * KM_PER_AU;
    const ecliptic = SphereFromVector(RotateVector(toEcliptic, new Vector(...position, time)));
    const { ra, dec } = EquatorFromVector(new Vector(...fromEarth, time));

    return {
      id: probe.id,
      sunDistanceKm: Math.hypot(...position) * KM_PER_AU,
      earthDistanceKm,
      lightTimeSeconds: earthDistanceKm / SPEED_OF_LIGHT_KM_S,
      speedKmS: toKmPerSecond(Math.hypot(...velocity)),
      sunRateKmS: toKmPerSecond(getRadialRate(position, velocity)),
      earthRateKmS: toKmPerSecond(getRadialRate(fromEarth, relativeVelocity)),
      direction: { longitude: ecliptic.lon, latitude: ecliptic.lat },
      constellation: Constellation(ra, dec).symbol.toLowerCase(),
    };
  }).sort((a, b) => b.earthDistanceKm - a.earthDistanceKm);
}
