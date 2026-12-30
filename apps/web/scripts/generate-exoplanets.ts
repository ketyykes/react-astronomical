// 重新產生系外行星的資料：public/data/exoplanets.json（全部，由瀏覽器載入）
// 與 src/lib/exoplanets/highlights.json（頁面上的清單，由伺服器輸出）
// 來源是 NASA Exoplanet Archive 的 Planetary Systems Composite Parameters，欄位說明：
// https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html
// 執行一次只發出一個請求：node apps/web/scripts/generate-exoplanets.ts，再以 vp check --fix 整理格式
// 在需要 proxy 才能連線的環境，前面加上 NODE_USE_ENV_PROXY=1
// 更新後，頁面與測試裡的總數與日期也要一起改，並確認語系檔的說明仍然正確
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { runnerImport } from "vite";

import type { Exoplanet, ExoplanetFile } from "../src/lib/exoplanets/exoplanets";

const SOURCE_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";
const COLUMNS = [
  "pl_name",
  "sy_dist",
  "sy_plx",
  "tran_flag",
  "pl_rade",
  "pl_radelim",
  "pl_rade_reflink",
  "pl_bmasse",
  "pl_bmasseerr2",
  "pl_bmasselim",
  "pl_bmassprov",
  "pl_orbper",
  "pl_orbsmax",
  "pl_insol",
  "st_teff",
  "st_rad",
  "st_lum",
  "disc_year",
  "discoverymethod",
  "pl_controv_flag",
];

interface ArchiveRow {
  pl_name: string;
  // 秒差距
  sy_dist: number | null;
  // 視差，毫角秒
  sy_plx: number | null;
  // 1 是曾經觀測到從恆星前面經過
  tran_flag: number;
  pl_rade: number | null;
  // 不是 0 時，數值只是上限或下限
  pl_radelim: number | null;
  // 由質量推估時，出處寫 CALCULATED_VALUE
  pl_rade_reflink: string | null;
  pl_bmasse: number | null;
  // 誤差的下限，負數
  pl_bmasseerr2: number | null;
  pl_bmasselim: number | null;
  // Mass 是測量值，Msini 是下限，M-R relationship 由大小推估
  pl_bmassprov: string | null;
  pl_orbper: number | null;
  pl_orbsmax: number | null;
  pl_insol: number | null;
  st_teff: number | null;
  st_rad: number | null;
  // 太陽 = 1，以 10 為底的對數
  st_lum: number | null;
  disc_year: number;
  discoverymethod: string;
  pl_controv_flag: number;
}

const LIGHT_YEARS_PER_PARSEC = 3.261564;
const NEAREST_COUNT = 10;
// 距離和視差換算的結果相差超過這個比例時，資料庫自相矛盾
const MAX_DISTANCE_GAP = 0.1;
const MAX_GZIP_BYTES = 90 * 1024;
const SUN_TEMPERATURE = 5772;
// g/cm³；半徑不到地球 4 倍的行星，純鐵做的也很難達到這個密度
const EARTH_DENSITY = 5.51;
const MAX_ROCKY_RADIUS = 4;
const MAX_ROCKY_DENSITY = 25;
// 質量至少要是誤差的幾倍
const MIN_MASS_SIGMA = 2;
// 星光與計算值相差幾倍時印出警告、視為矛盾
const WARNING_RATIO = 4;
const CONFLICT_RATIO = 10;
const MEASURED_MASS = ["Mass", "Msin(i)/sin(i)"];

const root = fileURLToPath(new URL("..", import.meta.url));

// Node.js 不認得 `@/` 別名，改由 Vite 依 tsconfig 解析
async function load<Module>(path: string) {
  const { module } = await runnerImport<Module>(path, { root, resolve: { tsconfigPaths: true } });
  return module;
}

const {
  CONTROVERSIAL_FLAG,
  DISCOVERY_METHODS,
  ESTIMATED_FLAG,
  getStarName,
  isSimilarToEarth,
  parseExoplanets,
} = await load<typeof import("../src/lib/exoplanets/exoplanets")>(
  "./src/lib/exoplanets/exoplanets.ts",
);
const { getStarSize } = await load<typeof import("../src/lib/exoplanets/standing-there")>(
  "./src/lib/exoplanets/standing-there.ts",
);
const { NOTABLE_IDS } = await load<typeof import("../src/lib/exoplanets/notable")>(
  "./src/lib/exoplanets/notable.ts",
);

/** 取有效數字，0 以下的值視為沒有資料；省略小數點前的 0 以縮小檔案 */
function format(value: number | null, digits = 3): string {
  if (value === null || value <= 0) return "";
  return String(Number(value.toPrecision(digits))).replace(/^0\./, ".");
}

const params = new URLSearchParams({
  query: `select ${COLUMNS.join(",")} from pscomppars`,
  format: "json",
});
const response = await fetch(`${SOURCE_URL}?${params}`);
if (!response.ok) throw new Error(`資料庫回傳 ${response.status}`);
const rows = (await response.json()) as ArchiveRow[];
const date = new Date().toISOString().slice(0, 10);

// 資料庫沒有距離、但其實很近的行星（秒差距）：視差 500.993 毫角秒，Bedin 等人 2024 年
// https://doi.org/10.1002/asna.20230158
const MISSING_DISTANCES: Record<string, number> = { "Luhman 16 b": 1.996 };

const corrected: string[] = [];
// 視差是直接測量的，和距離欄差太多時以視差為準；例如 GJ 411 b 的距離欄是 18.5 光年，視差換算是 8.3 光年。
// 只看很近的恆星：遠的視差誤差大，換算的距離本來就會差很多
const MIN_PARALLAX = 50;
for (const row of rows) {
  row.sy_dist ??= MISSING_DISTANCES[row.pl_name] ?? null;
  if (row.sy_dist === null || row.sy_plx === null || row.sy_plx < MIN_PARALLAX) continue;
  const distance = 1000 / row.sy_plx;
  if (Math.abs(row.sy_dist / distance - 1) <= MAX_DISTANCE_GAP) continue;
  corrected.push(`${row.pl_name}：距離欄 ${row.sy_dist} 秒差距，視差換算 ${distance.toFixed(3)}`);
  row.sy_dist = distance;
}

const formatDistance = ({ sy_dist }: ArchiveRow) =>
  format(sy_dist && sy_dist * LIGHT_YEARS_PER_PARSEC);
const getOrder = (row: ArchiveRow) => Number(formatDistance(row) || Infinity);
const collator = new Intl.Collator("en", { numeric: true });
// 距離取有效數字後才比較，一樣遠的依名稱排列，相近的名稱放在一起，壓縮後較小
rows.sort((a, b) => {
  const [first, second] = [getOrder(a), getOrder(b)];
  return first === second ? collator.compare(a.pl_name, b.pl_name) : first - second;
});

// 只有從恆星前面經過，才能由擋住的光量出大小；其他的由質量或模型推估
const isRadiusEstimated = ({ tran_flag, pl_rade_reflink, pl_radelim }: ArchiveRow) =>
  tran_flag === 0 || Boolean(pl_rade_reflink?.includes("CALCULATED_VALUE")) || Boolean(pl_radelim);

/** 推估的質量、上下限、誤差太大與不合理的都不列入，以免算出看似準確的體重 */
function getMass(row: ArchiveRow): number | null {
  const { pl_rade: radius, pl_bmasse: mass, pl_bmasseerr2: error } = row;
  if (radius === null || mass === null || isRadiusEstimated(row)) return null;
  if (!MEASURED_MASS.includes(row.pl_bmassprov ?? "") || row.pl_bmasselim !== 0) return null;
  if (error !== null && mass < MIN_MASS_SIGMA * Math.abs(error)) return null;
  const density = (EARTH_DENSITY * mass) / radius ** 3;
  return radius < MAX_ROCKY_RADIUS && density > MAX_ROCKY_DENSITY ? null : mass;
}

const suspicious: string[] = [];

/**
 * 接收到的星光；由恆星光度、以及由恆星溫度與大小，各能算出一個值。
 * 兩者都與資料庫相差超過 CONFLICT_RATIO 倍時，數值互相矛盾，視為沒有資料。橢圓軌道不會差這麼多
 */
function getStarlight(row: ArchiveRow): number | null {
  const { pl_insol: value, pl_orbsmax: orbit, st_lum, st_teff, st_rad } = row;
  if (!value || !orbit) return value;
  const luminosities: number[] = [];
  if (st_lum !== null) luminosities.push(10 ** st_lum);
  if (st_teff !== null && st_rad !== null) {
    luminosities.push((st_teff / SUN_TEMPERATURE) ** 4 * st_rad ** 2);
  }
  const ratios = luminosities.map((luminosity) => (value * orbit ** 2) / luminosity);
  const isOff = (ratio: number, limit: number) => ratio >= limit || ratio <= 1 / limit;
  if (!ratios.some((ratio) => isOff(ratio, WARNING_RATIO))) return value;

  const isConflicting = ratios.length > 1 && ratios.every((ratio) => isOff(ratio, CONFLICT_RATIO));
  suspicious.push(
    `${isConflicting ? "不採用" : "保留　"} ${row.pl_name}：資料庫 ${value}，是計算值的 ${ratios.map((ratio) => ratio.toPrecision(2)).join("、")} 倍`,
  );
  return isConflicting ? null : value;
}

const methods = Object.values<string>(DISCOVERY_METHODS);
function getMethodIndex({ discoverymethod }: ArchiveRow): number {
  const index = methods.indexOf(discoverymethod);
  if (index < 0) throw new Error(`沒有列出的發現方法：${discoverymethod}`);
  return index;
}

const formatStarSize = ({ st_rad, pl_orbsmax }: ArchiveRow) =>
  format(st_rad && pl_orbsmax && getStarSize(st_rad, pl_orbsmax), 2);
const join = (getValue: (row: ArchiveRow, index: number) => string | number) =>
  rows.map(getValue).join(",");

const file: ExoplanetFile = {
  names: join(({ pl_name: name }, index) => {
    const star = getStarName(name);
    const hasSameStar = index > 0 && getStarName(rows[index - 1].pl_name) === star;
    return hasSameStar ? name.slice(star.length) : name;
  }),
  distances: join(formatDistance),
  // 推估的也留三位，否則在圖上會排成一條一條的橫線
  radii: join(({ pl_rade }) => format(pl_rade)),
  masses: join((row) => format(getMass(row))),
  periods: join(({ pl_orbper }) => format(pl_orbper)),
  starlight: join((row) => format(getStarlight(row))),
  // 溫度只用來決定恆星的顏色，以千度為單位就夠了；不知道恆星大小時畫不出來，也不必留
  starTemperatures: join((row) => (formatStarSize(row) ? format(row.st_teff, 1) : "")),
  starSizes: join(formatStarSize),
  years: join(({ disc_year }) => disc_year),
  methods: join(getMethodIndex),
  flags: join(
    (row) =>
      (isRadiusEstimated(row) ? ESTIMATED_FLAG : 0) +
      (row.pl_controv_flag ? CONTROVERSIAL_FLAG : 0),
  ),
};

const planets = parseExoplanets(file);
planets.forEach(({ name }, index) => {
  if (name !== rows[index].pl_name) throw new Error(`名稱還原錯誤：${rows[index].pl_name}`);
});
if (new Set(planets.map(({ id }) => id)).size !== planets.length) {
  throw new Error("有重複的代碼");
}

const isCharted = ({ radius, starlight }: Exoplanet) => radius !== null && starlight !== null;
// 與第十顆一樣遠的一併列出，不會漏掉同一顆恆星的行星
const lastDistance = planets[NEAREST_COUNT - 1].distance!;
const nearest = planets.filter(({ distance }) => distance !== null && distance <= lastDistance);
const listed = new Set([
  ...nearest,
  ...planets.filter(isSimilarToEarth),
  ...NOTABLE_IDS.map((id) => {
    const planet = planets.find((item) => item.id === id);
    if (!planet) throw new Error(`資料庫裡沒有 ${id}`);
    return planet;
  }),
]);

const content = JSON.stringify(file);
const gzipBytes = gzipSync(content).length;
if (gzipBytes > MAX_GZIP_BYTES) throw new Error(`壓縮後 ${gzipBytes} 位元組，超過大小上限`);

mkdirSync(new URL("../public/data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/data/exoplanets.json", import.meta.url), content);
writeFileSync(
  new URL("../src/lib/exoplanets/highlights.json", import.meta.url),
  JSON.stringify({
    date,
    total: planets.length,
    charted: planets.filter(isCharted).length,
    estimated: planets.filter((planet) => isCharted(planet) && planet.isRadiusEstimated).length,
    nearest: nearest.map(({ id }) => id),
    similar: planets.filter(isSimilarToEarth).map(({ id }) => id),
    planets: [...listed],
  }),
);
console.log(corrected.join("\n"));
console.log(suspicious.join("\n"));
console.log(`${planets.length} 顆，壓縮後 ${(gzipBytes / 1024).toFixed(1)} KB`);
