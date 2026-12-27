import { describe, expect, test } from "vite-plus/test";

import {
  formatFullDate,
  formatMonth,
  formatTime,
  getDaysBetween,
  getFormatter,
  getLocalDate,
} from "@/lib/format-time";

describe("getFormatter", () => {
  test("reuses_formatter_for_same_locale_and_options", () => {
    const first = getFormatter("en", { timeZone: "Asia/Taipei", hour: "2-digit" });
    const second = getFormatter("en", { timeZone: "Asia/Taipei", hour: "2-digit" });

    expect(second).toBe(first);
  });

  test("formats_each_time_zone_separately", () => {
    const date = new Date("2026-12-27T12:05:00Z");

    expect(formatTime(date, "en", "Asia/Taipei")).toBe("20:05");
    expect(formatTime(date, "en", "Europe/London")).toBe("12:05");
  });
});

describe("當地日期", () => {
  test("format_full_date_includes_year", () => {
    const date = new Date("2026-12-31T20:00:00Z");

    expect(formatFullDate(date, "zh-TW", "Asia/Taipei")).toBe("2027年1月1日");
    expect(formatFullDate(date, "en", "UTC")).toBe("December 31, 2026");
  });

  test("format_month_only_shortens_english", () => {
    const date = new Date("2026-12-31T20:00:00Z");

    expect(formatMonth(date, "zh-TW", "Asia/Taipei")).toBe("2027年1月");
    expect(formatMonth(date, "zh-TW", "Asia/Taipei", "short")).toBe("2027年1月");
    expect(formatMonth(date, "en", "UTC")).toBe("December 2026");
    expect(formatMonth(date, "en", "UTC", "short")).toBe("Dec 2026");
  });

  test("get_local_date_uses_time_zone", () => {
    const date = new Date("2026-12-31T20:00:00Z");

    expect(getLocalDate(date, "Asia/Taipei")).toBe("2027-01-01");
    expect(getLocalDate(date, "America/New_York")).toBe("2026-12-31");
  });

  test("get_days_between_counts_calendar_days", () => {
    expect(getDaysBetween("2026-12-31", "2026-12-31")).toBe(0);
    expect(getDaysBetween("2026-12-31", "2027-01-22")).toBe(22);
    expect(getDaysBetween("2027-01-02", "2026-12-31")).toBe(-2);
  });
});
