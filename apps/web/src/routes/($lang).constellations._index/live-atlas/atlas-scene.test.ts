import { expect, test } from "vite-plus/test";

import { CONSTELLATION_IDS } from "@/lib/astronomy/constellation-ids";

import { FIGURES, getArtOwner, getFigure, toDirection, type Vector } from "./atlas-figures";
import {
  advanceAtlas,
  flyTo,
  getAtlasAxes,
  getDirectionAt,
  getFigureAt,
  getNearestFigure,
  getNeighbor,
  getViewOf,
  placeOnScreen,
  startAtlas,
  turnAtlas,
} from "./atlas-scene";

const DEGREE = Math.PI / 180;

/** 圖上 (u, v) 對應的赤經與赤緯（度） */
function getPlace(art: number[], u: number, v: number) {
  const [x, y, z] = [0, 1, 2].map((axis) => art[axis] * u + art[3 + axis] * v + art[6 + axis]);
  return [(Math.atan2(y, x) / DEGREE + 360) % 360, Math.atan2(z, Math.hypot(x, y)) / DEGREE];
}

test("every_constellation_has_lines_and_a_picture", () => {
  expect(FIGURES.map(({ id }) => id).sort()).toEqual([...CONSTELLATION_IDS].sort());
  for (const { id, segments } of FIGURES) {
    expect(segments.length, id).toBeGreaterThan(0);
    expect(getFigure(getArtOwner(id)).art, id).not.toBeNull();
  }
});

test("pictures_are_pinned_to_their_stars", () => {
  // Stellarium 標的位置：牛郎星在天鷹座圖上的 (163, 232)，圖寬 512
  const [ra, dec] = getPlace(getFigure("aql").art!, 163 / 512, 232 / 512);
  expect(ra).toBeCloseTo(297.7, 0);
  expect(dec).toBeCloseTo(8.87, 0);
  // 圖都在自己的星座附近
  for (const { id, art, center, radius } of FIGURES) {
    if (!art) continue;
    const place = getPlace(art, 0.5, 0.5);
    const direction = toDirection(place[0], place[1]);
    const cosine = direction.reduce((sum, value, axis) => sum + value * center[axis], 0);
    expect(Math.acos(cosine) / DEGREE, id).toBeLessThan(radius * 1.2);
  }
});

test("looking_up_puts_north_on_top_and_east_on_the_left", () => {
  const view = getViewOf("ori");
  // 參宿四在獵戶的左上方，參宿七在右下方
  const betelgeuse = placeOnScreen(toDirection(88.79, 7.41), view, 1.5)!;
  const rigel = placeOnScreen(toDirection(78.63, -8.2), view, 1.5)!;
  expect(betelgeuse.x).toBeLessThan(0);
  expect(betelgeuse.y).toBeGreaterThan(0);
  expect(rigel.x).toBeGreaterThan(0);
  expect(rigel.y).toBeLessThan(0);
  expect(placeOnScreen(toDirection(268, -2), view, 1.5)).toBeNull();

  const direction = getDirectionAt(betelgeuse.x, betelgeuse.y, view, 1.5);
  const expected = toDirection(88.79, 7.41);
  for (const axis of [0, 1, 2]) expect(direction[axis]).toBeCloseTo(expected[axis], 6);
});

test("nearest_constellation_is_the_one_being_looked_at", () => {
  for (const { id, center } of FIGURES) {
    expect(getNearestFigure(center), id).toBe(id);
  }
});

test("flying_ends_at_the_chosen_constellation", () => {
  let atlas = flyTo(startAtlas("ori"), "sco");
  expect(atlas.current).toBe("sco");
  for (let step = 0; step < 300 && atlas.flight; step++) {
    atlas = advanceAtlas(atlas, 1 / 30, null);
  }
  expect(atlas.view).toEqual(getViewOf("sco"));
  // 已經在那裡就不動；轉偏之後再選一次會回到正中央
  expect(flyTo(atlas, "sco")).toBe(atlas);
  expect(flyTo(turnAtlas(atlas, 0.02, 0), "sco").flight).not.toBeNull();
  // 沒有在播放就停在原地
  expect(advanceAtlas(atlas, 60, null).current).toBe("sco");
});

test("playing_moves_on_in_the_given_order", () => {
  const order = ["ori", "tau", "gem"] as const;
  expect(getNeighbor([...order], "gem", 1)).toBe("ori");
  expect(getNeighbor([...order], "ori", -1)).toBe("gem");
  let atlas = startAtlas("ori");
  const seen = new Set([atlas.current]);
  for (let step = 0; step < 30 * 12; step++) {
    atlas = advanceAtlas(atlas, 1 / 30, [...order]);
    seen.add(atlas.current);
  }
  expect([...seen]).toEqual([...order]);
});

test("turning_highlights_what_is_in_the_middle", () => {
  // 往左轉看到東邊的天空，赤經變大：獵戶座的左邊是小犬座
  const turned = turnAtlas(startAtlas("ori"), -25 * DEGREE, 0);
  expect(turned.view.ra).toBeGreaterThan(getViewOf("ori").ra);
  expect(turned.current).toBe("cmi");
  // 轉到天極就停住，不會翻過去
  expect(turnAtlas(startAtlas("umi"), 0, 1).view.dec).toBe(86);
});

test("the_sky_never_flips_on_the_way", () => {
  // 每秒 60 格時，鏡頭的右方與上方每格最多轉幾度
  let fastest = 0;
  for (const { id: from } of FIGURES) {
    for (const { id: to } of FIGURES) {
      let atlas = flyTo(startAtlas(from), to);
      let before = getAtlasAxes(atlas.view);
      while (atlas.flight) {
        atlas = advanceAtlas(atlas, 1 / 20, null);
        const axes = getAtlasAxes(atlas.view);
        for (const start of [0, 3]) {
          const cosine = [0, 1, 2].reduce(
            (sum, axis) => sum + axes[start + axis] * before[start + axis],
            0,
          );
          fastest = Math.max(fastest, Math.acos(Math.min(1, cosine)) / DEGREE / 3);
        }
        before = axes;
      }
    }
  }
  expect(fastest).toBeLessThan(2);
});

test("clicking_a_line_picks_its_constellation", () => {
  for (const { id, segments } of FIGURES) {
    for (const [from, to] of segments) {
      const sum = from.map((value, axis) => value + to[axis]);
      const length = Math.hypot(...sum);
      const middle = sum.map((value) => value / length) as Vector;
      expect(getFigureAt(middle, 1), id).toBe(id);
    }
  }
  // 旁邊沒有連線時，是最近的星座
  expect(getFigureAt(getFigure("sex").center, 0)).toBe("sex");
});

test("shared_pictures_fit_in_the_view", () => {
  expect(getArtOwner("ser")).toBe("oph");
  for (const id of ["pup", "vel"] as const) {
    expect(getArtOwner(id)).toBe("car");
    expect(getViewOf(id)).toEqual(getViewOf("car"));
  }
});
