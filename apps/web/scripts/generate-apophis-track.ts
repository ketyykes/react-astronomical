// 重新產生阿波菲斯 2029 年掠過地球的位置 src/routes/($lang).asteroids/live-flyby/flyby-track.json
// 需要網路：node apps/web/scripts/generate-apophis-track.ts（在代理後面時加上 NODE_USE_ENV_PROXY=1），
// 之後在根目錄執行 pnpm exec vp check --fix 排版
// 來源：JPL Horizons（https://ssd.jpl.nasa.gov/horizons/）；地心的 ICRF 赤道座標，單位是公里與公里／秒
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// 最接近的時刻是 21:45（世界時），前後各 6 小時
const START = "2029-04-13 15:45";
const STOP = "2029-04-14 03:45";
// Horizons 的天體編號與取樣間隔（分鐘）；以位置與速度內插，誤差不到 1 公里
const TARGETS = {
  apophis: { command: "DES=2004 MN4;", minutes: 30 },
  moon: { command: "301", minutes: 240 },
};

async function fetchVectors(command: string, minutes: number): Promise<number[][]> {
  const url = new URL("https://ssd.jpl.nasa.gov/api/horizons.api");
  const settings = {
    COMMAND: command,
    EPHEM_TYPE: "VECTORS",
    CENTER: "500@399",
    START_TIME: START,
    STOP_TIME: STOP,
    STEP_SIZE: `${minutes}m`,
    REF_PLANE: "FRAME",
    VEC_TABLE: "2",
    CSV_FORMAT: "YES",
    TIME_TYPE: "UT",
  };
  url.searchParams.set("format", "text");
  for (const [name, value] of Object.entries(settings)) url.searchParams.set(name, `'${value}'`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Horizons 回傳 ${response.status}`);
  const table = /\$\$SOE\n([^$]+)\$\$EOE/.exec(await response.text())?.[1];
  if (!table) throw new Error(`Horizons 沒有 ${command} 的資料`);
  return table
    .trim()
    .split("\n")
    .map((line) => {
      const values = line.split(",").slice(2, 8).map(Number);
      return values.map((value, index) => Number(value.toFixed(index < 3 ? 0 : 4)));
    });
}

const track: Record<string, { minutes: number; states: number[][] }> = {};
for (const [name, { command, minutes }] of Object.entries(TARGETS)) {
  track[name] = { minutes, states: await fetchVectors(command, minutes) };
}
writeFileSync(
  fileURLToPath(
    new URL("../src/routes/($lang).asteroids/live-flyby/flyby-track.json", import.meta.url),
  ),
  `${JSON.stringify({ start: `${START.replace(" ", "T")}Z`, ...track })}\n`,
);
