import { describe, expect, test } from "vite-plus/test";

import { betaScale, radiusScale } from "./slider-scale";

describe("slider scales", () => {
  test("maps_beta_to_evenly_spaced_nines", () => {
    expect([0, 0.9, 0.99, 0.999, 0.999999].map(betaScale.getPosition)).toEqual([
      0, 100, 200, 300, 600,
    ]);
    expect(betaScale.getValue(0)).toBe(0);
    expect(betaScale.getValue(200)).toBe(0.99);
    expect(betaScale.getValue(betaScale.max)).toBe(0.999999);
  });

  test("keeps_radius_inside_range", () => {
    expect(radiusScale.getValue(radiusScale.min)).toBe(1.0001);
    expect(radiusScale.getValue(radiusScale.max)).toBe(100);
    expect(radiusScale.getValue(radiusScale.getPosition(1.01))).toBe(1.01);
  });

  test("moves_one_step_at_every_position", () => {
    // 值會四捨五入，換算回來仍要是同一格，否則方向鍵會卡住
    for (const scale of [betaScale, radiusScale]) {
      for (let position = scale.min; position <= scale.max; position++) {
        expect(scale.getPosition(scale.getValue(position))).toBe(position);
      }
    }
  });
});
