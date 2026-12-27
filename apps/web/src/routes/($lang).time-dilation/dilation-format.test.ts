import { describe, expect, test } from "vite-plus/test";

import { formatSpeed } from "./dilation-format";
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
});
