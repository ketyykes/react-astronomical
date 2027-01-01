import { expect, test } from "vite-plus/test";

import { getExtinctionColor, getSkyColor } from "./sky-light";

test("sky_color_matches_design_tokens", () => {
  // 線性的亮度換回 0 至 255；oklch(0.53 0.115 248) 與 oklch(0.13 0.04 265)
  const toBytes = (color: number[]) =>
    color.map((value) =>
      Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)),
    );
  const [red, green, blue] = toBytes(getSkyColor(0));
  expect(blue).toBeGreaterThan(green);
  expect(green).toBeGreaterThan(red);
  expect(toBytes(getSkyColor(1)).every((value) => value < 30)).toBe(true);
});

test("low_sun_is_redder", () => {
  const [high, low] = [getExtinctionColor(80), getExtinctionColor(1)];
  expect(high[2]).toBeGreaterThan(0.99);
  expect(low[0]).toBeGreaterThan(low[1]);
  expect(low[1]).toBeGreaterThan(low[2]);
});
