import { expect, test } from "vite-plus/test";

import {
  fromKilograms,
  getJump,
  getJumpHeight,
  getWeight,
  toKilograms,
  WORLDS,
  type WorldId,
} from "./gravity";

function getRatio(id: WorldId): number {
  return WORLDS.find((world) => world.id === id)!.ratio;
}

test("weights_follow_nasa_gravity_ratios", () => {
  expect(Object.fromEntries(WORLDS.map(({ id, ratio }) => [id, ratio]))).toEqual({
    mercury: 0.378,
    venus: 0.907,
    earth: 1,
    moon: 0.166,
    mars: 0.377,
    jupiter: 2.36,
    saturn: 0.916,
    uranus: 0.889,
    neptune: 1.12,
    pluto: 0.071,
  });
  expect(getWeight(70, getRatio("moon"))).toBeCloseTo(11.6, 1);
  expect(getWeight(70, getRatio("jupiter"))).toBeCloseTo(165.2, 1);

  expect(fromKilograms(60, "kg")).toBe(60);
  expect(fromKilograms(60, "lb")).toBeCloseTo(132.28, 2);
  for (const value of [0.1, 60, 150, 500]) {
    expect(toKilograms(fromKilograms(value, "lb"), "lb")).toBeCloseTo(value, 10);
  }
});

test("jump_height_and_time_follow_gravity", () => {
  for (const [id, height, time] of [
    ["jupiter", 0.13, 0.21],
    ["earth", 0.3, 0.49],
    ["moon", 1.81, 2.98],
    ["pluto", 4.23, 6.97],
  ] as const) {
    const ratio = getRatio(id);
    const jump = getJump(ratio);
    expect(jump.height, id).toBeCloseTo(height, 2);
    expect(jump.time, id).toBeCloseTo(time, 2);

    // 最高點在一半的時間，前後對稱
    expect(getJumpHeight(ratio, jump.time / 2), id).toBeCloseTo(jump.height, 10);
    expect(getJumpHeight(ratio, jump.time / 4), id).toBeCloseTo(jump.height * 0.75, 10);
    expect(getJumpHeight(ratio, (jump.time * 3) / 4), id).toBeCloseTo(jump.height * 0.75, 10);
    // 起跳前與落地後都在地面
    for (const seconds of [-0.5, 0, jump.time + 0.01, 60]) {
      expect(getJumpHeight(ratio, seconds), `${id} ${seconds}`).toBe(0);
    }
  }
});
