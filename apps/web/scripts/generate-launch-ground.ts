// 重新產生福衛五號飛過的地面 src/assets/launches/ground-*.webp，供發射頁「跟著福衛五號上太空」使用
// 需要 ImageMagick 的 convert、ffmpeg（含 libwebp）與網路：node apps/web/scripts/generate-launch-ground.ts
// 來源是 NASA GIBS：發射當天（2017 年 8 月 24 日，美國時間）Suomi NPP 衛星的真色影像，以及發射場附近晴天時的 HLS 影像
// 每張圖都以發射場為中心，離中心多遠、在哪個方位都和實際相同（等距方位投影），上方是北方
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const placesUrl = new URL(
  "../src/routes/($lang).launches/live-ride/ride-places.ts",
  import.meta.url,
).href;
const { GROUND_MAPS, PAD }: typeof import("../src/routes/($lang).launches/live-ride/ride-places") =
  await import(placesUrl);

const DEGREE = Math.PI / 180;
const EARTH = 6371;
const GIBS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
const output = fileURLToPath(new URL("../src/assets/launches/", import.meta.url));
const workDir = mkdtempSync(join(tmpdir(), "launch-ground-"));

/** 離發射場 x 公里（東）、y 公里（北）的經緯度 */
function getPlace(x: number, y: number) {
  const angle = Math.hypot(x, y) / EARTH;
  if (angle === 0) return PAD;
  const [east, north] = [x / Math.hypot(x, y), y / Math.hypot(x, y)];
  const pad = PAD.latitude * DEGREE;
  const sine = Math.sin(pad) * Math.cos(angle) + Math.cos(pad) * Math.sin(angle) * north;
  const turn = Math.atan2(
    east * Math.sin(angle),
    Math.cos(pad) * Math.cos(angle) - Math.sin(pad) * Math.sin(angle) * north,
  );
  return { latitude: Math.asin(sine) / DEGREE, longitude: PAD.longitude + turn / DEGREE };
}

async function fetchTile(
  layer: string,
  date: string,
  box: number[],
  width: number,
  height: number,
) {
  const query = new URLSearchParams({
    SERVICE: "WMS",
    REQUEST: "GetMap",
    VERSION: "1.3.0",
    CRS: "EPSG:4326",
    STYLES: "",
    FORMAT: "image/jpeg",
    LAYERS: layer,
    TIME: date,
    BBOX: box.join(),
    WIDTH: String(width),
    HEIGHT: String(height),
  });
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${GIBS}?${query}`);
    if (response.ok && response.headers.get("content-type")?.startsWith("image")) {
      const file = join(workDir, "tile.jpg");
      writeFileSync(file, Buffer.from(await response.arrayBuffer()));
      return execFileSync("convert", [file, "-depth", "8", "rgb:-"], { maxBuffer: 1 << 30 });
    }
    if (attempt === 3) throw new Error(`GIBS 回傳 ${response.status}`);
  }
}

for (const { name, reach, size, layer, date } of GROUND_MAPS) {
  // 四周取樣，找出要下載的範圍
  const edge = Array.from({ length: 65 }, (_, index) => ((index / 64) * 2 - 1) * reach);
  const places = edge.flatMap((x) => edge.map((y) => getPlace(x, y)));
  const south = Math.max(-90, Math.min(...places.map(({ latitude }) => latitude)));
  const north = Math.min(90, Math.max(...places.map(({ latitude }) => latitude)));
  const west = Math.max(-180, Math.min(...places.map(({ longitude }) => longitude)));
  const east = Math.max(...places.map(({ longitude }) => longitude));
  const columns = 4;
  const scale = Math.min(size / (north - south), 2000 / ((east - west) / columns)) * 1.2;
  const tileWidth = Math.min(4000, Math.round(((east - west) / columns) * scale));
  const height = Math.min(4000, Math.round((north - south) * scale));
  const step = (east - west) / columns;
  const tiles: Buffer[] = [];
  for (let column = 0; column < columns; column++) {
    const left = west + column * step;
    tiles.push(await fetchTile(layer, date, [south, left, north, left + step], tileWidth, height));
  }
  const read = (column: number, row: number, channel: number) => {
    const x = Math.min(columns * tileWidth - 1, Math.max(0, column));
    const y = Math.min(height - 1, Math.max(0, row));
    return tiles[Math.floor(x / tileWidth)][(y * tileWidth + (x % tileWidth)) * 3 + channel];
  };
  const pixels = Buffer.alloc(size * size * 3);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = (((column + 0.5) / size) * 2 - 1) * reach;
      const y = (1 - ((row + 0.5) / size) * 2) * reach;
      const { latitude, longitude } = getPlace(x, y);
      const sx = ((longitude - west) / (east - west)) * columns * tileWidth - 0.5;
      const sy = ((north - latitude) / (north - south)) * height - 0.5;
      const [fx, fy] = [sx - Math.floor(sx), sy - Math.floor(sy)];
      for (let channel = 0; channel < 3; channel++) {
        const value =
          read(Math.floor(sx), Math.floor(sy), channel) * (1 - fx) * (1 - fy) +
          read(Math.floor(sx) + 1, Math.floor(sy), channel) * fx * (1 - fy) +
          read(Math.floor(sx), Math.floor(sy) + 1, channel) * (1 - fx) * fy +
          read(Math.floor(sx) + 1, Math.floor(sy) + 1, channel) * fx * fy;
        pixels[(row * size + column) * 3 + channel] = Math.round(value);
      }
    }
  }
  const raw = join(workDir, `${name}.rgb`);
  writeFileSync(raw, pixels);
  // 最大的一張只在很高的地方看，可以壓得小一點
  const quality = name === "far" ? "45" : "60";
  const file = `${output}ground-${name}.webp`;
  const frame = `${size}x${size}`;
  const input = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", frame, "-i", raw];
  const encode = ["-c:v", "libwebp", "-quality", quality, "-compression_level", "6"];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...input, ...encode, file]);
  console.log(name, `${Math.round(statSync(file).size / 1024)} KB`);
}
rmSync(workDir, { recursive: true });
