import { expect, test } from "vite-plus/test";

import { createStars } from "./lens-renderer";

const COUNT = 2000;

function readStars(isCenterFixed: boolean) {
  const values = createStars(COUNT, 1, isCenterFixed);
  return Array.from({ length: COUNT }, (_, i) => {
    const [x = 0, y = 0, , flux = 0] = values.subarray(i * 5, i * 5 + 5);
    return { flux, spread: Math.hypot(x, y) };
  });
}

test("reduced_stars_match_scene", () => {
  const isFalling = (values: number[]) =>
    values.every((value, i) => i === 0 || value <= (values[i - 1] ?? Number.NaN) * 1.0001);

  // 中心會移動時只看亮度，減量後各個方向的星點才一樣多
  expect(isFalling(readStars(false).map(({ flux }) => flux))).toBe(true);
  // 中心固定在 z 軸時，優先留下會被拉成弧線的星點
  expect(isFalling(readStars(true).map(({ flux, spread }) => flux / spread))).toBe(true);
});
