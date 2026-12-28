import { describe, expect, test } from "vite-plus/test";

import { formatLightYears, formatSpeed } from "./dilation-format";
import { betaScale } from "./slider-scale";

describe("dilation format", () => {
  test("shows_every_slider_speed_differently", () => {
    const speeds = new Set<string>();
    for (let position = betaScale.min; position <= betaScale.max; position++) {
      speeds.add(formatSpeed(betaScale.getValue(position), "zh-TW"));
    }
    expect(speeds.size).toBe(betaScale.max - betaScale.min + 1);
    expect(formatSpeed(0.99999898, "zh-TW")).toBe("99.999898%");
  });

  test("nearest_star_distance_matches_text", () => {
    const t = ((_key: string, { value }: { value: string }) => value) as unknown as Parameters<
      typeof formatLightYears
    >[0];
    // 問答與「怎麼算的」都寫 4.25 光年
    expect(formatLightYears(t, 4.2465, "zh-TW")).toBe("4.25");
    expect(formatLightYears(t, 40.5, "zh-TW")).toBe("40.5");
    expect(formatLightYears(t, 26_700, "zh-TW")).toBe("26,700");
  });
});
