import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { decodeStars } from "@/lib/live-sky/stars";
import { getDirection } from "@/lib/webgl/globe-view";

import { LEVELS } from "../light-levels";

const RADIANS = Math.PI / 180;

/** 舉例的天空：7 月新月時，晚上 10 點半從台灣中部朝南看；每年同一天的星空幾乎相同 */
export const PLACE = { latitude: 24.1, longitude: 121.3 };
export const TIME = Date.UTC(2027, 6, 4, 14, 30);
export const VIEW = { azimuth: 171, altitude: 25 };
/** 焦距；畫面較短的一邊是 100 */
export const FOCAL = 80;
/** 地平線的高度，往下為正；地平線是大圓，投影後是直線 */
export const HORIZON = FOCAL * Math.tan(VIEW.altitude * RADIANS);

export const DARKEST = LEVELS.at(-1)!.faintest;
export const BRIGHTEST = LEVELS[0].faintest;

// 在天頂時每顆星被大氣減弱幾等；愈接近地平線，穿過的大氣愈厚
const EXTINCTION = 0.2;

// 恆星檔案的格式最暗只能存到 6.5 等，較暗的檔案存的星等先減去這麼多
const FAINT_OFFSET = 3;

/** 解開 6 到 7 等的恆星檔案 */
export function decodeFaintStars(buffer: ArrayBuffer): Float32Array {
  return decodeStars(buffer).map((value, index) =>
    index % 4 === 2 ? value + FAINT_OFFSET : value,
  );
}

/** 那一刻在地平線上的星，星等加上比天頂多出來的大氣減光，由亮到暗；格式和 decodeStars 相同 */
export function getSceneStars(catalogs: Float32Array[]): Float32Array {
  const zenith = getDirection({
    latitude: PLACE.latitude,
    longitude: PLACE.longitude + getSiderealAngle(TIME),
  });
  const stars: number[][] = [];
  for (const catalog of catalogs) {
    for (let offset = 0; offset < catalog.length; offset += 4) {
      const [ra, dec, magnitude, color] = catalog.subarray(offset, offset + 4);
      const height =
        Math.cos(dec) * (Math.cos(ra) * zenith[0] + Math.sin(ra) * zenith[1]) +
        Math.sin(dec) * zenith[2];
      if (height <= 0) continue;
      // Kasten 與 Young（1989）的大氣厚度，天頂是 1
      const altitude = Math.asin(height) / RADIANS;
      const airmass = 1 / (height + 0.50572 * (altitude + 6.07995) ** -1.6364);
      stars.push([ra, dec, magnitude + EXTINCTION * (airmass - 1), color]);
    }
  }
  return new Float32Array(stars.sort((a, b) => a[2] - b[2]).flat());
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** 銀河的亮度，0 到 1：市郊以下看不到，小鎮只剩淡淡一片 */
export const getMilkyWayLevel = (faintest: number) => clamp((faintest - 5) / 2) ** 4;

/** 光害的亮度，0 到 1：極限每少 1 等，天空大約亮 4 倍；眼睛與螢幕都感覺不到那麼多，因此壓縮過。深山的地平線仍有一點 */
export function getGlowLevel(faintest: number): number {
  const getShown = (value: number) => 4 ** ((DARKEST + 0.05 - value) * 0.45) - 1;
  return getShown(faintest) / getShown(BRIGHTEST);
}

/** 地平線附近的銀河與星被蓋掉多少，0 到 1；小鎮以下靠近地平線就看不到銀河 */
export const getHazeLevel = (faintest: number) => clamp(0.3 + 0.68 * (DARKEST - faintest));

/** 最接近這個極限星等的地方 */
export function getNearestLevel(faintest: number) {
  return LEVELS.reduce((nearest, level) =>
    Math.abs(level.faintest - faintest) < Math.abs(nearest.faintest - faintest) ? level : nearest,
  );
}

/** 極限星等由 4 等到 7 等，每 0.1 等看得到幾顆星；由恆星檔案算出，單元測試會比對 */
export const STAR_COUNTS = [
  178, 197, 211, 230, 261, 297, 327, 386, 427, 475, 545, 617, 688, 773, 848, 948, 1064, 1180, 1335,
  1480, 1652, 1850, 2056, 2315, 2621, 2919, 3292, 3686, 4135, 4627, 5166,
];

/** 滑桿的位置看得到幾顆星 */
export const getStarCount = (faintest: number) =>
  STAR_COUNTS[Math.round((faintest - BRIGHTEST) * 10)];
