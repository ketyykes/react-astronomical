/** DeviceOrientationEvent 用得到的欄位；iOS 沒有 absolute，另外提供羅盤的方位與誤差 */
export interface HeadingEvent extends Pick<
  DeviceOrientationEvent,
  "alpha" | "beta" | "gamma" | "timeStamp"
> {
  absolute?: boolean;
  webkitCompassHeading?: number | null;
  webkitCompassAccuracy?: number | null;
}

// 低通濾波跟上新值約三分之二所需的時間（毫秒）
const SMOOTHING_TIME = 100;
// iOS 羅盤的更新較慢也較不穩定，轉身時以陀螺儀為準，再慢慢校正
const CORRECTION_TIME = 1500;
// 螢幕朝上的程度（1 為平放、0 為直立），高於此值才採用 iOS 的羅盤
const MIN_FACE_UP = 0.5;

function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

/** 從 from 轉到 to 的最短角度，順時針為正，介於 -180 與 180 之間 */
export function getAngleDelta(from: number, to: number): number {
  return normalizeAngle(to - from + 180) - 180;
}

/** 依最短方向做低通濾波，跨越正北時不會倒轉一圈；elapsed 為距離上一筆的毫秒數，結果不受感測器的頻率影響 */
export function smoothHeading(
  previous: number | null,
  next: number,
  elapsed: number,
  time = SMOOTHING_TIME,
): number {
  if (previous === null) {
    return next;
  }
  const ratio = 1 - Math.exp(-elapsed / time);
  return normalizeAngle(previous + getAngleDelta(previous, next) * ratio);
}

/** 取到最接近的刻度；與目前的刻度相差不多時維持原值，才不會在兩個刻度之間來回跳動 */
export function snapHeading(current: number | null, heading: number, step: number): number {
  const tolerance = Math.max(1, step * 0.6);
  if (current !== null && Math.abs(getAngleDelta(current, heading)) < tolerance) {
    return current;
  }
  return normalizeAngle(Math.round(heading / step) * step);
}

/**
 * 面向的方位（度，北起順時針）。alpha、beta、gamma 依 W3C 定義為 Z-X'-Y'' 的旋轉，
 * alpha 是逆時針，而且直立以後手機頂端不再朝向前方，不能直接用 360 − alpha。
 *
 * 平放時以螢幕上緣、直立時以螢幕背面指向的方位為準。兩者以螢幕朝上的程度 faceUp 相加：
 * 前後傾斜 beta 度時，合成向量朝前的分量是 sin(beta) + cos²(beta)，從平放、舉起對著天空到舉過頭頂都大於 0，
 * 中間不會突然反向。
 */
function getFacing(alpha: number, beta: number, gamma: number, screenAngle: number): number {
  const [sinA, sinB, sinG, sinS] = [alpha, beta, gamma, screenAngle].map(getSine);
  const [cosA, cosB, cosG, cosS] = [alpha, beta, gamma, screenAngle].map(getCosine);

  // 裝置的 x（右）、y（頂端）、z（螢幕正面）三軸在地面座標（東、北）的分量
  const right = { east: cosA * cosG - sinA * sinB * sinG, north: sinA * cosG + cosA * sinB * sinG };
  const top = { east: -sinA * cosB, north: cosA * cosB };
  const front = { east: cosA * sinG + sinA * sinB * cosG, north: sinA * sinG - cosA * sinB * cosG };
  const faceUp = cosB * cosG;

  // 螢幕逆時針轉 90 度（screenAngle 為 90）時，裝置的右側成為螢幕上緣
  const east = faceUp * (sinS * right.east + cosS * top.east) - front.east;
  const north = faceUp * (sinS * right.north + cosS * top.north) - front.north;
  return normalizeAngle((Math.atan2(east, north) * 180) / Math.PI);
}

function getSine(degrees: number): number {
  return Math.sin((degrees * Math.PI) / 180);
}

function getCosine(degrees: number): number {
  return Math.cos((degrees * Math.PI) / 180);
}

/**
 * 建立讀取方位的函式，傳入事件與螢幕旋轉的角度，沒有絕對方位時回傳 null，
 * 需要先把手機放低才能確定方位時回傳 "raised"。
 *
 * - Android：absolute 為 true 時，alpha 以北方為 0。
 * - iOS：alpha 的起點任意，webkitCompassHeading 是手機頂端相對磁北的方位（順時針、不受螢幕旋轉影響）。
 *   手機直立後頂端朝上，羅盤可能突然反向，因此只在螢幕朝上時用來校正 alpha 的起點，舉起後由陀螺儀接續。
 *   一開始就舉過頭頂時沒有可以相信的起點。
 */
export function createHeadingReader() {
  // iOS 的 alpha 與北方的差距
  let correction: number | null = null;
  let correctedAt = 0;

  return (event: HeadingEvent, screenAngle: number): number | "raised" | null => {
    const { alpha, beta, gamma, absolute, webkitCompassHeading, webkitCompassAccuracy } = event;
    if (alpha === null || beta === null || gamma === null) {
      return null;
    }
    if (absolute) {
      return getFacing(alpha, beta, gamma, screenAngle);
    }

    // 誤差為負數代表羅盤還沒有可用的方位
    const hasCompass =
      typeof webkitCompassHeading === "number" && (webkitCompassAccuracy ?? 0) >= 0;
    const faceUp = getCosine(beta) * getCosine(gamma);
    if (hasCompass && correction === null && faceUp < 0) {
      return "raised";
    }
    if (hasCompass && (faceUp > MIN_FACE_UP || correction === null)) {
      const elapsed = event.timeStamp - correctedAt;
      const next = -webkitCompassHeading - alpha;
      correction = smoothHeading(correction, next, elapsed, CORRECTION_TIME);
      correctedAt = event.timeStamp;
    }
    return correction === null ? null : getFacing(alpha + correction, beta, gamma, screenAngle);
  };
}
