import { expect, test } from "vite-plus/test";

import { getJump, WORLDS } from "@/lib/physics/gravity";

import { EARTH_X, getMotion, HIGHEST_MARK, projectSpot, SCENES, WORLD_X } from "./jump-scene";
import { getLimbs } from "./pose";

// 手機、平板與桌機上景色的大小
const SIZES = [
  [320, 448],
  [390, 448],
  [768, 448],
  [1440, 640],
  [2560, 640],
];

test("every_world_has_a_scene", () => {
  for (const { id } of WORLDS) expect(SCENES[id], id).toBeDefined();
});

test("sun_earth_and_charon_have_their_real_size", () => {
  // 太陽從水星看大約 1.4 度，從火星看大約 0.35 度
  expect(SCENES.mercury.sun.radius * 2).toBeCloseTo(1.38, 1);
  expect(SCENES.mars.sun.radius * 2).toBeCloseTo(0.35, 2);
  // 從月球看地球大約 1.9 度，從冥王星看冥衛一大約 3.8 度
  expect(SCENES.moon.body!.radius * 2).toBeCloseTo(1.9, 1);
  expect(SCENES.pluto.body!.radius * 2).toBeCloseTo(3.6, 1);
});

test.each(WORLDS.map(({ id, ratio }) => [id, ratio] as const))(
  "jump_on_%s_matches_physics",
  (_id, ratio) => {
    const { height, time } = getJump(ratio);
    expect(getMotion(ratio, -2).height).toBe(0);
    expect(getMotion(ratio, time / 2).height).toBeCloseTo(height, 5);
    expect(getMotion(ratio, time + 0.01).height).toBe(0);
    // 落地後站直
    expect(getMotion(ratio, time + 2)).toEqual({ height: 0, crouch: 0, reach: 0 });
  },
);

test("feet_touch_the_ground_and_body_is_170_centimeters_tall", () => {
  const getEnds = (crouch: number, reach: number) =>
    getLimbs({ height: 0, crouch, reach }, 0).flatMap(({ from, to }) => [from, to]);
  for (const crouch of [0, 0.3, 0.7, 1]) {
    const lowest = Math.min(...getEnds(crouch, 0).map(([, , z, radius]) => z - radius));
    expect(lowest, `${crouch}`).toBeCloseTo(0, 2);
  }
  const highest = Math.max(...getEnds(0, 0).map(([, , z, radius]) => z + radius));
  expect(highest).toBeCloseTo(1.7, 2);
});

test.each(SIZES)("jumpers_stay_in_view_at_%d_by_%d", (width, height) => {
  for (const x of [WORLD_X, EARTH_X]) {
    const feet = projectSpot([x, 0, 0], width, height);
    expect(feet.x).toBeGreaterThan(30);
    expect(feet.x).toBeLessThan(width - 30);
    expect(feet.y).toBeLessThan(height * 0.88);
  }
  // 冥王星上跳到最高點時，舉高的手也在畫面裡
  const hands = projectSpot([WORLD_X, 0, getJump(0.071).height + 2.15], width, height);
  expect(hands.y).toBeGreaterThan(height * 0.1);
  expect(projectSpot([WORLD_X, 0, HIGHEST_MARK], width, height).y).toBeGreaterThan(height * 0.12);
});
