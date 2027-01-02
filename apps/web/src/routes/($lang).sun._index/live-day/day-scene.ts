import { getSunPosition, type SunDay } from "@/lib/astronomy/sun-times";
import type { ViewDirection } from "@/lib/live-sky/view-direction";
import type { GeoPoint } from "@/lib/webgl/globe-view";

import { getDayMinute, getLightSegments, type LightPhase } from "../light-phases";

const MINUTE = 60_000;
const DAY_MINUTES = 1440;
const DEGREE = Math.PI / 180;
/** 太陽的視半徑（度） */
export const SUN_RADIUS = 0.2666;

// 視野上下的範圍（度）：太陽在地平線附近時拉近；太陽高或天黑後拉遠，看得到更大片的天空
const NEAR_FIELD = 24;
const FAR_FIELD = 62;
// 海平線在畫面中央下方，占視野的比例
const HORIZON_DROP = 0.31;
// 太陽最高可以在畫面中央上方多遠，占視野的比例
const SUN_RISE = 0.24;
const MAX_ALTITUDE = 62;
// 太陽接近頭頂或腳下時，鏡頭往正午或半夜那一側偏多少
const LEAN = 0.35;

// 太陽在各個仰角時的曝光。白天差不多，天黑時逐漸加強，但加得比眼睛適應的少，才看得出天色變暗
const GAINS = [
  [-12, 6e4],
  [-9, 1.9e4],
  [-8, 8600],
  [-7, 3700],
  [-6, 1540],
  [-5, 672],
  [-4, 316],
  [-3, 164],
  [-2, 85],
  [-1, 49],
  [0, 30.6],
  [1, 22],
  [3, 16],
  [6, 12.8],
  [15, 11],
  [30, 10],
  [90, 11],
];

// 每秒播放幾分鐘：太陽靠近地平線時慢，天空變化才看得清楚
const SLOW_RATE = 5;
const FAST_RATE = 45;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smoothstep = (from: number, to: number, value: number) => {
  const ratio = clamp((value - from) / (to - from), 0, 1);
  return ratio * ratio * (3 - 2 * ratio);
};

/** 大氣折射把太陽抬高幾度（Sæmundsson 的公式，altitude 是沒有折射的仰角）；沉到看不見之後不再增加 */
function getRefraction(altitude: number): number {
  const shown = Math.max(altitude, -1);
  return 1.02 / 60 / Math.tan((shown + 10.3 / (shown + 5.11)) * DEGREE);
}

export interface DaySun {
  // 看到的仰角，含折射
  altitude: number;
  azimuth: number;
  // 上緣與下緣折射的量不同，貼近地平線時被壓扁的比例
  flatten: number;
}

export function getDaySun(time: number, place: GeoPoint): DaySun {
  const { altitude, azimuth } = getSunPosition(time, place);
  const lift = (edge: number) => altitude + edge + getRefraction(altitude + edge);
  return {
    altitude: lift(0),
    azimuth,
    flatten: (lift(SUN_RADIUS) - lift(-SUN_RADIUS)) / (2 * SUN_RADIUS),
  };
}

/** 寫在頁面上的仰角：地平線以上是看到的高度，以下和曙暮光的定義一樣不含折射 */
export function getShownAltitude(time: number, place: GeoPoint): number {
  const seen = getDaySun(time, place).altitude;
  return seen >= 0 ? seen : getSunPosition(time, place).altitude;
}

/** 曝光，以對數內插 */
export function getGain(altitude: number): number {
  const index = GAINS.findIndex(([level]) => altitude <= level);
  if (index === 0) return GAINS[0][1];
  const [low, dark] = GAINS[index - 1];
  const [high, bright] = GAINS[index];
  return dark * (bright / dark) ** ((altitude - low) / (high - low));
}

export interface DayView extends ViewDirection {
  // 視野上下的範圍（度）
  field: number;
}

/**
 * 鏡頭：太陽低時朝著太陽，海平線留在下方；太陽升高後抬頭。
 * 正午的太陽可能經過頭頂、半夜可能經過腳下，方位會忽然轉半圈，因此慢慢轉向正午或半夜那一側
 */
export function getDayView(
  { altitude, azimuth }: DaySun,
  { noon }: Pick<SunDay, "noon">,
  place: GeoPoint,
): DayView {
  const isDay = altitude > 0;
  const distance = isDay ? smoothstep(4, 40, altitude) : 1 - smoothstep(-20, -8, altitude);
  const field = NEAR_FIELD + (FAR_FIELD - NEAR_FIELD) * distance;
  const length = Math.cos(altitude * DEGREE);
  const isNorth = Math.cos(getSunPosition(noon, place).azimuth * DEGREE) > 0;
  const side = isNorth === isDay ? 1 : -1;
  const lean = LEAN * smoothstep(40, 75, Math.abs(altitude)) * side;
  const east = length * Math.sin(azimuth * DEGREE);
  const north = length * Math.cos(azimuth * DEGREE) + lean;

  return {
    field,
    azimuth: (Math.atan2(east, north) / DEGREE + 360) % 360,
    altitude: clamp(altitude - SUN_RISE * field, HORIZON_DROP * field, MAX_ALTITUDE),
  };
}

/** 播放時每秒前進幾分鐘 */
export const getPlayRate = (altitude: number) =>
  SLOW_RATE + (FAST_RATE - SLOW_RATE) * smoothstep(7, 25, Math.abs(altitude));

/** 當地時鐘的分鐘換回時刻。調整時鐘的日子以正午的時差為準，只有天亮前的一段會差一小時 */
export function getMinuteTime(minute: number, { date, noon }: SunDay, timeZone: string): number {
  return noon + (minute - getDayMinute(noon, date, timeZone)) * MINUTE;
}

const STOPS = ["dawn", "sunrise", "noon", "sunset", "dark"] as const;
export type DayStop = (typeof STOPS)[number];

/** 可以直接跳到的時刻，當地時鐘的分鐘；那一天沒有或過了午夜的不列 */
export function getDayStops({ date, morning, noon, evening }: SunDay, timeZone: string) {
  const times = {
    dawn: morning.civil,
    sunrise: morning.horizon,
    noon,
    sunset: evening.horizon,
    dark: evening.nautical,
  };
  return STOPS.flatMap((name) => {
    const time = times[name];
    if (time === null) return [];
    const minute = getDayMinute(time, date, timeZone);
    return minute < 0 || minute >= DAY_MINUTES ? [] : [{ name, minute }];
  });
}

export function getPhase(minute: number, day: SunDay, timeZone: string): LightPhase {
  return getLightSegments(day, timeZone)
    .filter(({ start }) => start <= minute)
    .at(-1)!.phase;
}
