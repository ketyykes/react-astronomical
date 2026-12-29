import { expect, test } from "vite-plus/test";

import { getDisplayKp } from "./display-kp";

test("display_kp_agrees_with_storm_scale", () => {
  // 三分之一級：4.67（5-）已是 G1，8.67（9-）仍是 G4；沒有等級時最高只到 4
  expect(getDisplayKp(2.33, null)).toBe(2);
  expect(getDisplayKp(2.67, null)).toBe(3);
  expect(getDisplayKp(4.5, null)).toBe(4);
  expect(getDisplayKp(4.67, "G1")).toBe(5);
  expect(getDisplayKp(8.67, "G4")).toBe(8);
  expect(getDisplayKp(9, "G5")).toBe(9);
});
