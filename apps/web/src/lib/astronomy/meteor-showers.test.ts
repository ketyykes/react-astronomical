import { describe, expect, test } from "vite-plus/test";

import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import {
  findShower,
  getNextPeak,
  getPeakTime,
  getShowerNight,
} from "@/lib/astronomy/meteor-showers.server";
import { type CityId, resolveCity } from "@/lib/cities";

const HOUR = 3_600_000;
const quadrantids = findShower("quadrantids")!;

describe("流星雨極大時刻", () => {
  test("peak_time_matches_published_forecast", () => {
    const peak = getPeakTime(quadrantids, 2025).getTime();

    expect(peak).toBeGreaterThanOrEqual(Date.parse("2025-01-03T14:30:00Z"));
    expect(peak).toBeLessThanOrEqual(Date.parse("2025-01-03T17:30:00Z"));
  });

  test("next_peak_crosses_year_boundary", () => {
    const peak = getNextPeak(quadrantids, new Date("2026-12-28T00:00:00Z")).getTime();

    expect(Math.abs(peak - Date.parse("2027-01-04T03:30:00Z"))).toBeLessThanOrEqual(HOUR);
  });
});

function getNight(showerId: MeteorShowerId, year: number, cityId: CityId = "taipei") {
  const shower = findShower(showerId)!;
  return getShowerNight(shower, getPeakTime(shower, year), resolveCity(cityId));
}

describe("城市觀賞條件", () => {
  test("rate_is_zero_when_radiant_is_down", () => {
    const { hours } = getNight("quadrantids", 2027);
    // 只看天色全黑的時刻，確認歸零的原因是輻射點而不是暮光
    const dark = hours.filter((hour) => hour.sunAltitude < -18);
    const radiantDown = dark.filter((hour) => hour.radiantAltitude <= 0);

    expect(radiantDown.length).toBeGreaterThan(0);
    expect(radiantDown.every((hour) => hour.rate === 0)).toBe(true);
    expect(dark.some((hour) => hour.rate > 0)).toBe(true);
  });

  test("moonlight_lowers_expected_rate", () => {
    const newMoon = getNight("perseids", 2026);
    const brightMoon = getNight("perseids", 2025);

    expect(newMoon.best!.rate).toBeGreaterThan(brightMoon.best!.rate);
    expect(newMoon.moon.interference).toBe("none");
    expect(brightMoon.moon.interference).toBe("severe");
  });

  test("taipei_geminids_best_window", () => {
    const { nightStart, best } = getNight("geminids", 2027);

    expect(nightStart).toEqual(new Date("2027-12-14T12:00:00+08:00"));
    expect(best!.from.getTime()).toBeGreaterThan(nightStart.getTime());
    expect(best!.to.getTime()).toBeLessThan(Date.parse("2027-12-15T07:00:00+08:00"));
    expect(best!.to.getTime()).toBeGreaterThan(best!.from.getTime());
    expect(best!.radiantAltitude).toBeGreaterThan(60);
  });

  test("daytime_peak_uses_the_better_adjacent_night", () => {
    // 極大在台北 1 月 4 日 11:30：4 日清晨與極大只差 6 小時，優於 5 日清晨
    const { nightStart, best } = getNight("quadrantids", 2027);

    expect(nightStart).toEqual(new Date("2027-01-03T12:00:00+08:00"));
    expect(best!.rate).toBeGreaterThan(0);
  });

  test("best_is_null_when_radiant_never_rises", () => {
    const { hours, best } = getNight("ursids", 2027, "sydney");

    expect(hours.length).toBeGreaterThan(0);
    expect(hours.every((hour) => hour.radiantAltitude < 0 && hour.rate === 0)).toBe(true);
    expect(best).toBeNull();
  });
});
