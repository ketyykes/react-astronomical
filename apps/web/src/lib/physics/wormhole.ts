// Ellis 蟲洞：ds² = −dt² + dl² + (1 + l²)dΩ²，長度以喉部半徑為單位。
// l 是到喉部的固有距離，正負代表兩側，面積半徑 r = √(1 + l²)。
//
// 從觀察者沿視線反向追蹤光線，軌跡留在通過蟲洞中心的平面上，守恆量為
//   角動量 B = r·sin(viewAngle)，以及零測地線條件 p² + B²/r² = 1（p = dl/dλ）
// 運動方程式為 dl = p、dφ = B/r²、dp = B²l/r⁴。B < 1 且朝內的光線會穿過喉部。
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

// 每步的仿射參數為 STEP × r：喉部附近步長小，遠處自動放大
const STEP = 0.05;
// 恰為臨界角的光線會無限繞行喉部，以步數上限停止；一般光線約 300 步
const MAX_STEPS = 2000;
// 加密尺度相對於臨界角的比例，遠小於一個像素
const SOFTENING_RATIO = 1e-4;

export function getCriticalAngle(position: number): number {
  return Math.asin(1 / Math.sqrt(1 + position * position));
}

export function integrateRay(
  position: number,
  viewAngle: number,
): { l: number; phi: number; radialMomentum: number; angularMomentum: number } {
  // 度規對 l 對稱，一律把觀察者放在正側
  let l = Math.abs(position);
  let p = -Math.cos(viewAngle);
  let phi = 0;
  const angularMomentum = Math.sqrt(1 + l * l) * Math.sin(viewAngle);
  const momentumSquared = angularMomentum * angularMomentum;
  const farDistance = 2 * l + 50;

  // 四階 Runge–Kutta；迴圈展開以避免每步配置陣列
  for (let i = 0; i < MAX_STEPS && Math.abs(l) < farDistance; i++) {
    let r2 = 1 + l * l;
    const h = STEP * Math.sqrt(r2);

    const l1 = p;
    const phi1 = angularMomentum / r2;
    const p1 = (momentumSquared * l) / (r2 * r2);

    let nextL = l + (h / 2) * l1;
    r2 = 1 + nextL * nextL;
    const l2 = p + (h / 2) * p1;
    const phi2 = angularMomentum / r2;
    const p2 = (momentumSquared * nextL) / (r2 * r2);

    nextL = l + (h / 2) * l2;
    r2 = 1 + nextL * nextL;
    const l3 = p + (h / 2) * p2;
    const phi3 = angularMomentum / r2;
    const p3 = (momentumSquared * nextL) / (r2 * r2);

    nextL = l + h * l3;
    r2 = 1 + nextL * nextL;
    const l4 = p + h * p3;
    const phi4 = angularMomentum / r2;
    const p4 = (momentumSquared * nextL) / (r2 * r2);

    l += (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    phi += (h / 6) * (phi1 + 2 * phi2 + 2 * phi3 + phi4);
    p += (h / 6) * (p1 + 2 * p2 + 2 * p3 + p4);
  }

  return { l, phi, radialMomentum: p, angularMomentum };
}

export function traceRay(position: number, viewAngle: number): DeflectionSample {
  const { l, phi, angularMomentum } = integrateRay(position, viewAngle);
  // 停止處之外視為平直空間，剩餘的方位角為 asin(B/r)
  const finalPhi = phi + Math.asin(Math.min(1, angularMomentum / Math.sqrt(1 + l * l)));

  if (l < 0) {
    return { side: -1, angle: finalPhi };
  }
  return { side: 1, angle: Math.PI - finalPhi };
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

// size 必須是偶數；position 只看絕對值
export function buildDeflectionTable(position: number, size: number): DeflectionTable {
  const criticalAngle = getCriticalAngle(position);
  const softening = criticalAngle * SOFTENING_RATIO;
  const half = size / 2;
  const data = new Float32Array(size);

  // getTableIndex 的反函式；最靠近臨界角的一格略微移開，避免落在發散點
  const getDistance = (step: number, range: number) => {
    const distance = softening * ((1 + range / softening) ** (step / (half - 1)) - 1);
    return Math.max(distance, softening / 100);
  };

  for (let step = 0; step < half; step++) {
    const inside = criticalAngle - getDistance(step, criticalAngle);
    const outside = criticalAngle + getDistance(step, Math.PI - criticalAngle);
    data[half - 1 - step] = traceRay(position, inside).angle;
    data[half + step] = traceRay(position, outside).angle;
  }

  return { data, size, criticalAngle, softening };
}
