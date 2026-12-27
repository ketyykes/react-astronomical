import { describe, expect, test } from "vite-plus/test";

import { getOrbitPositions, type OrbitSample } from "@/lib/astronomy/mars";
import {
  getLaunchWindows,
  getNextOppositions,
  getOrbitPath,
  getOrbitSamples,
} from "@/lib/astronomy/mars.server";

const DAY = 86_400_000;
const FROM = new Date("2026-12-28T00:00:00Z");
const CROSSING: OrbitSample[] = [
  {
    time: "2027-01-01",
    earth: { longitude: 359, distanceAu: 1 },
    mars: { longitude: 1, distanceAu: 1.4 },
  },
  {
    time: "2027-01-03",
    earth: { longitude: 3, distanceAu: 1 },
    mars: { longitude: 357, distanceAu: 1.6 },
  },
];

describe("火星天文計算", () => {
  test("next_opposition_matches_reference", () => {
    const [next] = getNextOppositions(FROM, 1);

    expect(next.time.toISOString().slice(0, 10)).toBe("2027-02-19");
    expect(Math.abs(next.distanceKm - 101_000_000) / 101_000_000).toBeLessThan(0.01);
  });

  test("launch_windows_repeat_every_26_months", () => {
    const windows = getLaunchWindows(new Date("2027-02-01T00:00:00Z"), 3);

    expect(windows).toHaveLength(3);
    const daysOff = (windows[0].date.getTime() - Date.parse("2028-12-07T00:00:00Z")) / DAY;
    expect(Math.abs(daysOff)).toBeLessThanOrEqual(3);

    for (const [i, { date, arrival, flightDays, earth, mars }] of windows.entries()) {
      expect(flightDays).toBe(Math.round((arrival.getTime() - date.getTime()) / DAY));
      expect(flightDays).toBeGreaterThanOrEqual(235);
      expect(flightDays).toBeLessThanOrEqual(285);

      // 抵達時火星真的在出發時地球的正對面
      const [departurePoint] = getOrbitPath("earth", date);
      const [arrivalPoint] = getOrbitPath("mars", arrival);
      const turn = (arrivalPoint.longitude - departurePoint.longitude + 360) % 360;
      expect(Math.abs(turn - 180)).toBeLessThanOrEqual(1);
      expect(earth).toEqual(departurePoint);
      expect(mars).toEqual(arrivalPoint);

      if (i > 0) {
        const months = (date.getTime() - windows[i - 1].date.getTime()) / (DAY * 30.44);
        expect(months).toBeGreaterThanOrEqual(24);
        expect(months).toBeLessThanOrEqual(28);
      }
    }
  });

  test("orbit_samples_match_distance_at_opposition", () => {
    const samples = getOrbitSamples(FROM, 3, 5);
    const oppositions = getNextOppositions(FROM, 2);

    for (const { time, distanceKm } of oppositions) {
      const interpolated = getOrbitPositions(samples, time.getTime()).distanceKm;
      expect(Math.abs(interpolated - distanceKm) / distanceKm).toBeLessThan(0.01);
    }
    expect(JSON.stringify(samples).length).toBeLessThan(25 * 1024);
  });

  test("orbit_positions_cross_zero_longitude", () => {
    // 黃經 359 → 3 度應往前走 4 度，不可反向繞一整圈
    const { earth, mars } = getOrbitPositions(CROSSING, Date.parse("2027-01-02T00:00:00Z"));

    expect(earth.longitude).toBeCloseTo(1);
    expect(mars.longitude).toBeCloseTo(359);
    expect(mars.distanceAu).toBeCloseTo(1.5);
  });

  test("orbit_positions_clamp_to_sample_range", () => {
    const before = getOrbitPositions(CROSSING, Date.parse("2026-01-01T00:00:00Z"));
    const after = getOrbitPositions(CROSSING, Date.parse("2028-01-01T00:00:00Z"));

    expect(before.earth.longitude).toBeCloseTo(359);
    expect(after.earth.longitude).toBeCloseTo(3);
    expect(after.mars.distanceAu).toBeCloseTo(1.6);
  });
});
