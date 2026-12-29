// 重新產生各地點的天際線 src/lib/sun-spots/horizon-data.json：站在那裡，每個方位的山有多高
// 高程是 Copernicus DEM GLO-30（30 公尺一格，含樹木與建築）：
// https://copernicus-dem-30m.s3.amazonaws.com/readme.html
// 授權可以改作，但要標示來源與免責聲明：
// https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf
// 會下載約 160 MB 的圖磚，不留在磁碟上：node apps/web/scripts/generate-sun-horizons.ts，再以 vp check --fix 整理格式
// 在需要 proxy 才能連線的環境，前面加上 NODE_USE_ENV_PROXY=1
import { writeFileSync } from "node:fs";

import { fromArrayBuffer } from "geotiff";
import { runnerImport } from "vite";

const SOURCE_URL = "https://copernicus-dem-30m.s3.amazonaws.com";
// 台灣與附近的島，以西南角的北緯與東經表示；沒有列出的是海
const TILES = [
  [21, 120],
  [21, 121],
  [22, 120],
  [22, 121],
  [23, 119],
  [23, 120],
  [23, 121],
  [24, 119],
  [24, 120],
  [24, 121],
  [24, 122],
  [25, 121],
  [25, 122],
];
// 每張圖磚是 1 度見方，像素中心由西北角的整數度開始
const TILE_SIZE = 3600;
const DEGREE = Math.PI / 180;
const EARTH_RADIUS = 6_371_000;
// 光線在大氣中往下彎，看得比直線遠，相當於地球半徑變大；0.13 是測量常用的折射係數
const EFFECTIVE_RADIUS = EARTH_RADIUS / (1 - 0.13);
const EYE_HEIGHT = 2;
// 太近的樹與平台邊緣不算；230 公里足以看到玉山頂的海平面
const NEAREST = 200;
const FARTHEST = 230_000;

// 先全部下載再計算，否則計算期間沒有回應，連線會被關閉
const tiles = new Map<string, Float32Array>();
for (const [south, west] of TILES) {
  const name = `Copernicus_DSM_COG_10_N${south}_00_E${west}_00_DEM`;
  const response = await fetch(`${SOURCE_URL}/${name}/${name}.tif`);
  if (!response.ok) throw new Error(`${name} 回傳 ${response.status}`);
  const image = await (await fromArrayBuffer(await response.arrayBuffer())).getImage();
  const tile = (await image.readRasters({ interleave: true })) as unknown as Float32Array;
  if (tile.length !== TILE_SIZE ** 2) throw new Error(`${name} 的大小不同`);
  tiles.set(`${south},${west}`, tile);
}

/** 某個位置的高程（公尺），以周圍四格內插；海面是 0 */
function getElevation(latitude: number, longitude: number): number {
  const [south, west] = [Math.floor(latitude), Math.floor(longitude)];
  const tile = tiles.get(`${south},${west}`);
  if (!tile) return 0;
  const x = (longitude - west) * TILE_SIZE;
  const y = (south + 1 - latitude) * TILE_SIZE;
  // 圖磚的東緣與南緣少一格，用最後一格代替
  const column = Math.min(Math.floor(x), TILE_SIZE - 2);
  const row = Math.min(Math.floor(y), TILE_SIZE - 2);
  const [right, down] = [Math.min(x - column, 1), Math.min(y - row, 1)];
  const read = (dx: number, dy: number) => tile[(row + dy) * TILE_SIZE + column + dx];
  const elevation =
    read(0, 0) * (1 - right) * (1 - down) +
    read(1, 0) * right * (1 - down) +
    read(0, 1) * (1 - right) * down +
    read(1, 1) * right * down;
  return Math.max(elevation, 0);
}

/** 由近到遠取樣的距離；愈遠，同樣的高低差看起來愈小 */
function getDistances(): number[] {
  const distances = [];
  let distance = NEAREST;
  while (distance <= FARTHEST) {
    distances.push(distance);
    if (distance < 5000) distance += 25;
    else if (distance < 30_000) distance += 60;
    else distance += 200;
  }
  return distances;
}
const DISTANCES = getDistances();

/** 某個方位的天際線仰角（度） */
function getHorizonAltitude(
  { latitude, longitude }: { latitude: number; longitude: number },
  eyeElevation: number,
  azimuth: number,
): number {
  const [sinLatitude, cosLatitude] = [Math.sin(latitude * DEGREE), Math.cos(latitude * DEGREE)];
  const [sinAzimuth, cosAzimuth] = [Math.sin(azimuth * DEGREE), Math.cos(azimuth * DEGREE)];
  let highest = -90;
  for (const distance of DISTANCES) {
    const angle = distance / EARTH_RADIUS;
    const sinTarget = sinLatitude * Math.cos(angle) + cosLatitude * Math.sin(angle) * cosAzimuth;
    const targetLatitude = Math.asin(sinTarget) / DEGREE;
    const targetLongitude =
      longitude +
      Math.atan2(
        sinAzimuth * Math.sin(angle) * cosLatitude,
        Math.cos(angle) - sinLatitude * sinTarget,
      ) /
        DEGREE;
    const elevation = getElevation(targetLatitude, targetLongitude);
    // 愈遠的地面，因為地球是圓的而愈低
    const drop = distance ** 2 / (2 * EFFECTIVE_RADIUS);
    highest = Math.max(highest, Math.atan((elevation - eyeElevation - drop) / distance) / DEGREE);
  }
  return highest;
}

const { module: spots } = await runnerImport<typeof import("../src/lib/sun-spots/sun-spots")>(
  new URL("../src/lib/sun-spots/sun-spots.ts", import.meta.url).pathname,
);

// 位置一起存下來，測試才能發現地點移動了卻沒有重新產生
const data: Record<
  string,
  { latitude: number; longitude: number; elevation: number; altitudes: number[] }
> = {};
for (const spot of spots.SUN_SPOTS) {
  const measured = getElevation(spot.latitude, spot.longitude);
  // 30 公尺一格會把山頂削平，有公告的海拔時以公告的為準
  const elevation = Math.round("elevation" in spot ? spot.elevation : measured);
  const altitudes = [];
  for (let index = 0; index < spots.HORIZON_COUNT; index++) {
    const azimuth = spots.HORIZON_START[spot.kind] + index * spots.HORIZON_STEP;
    // 存成 0.01 度的整數
    altitudes.push(Math.round(getHorizonAltitude(spot, elevation + EYE_HEIGHT, azimuth) * 100));
  }
  const { latitude, longitude } = spot;
  data[spot.id] = { latitude, longitude, elevation, altitudes };
  console.log(
    `${spot.id}　海拔 ${elevation}（高程資料 ${Math.round(measured)}）　天際線 ${Math.min(...altitudes) / 100} 到 ${Math.max(...altitudes) / 100} 度`,
  );
}
writeFileSync(
  new URL("../src/lib/sun-spots/horizon-data.json", import.meta.url),
  JSON.stringify(data),
);
