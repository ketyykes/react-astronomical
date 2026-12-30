import {
  degreesToRadians,
  ecfToLookAngles,
  eciToEcf,
  gstime,
  jday,
  propagate,
  radiansToDegrees,
  sunPos,
  twoline2satrec,
  type EciVec3,
  type PositionAndVelocity,
  type SatRec,
} from "satellite.js";

import { KM_PER_AU } from "@/lib/astronomy/constants";
import type { IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { DARK_SKY_SUN_ALTITUDE } from "@/lib/astronomy/tonight.server";
import type { City, CityId } from "@/lib/cities";

export interface IssPassPoint {
  time: Date;
  altitude: number;
  // 北 0、東 90
  azimuth: number;
}

// 過境開始或結束看得見的原因：越過仰角 10 度、進出地球影子，或天色變暗、變亮
export type IssPassLimit = "horizon" | "shadow" | "twilight";

export interface IssPass {
  start: IssPassPoint;
  startReason: IssPassLimit;
  // 看得見的期間內仰角最高的一點，不一定是整段軌跡的最高點
  peak: IssPassPoint;
  end: IssPassPoint;
  endReason: IssPassLimit;
}

const MIN_ALTITUDE = 10;
const EARTH_RADIUS_KM = 6378.137;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;

const FORECAST_DAYS = 7;
const MIN_DURATION = 30 * SECOND;
const TRACK_STEP = 10 * SECOND;
const PRECISION = 100;

// 最高點達 10 度的過境會在地平線上停留約 8 分鐘，以 3 分鐘掃描不會漏掉
const SCAN_STEP = 3 * MINUTE;
// 太空站在地平線下時，仰角每分鐘最多上升約 4 度；以每度 15 秒跳過，不會越過升起的時刻
const SKIP_PER_DEGREE = 15 * SECOND;
// 任何過境在地平線上都不超過 11 分鐘
const MAX_ABOVE_HORIZON = 11 * MINUTE;
// 相鄰兩次過境的最高點相隔約一圈（90 分鐘以上），80 分鐘內不必再找
const PASS_SPACING = 80 * MINUTE;

type Observer = Parameters<typeof ecfToLookAngles>[0];

function getObserver(city: City): Observer {
  return {
    latitude: degreesToRadians(city.latitude),
    longitude: degreesToRadians(city.longitude),
    height: 0,
  };
}

// 慣性座標（公里）在觀測地天空中的位置
function toPassPoint(position: EciVec3<number>, time: number, observer: Observer): IssPassPoint {
  const date = new Date(time);
  const { azimuth, elevation } = ecfToLookAngles(observer, eciToEcf(position, gstime(date)));
  return {
    time: date,
    altitude: radiansToDegrees(elevation),
    azimuth: radiansToDegrees(azimuth),
  };
}

// 慣性座標中的位置（公里）與速度（公里／秒）
export function getIssState(satellite: SatRec, time: number): PositionAndVelocity {
  const state = propagate(satellite, new Date(time));
  if (!state) {
    throw new Error(`無法以軌道根數推算太空站位置（SGP4 錯誤 ${satellite.error}）`);
  }
  return state;
}

// 太陽的慣性座標（公里）。sunPos 以天文單位回傳當日赤道座標，與軌道座標一致，誤差約 0.01 度
export function getSunPosition(time: number): EciVec3<number> {
  const { x, y, z } = sunPos(jday(new Date(time))).rsun;
  return { x: x * KM_PER_AU, y: y * KM_PER_AU, z: z * KM_PER_AU };
}

// 以圓柱影判斷太空站是否受光
export function isSunlit(position: EciVec3<number>, sun: EciVec3<number>): boolean {
  const { x, y, z } = position;
  const towardSun = (x * sun.x + y * sun.y + z * sun.z) / Math.hypot(sun.x, sun.y, sun.z);
  return towardSun > 0 || x * x + y * y + z * z - towardSun ** 2 > EARTH_RADIUS_KM ** 2;
}

// inside 符合條件、outside 不符合；以二分法求交界，回傳仍符合條件的一側
function findLimit(inside: number, outside: number, matches: (time: number) => boolean): number {
  while (Math.abs(outside - inside) > PRECISION) {
    const middle = Math.round((inside + outside) / 2);
    if (matches(middle)) {
      inside = middle;
    } else {
      outside = middle;
    }
  }
  return inside;
}

// [from, to] 內符合條件的各個區段；通常只有一段，影子很短時可能在途中消失後又出現。
// 不到 MIN_DURATION 的區段本來就會略過，以此為取樣間隔即可
function findIntervals(from: number, to: number, matches: (time: number) => boolean) {
  const intervals: { start: number; end: number }[] = [];
  let start = matches(from) ? from : null;
  let previous = from;

  while (previous < to) {
    const time = Math.min(previous + MIN_DURATION, to);
    const isMatch = matches(time);
    if (isMatch && start === null) {
      start = findLimit(time, previous, matches);
    } else if (!isMatch && start !== null) {
      intervals.push({ start, end: findLimit(previous, time, matches) });
      start = null;
    }
    previous = time;
  }
  if (start !== null) {
    intervals.push({ start, end: to });
  }
  return intervals;
}

function findPasses(from: number, to: number, city: City, orbit: IssOrbit): IssPass[] {
  const satellite = twoline2satrec(orbit.line1, orbit.line2);
  const observer = getObserver(city);
  const getPoint = (time: number) =>
    toPassPoint(getIssState(satellite, time).position, time, observer);
  const getAltitude = (time: number) => getPoint(time).altitude;
  const isHighEnough = (time: number) => getAltitude(time) >= MIN_ALTITUDE;

  const passes: IssPass[] = [];
  let time = from;
  while (time < to) {
    const altitude = getAltitude(time);
    if (altitude < 0) {
      time += Math.max(SCAN_STEP, -altitude * SKIP_PER_DEGREE);
      continue;
    }

    // 剛升起不到一次掃描間隔，整次過境必在這個範圍內
    const windowStart = time - SCAN_STEP;
    const windowEnd = time + MAX_ABOVE_HORIZON;
    time += PASS_SPACING;

    // 太陽位置在一次過境期間幾乎不變，只算一次以節省 CPU 時間
    const sun = getSunPosition((windowStart + windowEnd) / 2);
    const isLit = (at: number) => isSunlit(getIssState(satellite, at).position, sun);
    const isDark = (at: number) => toPassPoint(sun, at, observer).altitude < DARK_SKY_SUN_ALTITUDE;

    // 黑夜與每圈的受光時段都比過境長得多，前後都不符合代表整段都看不見，不必細算
    if (!isDark(windowStart) && !isDark(windowEnd)) {
      continue;
    }
    if (!isLit(windowStart) && !isLit(windowEnd)) {
      continue;
    }

    // 仰角先升後降，仍在上升的最後時刻即為最高點
    const highest = findLimit(
      windowStart,
      windowEnd,
      (at) => getAltitude(at) < getAltitude(at + PRECISION),
    );
    if (!isHighEnough(highest)) {
      continue;
    }
    const rise = findLimit(highest, windowStart, isHighEnough);
    const set = findLimit(highest, windowEnd, isHighEnough);

    for (const { start, end } of findIntervals(rise, set, (at) => isDark(at) && isLit(at))) {
      if (end - start < MIN_DURATION) {
        continue;
      }

      let startReason: IssPassLimit = "horizon";
      if (start > rise) {
        startReason = isLit(start - PRECISION) ? "twilight" : "shadow";
      }
      let endReason: IssPassLimit = "horizon";
      if (end < set) {
        endReason = isLit(end + PRECISION) ? "twilight" : "shadow";
      }

      passes.push({
        start: getPoint(start),
        startReason,
        // 整段的最高點看不見時，最高的可見點就是離它較近的一端
        peak: getPoint(Math.min(Math.max(highest, start), end)),
        end: getPoint(end),
        endReason,
      });
    }
  }
  return passes;
}

// 每座城市的每座太空站各留一份
const cache = new Map<`${CityId}|${string}`, { key: string; passes: IssPass[] }>();

// 未來 7 天看得見的過境，依時間排列。
// 進行中的過境仍會列出，並保留已經過去的真正開始時刻
export function getIssPasses(now: Date, city: City, orbit: IssOrbit): IssPass[] {
  const dayStart = Math.floor(now.getTime() / DAY) * DAY;
  const key = `${dayStart}|${orbit.epoch.getTime()}`;
  // 根數第一行第 3 到 7 個字元是衛星編號
  const cacheId = `${city.id}|${orbit.line1.slice(2, 7)}` as const;

  let cached = cache.get(cacheId);
  if (cached?.key !== key) {
    // 從 UTC 當日零時算滿 8 天，當天任何時刻都能取得完整的 7 天；
    // 起點再提前一些，才不會漏掉零時正在進行的過境
    const from = dayStart - 2 * MAX_ABOVE_HORIZON;
    const to = dayStart + (FORECAST_DAYS + 1) * DAY;
    cached = { key, passes: findPasses(from, to, city, orbit) };
    cache.set(cacheId, cached);
  }

  const forecastEnd = now.getTime() + FORECAST_DAYS * DAY;
  return cached.passes.filter(
    ({ start, end }) => end.time > now && start.time.getTime() < forecastEnd,
  );
}

// 過境期間每 10 秒一個位置，包含開始與結束
export function getPassTrack(
  { start, end }: Pick<IssPass, "start" | "end">,
  city: City,
  orbit: IssOrbit,
): IssPassPoint[] {
  const satellite = twoline2satrec(orbit.line1, orbit.line2);
  const observer = getObserver(city);
  const track = [start];
  for (
    let time = start.time.getTime() + TRACK_STEP;
    time < end.time.getTime();
    time += TRACK_STEP
  ) {
    track.push(toPassPoint(getIssState(satellite, time).position, time, observer));
  }
  return [...track, end];
}
