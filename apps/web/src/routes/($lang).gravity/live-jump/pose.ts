import type { JumpMotion } from "./jump-scene";

/** 位置（公尺，右方、前方、上方）與粗細（半徑） */
export type Joint = [x: number, y: number, z: number, radius: number];

export interface Limb {
  from: Joint;
  to: Joint;
  part: "skin" | "hair" | "shirt" | "trousers" | "shoes";
}

// 各段的長度（公尺），加起來是 170 公分
const ANKLE = 0.08;
const THIGH = 0.43;
const SHIN = 0.41;
const SPINE = 0.49;
const HEAD = 0.66;
const UPPER_ARM = 0.27;
const FOREARM = 0.25;

/** 一個人的四肢與身體。x 是站的位置；面向鏡頭 */
export function getLimbs({ height, crouch, reach }: JumpMotion, x: number): Limb[] {
  const limbs: Limb[] = [];
  const hip = ANKLE + (THIGH + SHIN) * (1 - 0.32 * crouch);
  // 膝蓋往前彎，身體前傾，重心留在腳上
  const reachable = hip - ANKLE;
  const back = 0.24 * crouch;
  const length = Math.hypot(reachable, back);
  const along = (SHIN ** 2 - THIGH ** 2 + length ** 2) / (2 * length);
  const bend = Math.sqrt(Math.max(0, SHIN ** 2 - along ** 2));
  const lean = 0.75 * crouch;
  // 鏡頭在 -y 的方向，往前就是 -y
  const at = (side: number, ahead: number, up: number, radius: number): Joint => [
    x + side,
    -ahead,
    up + height,
    radius,
  ];
  const spine = (distance: number, side: number, radius: number) =>
    at(side, -back + Math.sin(lean) * distance, hip + Math.cos(lean) * distance, radius);

  for (const side of [-1, 1]) {
    const knee = {
      ahead: (-back * along + reachable * bend) / length,
      up: ANKLE + (reachable * along + back * bend) / length,
    };
    const hipJoint = at(side * 0.075, -back, hip, 0.082);
    const kneeJoint = at(side * (0.09 + 0.03 * crouch), knee.ahead, knee.up, 0.055);
    const ankle = at(side * 0.1, 0, ANKLE, 0.04);
    limbs.push({ from: hipJoint, to: kneeJoint, part: "trousers" });
    limbs.push({ from: kneeJoint, to: ankle, part: "trousers" });
    // 在空中腳尖往下
    const toe = at(side * 0.125, 0.14, 0.035 - 0.06 * Math.min(1, height * 2), 0.035);
    limbs.push({ from: at(side * 0.1, -0.03, 0.042, 0.042), to: toe, part: "shoes" });

    limbs.push({
      from: spine(0.02, side * 0.06, 0.095),
      to: spine(SPINE - 0.07, side * 0.085, 0.105),
      part: "shirt",
    });
    // 蹲下時手往後擺，跳起時往上舉
    const swing = lean - 0.9 * crouch + 2.75 * reach;
    const shoulder = spine(SPINE - 0.02, side * 0.185, 0.052);
    const elbow = at(
      side * (0.215 + 0.06 * reach),
      -shoulder[1] + Math.sin(swing) * UPPER_ARM,
      shoulder[2] - height - Math.cos(swing) * UPPER_ARM,
      0.04,
    );
    const turn = swing + 0.25 + 0.5 * crouch - 0.1 * reach;
    const wrist = at(
      side * (0.225 + 0.13 * reach),
      -elbow[1] + Math.sin(turn) * FOREARM,
      elbow[2] - height - Math.cos(turn) * FOREARM,
      0.028,
    );
    limbs.push({ from: shoulder, to: elbow, part: "shirt" });
    limbs.push({ from: elbow, to: wrist, part: "skin" });
    const hand = [0, 1, 2].map(
      (axis) => wrist[axis] + (wrist[axis] - elbow[axis]) * 0.28,
    ) as unknown as Joint;
    hand[3] = 0.034;
    limbs.push({ from: wrist, to: hand, part: "skin" });
  }
  limbs.push({
    from: spine(SPINE - 0.02, 0, 0.055),
    to: spine(HEAD - 0.06, 0, 0.05),
    part: "skin",
  });
  // 頭保持朝前
  const [headX, headY, headZ] = spine(HEAD, 0, 0);
  limbs.push({
    from: [headX, headY - 0.005, headZ - 0.02, 0.078],
    to: [headX, headY, headZ + 0.02, 0.088],
    part: "skin",
  });
  limbs.push({
    from: [headX, headY + 0.022, headZ - 0.005, 0.084],
    to: [headX, headY + 0.006, headZ + 0.034, 0.086],
    part: "hair",
  });
  return limbs;
}
