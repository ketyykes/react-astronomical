import { describe, expect, test } from "vite-plus/test";

import { formatMonthName, isCrossingMeridian } from "./constellation-format";

describe("星座頁共用的格式", () => {
  test("meridian_allows_rounding_error", () => {
    for (const azimuth of [0, 0.1, 180, 179.9, 359.9]) {
      expect(isCrossingMeridian(azimuth), String(azimuth)).toBe(true);
    }
    for (const azimuth of [2, 90, 178, 182, 270]) {
      expect(isCrossingMeridian(azimuth), String(azimuth)).toBe(false);
    }
  });

  test("month_name_follows_locale", () => {
    expect(formatMonthName(1, "zh-TW")).toBe("1月");
    expect(formatMonthName(12, "en")).toBe("December");
  });
});
