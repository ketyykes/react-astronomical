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
// 這 7 天同時有途中入影、途中出影與全程可見的過境
const NOW = new Date("2027-01-02T00:00:00Z");
const TAIPEI = resolveCity("taipei");

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;

// 以下參考計算刻意不使用實作的座標轉換、太陽位置與細化方式，只共用 SGP4
const satellite = twoline2satrec(ORBIT.line1, ORBIT.line2);
const observer = new Observer(TAIPEI.latitude, TAIPEI.longitude, 0);

function getSatellitePosition(time: number) {
  const { x, y, z } = propagate(satellite, new Date(time))!.position;
  return [x, y, z];
}

function dot(a: number[], b: number[]) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// 在慣性座標中以觀測地的東、北、天頂三個單位向量求仰角與方位角
function getReferencePosition(time: number) {
  const latitude = (TAIPEI.latitude * Math.PI) / 180;
  const siderealAngle = gstime(new Date(time)) + (TAIPEI.longitude * Math.PI) / 180;
  const [sinLat, cosLat] = [Math.sin(latitude), Math.cos(latitude)];
  const [sinLst, cosLst] = [Math.sin(siderealAngle), Math.cos(siderealAngle)];
  const flattening = 1 / 298.257223563;
  const c = 6378.137 / Math.sqrt(cosLat ** 2 + ((1 - flattening) * sinLat) ** 2);
  const ground = [c * cosLat * cosLst, c * cosLat * sinLst, c * (1 - flattening) ** 2 * sinLat];

  const range = getSatellitePosition(time).map((value, axis) => value - ground[axis]);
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
function isReferenceSunlit(time: number) {
  const date = new Date(time);
  const { x, y, z } = RotateVector(Rotation_EQJ_EQD(date), GeoVector(Body.Sun, date, true));
  const length = Math.hypot(x, y, z);
  const position = getSatellitePosition(time);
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
function getReferencePasses(): ReferencePass[] {
  const passes: ReferencePass[] = [];
  let current: ReferencePass | null = null;

  for (let time = NOW.getTime(); time < NOW.getTime() + 7 * DAY; time += SECOND) {
    const { altitude } = getReferencePosition(time);
    if (altitude < 10 || !isReferenceSunlit(time) || getSunAltitude(time) >= -6) {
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

describe("國際太空站可見過境", () => {
  const passes = getIssPasses(NOW, TAIPEI, ORBIT);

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
      expect(isReferenceSunlit(visibleTime)).toBe(true);

      const duration = end.time.getTime() - start.time.getTime();
      expect(duration).toBeGreaterThanOrEqual(0.5 * MINUTE);
      expect(duration).toBeLessThanOrEqual(8 * MINUTE);
      expect(peak.time.getTime()).toBeGreaterThanOrEqual(start.time.getTime());
      expect(peak.time.getTime()).toBeLessThanOrEqual(end.time.getTime());

      const track = getPassTrack({ start, end }, TAIPEI, ORBIT);
      expect(track[0]).toEqual(start);
      expect(track.at(-1)).toEqual(end);
      for (const point of track) {
        const reference = getReferencePosition(point.time.getTime());
        expect(point.altitude).toBeCloseTo(reference.altitude, 1);
        expect(point.azimuth).toBeCloseTo(reference.azimuth, 1);
      }
    }
  });

  test("passes_match_dense_reference", { timeout: 60_000 }, () => {
    const reference = getReferencePasses();
    expect(passes).toHaveLength(reference.length);

    for (const [index, expected] of reference.entries()) {
      const { start, peak, end } = passes[index];
      expect(Math.abs(start.time.getTime() - expected.start)).toBeLessThanOrEqual(2 * SECOND);
      expect(Math.abs(peak.time.getTime() - expected.peak)).toBeLessThanOrEqual(10 * SECOND);
      expect(Math.abs(end.time.getTime() - expected.end)).toBeLessThanOrEqual(2 * SECOND);
      expect(Math.abs(peak.altitude - expected.peakAltitude)).toBeLessThanOrEqual(1);
    }
  });

  test("pass_ends_at_earth_shadow", () => {
    const pass = passes.find(({ endReason }) => endReason === "shadow");
    expect(pass).toBeDefined();

    const end = pass!.end.time.getTime();
    expect(isReferenceSunlit(end - SECOND)).toBe(true);
    expect(isReferenceSunlit(end + SECOND)).toBe(false);
    // 入影時仍在 10 度以上，不是因為落到地平附近才結束
    expect(pass!.end.altitude).toBeGreaterThan(10);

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
    const [ongoing] = getIssPasses(during, TAIPEI, ORBIT);
    expect(Math.abs(ongoing.start.time.getTime() - first.start.time.getTime())).toBeLessThan(
      SECOND,
    );
    expect(ongoing.start.time.getTime()).toBeLessThan(during.getTime());

    const ended = new Date(first.end.time.getTime() + SECOND);
    const [next] = getIssPasses(ended, TAIPEI, ORBIT);
    expect(Math.abs(next.start.time.getTime() - second.start.time.getTime())).toBeLessThan(SECOND);
  });
});
