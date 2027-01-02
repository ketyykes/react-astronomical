import { describe, expect, test } from "vite-plus/test";

import { getSunDay } from "@/lib/astronomy/sun-times";
import { resolveCity } from "@/lib/cities";

import { getDaySun, getGain, SUN_RADIUS } from "./sun-light";

const taipei = resolveCity("taipei");
const MINUTE = 60_000;

describe("太陽看起來的位置", () => {
  test("sun_touches_the_horizon_at_sunset", () => {
    for (const date of ["2027-01-02", "2027-06-21", "2027-09-23"]) {
      const day = getSunDay(date, taipei);
      for (const time of [day.morning.horizon, day.evening.horizon]) {
        // 上緣在海平線上；時刻取到分，太陽半分鐘移動約 0.1 度
        expect(Math.abs(getDaySun(time, taipei).altitude + SUN_RADIUS)).toBeLessThan(0.13);
      }
    }
  });

  test("sun_is_flattened_only_near_the_horizon", () => {
    const day = getSunDay("2027-01-02", taipei);
    const low = getDaySun(day.evening.horizon - 3 * MINUTE, taipei).flatten;
    expect(low).toBeGreaterThan(0.75);
    expect(low).toBeLessThan(0.9);
    expect(getDaySun(day.noon, taipei).flatten).toBeCloseTo(1, 2);
  });
});

test("gain_rises_smoothly_as_it_gets_dark", () => {
  for (let altitude = -18; altitude < 89; altitude += 0.25) {
    const ratio = getGain(altitude) / getGain(altitude + 0.25);
    expect(ratio).toBeGreaterThan(0.95);
    expect(ratio).toBeLessThan(1.4);
  }
  expect(getGain(-18)).toBe(getGain(-12));
});
