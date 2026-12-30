import { Body, GeoVector, Observer, RotateVector, Rotation_EQJ_EQD } from "astronomy-engine";
import { gstime, propagate, twoline2satrec } from "satellite.js";
import { describe, expect, test } from "vite-plus/test";

import type { IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssPasses, getPassTrack } from "@/lib/astronomy/iss-passes.server";
import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";

// 2026-12-27 取自 wheretheiss.at 的真實根數
const ORBIT: IssOrbit = {
  line1: "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991",
  line2: "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598",
  epoch: new Date("2026-12-26T16:04:21Z"),
};
// 2026-12-30 取自 TLE API 的真實根數，夢天艙固定停靠在天宮上
const TIANGONG_ORBIT: IssOrbit = {
  line1: "1 54216U 22143A   26363.57267632  .00005516  00000+0  71589-4 0  9998",
  line2: "2 54216  41.4679 214.6157 0006294 167.2380 192.8619 15.59514340309189",
  epoch: new Date("2026-12-29T13:44:39Z"),
};
// 這 7 天國際太空站有途中入影、途中出影與全程可見的過境，天宮有途中出影的
const NOW = new Date("2027-01-02T00:00:00Z");
const TAIPEI = resolveCity("taipei");

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;

// 以下參考計算刻意不使用實作的座標轉換、太陽位置與細化方式，只共用 SGP4
type Satellite = ReturnType<typeof twoline2satrec>;
const observer = new Observer(TAIPEI.latitude, TAIPEI.longitude, 0);

function getSatellitePosition(satellite: Satellite, time: number) {
  const { x, y, z } = propagate(satellite, new Date(time))!.position;
  return [x, y, z];
}

function dot(a: number[], b: number[]) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// 在慣性座標中以觀測地的東、北、天頂三個單位向量求仰角與方位角
function getReferencePosition(satellite: Satellite, time: number) {
  const latitude = (TAIPEI.latitude * Math.PI) / 180;
  const siderealAngle = gstime(new Date(time)) + (TAIPEI.longitude * Math.PI) / 180;
  const [sinLat, cosLat] = [Math.sin(latitude), Math.cos(latitude)];
  const [sinLst, cosLst] = [Math.sin(siderealAngle), Math.cos(siderealAngle)];
  const flattening = 1 / 298.257223563;
  const c = 6378.137 / Math.sqrt(cosLat ** 2 + ((1 - flattening) * sinLat) ** 2);
  const ground = [c * cosLat * cosLst, c * cosLat * sinLst, c * (1 - flattening) ** 2 * sinLat];

  const range = getSatellitePosition(satellite, time).map((value, axis) => value - ground[axis]);
  const up = dot(range, [cosLat * cosLst, cosLat * sinLst, sinLat]);
  const east = dot(range, [-sinLst, cosLst, 0]);
  const north = dot(range, [-sinLat * cosLst, -sinLat * sinLst, cosLat]);
  return {
    altitude: (Math.atan2(up, Math.hypot(east, north)) * 180) / Math.PI,
    azimuth: ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360,
  };
}

// 圓柱影：在地球背光側，且與日地連線的距離小於地球半徑時不受光。
// 實作的太陽位置精度約 0.01 度，進出影子的時刻與這裡會差零點幾秒，比對時留 1 秒
function isReferenceSunlit(satellite: Satellite, time: number) {
  const date = new Date(time);
  const { x, y, z } = RotateVector(Rotation_EQJ_EQD(date), GeoVector(Body.Sun, date, true));
  const length = Math.hypot(x, y, z);
  const position = getSatellitePosition(satellite, time);
  const along = dot(position, [x / length, y / length, z / length]);
  return along > 0 || Math.sqrt(dot(position, position) - along ** 2) > 6378.137;
}

function getSunAltitude(time: number) {
  return getHorizontalPosition(Body.Sun, new Date(time), observer).altitude;
}

interface ReferencePass {
  start: number;
  peak: number;
  peakAltitude: number;
  end: number;
}

// 7 天內逐秒判斷是否可見，連續可見的秒數即為一次過境
function getReferencePasses(satellite: Satellite): ReferencePass[] {
  const passes: ReferencePass[] = [];
  let current: ReferencePass | null = null;

  for (let time = NOW.getTime(); time < NOW.getTime() + 7 * DAY; time += SECOND) {
    const { altitude } = getReferencePosition(satellite, time);
    if (altitude < 10 || !isReferenceSunlit(satellite, time) || getSunAltitude(time) >= -6) {
      current = null;
      continue;
    }
    if (!current) {
      current = { start: time, peak: time, peakAltitude: altitude, end: time };
      passes.push(current);
    }
    current.end = time;
    if (altitude > current.peakAltitude) {
      current.peak = time;
      current.peakAltitude = altitude;
    }
  }
  return passes.filter(({ start, end }) => end - start >= 30 * SECOND);
}

describe.each([
  { name: "國際太空站", orbit: ORBIT },
  { name: "天宮", orbit: TIANGONG_ORBIT },
])("$name可見過境", ({ orbit }) => {
  const satellite = twoline2satrec(orbit.line1, orbit.line2);
  const passes = getIssPasses(NOW, TAIPEI, orbit);

  test("passes_meet_visibility_rules", () => {
    expect(passes.length).toBeGreaterThan(0);

    for (const { start, peak, end } of passes) {
      expect(peak.altitude).toBeGreaterThanOrEqual(10);
      // 最高點可能就是進出影子的那一刻，往可見期間內移 1 秒再判斷
      const visibleTime = Math.min(
        Math.max(peak.time.getTime(), start.time.getTime() + SECOND),
        end.time.getTime() - SECOND,
      );
      expect(getSunAltitude(visibleTime)).toBeLessThan(-6);
      expect(isReferenceSunlit(satellite, visibleTime)).toBe(true);

      const duration = end.time.getTime() - start.time.getTime();
      expect(duration).toBeGreaterThanOrEqual(0.5 * MINUTE);
      expect(duration).toBeLessThanOrEqual(8 * MINUTE);
      expect(peak.time.getTime()).toBeGreaterThanOrEqual(start.time.getTime());
      expect(peak.time.getTime()).toBeLessThanOrEqual(end.time.getTime());

      const track = getPassTrack({ start, end }, TAIPEI, orbit);
      expect(track[0]).toEqual(start);
      expect(track.at(-1)).toEqual(end);
      for (const point of track) {
        const reference = getReferencePosition(satellite, point.time.getTime());
        expect(point.altitude).toBeCloseTo(reference.altitude, 1);
        expect(point.azimuth).toBeCloseTo(reference.azimuth, 1);
      }
    }
  });

  test("passes_match_dense_reference", { timeout: 60_000 }, () => {
    const reference = getReferencePasses(satellite);
    expect(passes).toHaveLength(reference.length);

    for (const [index, expected] of reference.entries()) {
      const { start, peak, end } = passes[index];
      expect(Math.abs(start.time.getTime() - expected.start)).toBeLessThanOrEqual(2 * SECOND);
      expect(Math.abs(peak.time.getTime() - expected.peak)).toBeLessThanOrEqual(10 * SECOND);
      expect(Math.abs(end.time.getTime() - expected.end)).toBeLessThanOrEqual(2 * SECOND);
      expect(Math.abs(peak.altitude - expected.peakAltitude)).toBeLessThanOrEqual(1);
    }
  });

  test("pass_starts_or_ends_at_earth_shadow", () => {
    // 往可見期間內與外各移 1 秒
    const limits = passes.flatMap(({ start, startReason, end, endReason }) => [
      { point: start, reason: startReason, inside: SECOND },
      { point: end, reason: endReason, inside: -SECOND },
    ]);
    const atShadow = limits.filter(({ reason }) => reason === "shadow");
    expect(atShadow.length).toBeGreaterThan(0);

    for (const { point, inside } of atShadow) {
      const time = point.time.getTime();
      expect(isReferenceSunlit(satellite, time + inside)).toBe(true);
      expect(isReferenceSunlit(satellite, time - inside)).toBe(false);
      // 進出影子時在 10 度以上，不是因為在地平附近
      expect(point.altitude).toBeGreaterThan(10);
    }

    // 其餘在 10 度結束的過境不可標示為入影
    for (const { end: lastPoint, endReason } of passes) {
      if (endReason === "horizon") {
        expect(lastPoint.altitude).toBeCloseTo(10, 1);
      }
    }
  });

  test("ongoing_pass_keeps_its_start", () => {
    const [first, second] = passes;
    const during = new Date((first.start.time.getTime() + first.end.time.getTime()) / 2);

    // 不同日期各自計算，時刻會有不到 1 秒的差異
    const [ongoing] = getIssPasses(during, TAIPEI, orbit);
    expect(Math.abs(ongoing.start.time.getTime() - first.start.time.getTime())).toBeLessThan(
      SECOND,
    );
    expect(ongoing.start.time.getTime()).toBeLessThan(during.getTime());

    const ended = new Date(first.end.time.getTime() + SECOND);
    const [next] = getIssPasses(ended, TAIPEI, orbit);
    expect(Math.abs(next.start.time.getTime() - second.start.time.getTime())).toBeLessThan(SECOND);
  });
});

test("stations_do_not_share_cached_passes", () => {
  // 根數時間剛好相同時，仍是兩座不同的太空站
  const tiangong = { ...TIANGONG_ORBIT, epoch: ORBIT.epoch };
  const getStarts = (orbit: IssOrbit) =>
    getIssPasses(NOW, TAIPEI, orbit).map(({ start }) => start.time.getTime());
  const first = getStarts(ORBIT);
  expect(getStarts(tiangong)).not.toEqual(first);
  expect(getStarts(ORBIT)).toEqual(first);
});
