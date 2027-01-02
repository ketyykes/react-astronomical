import { expect, test } from "vite-plus/test";

import { projectToScreen } from "@/lib/webgl/space-painter";

import {
  EVENT_TIMES,
  getCamera,
  getFacts,
  getLabelSpots,
  getLastEvent,
  getPlanets,
  getPlayRate,
  getProbePosition,
  PROBE_IDS,
  START_TIME,
} from "./flight-scene";

const NO_TURN = { latitude: 0, longitude: 0 };
const NOW = Date.UTC(2027, 0, 2);
const getDistance = (a: number[], b: number[]) =>
  Math.hypot(...a.map((value, axis) => value - b[axis]));

// JPL Horizons 的日心 ICRF 座標（AU）
test.each([
  ["voyager-1", "2035-01-01", [-35.73652, -193.4123, 42.67283]],
  ["voyager-2", "2035-01-01", [47.21229, -68.12967, -148.74149]],
  ["pioneer-10", "2035-01-01", [26.21818, 143.54512, 71.43192]],
  ["pioneer-11", "2035-01-01", [36.11461, -130.57427, -21.25287]],
  ["new-horizons", "2035-01-01", [30.02599, -78.105, -30.4437]],
  ["voyager-1", "1977-09-06", [0.96793, -0.25889, -0.11206]],
] as const)("%s_matches_horizons_on_%s", (id, date, expected) => {
  expect(getDistance(getProbePosition(id, Date.parse(date)), [...expected])).toBeLessThan(0.01);
});

test("voyager_1_passes_close_to_jupiter_and_saturn_and_speeds_up", () => {
  for (const [id, date] of [
    ["jupiter", "1979-03-05"],
    ["saturn", "1980-11-12"],
  ] as const) {
    const time = Date.parse(date);
    const planet = getPlanets(time).find((item) => item.id === id)!;
    expect(getDistance(planet.at, getProbePosition("voyager-1", time)), id).toBeLessThan(0.05);
  }
  const before = getFacts(Date.parse("1979-01-15")).speed;
  const after = getFacts(Date.parse("1979-04-20")).speed;
  expect(after - before).toBeGreaterThan(8);
});

test("voyager_1_facts_match_history", () => {
  // 拍下淡藍小點時約 40 AU，越過日球層頂時約 122 AU
  expect(getFacts(Date.parse("1990-02-14")).distance).toBeCloseTo(40.4, 0);
  expect(getFacts(Date.parse("2012-08-25")).distance).toBeCloseTo(121.6, 0);
  expect(getFacts(NOW).speed).toBeCloseTo(16.9, 0);
  expect(getFacts(NOW).lightSeconds / 86_400).toBeCloseTo(0.99, 1);
});

// JPL Horizons 的日心速度（公里／秒）；飛掠前後一天內就會改變好幾公里
test.each([
  ["1979-01-15", 13.48],
  ["1979-03-04", 15.51],
  ["1979-03-05", 20.32],
  ["1979-03-06", 31.7],
  ["1980-11-12", 21.43],
  ["1980-11-13", 30.75],
  ["1980-11-14", 22.93],
  ["1990-02-14", 17.88],
  ["2012-08-25", 17.04],
  ["2026-11-18", 16.92],
] as const)("voyager_1_speed_matches_horizons_on_%s", (date, speed) => {
  expect(Math.abs(getFacts(Date.parse(date)).speed - speed)).toBeLessThan(0.1);
});

test("planet_being_passed_is_named_first_from_afar", () => {
  for (const id of ["jupiter", "saturn"] as const) {
    const ids = getLabelSpots("far", EVENT_TIMES[id]).map((spot) => spot.id);
    expect(ids.slice(0, 2)).toEqual(["voyager-1", id]);
  }
});

test("far_camera_holds_voyager_1_and_today_every_probe", () => {
  for (const aspect of [0.8, 1.7, 2.6]) {
    for (const time of [START_TIME, Date.UTC(1990, 0, 1), NOW]) {
      const camera = getCamera("far", time, NO_TURN, aspect);
      expect(projectToScreen([0, 0, 0], camera, aspect)!.x).toBeCloseTo(0, 6);
      for (const id of time === NOW ? PROBE_IDS : (["voyager-1"] as const)) {
        const { x, y } = projectToScreen(getProbePosition(id, time), camera, aspect)!;
        expect(Math.max(Math.abs(x), Math.abs(y)), id).toBeLessThan(0.88);
      }
    }
  }
});

test("beside_camera_looks_back_at_the_sun", () => {
  for (const aspect of [0.85, 2.2]) {
    for (const time of [START_TIME, Date.UTC(1990, 1, 14), NOW]) {
      const sun = projectToScreen([0, 0, 0], getCamera("beside", time, NO_TURN, aspect), aspect)!;
      expect(sun.x).toBeGreaterThan(0);
      expect(sun.x).toBeLessThan(0.9);
      // 名稱要放得進畫面；窄螢幕的太陽在探測器上方
      expect(Math.abs(sun.y)).toBeLessThan(0.8);
      if (aspect < 1) expect(sun.y).toBeGreaterThan(0.5);
    }
  }
});

test("playing_takes_about_twenty_seconds", () => {
  let time = START_TIME;
  let seconds = 0;
  for (; time < NOW; seconds += 0.05) time += getPlayRate(time) * 86_400_000 * 0.05;
  expect(seconds).toBeGreaterThan(15);
  expect(seconds).toBeLessThan(30);
});

test("last_event_follows_the_date", () => {
  expect(getLastEvent(START_TIME)).toBe("launch");
  expect(getLastEvent(Date.UTC(1985, 0, 1))).toBe("saturn");
  expect(getLastEvent(Date.UTC(2020, 0, 1))).toBe("interstellar");
  expect(getLastEvent(NOW)).toBe("lightDay");
});
