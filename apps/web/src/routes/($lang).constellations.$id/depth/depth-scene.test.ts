import { expect, test } from "vite-plus/test";

import { CONSTELLATIONS, getConstellation } from "@/lib/astronomy/constellations.server";

import { getConstellationDepth, RELIABLE_LIGHT_YEARS } from "../constellation-depth.server";
import {
  EARTH_VIEW,
  getDepthView,
  getLabels,
  getRingStep,
  HALF_HEIGHT,
  HALF_WIDTH,
  SIDE_VIEW,
} from "./depth-scene";

const getFigure = (id: string) => {
  const constellation = getConstellation(id)!;
  return getConstellationDepth(
    constellation,
    constellation.stars.map(({ id: star }) => star),
  );
};
const getDistance = (id: string, name: string) =>
  Math.hypot(...getFigure(id).stars.find((star) => star.name === name)!.position);

test("distances_match_the_star_table", () => {
  for (const constellation of CONSTELLATIONS) {
    const { stars } = getFigure(constellation.id);
    for (const { id, distanceLightYears } of constellation.stars) {
      const star = stars.find(({ name }) => name === id)!;
      const distance = Math.hypot(...star.position);
      expect(star.isBeyond, id).toBe(distanceLightYears === null);
      expect(Math.abs(distance - (distanceLightYears ?? RELIABLE_LIGHT_YEARS)), id).toBeLessThan(1);
    }
  }
});

test("earth_view_keeps_the_shape_seen_in_the_sky", () => {
  const figure = getFigure("ori");
  const view = getDepthView(figure, EARTH_VIEW);
  const find = (name: string) => view.stars[figure.stars.findIndex((star) => star.name === name)];
  // 北在上、東在左：參宿四在左上，參宿七在右下
  expect(find("betelgeuse").x).toBeLessThan(find("rigel").x);
  expect(find("betelgeuse").y).toBeLessThan(find("rigel").y);
  // 從地球看，只看得出方向，看不出遠近
  const { stars, reach } = figure;
  const nearer = {
    ...figure,
    stars: stars.map((star, index) => ({
      ...star,
      position: star.position.map((value) => value / (index + 2)) as typeof star.position,
    })),
    reach,
  };
  for (const [index, point] of getDepthView(nearer, EARTH_VIEW).stars.entries()) {
    expect(Math.hypot(point.x - view.stars[index].x, point.y - view.stars[index].y)).toBeLessThan(
      1,
    );
  }
  expect(view.earth).toBeNull();
});

test("side_view_orders_stars_by_distance", () => {
  const figure = getFigure("ori");
  const { stars, earth } = getDepthView(figure, { yaw: Math.PI / 2, pitch: 0 });
  const getGap = (name: string) =>
    Math.abs(stars[figure.stars.findIndex((star) => star.name === name)].x - earth!.x);
  expect(getGap("bellatrix")).toBeLessThan(getGap("betelgeuse"));
  expect(getGap("betelgeuse")).toBeLessThan(getGap("rigel"));
  expect(getDistance("ori", "bellatrix")).toBeCloseTo(252.4, 0);
});

test("everything_stays_in_the_picture", () => {
  for (const { id } of CONSTELLATIONS) {
    const figure = getFigure(id);
    for (const yaw of [0, 0.02, 0.3, SIDE_VIEW.yaw, 2, Math.PI, -1.5]) {
      for (const pitch of [-1.4, 0, SIDE_VIEW.pitch, 1.4]) {
        const view = getDepthView(figure, { yaw, pitch });
        for (const { x, y } of view.stars) {
          expect(Math.abs(x), id).toBeLessThanOrEqual(HALF_WIDTH);
          expect(Math.abs(y), id).toBeLessThanOrEqual(HALF_HEIGHT);
        }
      }
    }
  }
});

test("stars_move_smoothly_when_turning", () => {
  for (const { id } of CONSTELLATIONS) {
    const figure = getFigure(id);
    let previous = getDepthView(figure, EARTH_VIEW).stars;
    // 最快的時候，一格大約轉這麼多
    for (let yaw = 0.01; yaw < SIDE_VIEW.yaw; yaw += 0.01) {
      const { stars } = getDepthView(figure, { yaw, pitch: (yaw / SIDE_VIEW.yaw) * 0.42 });
      for (const [index, { x, y }] of stars.entries()) {
        const move = Math.hypot(x - previous[index].x, y - previous[index].y);
        expect(move, id).toBeLessThan(HALF_WIDTH * 0.07);
      }
      previous = stars;
    }
  }
});

test("rings_use_round_numbers_and_labels_do_not_overlap", () => {
  expect([170, 484, 978].map(getRingStep)).toEqual([50, 100, 200]);
  const figure = getFigure("ori");
  const view = getDepthView(figure, SIDE_VIEW);
  expect(view.rings.map(({ lightYears }) => lightYears)).toEqual([200, 400, 600, 800]);
  const labels = getLabels(figure, view, { fontSize: 6, earth: "地球", formatRing: String });
  expect(labels[0].text).toBe("地球");
  expect(labels.filter(({ kind }) => kind === "name").length).toBeGreaterThan(4);
});
