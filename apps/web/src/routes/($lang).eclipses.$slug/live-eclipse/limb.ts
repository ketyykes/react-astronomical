// 月球邊緣高度圖的格式，由 scripts/generate-moon-limb.ts 產生：
// 橫軸是沿著平均的月球邊緣一圈（由月面的北方往東量），縱軸是離邊緣多遠，往正面為正
export const LIMB_COLUMNS = 1440;
export const LIMB_ROWS = 88;
// 上下各涵蓋的角度（度）。月球擺動與觀測地點合計最多約 8 度，再加上 SEARCH_DEGREES
export const LIMB_DEPTH = 12;
// 亮度 0 代表的高度與每一階的公里數
export const LIMB_LOWEST = -9.5;
export const LIMB_HEIGHT_STEP = 0.08;

const MOON_RADIUS = 1737.4;
const RADIANS = Math.PI / 180;
// 邊緣前後這麼多度以內的山，都可能擋在前面成為看到的輪廓
const SEARCH_DEGREES = 4;
const SEARCH_STEP = 0.25;

/**
 * 從地球看到的月球輪廓：每個方向比平均半徑多出的比例。
 * 索引由月面的北方順時針量（面向北方天頂時往東經的方向）；longitude 與 latitude 是月面正中央（度）
 */
export function getLimbProfile(
  pixels: ArrayLike<number>,
  { longitude, latitude }: { longitude: number; latitude: number },
): Float32Array {
  const [sinLon, cosLon] = [Math.sin(longitude * RADIANS), Math.cos(longitude * RADIANS)];
  const [sinLat, cosLat] = [Math.sin(latitude * RADIANS), Math.cos(latitude * RADIANS)];
  const profile = new Float32Array(LIMB_COLUMNS).fill(-1);

  const getHeight = (east: number, north: number, front: number) => {
    const angle = Math.atan2(east, north) / (2 * Math.PI);
    const column = Math.round((angle < 0 ? angle + 1 : angle) * LIMB_COLUMNS) % LIMB_COLUMNS;
    const depth = Math.asin(Math.max(-1, Math.min(1, front))) / RADIANS;
    const row = Math.floor(((depth / LIMB_DEPTH + 1) / 2) * LIMB_ROWS);
    const value = pixels[Math.max(0, Math.min(LIMB_ROWS - 1, row)) * LIMB_COLUMNS + column];
    return LIMB_LOWEST + value * LIMB_HEIGHT_STEP;
  };

  for (let index = 0; index < LIMB_COLUMNS; index++) {
    const angle = (index / LIMB_COLUMNS) * 2 * Math.PI;
    const [right, up] = [Math.sin(angle), Math.cos(angle)];
    for (let degrees = -SEARCH_DEGREES; degrees <= SEARCH_DEGREES; degrees += SEARCH_STEP) {
      const toward = Math.sin(degrees * RADIANS);
      const outward = Math.cos(degrees * RADIANS);
      // 畫面座標（右、上、朝向地球）轉到月面座標（東經 90 度、北極、正面中央）
      const [x, y] = [right * outward, up * outward];
      const height = getHeight(
        x * cosLon - y * sinLat * sinLon + toward * cosLat * sinLon,
        y * cosLat + toward * sinLat,
        -x * sinLon - y * sinLat * cosLon + toward * cosLat * cosLon,
      );
      profile[index] = Math.max(profile[index], (1 + height / MOON_RADIUS) * outward - 1);
    }
  }
  return profile;
}
