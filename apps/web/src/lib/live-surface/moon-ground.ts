import type { Ground } from "./terrain";
import type { Vector } from "./view";

/** 月面的樣子；形狀與顏色是示意，不是某個地點的真實地形 */
export const MOON_GROUND = {
  rough: 0.35,
  mountain: 1500,
  isRound: true,
  hasCraters: true,
  rocks: 240,
  dark: [0.15, 0.15, 0.148] as Vector,
  light: [0.33, 0.325, 0.315] as Vector,
} satisfies Omit<Ground, "reach"> & { dark: Vector; light: Vector };
