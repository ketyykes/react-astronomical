import { describe, expect, test } from "vite-plus/test";

import { formatMonthName, getPeakHeight, isCrossingMeridian } from "./constellation-format";

describe("星座頁共用的格式", () => {
  test("meridian_allows_rounding_error", () => {
    for (const azimuth of [0, 0.1, 180, 179.9, 359.9]) {
      expect(isCrossingMeridian(azimuth), String(azimuth)).toBe(true);
    }
    for (const azimuth of [2, 90, 178, 182, 270]) {
      expect(isCrossingMeridian(azimuth), String(azimuth)).toBe(false);
    }
  });

  test("peak_height_does_not_round_across_limits", () => {
    expect(getPeakHeight(9.71)).toEqual({ key: "under", degrees: 10 });
    expect(getPeakHeight(9.4)).toEqual({ key: "about", degrees: 9 });
    expect(getPeakHeight(0.46)).toEqual({ key: "under", degrees: 1 });
    expect(getPeakHeight(-0.2)).toBeNull();
  });

  test("month_name_follows_locale", () => {
    expect(formatMonthName(1, "zh-TW")).toBe("1月");
    expect(formatMonthName(12, "en")).toBe("December");
  });
});
