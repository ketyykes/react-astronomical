import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import { decodeStars } from "@/lib/live-sky/stars";

import { LEVELS } from "../light-levels";
import {
  decodeFaintStars,
  getGlowLevel,
  getHazeLevel,
  getMilkyWayLevel,
  getNearestLevel,
  getSceneStars,
  STAR_COUNTS,
} from "./city-scene";

function read(path: string) {
  const { buffer, byteOffset, byteLength } = readFileSync(new URL(path, import.meta.url));
  return buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer;
}

const stars = getSceneStars([
  decodeStars(read("../../../assets/sky/stars.bin")),
  decodeFaintStars(read("./faint-stars.bin")),
]);
const count = (faintest: number) =>
  stars.filter((value, index) => index % 4 === 2 && value <= faintest).length;

test("listed_star_counts_match_the_catalog", () => {
  for (const { id, faintest, stars: listed } of LEVELS) {
    expect(Number(count(faintest).toPrecision(2)), id).toBe(listed);
  }
});

test("slider_star_counts_match_the_catalog", () => {
  const counts = Array.from({ length: 31 }, (_, index) => count(4 + index / 10 + 1e-4));
  expect(STAR_COUNTS).toEqual(counts);
});

test("stars_are_sorted_and_dimmed_near_the_horizon", () => {
  const magnitudes = stars.filter((_, index) => index % 4 === 2);
  expect(magnitudes.every((value, index) => index === 0 || value >= magnitudes[index - 1])).toBe(
    true,
  );
  // 大角星（赤緯 19 度）很高，幾乎不變；老人星在地平線下，不在裡面
  expect(magnitudes[0]).toBeGreaterThan(-0.1);
  expect(magnitudes[0]).toBeLessThan(0.2);
});

test("darker_places_show_more_milky_way_and_less_glow", () => {
  expect(LEVELS.map(({ faintest }) => getMilkyWayLevel(faintest))).toEqual([0, 0, 0.0625, 1]);
  const glows = LEVELS.map(({ faintest }) => getGlowLevel(faintest));
  expect(glows[0]).toBe(1);
  // 深山只剩地平線上的一點
  expect(glows[3]).toBeGreaterThan(0);
  expect(glows[3]).toBeLessThan(0.01);
  expect(glows[1]).toBeLessThan(glows[0]);
  expect(glows[2]).toBeLessThan(glows[1]);
  // 小鎮靠近地平線看不到銀河
  expect(getHazeLevel(6)).toBeGreaterThan(0.95);
  expect(getHazeLevel(7)).toBeLessThan(0.5);
});

test("nearest_level_follows_the_slider", () => {
  expect(getNearestLevel(4.4).id).toBe("city");
  expect(getNearestLevel(5.6).id).toBe("town");
  expect(getNearestLevel(7).id).toBe("mountain");
});
