import { describe, expect, test } from "vite-plus/test";

import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { resolveCity } from "@/lib/cities";

import { getShowerDetails } from "./shower-details.server";

const now = new Date("2026-12-28T00:00:00+08:00");
const taipei = resolveCity("taipei");
const hongKong = resolveCity("hong-kong");
const sydney = resolveCity("sydney");
const HOUR = 3_600_000;

function getDetails(id: string, date = now, city = taipei) {
  return getShowerDetails(findShower(id)!, date, city);
}

describe("流星雨專頁的資料", () => {
  test("hours_are_whole_hours_of_viewing_night", () => {
    const { hours, best } = getDetails("geminids");

    expect(hours.length).toBeGreaterThan(10);
    for (const [index, { time }] of hours.entries()) {
      expect(time.getTime()).toBe(hours[0].time.getTime() + index * HOUR);
      expect(time.getUTCMinutes()).toBe(0);
    }
    expect(hours.some(({ isBest }) => isBest)).toBe(true);
    expect(Math.max(...hours.map(({ rate }) => rate))).toBe(best!.rate);
  });

  test("best_time_can_fall_between_whole_hours", () => {
    // 2027 年寶瓶座 η 在香港以 04:30 最高，前後的整點都比較低
    const { hours, best } = getDetails("eta-aquariids", now, hongKong);

    expect(Math.max(...hours.map(({ rate }) => rate))).toBeLessThan(best!.rate);
    expect(best!.time).toEqual(new Date("2027-05-07T04:30:00+08:00"));
  });

  test("moonlit_periods_match_moon_altitude", () => {
    // 2027 年雙子座極大接近滿月，月亮整夜都在；象限儀座極大在殘月，月亮到清晨才升起
    expect(getDetails("geminids").moonlit).toHaveLength(1);
    const { hours, moonlit } = getDetails("quadrantids");
    for (const { time, moonAltitude } of hours) {
      const isMoonUp = moonlit.some(({ from, to }) => from <= time && time <= to);
      expect(isMoonUp).toBe(moonAltitude > 0);
    }
  });

  test("shower_page_keeps_night_until_sunrise", () => {
    const during = getDetails("geminids", new Date("2027-12-15T05:00:00+08:00"));
    expect(during.peak.getUTCFullYear()).toBe(2027);
    expect(during.isPast).toBe(false);
    const after = getDetails("geminids", new Date("2027-12-15T08:00:00+08:00"));
    expect(after.isPast).toBe(true);
  });

  test("invisible_shower_lists_other_cities", () => {
    expect(getDetails("perseids").elsewhere).toEqual([]);

    const { best, isRadiantNeverUp, elsewhere } = getDetails("perseids", now, sydney);
    expect(best).toBeNull();
    expect(isRadiantNeverUp).toBe(true);
    expect(elsewhere).toContain("new-york");
    expect(elsewhere).not.toContain("sydney");
    expect(elsewhere.length).toBeLessThanOrEqual(4);
  });

  test("forecast_covers_five_years", () => {
    const { forecasts } = getDetails("quadrantids");

    expect(forecasts.map(({ peak }) => peak.getUTCFullYear())).toEqual([
      2027, 2028, 2029, 2030, 2031,
    ]);
    for (const { illumination } of forecasts) {
      expect(illumination).toBeGreaterThanOrEqual(0);
      expect(illumination).toBeLessThanOrEqual(1);
    }
  });

  test("adjacent_showers_wrap_around_the_year", () => {
    expect(getDetails("quadrantids")).toMatchObject({ previous: "ursids", next: "lyrids" });
    expect(getDetails("ursids")).toMatchObject({ previous: "geminids", next: "quadrantids" });
  });
});
