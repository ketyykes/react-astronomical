import { describe, expect, it } from "vite-plus/test";

import { getIssPosition, type IssTrack, ORBIT_MS, TRACK_STEP } from "@/lib/astronomy/iss-track";

import {
  getFollowView,
  getOrbitLine,
  isLabelCrossed,
  projectOrbit,
  VERTEX_SIZE,
} from "./orbit-view";

const COUNT = (3 * ORBIT_MS) / TRACK_STEP + 1;

// 傾角 51.6 度的圓軌道，跨過 180 度經線
function createTrack(): IssTrack {
  const angles = Array.from({ length: COUNT }, (_, index) => (index / 93) * 2 * Math.PI);
  const inclination = (51.6 * Math.PI) / 180;
  const degrees = (radians: number) => (radians * 180) / Math.PI;
  return {
    startTime: Date.UTC(2027, 0, 1),
    latitudes: angles.map((angle) => degrees(Math.asin(Math.sin(inclination) * Math.sin(angle)))),
    longitudes: angles.map((angle, index) => {
      const longitude =
        degrees(Math.atan2(Math.cos(inclination) * Math.sin(angle), Math.cos(angle))) - index / 4;
      return longitude - 360 * Math.round(longitude / 360);
    }),
    altitudesKm: angles.map(() => 420),
    speedsKmh: angles.map(() => 27_600),
    sunlit: angles.map((_, index) => (index % 93 < 58 ? 1 : 0)),
  };
}

describe("projectOrbit", () => {
  const center = { latitude: 0, longitude: 100 };

  it("keeps_true_altitude", () => {
    // 正好在圓盤邊緣上方，離圓心的距離就是地球半徑加高度
    const point = projectOrbit({ latitude: 0, longitude: 190 }, 420, center);
    expect(point.x).toBeCloseTo(1 + 420 / 6371, 6);
    expect(point.y).toBeCloseTo(0, 6);
    expect(point.isHidden).toBe(false);
  });

  it("hides_only_what_earth_covers", () => {
    expect(projectOrbit({ latitude: 0, longitude: 100 }, 420, center).isHidden).toBe(false);
    expect(projectOrbit({ latitude: 0, longitude: -80 }, 420, center).isHidden).toBe(true);
    // 稍微轉到背面，但還高過地球的邊緣
    expect(projectOrbit({ latitude: 0, longitude: 195 }, 420, center).isHidden).toBe(false);
    // 地面上的城市一到背面就看不見
    expect(projectOrbit({ latitude: 0, longitude: 195 }, 0, center).isHidden).toBe(true);
  });
});

describe("getFollowView", () => {
  it("station_stays_in_front_and_moves_smoothly", () => {
    const track = createTrack();
    let previous: { x: number; y: number } | null = null;
    for (let time = track.startTime; time < track.startTime + 2 * ORBIT_MS; time += 10_000) {
      const position = getIssPosition(track, time);
      const point = projectOrbit(position, position.altitudeKm, getFollowView(position));
      expect(point.isHidden).toBe(false);
      // 不貼著邊緣，看得出底下是哪裡
      expect(Math.hypot(point.x, point.y)).toBeLessThan(0.85);
      if (previous) {
        expect(Math.hypot(point.x - previous.x, point.y - previous.y)).toBeLessThan(0.02);
      }
      previous = point;
    }
  });
});

describe("isLabelCrossed", () => {
  it("only_when_station_is_just_below_city", () => {
    const city = { x: 200, y: 100 };
    expect(isLabelCrossed({ x: 180, y: 140 }, city)).toBe(true);
    // 在上方、離得夠遠或左右錯開時，名稱不會碰在一起
    expect(isLabelCrossed({ x: 180, y: 60 }, city)).toBe(false);
    expect(isLabelCrossed({ x: 180, y: 190 }, city)).toBe(false);
    expect(isLabelCrossed({ x: 380, y: 140 }, city)).toBe(false);
  });
});

describe("getOrbitLine", () => {
  it("matches_track", () => {
    const track = createTrack();
    const line = getOrbitLine(track);
    expect(line).toHaveLength(COUNT * VERTEX_SIZE);
    for (const index of [0, 60, 200]) {
      const [x, y, z, minutes, sunlit] = line.slice(index * VERTEX_SIZE, (index + 1) * VERTEX_SIZE);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1 + 420 / 6371, 5);
      expect((Math.asin(z / Math.hypot(x, y, z)) * 180) / Math.PI).toBeCloseTo(
        track.latitudes[index],
        3,
      );
      expect(minutes).toBe(index);
      expect(sunlit).toBe(track.sunlit[index]);
    }
  });
});
