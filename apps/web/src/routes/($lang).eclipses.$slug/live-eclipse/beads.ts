import { LIMB_COLUMNS } from "./limb";

const TURN = 2 * Math.PI;
// 專頁的時刻用較小的月球半徑（1736.65 公里）計算，高度圖以平均半徑 1737.4 公里為準
const MEAN_RADIUS_RATIO = 1737.4 / 1736.65;
// 太陽邊緣的亮度約是整面平均的一半
const EDGE_BRIGHTNESS = 0.5;
// 連成一條的亮邊每隔這麼多格拆成一段，光暈才會沿著邊緣分布
const MAX_RUN = 32;
export const MAX_BEADS = 16;

/** 太陽邊緣還露在外面的一段；x 向右、y 向上，單位是太陽半徑，light 是占整個太陽的比例 */
export interface Bead {
  x: number;
  y: number;
  light: number;
}

/**
 * 還看得到的陽光占整個太陽的比例。快遮住時由月球邊緣的高低算出，其他時候是露出的面積，中間逐漸換過去，
 * 亮度才不會跳動；uncovered 是露出的面積比例
 */
export function getRemainingLight(uncovered: number, leaking: number | undefined): number {
  if (leaking === undefined) return uncovered;
  const weight = Math.min(1, Math.max(0, (uncovered - 0.03) / 0.09));
  return leaking + (uncovered - leaking) * weight;
}

/**
 * 月亮幾乎遮住太陽時，從月球邊緣的山谷漏出來的光。
 * moonAngle 是月面北方在畫面上的方向，由上方順時針量（弧度）；太陽中心還露在外面時為 null
 */
export function getBeads(
  profile: Float32Array,
  {
    x,
    y,
    coverRadius,
    moonAngle,
  }: { x: number; y: number; coverRadius: number; moonAngle: number },
): { light: number; beads: Bead[] } | null {
  const radius = coverRadius * MEAN_RADIUS_RATIO;
  const distance = x * x + y * y;
  if (distance >= (radius * 0.99) ** 2) return null;

  const step = TURN / LIMB_COLUMNS;
  const runs: Bead[] = [];
  let light = 0;
  let run = { x: 0, y: 0, light: 0, length: 0 };
  const finishRun = () => {
    if (run.light > 0) {
      const length = Math.hypot(run.x, run.y);
      runs.push({ x: run.x / length, y: run.y / length, light: run.light });
    }
    run = { x: 0, y: 0, light: 0, length: 0 };
  };

  for (let index = 0; index < LIMB_COLUMNS; index++) {
    const [right, up] = [Math.sin(index * step), Math.cos(index * step)];
    const along = x * right + y * up;
    const getEdge = (size: number) => along + Math.sqrt(size * size - distance + along * along);
    // 從太陽中心往這個方向，先找出月球邊緣大約在哪裡，再加上那裡的高低
    const edge = getEdge(radius);
    const turn = (Math.atan2(edge * right - x, edge * up - y) - moonAngle) / TURN;
    const column = Math.round((turn - Math.floor(turn)) * LIMB_COLUMNS) % LIMB_COLUMNS;
    const rim = getEdge(radius * (1 + profile[column]));

    if (rim >= 1 || run.length >= MAX_RUN) finishRun();
    if (rim >= 1) continue;
    const amount = ((1 - rim * rim) / TURN) * step * EDGE_BRIGHTNESS;
    light += amount;
    run = {
      x: run.x + right * amount,
      y: run.y + up * amount,
      light: run.light + amount,
      length: run.length + 1,
    };
  }
  finishRun();

  return { light, beads: runs.sort((a, b) => b.light - a.light).slice(0, MAX_BEADS) };
}
