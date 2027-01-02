import { expect, test } from "vite-plus/test";

import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { SUN_RADIUS } from "@/lib/live-surface/view";

import {
  FIRST_LOOK,
  getFocal,
  getStarColor,
  getStarlight,
  getStarLook,
  getSurfaceKind,
  projectLook,
} from "./surface-scene";

const create = (radius: number | null, starlight: number | null) =>
  ({ radius, starlight }) as Exoplanet;

test.each([
  ["比鄰星 b", 1.02, 0.641, "rock"],
  ["克卜勒-186 f", 1.17, 0.29, "ice"],
  ["巨蟹座 55 e", 1.88, 2660, "lava"],
  ["飛馬座 51 b", 14.1, 506, "cloud"],
  ["沒有星光資料", 1.9, null, "rock"],
  ["沒有大小資料", null, 1, "none"],
] as const)("%s_has_the_expected_surface", (_name, radius, starlight, kind) => {
  expect(getSurfaceKind(create(radius, starlight))).toBe(kind);
});

test("star_center_is_in_the_opening_view_on_every_screen", () => {
  for (const [width, height] of [
    [320, 448],
    [390, 448],
    [1440, 640],
    [2560, 640],
  ]) {
    for (const size of [0.01, 1, 3, 20, 62, 110]) {
      const spot = projectLook(getStarLook(size, width / height > 1.4), FIRST_LOOK, width, height)!;
      expect(spot.x, `${width} ${size}`).toBeGreaterThan(width * 0.3);
      expect(spot.x).toBeLessThan(width * 0.8);
      expect(spot.y).toBeGreaterThan(0);
      expect(spot.y).toBeLessThan(height * 0.5);
    }
  }
});

test("sun_from_earth_has_its_true_size", () => {
  // 垂直 50 度的畫面高 640 像素時，太陽的直徑約 6 像素
  const diameter = 2 * getFocal(640) * Math.tan((SUN_RADIUS * Math.PI) / 180);
  expect(diameter).toBeCloseTo(6.4, 1);
});

test("missing_starlight_is_computed_from_the_star", () => {
  const planet = { starlight: null, starSize: 2, starTemperature: 5772 } as Exoplanet;
  expect(getStarlight(planet)).toBe(4);
  expect(getStarlight({ ...planet, starlight: 0.3 })).toBe(0.3);
  expect(getStarlight({ ...planet, starSize: null })).toBe(1);
});

test("cool_stars_are_orange_and_hot_stars_are_blue", () => {
  const [red, green, blue] = getStarColor(3000);
  expect(red).toBeGreaterThan(green);
  expect(green).toBeGreaterThan(blue);
  const hot = getStarColor(9000);
  expect(hot[2]).toBeGreaterThan(hot[0]);
});
