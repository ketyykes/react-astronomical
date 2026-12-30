// 星圖的投影與天空的轉動。瀏覽器與伺服器共用，因此不可匯入天文函式庫與恆星資料

/** 圓心 (0, 0) 為天頂、半徑 100 為地平線；x 向右、y 向下，北在上、東在左 */
export interface ChartPoint {
  x: number;
  y: number;
}

/** 向量。地平座標的 x 為北、y 為西、z 為天頂；赤道座標的 x 為春分點、z 為天北極 */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/** 3×3 旋轉矩陣，依列排列，把 J2000 赤道座標換成某個時刻的地平座標 */
export type SkyRotation = number[];

const CHART_RADIUS = 100;
const DEGREE = Math.PI / 180;
// 地球相對於恆星的自轉速率（弧度／毫秒）
const SPIN_RATE = (360.98564736629 * DEGREE) / 86_400_000;

/** 赤經與赤緯（度）的單位向量 */
export function toUnitVector(ra: number, dec: number): Vector3 {
  const radius = Math.cos(dec * DEGREE);
  return {
    x: radius * Math.cos(ra * DEGREE),
    y: radius * Math.sin(ra * DEGREE),
    z: Math.sin(dec * DEGREE),
  };
}

export function rotate(rotation: SkyRotation, { x, y, z }: Vector3): Vector3 {
  const [a, b, c, d, e, f, g, h, i] = rotation;
  return { x: a * x + b * y + c * z, y: d * x + e * y + f * z, z: g * x + h * y + i * z };
}

/** 經過 elapsed 毫秒後的旋轉矩陣：天空繞著天北極往西轉。相差兩天以內，歲差可以忽略 */
export function advanceRotation(
  rotation: SkyRotation,
  latitude: number,
  elapsed: number,
): SkyRotation {
  const angle = -SPIN_RATE * elapsed;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  // 天北極在正北方，仰角等於緯度
  const poleX = Math.cos(latitude * DEGREE);
  const poleZ = Math.sin(latitude * DEGREE);
  const spin = [
    [cos + poleX * poleX * (1 - cos), -poleZ * sin, poleX * poleZ * (1 - cos)],
    [poleZ * sin, cos, -poleX * sin],
    [poleX * poleZ * (1 - cos), poleX * sin, cos + poleZ * poleZ * (1 - cos)],
  ];
  return spin.flatMap(([a, b, c]) =>
    [0, 1, 2].map(
      (column) => a * rotation[column] + b * rotation[3 + column] + c * rotation[6 + column],
    ),
  );
}

// 取到小數一位以縮小 HTML；無條件捨去可確保不會因進位而超出圓周
function truncate(value: number): number {
  return Math.trunc(value * 10) / 10;
}

/** 立體投影 r = tan(天頂距 / 2)，對單位向量等同於除以 1 + z；只能用於地平線以上 */
export function projectToChart({ x, y, z }: Vector3): ChartPoint {
  const scale = CHART_RADIUS / (1 + z);
  return { x: truncate(y * scale), y: truncate(-x * scale) };
}

/** 天空中的方向（度）：仰角，以及由北起順時針的方位角 */
export interface SkyDirection {
  altitude: number;
  azimuth: number;
}

/** 某個方向在星圖上的位置；仰角不可為負 */
export function projectDirection({ altitude, azimuth }: SkyDirection): ChartPoint {
  // 方位角為順時針，向量的 y 軸朝西，因此取負值
  return projectToChart(toUnitVector(-azimuth, altitude));
}

export function getDirection({ x, y, z }: Vector3): SkyDirection {
  return {
    altitude: Math.atan2(z, Math.hypot(x, y)) / DEGREE,
    azimuth: (Math.atan2(-y, x) / DEGREE + 360) % 360,
  };
}
