import { getSunPosition } from "@/lib/astronomy/sun-times";

import { END, STAGES } from "./ride-flight";
import { PAD } from "./ride-places";

const DEGREE = Math.PI / 180;
/** 起飛的時刻：台灣時間 2017 年 8 月 25 日 2:51 */
const LIFTOFF = Date.UTC(2017, 7, 24, 18, 51);
/** 地球的平均半徑（公里） */
export const EARTH = 6371;
/** 往太陽同步軌道飛的方位：南南西 */
export const HEADING = 193.6;

const [, SEPARATION, FAIRING, CUTOFF, DEPLOY] = STAGES.map(({ time }) => time);
/** 第一節關掉引擎、第二節點火 */
const FIRST_CUTOFF = 149;
const SECOND_IGNITION = 161;

const ease = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** 火箭各部分在某一秒的樣子；距離的單位是公尺，方向以火箭的軸為準 */
export function getParts(time: number) {
  const apart = Math.max(0, time - SEPARATION);
  const thrust = Math.max(0, Math.min(time, CUTOFF) - SECOND_IGNITION);
  const opened = Math.max(0, time - FAIRING);
  return {
    // 第一節的推力由點火到關掉，0 到 1
    first: ease((time + 2.5) / 1.5) * (1 - ease((time - FIRST_CUTOFF) / 0.8)),
    second: ease((time - SECOND_IGNITION) / 0.6) * (1 - ease((time - CUTOFF) / 0.8)),
    // 第一節離第二節多遠，翻轉幾度；第二節點火之後拉開得很快
    booster:
      apart > 0
        ? { behind: 2.4 * apart + 4.3 * thrust ** 2, turn: 3.5 * Math.max(0, apart - 3) }
        : null,
    // 兩片整流罩往兩側打開，第二節還在加速，所以也落到後面
    fairing:
      opened > 0 ? { aside: 3.2 * opened, behind: 4.4 * opened ** 2, turn: 26 * opened } : null,
    satellite: Math.max(0, time - DEPLOY) * 0.9,
  };
}

/** 鏡頭：從火箭的哪一邊看（度，0 是飛行的前方、-90 是西側）、抬高幾度、多遠（公尺），以及對準軸上的哪裡 */
const SHOTS = [
  { time: -8, side: -40, lift: 7, distance: 205, target: 38 },
  { time: 6, side: -42, lift: 5, distance: 215, target: 34 },
  { time: 22, side: -44, lift: -2, distance: 200, target: 20 },
  { time: 50, side: -44, lift: 8, distance: 190, target: 12 },
  { time: 90, side: -48, lift: 17, distance: 190, target: 14 },
  { time: 145, side: -50, lift: 15, distance: 170, target: 30 },
  { time: 158, side: -50, lift: 13, distance: 120, target: 44 },
  { time: 170, side: -50, lift: 12, distance: 95, target: 52 },
  { time: 180, side: -46, lift: 13, distance: 74, target: 58 },
  { time: 200, side: -48, lift: 14, distance: 70, target: 54 },
  { time: 400, side: -58, lift: 15, distance: 66, target: 52 },
  { time: 556, side: -50, lift: 13, distance: 58, target: 54 },
  { time: 660, side: -38, lift: 14, distance: 40, target: 60 },
  { time: 678, side: -36, lift: 13, distance: 30, target: 61 },
  { time: 700, side: -30, lift: 12, distance: 40, target: 72 },
];

export function getShot(time: number) {
  const next = Math.max(
    1,
    SHOTS.findIndex((shot) => shot.time > time),
  );
  const [from, to] = time >= END ? [SHOTS.at(-1)!, SHOTS.at(-1)!] : [SHOTS[next - 1], SHOTS[next]];
  const ratio = ease((time - from.time) / (to.time - from.time || 1));
  const mix = (key: keyof typeof from) => from[key] + (to[key] - from[key]) * ratio;
  return {
    side: mix("side"),
    lift: mix("lift"),
    distance: mix("distance"),
    target: mix("target"),
  };
}

/** 播放時每秒幾倍：重要的時刻慢下來，中間快轉 */
export function getRate(time: number): number {
  if (time < 14) return 2.2;
  if (time < 30) return 5;
  if (time < 140) return 12;
  if (time < 172) return 3.4;
  if (time < 184) return 1.8;
  if (time < 190) return 3;
  if (time < 215) return 12;
  if (time < 535) return 36;
  if (time < 566) return 6;
  if (time < 664) return 30;
  return 4;
}

/** 太陽在發射台看到的方向，以飛行方向、左側、上方為座標軸。11 分鐘裡只移動 3 度，當作不變 */
export function getSunDirection(): [number, number, number] {
  const { altitude, azimuth } = getSunPosition(LIFTOFF, PAD);
  const [h, a] = [altitude * DEGREE, (azimuth - HEADING) * DEGREE];
  return [Math.cos(h) * Math.cos(a), -Math.cos(h) * Math.sin(a), Math.sin(h)];
}
