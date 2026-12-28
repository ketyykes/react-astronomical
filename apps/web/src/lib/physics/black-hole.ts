import type { DeflectionTable } from "./wormhole";

// 史瓦西黑洞（不自轉），長度以史瓦西半徑 rs 為單位，視界在 r = 1，光子球在 r = 1.5。
//
// 從靜止觀察者沿視線反向追蹤光線，軌跡留在通過黑洞中心的平面上。令 u = 1/r，φ 為平面內
// 由觀察者起算、往視線偏離中心的那一側增加的方位角，零測地線方程式為
//   u″ = −u + 1.5u²
// 視線與中心夾角為 viewAngle 時，觀察者（距離 r₀）處的初始條件為
//   u = 1/r₀、u′ = u·√(1 − u)·cot(viewAngle)
// 令 c 為指向黑洞中心的單位向量、e 為視線垂直於 c 的單位分量，光線在 φ 處的位置為
//   r·(−c·cos φ + e·sin φ)
//
// 光線的終點是視界（u = 1，落入黑洞）或無窮遠（u = 0），終點的 φ 記為 endAngle。
// 抵達天空的光線最終方向與蟲洞頁相同，angle = π − endAngle：
//   天空方向 = c·cos(angle) + e·sin(angle)

export interface RayEnd {
  isCaptured: boolean;
  // 弧度，不取 2π 餘數
  endAngle: number;
}

// 前四個欄位與蟲洞的光線表同格式，可用同一個 getTableIndex 與著色器查詢：每列一個視線夾角，
// data 前半為落入黑洞的光線（存 endAngle），後半為抵達天空的光線（存 π − endAngle）
export interface BlackHoleTable extends DeflectionTable {
  // size 列 × columns 欄，逐列排列的 1/r；同一列的 φ 由 0 等距排到該列的 endAngle
  inverseRadii: Float32Array;
  columns: number;
}

interface RayState {
  u: number;
  v: number;
}

// 找終點時每步在（φ, u）平面上移動的長度
const STEP = 0.05;
// 視線正對或背對中心時 cot 發散，夾角的正弦改用此下限，遠小於一個像素
const MIN_SINE = 1e-6;
// 加密尺度相對於臨界角的比例，小於一個像素
const SOFTENING_RATIO = 1e-3;

// distance 須大於光子球半徑 1.5
export function getCriticalAngle(distance: number): number {
  return Math.asin(((1.5 * Math.sqrt(3)) / distance) * Math.sqrt(1 - 1 / distance));
}

function startRay(distance: number, viewAngle: number): RayState {
  const u = 1 / distance;
  const cotangent = Math.cos(viewAngle) / Math.max(Math.sin(viewAngle), MIN_SINE);
  return { u, v: u * Math.sqrt(1 - u) * cotangent };
}

function getForce(u: number): number {
  return u * (1.5 * u - 1);
}

// 四階 Runge–Kutta 前進 h 弧度；直接改寫 ray，避免每步配置物件
function advance(ray: RayState, h: number): void {
  const { u, v } = ray;
  const force1 = getForce(u);
  const v2 = v + (h / 2) * force1;
  const force2 = getForce(u + (h / 2) * v);
  const v3 = v + (h / 2) * force2;
  const force3 = getForce(u + (h / 2) * v2);
  const v4 = v + h * force3;
  const force4 = getForce(u + h * v3);
  ray.u = u + (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
  ray.v = v + (h / 6) * (force1 + 2 * force2 + 2 * force3 + force4);
}

export function traceRay(distance: number, viewAngle: number): RayEnd {
  const ray = startRay(distance, viewAngle);
  let endAngle = 0;
  while (ray.u > 0 && ray.u < 1) {
    const h = STEP / Math.hypot(1, ray.v);
    advance(ray, h);
    endAngle += h;
  }

  // 最後一步會略微越過終點，以牛頓法退回
  const isCaptured = ray.u >= 1;
  for (let i = 0; i < 3; i++) {
    const h = (Number(isCaptured) - ray.u) / ray.v;
    advance(ray, h);
    endAngle += h;
  }
  return { isCaptured, endAngle };
}

// 繞行角度在臨界角兩側以對數發散，列的排法與蟲洞的光線表相同（見 wormhole.ts 的 getTableIndex），
// 兩半不可互相內插。size 必須是偶數
export function buildBlackHoleTable(
  distance: number,
  size: number,
  columns: number,
): BlackHoleTable {
  const criticalAngle = getCriticalAngle(distance);
  const softening = criticalAngle * SOFTENING_RATIO;
  const half = size / 2;
  const data = new Float32Array(size);
  const inverseRadii = new Float32Array(size * columns);

  // getTableIndex 的反函式；最靠近臨界角的一列略微移開，避免落在發散點
  const getOffset = (step: number, range: number) => {
    const offset = softening * ((1 + range / softening) ** (step / (half - 1)) - 1);
    return Math.max(offset, softening / 100);
  };

  const fillRow = (row: number, viewAngle: number) => {
    const { isCaptured, endAngle } = traceRay(distance, viewAngle);
    data[row] = isCaptured ? endAngle : Math.PI - endAngle;

    const ray = startRay(distance, viewAngle);
    for (let column = 0; column < columns; column++) {
      inverseRadii[row * columns + column] = ray.u;
      advance(ray, endAngle / (columns - 1));
    }
  };

  for (let step = 0; step < half; step++) {
    fillRow(half - 1 - step, criticalAngle - getOffset(step, criticalAngle));
    fillRow(half + step, criticalAngle + getOffset(step, Math.PI - criticalAngle));
  }

  return { data, size, criticalAngle, softening, inverseRadii, columns };
}
