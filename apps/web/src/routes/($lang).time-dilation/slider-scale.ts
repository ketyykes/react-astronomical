import { BETA_RANGE, RADIUS_RANGE } from "@/lib/physics/time-dilation";

export interface SliderScale {
  min: number;
  max: number;
  getPosition: (value: number) => number;
  getValue: (position: number) => number;
}

// 滑桿每移動這麼多格，差距就變成十分之一（或十倍）
const STEPS_PER_DECADE = 100;

/** 滑桿格數對應的差距；只取三位有效數字，網址與畫面上的數字才不會太長 */
function getGap(position: number): number {
  return Number((10 ** (position / STEPS_PER_DECADE)).toPrecision(3));
}

function getGapPosition(gap: number): number {
  // 加 0 避免出現 -0
  return Math.round(STEPS_PER_DECADE * Math.log10(gap)) + 0;
}

function clamp(value: number, { min, max }: { min: number; max: number }): number {
  return Math.min(max, Math.max(min, value));
}

/** 速度：滑桿位置取「與光速的差距」的對數，90%、99%、99.9% 之間才會等距 */
export const betaScale: SliderScale = {
  min: 0,
  max: 600,
  getPosition: (beta) => getGapPosition(1 / (1 - beta)),
  getValue: (position) => clamp(Number((1 - getGap(-position)).toFixed(8)), BETA_RANGE),
};

/** 半徑：滑桿位置取「與視界的差距」的對數，愈靠近視界刻度愈細 */
export const radiusScale: SliderScale = {
  min: -400,
  max: 200,
  getPosition: (radius) => getGapPosition(radius - 1),
  getValue: (position) => clamp(Number((1 + getGap(position)).toFixed(6)), RADIUS_RANGE),
};
