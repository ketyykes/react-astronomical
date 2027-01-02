import type { StandCamera } from "@/lib/live-surface/camera";
import { getLocalAxes, getLook, getToEquator, type Site, toVector } from "@/lib/live-surface/site";
import { type Look, SUN_RADIUS, type Vector } from "@/lib/live-surface/view";

/** 一個火星日（毫秒） */
export const SOL = 88_775_244;

/** 前後各一個火星日裡太陽與地球的方向（赤道座標），與火星的自轉 */
export interface Sol {
  now: number;
  // 火星北極的赤經與赤緯、現在本初子午線的角度與每天轉幾度
  pole: [ra: number, dec: number];
  spin: number;
  spinRate: number;
  // 離太陽幾個天文單位
  distance: number;
  // 一個火星日之前與之後的方向
  sun: [Vector, Vector];
  earth: [Vector, Vector];
}

/** 從登陸地點看到的天空；方位由北往東算 */
export interface SolView {
  sun: Look;
  earth: Look;
  // 當地的東、北、上，換成赤道座標
  basis: [Vector, Vector, Vector];
}

const DEGREE = Math.PI / 180;
const DAY = 86_400_000;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a: number, b: number, ratio: number) => a + (b - a) * ratio;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smooth = (from: number, to: number, value: number) => {
  const ratio = clamp((value - from) / (to - from), 0, 1);
  return ratio * ratio * (3 - 2 * ratio);
};

/** 從火星看到的太陽半徑（度） */
export const getSunRadius = ({ distance }: Sol) => SUN_RADIUS / distance;

function getViewAt(sol: Sol, site: Site, time: number): SolView {
  const passed = time - sol.now;
  const toEquator = getToEquator({
    pole: sol.pole,
    turned: sol.spin + (sol.spinRate * passed) / DAY,
  });
  const basis = getLocalAxes(site).map(toEquator) as [Vector, Vector, Vector];
  const at = ([before, after]: [Vector, Vector]) =>
    before.map((value, axis) => mix(value, after[axis], (passed / SOL + 1) / 2)) as Vector;
  return { sun: getLook(at(sol.sun), basis), earth: getLook(at(sol.earth), basis), basis };
}

/** 當地太陽時：太陽最高時是 12 時，一個火星日分成 24 時 */
function getHour({ latitude }: Site, { azimuth, altitude }: Look): number {
  const [a, h, b] = [azimuth, altitude, latitude].map((value) => value * DEGREE);
  const west = -Math.cos(h) * Math.sin(a);
  const noon = Math.sin(h) * Math.cos(b) - Math.cos(h) * Math.cos(a) * Math.sin(b);
  return 12 + Math.atan2(west, noon) / DEGREE / 15;
}

/** 包含現在的那一個火星日裡，當地太陽時 hour 是地球上的什麼時刻 */
export function getTime(sol: Sol, site: Site, hour: number): Date {
  const current = getHour(site, getViewAt(sol, site, sol.now).sun);
  return new Date(Math.round(sol.now + ((hour - current) / 24) * SOL));
}

export const getSolView = (sol: Sol, site: Site, hour: number) =>
  getViewAt(sol, site, getTime(sol, site, hour).getTime());

const getSunDeclination = (sol: Sol) => {
  const middle = sol.sun[0].map((value, axis) => (value + sol.sun[1][axis]) / 2) as Vector;
  return Math.asin(dot(middle, toVector(sol.pole[1], sol.pole[0])));
};

export interface SunTimes {
  // 太陽整天都在天上或都不升起時，沒有日出與日落
  rise: number | null;
  set: number | null;
  isAlwaysUp: boolean;
}

/** 太陽上緣碰到地平線的當地太陽時 */
export function getSunTimes(sol: Sol, { latitude }: Site): SunTimes {
  const [b, d] = [latitude * DEGREE, getSunDeclination(sol)];
  const cosine =
    (Math.sin(-getSunRadius(sol) * DEGREE) - Math.sin(b) * Math.sin(d)) /
    (Math.cos(b) * Math.cos(d));
  if (Math.abs(cosine) > 1) return { rise: null, set: null, isAlwaysUp: cosine < 0 };
  const half = Math.acos(cosine) / DEGREE / 15;
  return { rise: 12 - half, set: 12 + half, isAlwaysUp: false };
}

// --- 鏡頭與播放 ---

/** 上午朝日出的方向，下午朝日落的方向；中午前後從面向赤道的那一側轉過去 */
export function getSolCamera(sol: Sol, { latitude }: Site, hour: number): StandCamera {
  const declination = getSunDeclination(sol);
  const rise = Math.acos(clamp(Math.sin(declination) / Math.cos(latitude * DEGREE), -1, 1));
  const side = 1 - 2 * smooth(9, 15, hour);
  const middle = latitude * DEGREE > declination ? 180 : 0;
  return {
    azimuth: (middle + (rise / DEGREE - middle) * side + 360) % 360,
    altitude: 11,
    field: 50,
  };
}

/** 沒有即時畫面時看哪一刻：日落；沒有日落的地方是太陽最接近地平線的時候，永晝在半夜、永夜在中午 */
export function getStillHour({ set, isAlwaysUp }: SunTimes): number {
  return set ?? (isAlwaysUp ? 24 : 12);
}

/** 第一次看到與換地點時播哪一段：由日落前到天色轉暗，沒有日落的地方看太陽最接近地平線的時候 */
export function getOpening(times: SunTimes): [from: number, to: number] {
  const middle = getStillHour(times);
  if (times.set !== null) return [middle - 0.4, Math.min(24, middle + 1.3)];
  return times.isAlwaysUp ? [middle - 1.5, middle] : [middle - 0.7, middle + 0.7];
}

/** 播放時每秒前進幾小時：太陽在地平線附近時慢下來 */
export const getPlayRate = (sunAltitude: number) =>
  mix(0.13, 1.5, smooth(9, 26, Math.abs(sunAltitude)));

// 太陽在各個仰角時的曝光；天黑時加強得比眼睛適應的少，才看得出天色變暗
const GAINS = [
  [-30, 2400],
  [-20, 900],
  [-14, 420],
  [-9, 190],
  [-5, 92],
  [-2, 48],
  [0, 30],
  [3, 18],
  [8, 10.5],
  [20, 6],
  [45, 4.2],
  [90, 3.7],
];

/** 曝光，以對數內插 */
export function getGain(altitude: number): number {
  const index = GAINS.findIndex(([level]) => altitude <= level);
  if (index === 0) return GAINS[0][1];
  const [low, dark] = GAINS[index - 1];
  const [high, bright] = GAINS[index];
  return dark * (bright / dark) ** ((altitude - low) / (high - low));
}

/** 太陽低於這個仰角，才看得到地球這顆星 */
export const DARK_ALTITUDE = -7;

/** 天黑的程度，0 至 1：塵埃在高空仍照得到陽光，火星的曙暮光比地球久 */
export const getNight = (sunAltitude: number) => smooth(-5, -22, sunAltitude);
