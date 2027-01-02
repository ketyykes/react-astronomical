import { describe, expect, test } from "vite-plus/test";

import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { toEarthFixed } from "@/lib/webgl/earth-painter";
import { addTurn } from "@/lib/webgl/globe-view";

import {
  CLOSEST_TIME,
  EARTH_RADIUS,
  GEOSTATIONARY_RADIUS,
  getApophisPosition,
  getCamera,
  getFlyby,
  getFront,
  getMoonPosition,
  getRockSpin,
  isBehindEarth,
  project,
  SUN,
  type Vector,
} from "./flyby-scene";

const MINUTE = 60_000;
const at = (minutes: number) => CLOSEST_TIME + minutes * MINUTE;
const STILL = { latitude: 0, longitude: 0 };
const dot = (a: Vector, b: Vector) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);

describe("阿波菲斯的位置", () => {
  test("closest_approach_matches_jpl", () => {
    // JPL 的掠過資料：離地球中心 38,011 公里、相對速度每秒 7.42 公里
    const { height, speed } = getFlyby(CLOSEST_TIME);
    expect(height + EARTH_RADIUS).toBeCloseTo(38_011, -1);
    expect(speed).toBeCloseTo(7.42, 2);
    for (const minutes of [-10, 10]) {
      expect(getFlyby(at(minutes)).height).toBeGreaterThan(height);
    }
  });

  test("interpolation_matches_horizons_between_samples", () => {
    // Horizons 在 21:30（世界時）的位置
    expect(Math.hypot(...getApophisPosition(Date.parse("2029-04-13T21:30:00Z")))).toBeCloseTo(
      38_487,
      -1,
    );
  });

  test("passes_inside_the_geostationary_ring_for_ninety_minutes", () => {
    const inside = Array.from({ length: 721 }, (_, index) => index - 360).filter(
      (minutes) => getFlyby(at(minutes)).isInsideOrbit,
    );
    expect(inside.at(0)).toBe(-45);
    expect(inside.at(-1)).toBe(45);
  });

  test("arrives_over_the_night_side_and_leaves_over_the_day_side", () => {
    expect(dot(getApophisPosition(at(-180)), SUN)).toBeLessThan(0);
    expect(dot(getApophisPosition(at(180)), SUN)).toBeGreaterThan(0);
  });

  test("closest_point_is_over_the_atlantic", () => {
    const [x, y, z] = toEarthFixed(
      getApophisPosition(CLOSEST_TIME),
      getSiderealAngle(CLOSEST_TIME),
    );
    expect((Math.atan2(y, x) * 180) / Math.PI).toBeCloseTo(-44, 0);
    expect((Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI).toBeCloseTo(29, 0);
  });

  test("moon_is_ten_times_farther", () => {
    expect(Math.hypot(...getMoonPosition(CLOSEST_TIME)) / 38_011).toBeCloseTo(10.3, 0);
  });
});

describe("鏡頭", () => {
  test("earth_stays_where_the_camera_puts_it", () => {
    for (const mode of ["ride", "far"] as const) {
      for (const minutes of [-360, 0, 360]) {
        const camera = getCamera(mode, at(minutes), STILL, 2.5);
        const spot = project([0, 0, 0], camera, 2.5)!;
        expect(spot.x).toBeCloseTo(camera.center[0], 6);
        expect(spot.y).toBeCloseTo(camera.center[1], 6);
      }
    }
  });

  test("whole_ring_and_closest_path_fit_in_the_far_view", () => {
    const camera = getCamera("far", CLOSEST_TIME, STILL, 1);
    const points: Vector[] = [
      getApophisPosition(CLOSEST_TIME),
      [GEOSTATIONARY_RADIUS, 0, 0],
      [0, GEOSTATIONARY_RADIUS, 0],
      [-GEOSTATIONARY_RADIUS, 0, 0],
      [0, -GEOSTATIONARY_RADIUS, 0],
    ];
    for (const point of points) {
      const spot = project(point, camera, 1)!;
      expect(Math.max(Math.abs(spot.x), Math.abs(spot.y))).toBeLessThan(0.95);
    }
  });

  test("apophis_stays_in_the_far_view_at_every_stop", () => {
    for (const [width, height] of [
      [320, 448],
      [390, 448],
      [639, 448],
      [640, 448],
      [768, 448],
      [1024, 640],
      [1440, 640],
    ]) {
      const aspect = width / height;
      for (const minutes of [-180, -45, 0, 120, 180]) {
        const camera = getCamera("far", at(minutes), STILL, aspect);
        const spot = project(getApophisPosition(at(minutes)), camera, aspect)!;
        // 光點的標籤在 0.95 以內才顯示
        expect(Math.abs(spot.x), `${width} ${minutes}`).toBeLessThan(0.93);
        expect(Math.abs(spot.y), `${width} ${minutes}`).toBeLessThan(0.85);
      }
    }
  });

  test("turning_up_moves_the_front_of_earth_down", () => {
    const front = getCamera("far", CLOSEST_TIME, STILL, 1).axes.slice(6);
    const point = front.map((value) => value * EARTH_RADIUS) as Vector;
    const turn = addTurn(getFront("far", CLOSEST_TIME), STILL, { latitude: 10, longitude: 0 });
    expect(project(point, getCamera("far", CLOSEST_TIME, turn, 1), 1)!.y).toBeLessThan(0);
  });

  test("turning_back_from_the_pole_responds_at_once", () => {
    for (const mode of ["ride", "far"] as const) {
      const pole = addTurn(getFront(mode, CLOSEST_TIME), STILL, { latitude: 300, longitude: 0 });
      const back = addTurn(getFront(mode, CLOSEST_TIME), pole, { latitude: -4, longitude: 0 });
      const tops = [pole, back].map((turn) => getCamera(mode, CLOSEST_TIME, turn, 1).axes[8]);
      expect(tops[0] - tops[1]).toBeGreaterThan(0.01);
    }
  });

  test("earth_hides_what_is_behind_it", () => {
    const camera = getCamera("far", CLOSEST_TIME, STILL, 1);
    const toward = camera.axes.slice(6) as Vector;
    const scale = (factor: number) => toward.map((value) => value * factor) as Vector;
    expect(isBehindEarth(scale(-42_164), camera)).toBe(true);
    expect(isBehindEarth(scale(42_164), camera)).toBe(false);
  });
});

describe("阿波菲斯的自轉", () => {
  test("spins_backwards_around_the_measured_axis", () => {
    const now = getRockSpin(CLOSEST_TIME);
    const axis = now.slice(6) as Vector;
    // 黃道北極在赤道座標的方向；軸在黃緯 −75 度
    const north: Vector = [0, -0.39777, 0.91748];
    expect((Math.asin(dot(axis, north)) * 180) / Math.PI).toBeCloseTo(-75, 1);
    // 一小時轉 360 / 30.6 度，從軸的那一端看是逆時針
    const later = getRockSpin(at(60)).slice(0, 3) as Vector;
    const turned = Math.atan2(
      dot(later, now.slice(3, 6) as Vector),
      dot(later, now.slice(0, 3) as Vector),
    );
    expect((turned * 180) / Math.PI).toBeCloseTo(360 / 30.6, 3);
  });
});
