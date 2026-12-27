import { describe, expect, test } from "vite-plus/test";

import { formatTime, getFormatter } from "@/lib/format-time";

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
