import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import { decodeStars } from "./stars";

const file = readFileSync(new URL("../../assets/sky/stars.bin", import.meta.url));
const stars = decodeStars(new Uint8Array(file).buffer);
const getStar = (index: number) => [...stars.subarray(index * 4, index * 4 + 4)];

test("brightest_star_is_sirius", () => {
  // SIMBAD：赤經 101.287 度、赤緯 −16.716 度、視星等 −1.46、色指數 0.00
  const [ra, dec, magnitude, colorIndex] = getStar(0);
  expect((ra * 180) / Math.PI).toBeCloseTo(101.287, 1);
  expect((dec * 180) / Math.PI).toBeCloseTo(-16.716, 1);
  expect(magnitude).toBeCloseTo(-1.46, 1);
  expect(colorIndex).toBeCloseTo(0, 1);
});

test("stars_sorted_and_brighter_than_sixth_magnitude", () => {
  const count = stars.length / 4;
  expect(count).toBeGreaterThan(4500);
  for (let index = 1; index < count; index += 1) {
    expect(getStar(index)[2]).toBeGreaterThanOrEqual(getStar(index - 1)[2]);
  }
  expect(getStar(count - 1)[2]).toBeLessThan(6.1);
});
