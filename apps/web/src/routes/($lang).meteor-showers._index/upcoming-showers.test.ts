import { describe, expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";

import { getUpcomingShowers } from "./upcoming-showers.server";

const taipei = resolveCity("taipei");
const YEAR = 366 * 86_400_000;

describe("接下來一年的流星雨", () => {
  test("upcoming_showers_cover_one_year_sorted_by_peak", () => {
    const now = new Date("2026-12-28T00:00:00+08:00");
    const showers = getUpcomingShowers(now, taipei);
    const peaks = showers.map((shower) => shower.peak.getTime());

    expect(showers).toHaveLength(13);
    expect(new Set(showers.map((shower) => shower.id)).size).toBe(13);
    expect(showers[0].id).toBe("quadrantids");
    expect(peaks).toEqual([...peaks].sort((a, b) => a - b));
    expect(peaks.at(-1)! - now.getTime()).toBeLessThan(YEAR);
  });

  test("next_shower_stays_until_viewing_night_ends", () => {
    // 2027 年雙子座極大在台北 12 月 14 日晚間之後，觀賞夜到 15 日日出為止
    const [{ id, peak }] = getUpcomingShowers(new Date("2027-12-15T05:00:00+08:00"), taipei);
    expect(id).toBe("geminids");
    expect(peak.getUTCFullYear()).toBe(2027);

    const after = getUpcomingShowers(new Date("2027-12-15T08:00:00+08:00"), taipei);
    expect(after[0].id).toBe("ursids");
    expect(after.at(-1)!.id).toBe("geminids");
    expect(after.at(-1)!.peak.getUTCFullYear()).toBe(2028);
  });

  test("missing_best_window_has_reason", () => {
    const showers = getUpcomingShowers(
      new Date("2027-01-01T00:00:00+11:00"),
      resolveCity("sydney"),
    );
    const ursids = showers.find((shower) => shower.id === "ursids")!;

    expect(ursids.best).toBeNull();
    expect(ursids.isRadiantNeverUp).toBe(true);
  });
});
