// Ellis 蟲洞：ds² = −dt² + dl² + (1 + l²)dΩ²，長度以喉部半徑為單位。
// l 是到喉部的固有距離，正負代表兩側，面積半徑 r = √(1 + l²)。
//
// 從觀察者沿視線反向追蹤光線，軌跡留在通過蟲洞中心的平面上，守恆量為
//   角動量 B = r·sin(viewAngle)，以及零測地線條件 p² + B²/r² = 1（p = dl/dλ）
// 運動方程式為 dl = p、dφ = B/r²、dp = B²l/r⁴。B < 1 且朝內的光線會穿過喉部。
// 兩式相除得 φ = B·∫dl / √((1 + l²)(1 + l² − B²))，可用 Carlson 橢圓積分 R_F 寫成解析解：
//   從觀察者（距離 L）向外到無窮遠：outer = R_F(L², 1 + L², 1 + L² − B²)
//   從喉部到無窮遠（B < 1）：R_F(0, 1, 1 − B²)
//   從最近點 l² = B² − 1 到無窮遠（B > 1）：R_F(0, B², B² − 1)
// 朝外的光線只走 outer；朝內的光線走完整條軌跡（後兩式的兩倍），再扣除觀察者外側的 outer。
//
// 天空取樣方向：r → ∞ 時光線趨近徑向，因此最終方向就是遠處的方位角 φ（觀察者在 φ = 0）。
// angle 改從「觀察者看向蟲洞中心」的方向起算，與 viewAngle 相同：
//   留在同側：angle = π − φ（平直空間中 φ = π − viewAngle，所以 angle = viewAngle）
//   穿到另一側：angle = φ（正對中心的光線 φ = 0，筆直穿過）
// 令 c 為指向蟲洞中心的單位向量、e 為視線垂直於 c 的單位分量，兩側都用同一公式重建：
//   視線 = c·cos(viewAngle) + e·sin(viewAngle)
//   天空方向 = c·cos(angle) + e·sin(angle)
// 穿越喉部時 c 反向，viewAngle 與 angle 同時變成 π 減去原值，因此畫面連續。

export interface DeflectionSample {
  // 1＝與觀察者同側，-1＝另一側；絕對的一側為 side × position 的正負號（position 為 0 時視為正側）
  side: 1 | -1;
  // 弧度，不取 2π 餘數；繞行多圈時同側會小於 0，另一側會大於 2π
  angle: number;
}

export interface DeflectionTable {
  // 每格一個 angle；前半為另一側（viewAngle 由 0 到臨界角），後半為同側（臨界角到 π）
  data: Float32Array;
  size: number;
  criticalAngle: number;
  // 對數加密的起始尺度（弧度）
  softening: number;
}

// 三個引數的相對差距小於此值就停止；誤差與差距的平方成正比，已達雙精度極限
const CARLSON_TOLERANCE = 1e-8;
// 加密尺度相對於臨界角的比例，遠小於一個像素
const SOFTENING_RATIO = 1e-4;

export function getCriticalAngle(position: number): number {
  return Math.asin(1 / Math.sqrt(1 + position * position));
}

// Carlson 橢圓積分 R_F(x, y, z)，引數至多一個為 0；每次迭代差距縮為約四分之一
function carlsonRf(x: number, y: number, z: number): number {
  while (Math.max(x, y, z) - Math.min(x, y, z) > CARLSON_TOLERANCE * Math.max(x, y, z)) {
    const shift = Math.sqrt(x * y) + Math.sqrt(y * z) + Math.sqrt(z * x);
    x = (x + shift) / 4;
    y = (y + shift) / 4;
    z = (z + shift) / 4;
  }
  return 1 / Math.sqrt((x + y + z) / 3);
}

export function traceRay(position: number, viewAngle: number): DeflectionSample {
  const sin = Math.sin(viewAngle);
  const cos = Math.cos(viewAngle);
  const radiusSquared = 1 + position * position;
  const angularMomentum = Math.sqrt(radiusSquared) * sin;
  // 1 + L² − B² = r²·cos²
  const outer = carlsonRf(position * position, radiusSquared, radiusSquared * cos * cos);
  if (cos <= 0) {
    return { side: 1, angle: Math.PI - angularMomentum * outer };
  }

  // 1 − B²，寫成乘積以保留臨界角附近的精度
  const barrier = (cos - position * sin) * (cos + position * sin);
  if (barrier > 0) {
    return { side: -1, angle: angularMomentum * (2 * carlsonRf(0, 1, barrier) - outer) };
  }
  // 恰為臨界角時積分發散，改用極小值讓結果保持有限
  const turning = Math.max(-barrier, Number.MIN_VALUE);
  const inward = carlsonRf(0, angularMomentum * angularMomentum, turning);
  return { side: 1, angle: Math.PI - angularMomentum * (2 * inward - outer) };
}

// 偏折角在臨界角兩側以對數發散，因此格點依「與臨界角距離」的對數排列。
// 回傳浮點索引（整數即格點中心），著色器須使用同一公式；兩半不可互相內插，
// 本函式的結果不會落在 half − 1 與 half 之間。
export function getTableIndex(table: DeflectionTable, viewAngle: number): number {
  const { size, criticalAngle, softening } = table;
  const half = size / 2;
  const distance = Math.abs(viewAngle - criticalAngle);

  if (viewAngle < criticalAngle) {
    const u = Math.log(1 + distance / softening) / Math.log(1 + criticalAngle / softening);
    return (half - 1) * (1 - u);
  }
  const range = Math.PI - criticalAngle;
  const u = Math.log(1 + distance / softening) / Math.log(1 + range / softening);
  return half + (half - 1) * u;
}

/** getTableIndex 的反函式：由臨界角起第 step 格與臨界角的距離；第 0 格略微移開，避免落在發散點 */
export function getTableOffset(
  { size, softening }: Pick<DeflectionTable, "size" | "softening">,
  step: number,
  range: number,
): number {
  const offset = softening * ((1 + range / softening) ** (step / (size / 2 - 1)) - 1);
  return Math.max(offset, softening / 100);
}

// size 必須是偶數；position 只看絕對值
export function buildDeflectionTable(position: number, size: number): DeflectionTable {
  const criticalAngle = getCriticalAngle(position);
  const softening = criticalAngle * SOFTENING_RATIO;
  const half = size / 2;
  const data = new Float32Array(size);

  const scale = { size, softening };

  for (let step = 0; step < half; step++) {
    const inside = criticalAngle - getTableOffset(scale, step, criticalAngle);
    const outside = criticalAngle + getTableOffset(scale, step, Math.PI - criticalAngle);
    data[half - 1 - step] = traceRay(position, inside).angle;
    data[half + step] = traceRay(position, outside).angle;
  }

  return { data, size, criticalAngle, softening };
}
