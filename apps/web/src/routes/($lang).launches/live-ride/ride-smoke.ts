import { createRandom } from "@/lib/random";

import { getRide } from "./ride-flight";

/** 每團煙的數字：位置 3（公尺，以火箭底部為原點）、半徑、濃度、花紋的種子、被火光照亮多少 */
export const PUFF_STRIDE = 7;

type Vector = [number, number, number];

const random = createRandom(25);
// 起飛時由發射台往兩側噴出的煙；南北向的導焰槽讓煙主要往前後散開
const PAD_PUFFS = Array.from({ length: 110 }, (_, index) => {
  const turn = (index % 2 === 0 ? 0 : Math.PI) + (random() - 0.5) * 2.1;
  return {
    born: -1.6 + (index / 110) * 10,
    turn,
    speed: 16 + 26 * random(),
    rise: 1.5 + 6 * random(),
    size: 7 + 8 * random(),
    seed: random(),
  };
});
// 沿路留下的廢氣，每隔多少秒一團、留多久
const TRAIL_STEP = 0.5;
const TRAIL_LIFE = 26;
const TRAIL_END = 78;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** 某一秒看得到的煙，由遠到近；一團煙的樣子只由時刻決定，拖曳時刻時也一樣 */
export function getSmoke(time: number, camera: Vector, back: Vector): number[] {
  const now = getRide(time);
  const puffs: { depth: number; values: number[] }[] = [];
  const addPuff = (
    place: Vector,
    ...look: [size: number, alpha: number, seed: number, glow: number]
  ) => {
    const gap = place.map((value, axis) => value - camera[axis]);
    const depth = -(gap[0] * back[0] + gap[1] * back[1] + gap[2] * back[2]);
    if (depth > 1) puffs.push({ depth, values: [...place, ...look] });
  };

  if (now.altitude < 6) {
    for (const { born, turn, speed, rise, size, seed } of PAD_PUFFS) {
      const age = time - born;
      if (age <= 0) continue;
      // 噴出後很快慢下來，之後慢慢往上飄
      const gone = (speed * (1 - Math.exp(-age * 0.55))) / 0.55;
      const wide = size + 9 * (1 - Math.exp(-age * 0.5)) + age * 0.9;
      addPuff(
        [
          Math.cos(turn) * gone - now.downrange * 1000,
          Math.sin(turn) * gone * 0.8,
          -3 + wide * 0.45 + rise * age * 0.5 - now.altitude * 1000,
        ],
        wide,
        0.85 * clamp(age / 0.5) * Math.exp(-Math.max(0, age - 10) / 16),
        seed,
        Math.exp(-age / 1.1) * clamp(1 - now.altitude * 2),
      );
    }
  }
  const first = Math.max(2, Math.ceil((time - TRAIL_LIFE) / TRAIL_STEP) * TRAIL_STEP);
  for (let born = first; born < Math.min(time - 0.3, TRAIL_END); born += TRAIL_STEP) {
    const age = time - born;
    const then = getRide(born);
    const angle = (then.angle * Math.PI) / 180;
    const sway = Math.sin(born * 7.3);
    const wide = 2.6 + 2.3 * age;
    addPuff(
      [
        (then.downrange - now.downrange) * 1000 - Math.cos(angle) * 30 + sway * wide * 0.25,
        Math.cos(born * 5.1) * wide * 0.25,
        (then.altitude - now.altitude) * 1000 - Math.sin(angle) * 30,
      ],
      wide,
      0.5 * clamp((age - 0.3) / 1.2) * (1 - age / TRAIL_LIFE) * clamp((TRAIL_END - born) / 30),
      (born * 0.37) % 1,
      0.6 * Math.exp(-age / 0.7),
    );
  }
  puffs.sort((a, b) => b.depth - a.depth);
  return puffs.flatMap(({ values }) => values);
}
