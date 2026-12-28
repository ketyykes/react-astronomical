// 相對地球的重力取自 NASA 的 Planetary Fact Sheet（Ratio to Earth Values）：
// 赤道上的數值，含自轉的影響；木星、土星、天王星與海王星沒有地面，以 1 bar 氣壓的高度計算。
// 依離太陽的距離排列，月球排在地球之後
export const WORLDS = [
  { id: "mercury", ratio: 0.378 },
  { id: "venus", ratio: 0.907 },
  { id: "earth", ratio: 1 },
  { id: "moon", ratio: 0.166 },
  { id: "mars", ratio: 0.377 },
  { id: "jupiter", ratio: 2.36 },
  { id: "saturn", ratio: 0.916 },
  { id: "uranus", ratio: 0.889 },
  { id: "neptune", ratio: 1.12 },
  { id: "pluto", ratio: 0.071 },
] as const;

export type WorldId = (typeof WORLDS)[number]["id"];
export type WeightUnit = "kg" | "lb";

const KG_PER_POUND = 0.45359237;
// 公尺／秒²
const EARTH_GRAVITY = 9.80665;
/** 在地球上跳起的高度（公尺）；其他星球以相同的起跳速度計算 */
export const EARTH_JUMP_HEIGHT = 0.3;
const TAKEOFF_SPEED = Math.sqrt(2 * EARTH_GRAVITY * EARTH_JUMP_HEIGHT);

export function getWeight(earthWeight: number, ratio: number): number {
  return earthWeight * ratio;
}

export function toKilograms(value: number, unit: WeightUnit): number {
  return unit === "lb" ? value * KG_PER_POUND : value;
}

export function fromKilograms(kilograms: number, unit: WeightUnit): number {
  return unit === "lb" ? kilograms / KG_PER_POUND : kilograms;
}

/** 跳起的最大高度（公尺）與從起跳到落地的時間（秒） */
export function getJump(ratio: number): { height: number; time: number } {
  return {
    height: EARTH_JUMP_HEIGHT / ratio,
    time: (2 * TAKEOFF_SPEED) / (EARTH_GRAVITY * ratio),
  };
}

/** 起跳後第 seconds 秒離地的高度（公尺）；起跳前與落地後為 0 */
export function getJumpHeight(ratio: number, seconds: number): number {
  if (seconds <= 0) {
    return 0;
  }
  return Math.max(0, TAKEOFF_SPEED * seconds - (EARTH_GRAVITY * ratio * seconds ** 2) / 2);
}
