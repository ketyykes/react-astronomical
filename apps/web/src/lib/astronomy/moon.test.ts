import { describe, expect, test } from "vite-plus/test";

import { getMoonMonth, getUpcomingQuarters, resolveMonth } from "@/lib/astronomy/moon.server";
import { resolveCity } from "@/lib/cities";

const MINUTE = 60_000;
const taipei = resolveCity("taipei");

describe("月相與月曆", () => {
  test("next_full_moon_matches_reference", () => {
    const quarters = getUpcomingQuarters(new Date("2026-12-28T00:00:00Z"), 4);
    const full = quarters.find(({ name }) => name === "full");
    const reference = new Date("2027-01-22T12:17:00Z");

    expect(full).toBeDefined();
    expect(Math.abs(full!.time.getTime() - reference.getTime())).toBeLessThanOrEqual(2 * MINUTE);
  });

  test("month_calendar_has_every_day", () => {
    const { days, firstWeekday, previous, next } = getMoonMonth("2027-01", taipei);

    expect(days).toHaveLength(31);
    expect(days.map(({ date }) => date)).toEqual(
      Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`),
    );
    expect(days.filter(({ phase }) => phase === "full").map(({ date }) => date)).toEqual([
      "2027-01-22",
    ]);
    expect(days[21].quarter?.name).toBe("full");
    expect({ firstWeekday, previous, next }).toEqual({
      firstWeekday: 5,
      previous: "2026-12",
      next: "2027-02",
    });
  });

  test("month_calendar_is_separate_for_each_month_and_city", () => {
    // 2027-01-22 12:17Z 滿月，雪梨同為 22 日；2027-02-20 23:23Z 滿月，雪梨已是 21 日
    const getFullMoon = (month: string, cityId: string) =>
      getMoonMonth(month, resolveCity(cityId)).days.find(({ phase }) => phase === "full")?.date;

    expect(getFullMoon("2027-01", "london")).toBe("2027-01-22");
    expect(getFullMoon("2027-02", "london")).toBe("2027-02-20");
    expect(getFullMoon("2027-02", "sydney")).toBe("2027-02-21");
    expect(getFullMoon("2027-01", "london")).toBe("2027-01-22");
  });

  test("invalid_month_falls_back_to_current", () => {
    // 台北時間已進入 2027 年
    const now = new Date("2026-12-31T20:00:00Z");

    for (const value of ["2027-13", "1899-12", "2101-01", "abc", null]) {
      expect(resolveMonth(value, now, taipei)).toBe("2027-01");
    }
    expect(resolveMonth("1900-01", now, taipei)).toBe("1900-01");
    expect(getMoonMonth("1900-01", taipei).previous).toBeNull();
    expect(getMoonMonth("2100-12", taipei).next).toBeNull();
  });

  test("month_calendar_reports_supported_range", () => {
    expect(getMoonMonth("2027-01", taipei)).toMatchObject({ first: "1900-01", last: "2100-12" });
  });
});
