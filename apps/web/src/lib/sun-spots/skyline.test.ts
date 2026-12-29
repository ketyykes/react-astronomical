import { expect, test } from "vite-plus/test";

import { getSighting, getSpot } from "./sightings.server";
import { getMiniSkyline, getSkylineFigure } from "./skyline.server";
import type { SunSpotId } from "./sun-spots";

const getFigure = (id: SunSpotId, date: string) => {
  const spot = getSpot(id)!;
  return getSkylineFigure(spot, getSighting(spot, date));
};

/** 圖上的天際線在某個橫座標的高度，每 2 個單位一點 */
const getOutlineY = (outline: number[], x: number) => outline[Math.round(x / 2)];

/** 縮圖的天際線在某個橫座標的高度 */
function getTerrainY(terrain: string, x: number): number {
  const points = terrain
    .slice(1, -1)
    .split("L")
    .map((point) => point.split(" ").map(Number));
  const index = points.findIndex(([px], i) => i > 1 && px >= x);
  const [[x1, y1], [x2, y2]] = [points[index - 1], points[index]];
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
}

test("skyline_shows_where_the_sun_appears", () => {
  const { suns, outline, landmarks, hidden, ticks, width, height } = getFigure(
    "alishan",
    "2027-01-01",
  );
  expect(outline).toHaveLength(width / 2 + 1);

  // 露出來的那一刻，太陽的上緣剛好在天際線上，中心低 0.27 度
  const [first, second, third] = suns;
  expect(Math.abs(first.y - 2.7 - getOutlineY(outline, first.x))).toBeLessThan(1.5);
  // 之後往右上方走，每 15 分鐘約升高 3 度
  expect(second.x).toBeGreaterThan(first.x);
  expect(first.y - second.y).toBeGreaterThan(28);
  expect(second.y - third.y).toBeGreaterThan(28);
  expect(third.y).toBeGreaterThan(10);

  // 玉山南峰就在旁邊，主峰在左邊
  const getX = (id: string) => landmarks.find((landmark) => landmark.id === id)!.x;
  expect(Math.abs(getX("yushan-south") - first.x)).toBeLessThan(10);
  expect(getX("yushan")).toBeLessThan(first.x - 80);
  expect(landmarks.every(({ x, y }) => x > 0 && x < width && y > 0 && y < height)).toBe(true);

  // 被擋住的那一段由地平線（圖的下緣附近）開始，到露出來的位置為止
  expect(hidden![0].y).toBeGreaterThan(height - 25);
  expect(hidden!.at(-1)).toEqual({ x: first.x, y: first.y });
  expect(ticks.map(({ azimuth }) => azimuth)).toEqual([110, 115, 120, 125]);
});

test("skyline_of_the_sea_has_nothing_hidden", () => {
  expect(getFigure("sanxiantai", "2027-01-01").hidden).toBeNull();
  // 站得高、看得早也不算被擋住
  expect(getFigure("yushan", "2027-01-01").hidden).toBeNull();

  // 日落由左上往右下走，倒著列出
  const { suns } = getFigure("gaomei", "2027-01-01");
  expect(suns[1].x).toBeLessThan(suns[0].x);
  expect(suns[1].y).toBeLessThan(suns[0].y);
  expect(suns[0].time - suns[1].time).toBe(15 * 60_000);
});

test("mini_skyline_is_centered_on_the_sun", () => {
  const getY = (id: SunSpotId, x: number) => {
    const spot = getSpot(id)!;
    return getTerrainY(getMiniSkyline(spot, getSighting(spot, "2027-01-01")), x);
  };

  for (const id of ["sun-moon-lake", "wuling", "yushan", "lanyu"] as const) {
    expect(getY(id, 60), id).toBeCloseTo(22, 0);
  }
  // 蘭嶼前方是平的海面；從外澳看，太陽左邊是比較高的龜山島
  expect(getY("lanyu", 20)).toBeCloseTo(getY("lanyu", 100), 0);
  expect(getY("waiao", 48)).toBeLessThan(getY("waiao", 60) - 2);
  expect(getY("waiao", 100)).toBeGreaterThan(getY("waiao", 60) + 4);
});
