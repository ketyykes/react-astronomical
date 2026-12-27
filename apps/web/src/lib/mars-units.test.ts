import { describe, expect, test } from "vite-plus/test";

import {
  getCoordinatedMarsTime,
  getMarsAge,
  getMarsJump,
  getMarsWeight,
  isValidBirthday,
  MARS_GRAVITY_RATIO,
  MARS_YEAR_DAYS,
} from "./mars-units";

const DAY_MS = 86_400_000;

describe("mars-units", () => {
  test("mars_weight_uses_gravity_ratio", () => {
    expect(getMarsWeight(60)).toBeCloseTo(22.7, 1);
    // 同一重力比下，跳躍高度約為地球的 2.6 倍
    expect(getMarsJump(50)).toBeCloseTo(50 / MARS_GRAVITY_RATIO);
  });

  test("mars_age_counts_martian_years", () => {
    const now = new Date("2026-12-28T00:00:00Z");
    const { years, nextBirthday } = getMarsAge(new Date("1990-01-01"), now);

    expect(years).toBeCloseTo(19.7, 1);
    expect(nextBirthday.getTime()).toBeGreaterThan(now.getTime());
    expect(nextBirthday.getTime() - now.getTime()).toBeLessThan(MARS_YEAR_DAYS * DAY_MS);
    // 第 20 個火星生日
    expect(nextBirthday.toISOString().slice(0, 10)).toBe("2027-08-14");
  });

  test("birthday_must_be_between_1900_and_today", () => {
    const today = "2026-12-28";

    for (const value of ["1900-01-01", "1990-01-15", today]) {
      expect(isValidBirthday(value, today), value).toBe(true);
    }
    for (const value of ["1899-12-31", "0199-01-15", "19900-01-15", "2026-12-29", "abc"]) {
      expect(isValidBirthday(value, today), value).toBe(false);
    }
  });

  test("mars_time_matches_known_instant", () => {
    const { hours, minutes, seconds } = getCoordinatedMarsTime(new Date("2000-01-06T00:00:00Z"));
    const total = hours * 3600 + minutes * 60 + seconds;
    const expected = 23 * 3600 + 59 * 60 + 39;

    expect(Math.abs(total - expected)).toBeLessThanOrEqual(5);
  });
});
