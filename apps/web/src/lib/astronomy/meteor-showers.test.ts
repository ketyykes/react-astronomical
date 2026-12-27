import { describe, expect, test } from "vite-plus/test";

import { findShower, getNextPeak, getPeakTime } from "@/lib/astronomy/meteor-showers.server";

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
