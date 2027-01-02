import { describe, expect, test } from "vite-plus/test";

import { getSunDay } from "@/lib/astronomy/sun-times";
import { resolveCity } from "@/lib/cities";

import { getDayMinute } from "../light-phases";
import {
  getDayStops,
  getDaySun,
  getDayView,
  getGain,
  getMinuteTime,
  getPhase,
  getPlayRate,
  getShownAltitude,
  SUN_RADIUS,
} from "./day-scene";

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

test("shown_altitude_matches_the_twilight_definitions", () => {
  const { evening, noon } = getSunDay("2027-01-02", taipei);
  // 曙暮光的定義不含折射
  for (const [time, altitude] of [
    [evening.horizon, -0.833],
    [evening.civil!, -6],
    [evening.nautical!, -12],
    [evening.astronomical!, -18],
  ]) {
    expect(Math.abs(getShownAltitude(time, taipei) - altitude)).toBeLessThan(0.13);
  }
  expect(getShownAltitude(noon, taipei)).toBe(getDaySun(noon, taipei).altitude);
});

describe("鏡頭", () => {
  test("view_never_jumps_and_keeps_the_sun_in_frame", () => {
    // 高雄 6 月的太陽經過頭頂附近；雪梨的正午在北邊
    for (const [cityId, date] of [
      ["kaohsiung", "2027-06-10"],
      ["taipei", "2027-06-21"],
      ["sydney", "2027-01-02"],
      ["london", "2027-06-21"],
    ] as const) {
      const city = resolveCity(cityId);
      const day = getSunDay(date, city);
      let previous = null;
      for (let time = day.morning.horizon; time < day.evening.horizon; time += MINUTE) {
        const sun = getDaySun(time, city);
        const view = getDayView(sun, day, city);
        expect(Math.abs(sun.altitude - view.altitude)).toBeLessThan(view.field / 2);
        if (previous) {
          const turn = ((view.azimuth - previous.azimuth + 540) % 360) - 180;
          expect(Math.abs(turn), `${cityId} ${time}`).toBeLessThan(3);
          expect(Math.abs(view.altitude - previous.altitude)).toBeLessThan(0.5);
        }
        previous = view;
      }
    }
  });

  test("view_never_jumps_at_night", () => {
    // 這幾天半夜的太陽幾乎在腳下
    for (const [cityId, date] of [
      ["tainan", "2027-01-01"],
      ["kaohsiung", "2027-01-01"],
      ["hong-kong", "2027-01-01"],
      ["singapore", "2027-03-24"],
      ["sydney", "2027-06-21"],
    ] as const) {
      const city = resolveCity(cityId);
      const day = getSunDay(date, city);
      let previous = null;
      for (let minute = 0; minute < 1440; minute++) {
        const time = getMinuteTime(minute, day, city.timeZone);
        const { azimuth } = getDayView(getDaySun(time, city), day, city);
        if (previous !== null) {
          const turn = ((azimuth - previous + 540) % 360) - 180;
          expect(Math.abs(turn), `${cityId} ${minute}`).toBeLessThan(4);
        }
        previous = azimuth;
      }
    }
  });

  test("horizon_stays_in_frame_while_the_sun_is_low", () => {
    const day = getSunDay("2027-01-02", taipei);
    for (let minutes = -60; minutes <= 90; minutes += 5) {
      const sun = getDaySun(day.evening.horizon + minutes * MINUTE, taipei);
      const view = getDayView(sun, day, taipei);
      expect(view.altitude).toBeLessThan(view.field / 2);
      expect(view.azimuth).toBeCloseTo(sun.azimuth, 5);
    }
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

test("playing_slows_down_near_the_horizon", () => {
  expect(getPlayRate(0)).toBe(5);
  expect(getPlayRate(-6)).toBe(5);
  expect(getPlayRate(50)).toBe(45);
  expect(getPlayRate(-40)).toBe(45);
});

describe("時刻", () => {
  test("minutes_follow_the_local_clock", () => {
    for (const [cityId, date] of [
      ["taipei", "2027-01-02"],
      // 這兩天調整時鐘
      ["new-york", "2027-03-14"],
      ["london", "2027-10-31"],
    ] as const) {
      const city = resolveCity(cityId);
      const day = getSunDay(date, city);
      for (const time of [day.morning.civil!, day.noon, day.evening.nautical!]) {
        const minute = getDayMinute(time, date, city.timeZone);
        expect(getMinuteTime(minute, day, city.timeZone)).toBe(time);
      }
    }
  });

  test("stops_are_in_order_and_skip_what_never_happens", () => {
    const stops = getDayStops(getSunDay("2027-01-02", taipei), taipei.timeZone);
    expect(stops.map(({ name }) => name)).toEqual(["dawn", "sunrise", "noon", "sunset", "dark"]);
    const minutes = stops.map(({ minute }) => minute);
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
  });

  test("phase_matches_the_light_band", () => {
    const day = getSunDay("2027-01-02", taipei);
    const read = (time: number) =>
      getPhase(getDayMinute(time, day.date, taipei.timeZone), day, taipei.timeZone);
    expect(read(day.noon)).toBe("day");
    expect(read(day.evening.horizon)).toBe("golden");
    expect(read(day.evening.blue!)).toBe("blue");
    expect(getPhase(0, day, taipei.timeZone)).toBe("night");
  });
});
