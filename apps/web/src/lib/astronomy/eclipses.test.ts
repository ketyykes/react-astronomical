import { describe, expect, test } from "vite-plus/test";

import {
  findEclipse,
  getAdjacentEclipses,
  getAllEclipses,
  getEclipses,
  getNextVisibleLunarEclipse,
  getNextVisibleSolarEclipse,
} from "@/lib/astronomy/eclipses.server";

const from = new Date("2026-12-28T00:00:00Z");

describe("下一次看得到的日食與月食", () => {
  test("next_visible_solar_eclipse_from_taipei", () => {
    const eclipse = getNextVisibleSolarEclipse(from, "taipei");

    expect(eclipse?.peak.slice(0, 10)).toBe("2030-06-01");
    expect(eclipse?.cities.taipei?.kind).toBe("partial");
    expect(eclipse?.cities.taipei?.obscuration).toBeCloseTo(0.24, 2);
  });

  test("next_visible_solar_eclipse_from_london", () => {
    const eclipse = getNextVisibleSolarEclipse(from, "london");

    expect(eclipse?.peak.slice(0, 10)).toBe("2027-08-02");
  });

  test("next_visible_lunar_eclipse_from_taipei_skips_penumbral", () => {
    const eclipse = getNextVisibleLunarEclipse(from, "taipei");

    expect(eclipse?.slug).toBe("partial-lunar-eclipse-2028-07-06");
  });

  test("next_visible_eclipse_includes_one_in_progress", () => {
    // 台北 2030-06-01 日食於 09:14:50Z 結束；2028-07-06 月食於 19:30:57Z 脫離本影
    const solar = getNextVisibleSolarEclipse(new Date("2030-06-01T09:00:00Z"), "taipei");
    const lunar = getNextVisibleLunarEclipse(new Date("2028-07-06T19:00:00Z"), "taipei");

    expect(solar?.peak.slice(0, 10)).toBe("2030-06-01");
    expect(lunar?.peak.slice(0, 10)).toBe("2028-07-06");
  });

  test("next_visible_solar_eclipse_skips_one_after_sunset", () => {
    // 新加坡 2027-08-02 約 11:15Z 日落，12:18:36Z 才復圓
    const beforeSunset = getNextVisibleSolarEclipse(new Date("2027-08-02T11:10:00Z"), "singapore");
    const afterSunset = getNextVisibleSolarEclipse(new Date("2027-08-02T11:25:00Z"), "singapore");

    expect(beforeSunset?.peak.slice(0, 10)).toBe("2027-08-02");
    expect(afterSunset?.peak.slice(0, 10)).not.toBe("2027-08-02");
  });

  test("next_visible_lunar_eclipse_skips_one_after_moonset", () => {
    // 紐約 2026-03-03 約 11:27Z 月落，月球到 13:17:35Z 才脫離本影
    const beforeMoonset = getNextVisibleLunarEclipse(new Date("2026-03-03T11:20:00Z"), "new-york");
    const afterMoonset = getNextVisibleLunarEclipse(new Date("2026-03-03T11:40:00Z"), "new-york");

    expect(beforeMoonset?.peak.slice(0, 10)).toBe("2026-03-03");
    expect(afterMoonset?.peak.slice(0, 10)).not.toBe("2026-03-03");
  });
});

describe("日月食查詢", () => {
  test("get_eclipses_returns_peaks_within_range", () => {
    const slugs = getEclipses(
      new Date("2027-08-01T00:00:00Z"),
      new Date("2027-08-31T00:00:00Z"),
    ).map((eclipse) => eclipse.slug);

    expect(slugs).toEqual(["total-solar-eclipse-2027-08-02", "penumbral-lunar-eclipse-2027-08-17"]);
  });

  test("find_eclipse_returns_null_for_unknown_slug", () => {
    expect(findEclipse("total-solar-eclipse-2027-08-02")?.kind).toBe("total");
    expect(findEclipse("unknown")).toBeNull();
  });

  test("get_adjacent_eclipses_stops_at_catalog_bounds", () => {
    const all = getAllEclipses();

    expect(getAdjacentEclipses(all[0].slug)).toEqual({ previous: null, next: all[1] });
    expect(getAdjacentEclipses(all.at(-1)!.slug)).toEqual({ previous: all.at(-2), next: null });
    expect(getAdjacentEclipses("unknown")).toEqual({ previous: null, next: null });
  });
});
