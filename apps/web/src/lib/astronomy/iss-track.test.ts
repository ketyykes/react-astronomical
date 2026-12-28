import { Body, Equator, Horizon, Observer, Seasons } from "astronomy-engine";
import { eciToGeodetic, gstime, propagate, twoline2satrec } from "satellite.js";
import { describe, expect, test } from "vite-plus/test";

import type { IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import {
  getIssPosition,
  getNightArea,
  MAP_HEIGHT,
  MAP_WIDTH,
  projectToMap,
  splitTrack,
} from "@/lib/astronomy/iss-track";
import { getIssTrack } from "@/lib/astronomy/iss-track.server";

// 2026-12-27 取自 wheretheiss.at 的真實根數
const ORBIT: IssOrbit = {
  line1: "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991",
  line2: "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598",
  epoch: new Date("2026-12-26T16:04:21Z"),
};
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const NOW = 1_798_411_559 * SECOND;
const TRACK = getIssTrack(new Date(NOW), ORBIT);

const RADIANS = Math.PI / 180;
const EARTH_RADIUS_KM = 6371;

interface Place {
  latitude: number;
  longitude: number;
}

function getDistanceKm(a: Place, b: Place) {
  const latitudeTerm = Math.sin(((b.latitude - a.latitude) * RADIANS) / 2) ** 2;
  const longitudeTerm = Math.sin(((b.longitude - a.longitude) * RADIANS) / 2) ** 2;
  const cosines = Math.cos(a.latitude * RADIANS) * Math.cos(b.latitude * RADIANS);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(latitudeTerm + cosines * longitudeTerm));
}

// 路徑只含 M、L 與 Z，座標依序為 x、y
function parsePath(path: string) {
  const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return Array.from({ length: numbers.length / 2 }, (_, index) => ({
    x: numbers[index * 2],
    y: numbers[index * 2 + 1],
  }));
}

// 射線法：向右的水平線與多邊形邊界相交奇數次即在內部
function isInside(polygon: { x: number; y: number }[], x: number, y: number) {
  let inside = false;
  for (const [index, a] of polygon.entries()) {
    const b = polygon[(index + 1) % polygon.length];
    if (a.y > y !== b.y > y && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)) {
      inside = !inside;
    }
  }
  return inside;
}

describe("國際太空站地面軌跡", () => {
  // 2026-12-27 取自 api.wheretheiss.at；高度相對於橢球面，速度為慣性座標中的速度
  test.each([
    [1_798_408_560, 48.593329869019, 112.60375957606, 420.28415089972, 27597.989476998, false],
    [1_798_411_559, -42.246825648203, -62.520905035954, 433.21612798441, 27540.285490285, true],
    [1_798_413_060, 29.103985950453, 2.760265925441, 421.30748598465, 27578.421251934, false],
    [1_798_415_560, -15.611300799358, 158.88638121746, 416.64997766669, 27589.560307268, true],
    [1_798_418_560, 25.838389445177, -24.117631786291, 421.08220453862, 27577.129320563, false],
    [1_798_421_560, -35.6180661611, 155.09932408605, 425.12098771541, 27567.766870379, true],
  ])(
    "iss_position_matches_reference: %i",
    (timestamp, latitude, longitude, altitudeKm, speedKmh, isSunlit) => {
      const position = getIssPosition(TRACK, timestamp * SECOND);

      expect(getDistanceKm(position, { latitude, longitude })).toBeLessThan(50);
      expect(Math.abs(position.altitudeKm - altitudeKm)).toBeLessThan(5);
      expect(Math.abs(position.speedKmh - speedKmh)).toBeLessThan(20);
      expect(position.isSunlit).toBe(isSunlit);
    },
  );

  test("interpolated_position_stays_close", () => {
    const satellite = twoline2satrec(ORBIT.line1, ORBIT.line2);
    let maxDistance = 0;
    let maxAltitudeError = 0;

    // 每 7 秒比對一次，涵蓋兩個取樣點之間的各種比例與跨越換日線的時刻
    for (let time = NOW - 93 * MINUTE; time <= NOW + 186 * MINUTE; time += 7 * SECOND) {
      const date = new Date(time);
      const direct = eciToGeodetic(propagate(satellite, date)!.position, gstime(date));
      const position = getIssPosition(TRACK, time);
      const reference = {
        latitude: direct.latitude / RADIANS,
        longitude: direct.longitude / RADIANS,
      };
      maxDistance = Math.max(maxDistance, getDistanceKm(position, reference));
      maxAltitudeError = Math.max(maxAltitudeError, Math.abs(position.altitudeKm - direct.height));
      expect(Math.abs(position.longitude)).toBeLessThanOrEqual(180);
    }

    expect(maxDistance).toBeLessThan(2);
    expect(maxAltitudeError).toBeLessThan(0.5);
  });

  // 取樣點恰好是小數第二位為 5 的座標時，三角函數的末位誤差會讓伺服器與瀏覽器四捨五入到不同方向
  test("position_text_matches_between_server_and_browser", () => {
    const mismatches: string[] = [];
    for (let hundredths = 5; hundredths < 5160; hundredths += 10) {
      const latitude = hundredths / 100;
      const longitude = Number((hundredths / 50 - 179.95).toFixed(2));
      const position = getIssPosition(
        {
          startTime: NOW,
          latitudes: [latitude, latitude + 1],
          longitudes: [longitude, longitude + 4],
          altitudesKm: [420, 420],
          speedsKmh: [27_500, 27_500],
          sunlit: [1, 1],
        },
        NOW,
      );
      if (position.latitude !== latitude || position.longitude !== longitude) {
        mismatches.push(`${latitude}, ${longitude}: ${position.latitude}, ${position.longitude}`);
      }
    }
    expect(mismatches).toEqual([]);
  });

  test("track_splits_at_date_line", () => {
    const from = NOW - 93 * MINUTE;
    const to = NOW + 186 * MINUTE;
    const segments = splitTrack(TRACK, from, to);

    // 三圈軌跡會跨過換日線三次
    expect(segments).toHaveLength(4);
    for (const segment of segments) {
      for (const [index, point] of segment.entries()) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(MAP_WIDTH);
        if (index > 0) {
          expect(Math.abs(point.x - segment[index - 1].x)).toBeLessThan(MAP_WIDTH / 2);
        }
      }
    }

    // 斷開處畫到地圖右緣，並由左緣同一高度接續
    for (const [index, segment] of segments.slice(1).entries()) {
      const previousEnd = segments[index].at(-1)!;
      expect(previousEnd.x).toBe(MAP_WIDTH);
      expect(segment[0].x).toBe(0);
      expect(segment[0].y).toBe(previousEnd.y);
    }

    // 頭尾是指定時刻的位置，過去與未來的軌跡才能在太空站處相接
    const past = splitTrack(TRACK, from, NOW + 12_345);
    const future = splitTrack(TRACK, NOW + 12_345, to);
    const current = projectToMap(getIssPosition(TRACK, NOW + 12_345));
    expect(past.at(-1)!.at(-1)).toEqual(future[0][0]);
    expect(future[0][0].x).toBeCloseTo(current.x, 0);
    expect(future[0][0].y).toBeCloseTo(current.y, 0);
  });

  // 含冬至前後、夏至、春分與秋分的瞬間（赤緯為 0）及其前後，涵蓋一天中的不同時刻
  test.each([
    new Date(NOW),
    new Date("2027-06-21T03:00:00Z"),
    new Date("2027-04-10T17:30:00Z"),
    Seasons(2027).mar_equinox.date,
    Seasons(2027).sep_equinox.date,
    new Date("2027-03-20T12:07:00Z"),
    new Date("2027-09-24T00:00:00Z"),
  ])("night_area_matches_sun_altitude: %s", (date) => {
    const polygon = parsePath(getNightArea(date.getTime()));
    const mismatches: string[] = [];

    for (let latitude = -88; latitude <= 88; latitude += 4) {
      for (let longitude = -179; longitude <= 180; longitude += 3) {
        const observer = new Observer(latitude, longitude, 0);
        const { ra, dec } = Equator(Body.Sun, date, observer, true, true);
        const { altitude } = Horizon(date, observer, ra, dec);
        // 交界附近 0.5 度內不比對
        if (Math.abs(altitude) < 0.5) {
          continue;
        }
        const { x, y } = projectToMap({ latitude, longitude });
        if (isInside(polygon, x, y) !== altitude < 0) {
          mismatches.push(`${latitude}, ${longitude}: ${altitude.toFixed(2)}`);
        }
      }
    }

    expect(mismatches).toEqual([]);
    for (const { x, y } of polygon) {
      expect(x >= 0 && x <= MAP_WIDTH && y >= 0 && y <= MAP_HEIGHT).toBe(true);
    }
  });
});
