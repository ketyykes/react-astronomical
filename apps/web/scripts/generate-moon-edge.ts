// 重新產生月球南緣的圖 src/assets/moon/edge.webp，供行星頁和七顆行星比較大小
// 需要 ImageMagick 的 convert、ffmpeg（含 libwebp）與網路，影像約 5 MB，只放在記憶體：
// node apps/web/scripts/generate-moon-edge.ts
// 來源是 NASA 月球勘測軌道飛行器（LRO）廣角相機的全月面影像，由 NASA Moon Trek 提供：
// https://trek.nasa.gov/moon/，影像屬於 NASA、GSFC 與亞利桑那州立大學
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TILES =
  "https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm";
const LEVEL = 5;
const TILE_SIZE = 256;
const TILE_DEGREES = 180 / 2 ** LEVEL;
// 南緯 45 度以南、正面的一半
const [FIRST_ROW, ROWS] = [24, 8];
const [FIRST_COLUMN, COLUMNS] = [16, 32];

// 圖的寬高與每角秒幾個像素；月球的視半徑取平均距離時的大小（角秒）
const WIDTH = 3000;
const HEIGHT = 630;
const SCALE = 3;
const MOON_RADIUS = 932.5;
// 每個像素取幾乘幾個點
const SAMPLES = 3;
const DEGREES = 180 / Math.PI;

const mapWidth = COLUMNS * TILE_SIZE;
const mapHeight = ROWS * TILE_SIZE;
const map = new Uint8Array(mapWidth * mapHeight);
/** 下載一格放進地圖 */
async function loadTile(row: number, column: number) {
  const url = `${TILES}/${LEVEL}/${FIRST_ROW + row}/${FIRST_COLUMN + column}.jpg`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 回傳 ${response.status}`);
  const tile = execFileSync("convert", ["jpg:-", "-depth", "8", "gray:-"], {
    input: Buffer.from(await response.arrayBuffer()),
  });
  for (let y = 0; y < TILE_SIZE; y++) {
    map.set(
      tile.subarray(y * TILE_SIZE, (y + 1) * TILE_SIZE),
      (row * TILE_SIZE + y) * mapWidth + column * TILE_SIZE,
    );
  }
}

// 解碼會卡住其他連線，一次只抓一格
for (let column = 0; column < COLUMNS; column++) {
  for (let row = 0; row < ROWS; row++) await loadTile(row, column);
}

/** 某一點的亮度，由四個像素內插 */
function getBrightness(longitude: number, latitude: number): number {
  const x = (longitude + 180 - FIRST_COLUMN * TILE_DEGREES) * (TILE_SIZE / TILE_DEGREES) - 0.5;
  const y = (90 - latitude - FIRST_ROW * TILE_DEGREES) * (TILE_SIZE / TILE_DEGREES) - 0.5;
  const left = Math.min(Math.max(Math.floor(x), 0), mapWidth - 2);
  const top = Math.min(Math.max(Math.floor(y), 0), mapHeight - 2);
  const [right, bottom] = [Math.min(1, Math.max(0, x - left)), Math.min(1, Math.max(0, y - top))];
  const offset = top * mapWidth + left;
  return (
    (map[offset] * (1 - right) + map[offset + 1] * right) * (1 - bottom) +
    (map[offset + mapWidth] * (1 - right) + map[offset + mapWidth + 1] * right) * bottom
  );
}

// 灰階與透明度
const pixels = Buffer.alloc(WIDTH * HEIGHT * 4);
for (let row = 0; row < HEIGHT; row++) {
  for (let column = 0; column < WIDTH; column++) {
    let total = 0;
    let count = 0;
    for (let sample = 0; sample < SAMPLES * SAMPLES; sample++) {
      const across = (column + ((sample % SAMPLES) + 0.5) / SAMPLES - WIDTH / 2) / SCALE;
      const down = (row + (Math.floor(sample / SAMPLES) + 0.5) / SAMPLES) / SCALE;
      // 南方朝上，東方因此在左邊
      const east = -across / MOON_RADIUS;
      const north = down / MOON_RADIUS - 1;
      const depth = Math.sqrt(1 - east * east - north * north);
      if (Number.isNaN(depth)) continue;
      total += getBrightness(Math.atan2(east, depth) * DEGREES, Math.asin(north) * DEGREES);
      count += 1;
    }
    const offset = (row * WIDTH + column) * 4;
    if (count > 0) pixels.fill(Math.round(total / count), offset, offset + 3);
    pixels[offset + 3] = Math.round((count / SAMPLES ** 2) * 255);
  }
}

const output = fileURLToPath(new URL("../src/assets/moon/edge.webp", import.meta.url));
const png = execFileSync(
  "convert",
  ["-size", `${WIDTH}x${HEIGHT}`, "-depth", "8", "rgba:-", "png:-"],
  {
    input: pixels,
    maxBuffer: 1 << 26,
  },
);
const options = ["-c:v", "libwebp", "-quality", "45", "-compression_level", "6"];
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "-", ...options, output], { input: png });
console.log(`edge.webp　${Math.round(statSync(output).size / 1024)} KB`);
