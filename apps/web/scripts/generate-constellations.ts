// 重新產生 88 個星座的資料 src/lib/astronomy/constellation-data.json
// 原始檔不存進儲存庫，先把下列檔案下載到同一個資料夾：
// - d3-celestial 的 constellations.json、constellations.lines.json、constellations.bounds.json、starnames.json
//   https://github.com/ofrohn/d3-celestial/tree/master/data（BSD-3-Clause，授權見 star-data.LICENSE）
// - HYG 4.1 恆星目錄 hygdata_v41.csv
//   https://github.com/astronexus/HYG-Database（CC BY-SA 4.0，https://creativecommons.org/licenses/by-sa/4.0/）
// 在儲存庫任一位置執行：node apps/web/scripts/generate-constellations.ts <來源資料夾>，再以 vp check --fix 整理資料檔的格式
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import {
  AngleBetween,
  InverseRotation,
  MakeTime,
  RotateVector,
  Rotation_EQJ_EQD,
  type RotationMatrix,
  SphereFromVector,
  Spherical,
  Vector,
  VectorFromSphere,
} from "astronomy-engine";

type Position = [rightAscension: number, declination: number];

interface Feature<Coordinates> {
  id: string;
  properties: { name: string };
  geometry: { coordinates: Coordinates };
}

interface CatalogStar {
  hip: string;
  constellation: string;
  // 拜耳名稱的縮寫，例如 Alp、Gam-2；沒有時為空字串
  bayer: string;
  flamsteed: string;
  // IAU 核准的專有名稱；沒有時為空字串
  name: string;
  position: Position;
  magnitude: number;
  parsecs: number;
}

// 星圖的背景恆星收到此視星等；連線端點上的星不論亮度都收
const BACKGROUND_MAGNITUDE = 5.5;
const MAGNITUDE_GROUPS = 6;

// 每個星座收錄最亮的 MIN 到 MAX 顆，第 MIN 顆之後要亮於 EXTRA_MAGNITUDE；比 FAINTEST_MAGNITUDE 暗的都不收
const FAINTEST_MAGNITUDE = 5.5;
const MIN_STARS = 5;
const MAX_STARS = 8;
const EXTRA_MAGNITUDE = 4.5;
// 天權是北斗七星中最暗的一顆，亮度排不進大熊座前八名
const EXTRA_STARS = new Set(["Megrez"]);
// HYG 4.1 發行後才核准的星名與更正，以依巴谷編號對照；空字串表示來源檔的名稱沒有核准。
// 取自 IAU 清單（https://exopla.net/star-names/modern-iau-star-names/，2026-12-28 查閱），只列本檔收錄的星
const IAU_NAMES: Record<string, string> = {
  3092: "Kuda",
  4427: "Tiansi",
  4436: "Alhut",
  5364: "Gajahmina",
  6537: "Tiancang",
  9598: "Gang",
  10064: "Alaybasan",
  10280: "Triminus",
  10644: "Deltoton",
  10670: "Apdu",
  14328: "Shugi-Enmesharra",
  15900: "Tianlin",
  17358: "Sarvvis",
  17959: "Shaowei",
  18246: "Juanshe",
  18532: "Áldu",
  18724: "Bibing",
  19780: "Rhombus",
  23685: "Ping",
  24305: "Bade",
  27072: "Arshaljawza",
  27288: "Darlugal",
  28358: "Bagu",
  29271: "Hoerikwaggo",
  31685: "Pipit",
  43103: "Yuyu",
  47908: "",
  64962: "Naga",
  68002: "Leepwal",
  71053: "Kalasungsang",
  71860: "Uridim",
  71908: "Xami",
  72220: "Maenalus",
  72370: "Paradys",
  74666: "Qigong",
  76127: "Guansuo",
  76952: "Baltesha",
  77055: "Freyjuvagn",
  77233: "Zhou",
  78072: "Muning",
  80582: "Yaqana",
  81693: "Tianji",
  81833: "Khiba",
  84380: "Nüchuang",
  89642: "Heryibwia",
  90982: "Bie",
  91117: "Tianbian",
  91971: "Kautoki",
  92791: "Jiantai",
  92862: "Niandao",
  94005: "Qedty",
  94160: "Alqubba",
  94713: "Ninnisig",
  95501: "Guqi",
  96837: "Shakh",
  97365: "Zuoqi",
  97804: "Pagru",
  98337: "Telum",
  99473: "Antinous",
  104139: "Udang",
  104732: "Tianjinnan",
  104858: "Tepennekhet",
  104887: "Enduri Senggu",
  105140: "Aerostaticus",
  107380: "Baijiu",
  110130: "Lang-Exster",
  110538: "Alsamaka",
  111169: "Stellio",
  111188: "Tiangang",
  112961: "Shatabhisha",
  113246: "Alqata",
  113726: "Alfarasalkamil",
  114341: "Safina",
  114971: "Yunyu",
  115830: "Alribq",
  116584: "Udkadua",
  116771: "Puwuh Atarung",
  118268: "Pili",
};
// 距離更近的視為同一個多星系統，只留最亮的一顆（度）
const COMPANION_SEPARATION = 0.02;

const LIGHT_YEARS_PER_PARSEC = 3.26156;
// 依巴谷衛星的視差誤差約 0.3 毫角秒，超過 300 秒差距（約 980 光年）時距離誤差超過一成，不提供
const MAX_RELIABLE_PARSECS = 300;

// 邊界加密後與實際曲線的最大偏差（度）
const BOUNDARY_TOLERANCE = 0.1;

const DEGREE = Math.PI / 180;

const GREEK: Record<string, string> = {
  Alp: "α",
  Bet: "β",
  Gam: "γ",
  Del: "δ",
  Eps: "ε",
  Zet: "ζ",
  Eta: "η",
  The: "θ",
  Iot: "ι",
  Kap: "κ",
  Lam: "λ",
  Mu: "μ",
  Nu: "ν",
  Xi: "ξ",
  Omi: "ο",
  Pi: "π",
  Rho: "ρ",
  Sig: "σ",
  Tau: "τ",
  Ups: "υ",
  Phi: "φ",
  Chi: "χ",
  Psi: "ψ",
  Ome: "ω",
};
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

// 近代新增的星座：創立者與年份，取自 https://en.wikipedia.org/wiki/IAU_designated_constellations；
// 盾牌座該表列 1690 年（星圖出版），這裡採命名的 1684 年，見 https://en.wikipedia.org/wiki/Scutum_(constellation)
const MODERN_ORIGINS = [
  { creator: "vopel", year: 1536, ids: ["com"] },
  { creator: "plancius", year: 1589, ids: ["cru"] },
  { creator: "plancius", year: 1592, ids: ["col"] },
  { creator: "plancius", year: 1613, ids: ["cam", "mon"] },
  {
    // 依凱澤與德豪特曼的觀測，由普朗修斯畫上天球儀
    creator: "keyser-de-houtman",
    year: 1598,
    ids: ["aps", "cha", "dor", "gru", "hyi", "ind", "mus", "pav", "phe", "tra", "tuc", "vol"],
  },
  { creator: "hevelius", year: 1684, ids: ["sct"] },
  { creator: "hevelius", year: 1690, ids: ["cvn", "lac", "lmi", "lyn", "sex", "vul"] },
  {
    creator: "lacaille",
    year: 1756,
    ids: [
      "ant",
      "cae",
      "cir",
      "for",
      "hor",
      "men",
      "mic",
      "nor",
      "oct",
      "pic",
      "pyx",
      "ret",
      "scl",
      "tel",
    ],
  },
];
// 來源檔的拉丁名與 IAU 不同，或因分成兩筆而多了後綴
const LATIN_NAMES: Record<string, string> = { cra: "Corona Australis", ser: "Serpens" };
// 由托勒密的南船座拆成
const ARGO_IDS = ["car", "pup", "vel"];

const source = process.argv[2];
if (!source) {
  throw new Error("請指定原始檔所在的資料夾");
}

function readSource(name: string) {
  return readFileSync(join(resolve(source), name), "utf8");
}

function readFeatures<Coordinates>(name: string): Feature<Coordinates>[] {
  return JSON.parse(readSource(name)).features;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

// --- 球面幾何 ---

// B1875.0（儒略日 2405889.2586），IAU 邊界採用的分點
const B1875 = MakeTime(new Date((2_405_889.2586 - 2_440_587.5) * 86_400_000));
const TO_B1875 = Rotation_EQJ_EQD(B1875);
const FROM_B1875 = InverseRotation(TO_B1875);

function toVector([rightAscension, declination]: Position): Vector {
  // 時間不影響換算結果
  return VectorFromSphere(new Spherical(declination, rightAscension, 1), B1875);
}

function toPosition(vector: Vector): Position {
  const { lon, lat } = SphereFromVector(vector);
  return [lon, lat];
}

function rotate(rotation: RotationMatrix, position: Position): Position {
  return toPosition(RotateVector(rotation, toVector(position)));
}

function getSeparation(first: Position, second: Position) {
  return AngleBetween(toVector(first), toVector(second));
}

// 包住所有點的最小圓：反覆往最遠的點靠近，步幅逐次縮小
function getEnclosingCenter(positions: Position[]): Position {
  const vectors = positions.map(toVector);
  let center = vectors[0];
  let farthest = center;
  const getCloseness = ({ x, y, z }: Vector) => x * center.x + y * center.y + z * center.z;

  for (let step = 1; step <= 20_000; step += 1) {
    farthest = vectors.reduce((far, vector) =>
      getCloseness(vector) < getCloseness(far) ? vector : far,
    );
    const move = (from: number, to: number) => from + (to - from) / (step + 1);
    const x = move(center.x, farthest.x);
    const y = move(center.y, farthest.y);
    const z = move(center.z, farthest.z);
    const length = Math.hypot(x, y, z);
    center = new Vector(x / length, y / length, z / length, B1875);
  }
  return toPosition(center);
}

function formatPositions(positions: Position[]) {
  return positions.flat().map(round).join(" ");
}

// --- 邊界 ---

// IAU 的邊界沿著 B1875 的赤經線與赤緯線，來源檔已換算為 J2000 且只有轉角的座標。
// 換回 B1875 後，面積可以精確積分，也能補上赤緯線（在 J2000 是曲線）中間的點
function toB1875(position: Position): Position {
  const [rightAscension, declination] = rotate(TO_B1875, position);
  // 仙王座與小熊座之間沿著赤緯 88 度的那一段，來源檔誤用直線內插，把點移回赤緯線上
  return [rightAscension, declination > 87.5 ? 88 : declination];
}

function getTurn(from: Position, to: Position) {
  return ((to[0] - from[0] + 540) % 360) - 180;
}

// 沿著邊界積分 sin(赤緯) d(赤經)；繞天極一圈的，內側是極冠
function getArea(corners: Position[]) {
  let sum = 0;
  let turns = 0;
  for (const [index, to] of corners.slice(1).entries()) {
    const from = corners[index];
    const turn = getTurn(from, to);
    turns += turn;
    sum += turn * DEGREE * Math.sin(((from[1] + to[1]) / 2) * DEGREE);
  }
  const area = Math.abs(turns) > 180 ? 2 * Math.PI - Math.abs(sum) : Math.abs(sum);
  return area / DEGREE ** 2;
}

function densify(corners: Position[]): Position[] {
  return corners.slice(1).flatMap((to, index) => {
    const from = corners[index];
    const turn = getTurn(from, to);
    // 赤緯線與兩端直線的偏差約為 Δ赤經² × sin(2 × 赤緯) / 16，切成 n 段時縮小為 1 / n²
    const deviation =
      ((turn * DEGREE) ** 2 * Math.abs(Math.sin(2 * from[1] * DEGREE))) / 16 / DEGREE;
    const count = Math.max(1, Math.ceil(Math.sqrt(deviation / BOUNDARY_TOLERANCE)));
    return Array.from({ length: count }, (_, step): Position => {
      const ratio = step / count;
      return [from[0] + turn * ratio, from[1] + (to[1] - from[1]) * ratio];
    });
  });
}

// --- 恆星 ---

function readStars(): CatalogStar[] {
  const [header, ...rows] = readSource("hygdata_v41.csv")
    .trim()
    .split("\n")
    .map((row) => row.split(",").map((value) => value.replaceAll('"', "").trim()));
  const read = (row: string[], column: string) => row[header.indexOf(column)];

  return rows
    .filter((row) => read(row, "proper") !== "Sol" && Number(read(row, "mag")) < 7)
    .map((row) => ({
      hip: read(row, "hip"),
      constellation: read(row, "con").toLowerCase(),
      bayer: read(row, "bayer"),
      flamsteed: read(row, "flam"),
      name: IAU_NAMES[read(row, "hip")] ?? read(row, "proper"),
      // 來源檔的赤經以小時為單位
      position: [Number(read(row, "ra")) * 15, Number(read(row, "dec"))] satisfies Position,
      magnitude: Number(read(row, "mag")),
      parsecs: Number(read(row, "dist")),
    }))
    .sort((a, b) => a.magnitude - b.magnitude);
}

// 依序採用希臘字母、佛氏編號與南天恆星的拉丁字母（例如船底座 p）；都沒有的星不列入清單
function getDesignation({ bayer, flamsteed, hip }: CatalogStar): string | undefined {
  if (bayer) {
    const [letter, index] = bayer.split("-");
    return `${GREEK[letter]}${index ? SUPERSCRIPTS[Number(index)] : ""}`;
  }
  const letter = starNames[hip]?.bayer ?? "";
  return flamsteed || (/^[a-zA-Z]$/.test(letter) ? letter : undefined);
}

function getStarId({ name, bayer, flamsteed, constellation }: CatalogStar, designation: string) {
  if (name) {
    // 去掉變音符號，例如 Nüchuang 成為 nuchuang
    return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll(" ", "-");
  }
  const code = bayer.replace("-", "") || flamsteed || designation;
  return `${constellation}-${code.toLowerCase()}`;
}

function pickBrightStars(constellation: string): CatalogStar[] {
  const picked: CatalogStar[] = [];
  for (const star of stars) {
    const isCompanion = () =>
      picked.some((other) => getSeparation(star.position, other.position) < COMPANION_SEPARATION);
    const isBrightEnough =
      picked.length < MIN_STARS ||
      (picked.length < MAX_STARS && star.magnitude <= EXTRA_MAGNITUDE) ||
      EXTRA_STARS.has(star.name);
    if (
      star.constellation === constellation &&
      star.magnitude <= FAINTEST_MAGNITUDE &&
      isBrightEnough &&
      getDesignation(star) &&
      !isCompanion()
    ) {
      picked.push(star);
    }
  }
  return picked;
}

function toStarRecord(star: CatalogStar) {
  const designation = getDesignation(star)!;
  const [rightAscension, declination] = star.position;
  const distance =
    star.parsecs <= MAX_RELIABLE_PARSECS ? round(star.parsecs * LIGHT_YEARS_PER_PARSEC) : null;
  // 依序為代稱、編號、IAU 名稱、視星等、光年、赤經、赤緯
  return [
    getStarId(star, designation),
    designation,
    star.name || null,
    star.magnitude,
    distance,
    round(rightAscension),
    round(declination),
  ];
}

// --- 組合 ---

const starNames: Record<string, { bayer: string }> = JSON.parse(readSource("starnames.json"));
const stars = readStars();
const names = readFeatures<Position>("constellations.json");
const lineFeatures = readFeatures<Position[][]>("constellations.lines.json");
const boundaryFeatures = readFeatures<Position[][]>("constellations.bounds.json");
const lineStars = new Set<CatalogStar>();

// 連線的端點都是恆星，改用恆星目錄的座標，圖上才會完全重合
function snapToStar(position: Position): Position {
  // 清單由亮到暗，找到的是多星系統中最亮的一顆
  const star = stars.find((other) => {
    const isNearby = Math.abs(other.position[1] - position[1]) < COMPANION_SEPARATION;
    return isNearby && getSeparation(other.position, position) < COMPANION_SEPARATION;
  });
  if (!star) {
    throw new Error(`連線的端點不是恆星：${position.join(", ")}`);
  }
  lineStars.add(star);
  return star.position;
}

function getOrigin(id: string) {
  if (ARGO_IDS.includes(id)) {
    return { type: "argo", creator: "lacaille", year: 1756 };
  }
  const modern = MODERN_ORIGINS.find(({ ids }) => ids.includes(id));
  return modern
    ? { type: "modern", creator: modern.creator, year: modern.year }
    : { type: "ptolemaic" };
}

// 巨蛇座在來源檔分成頭、尾兩筆，連線與邊界各自保留，面積相加，中心取兩塊合起來的中間
function buildConstellation(id: string) {
  const select = <Coordinates>(features: Feature<Coordinates>[]) =>
    features.filter((feature) => feature.id.toLowerCase() === id);
  const lines = select(lineFeatures).flatMap(({ geometry }) =>
    geometry.coordinates.map((line) => line.map(snapToStar)),
  );
  const boundaries = select(boundaryFeatures).map(({ geometry }) =>
    geometry.coordinates[0].map(toB1875),
  );
  const brightStars = pickBrightStars(id);
  const center = getEnclosingCenter(lines.flat());
  const radius = Math.max(
    ...[...lines.flat(), ...brightStars.map(({ position }) => position)].map((position) =>
      getSeparation(center, position),
    ),
  );

  return {
    id,
    latinName: LATIN_NAMES[id] ?? select(names)[0].properties.name,
    origin: getOrigin(id),
    area: round(boundaries.reduce((sum, corners) => sum + getArea(corners), 0)),
    center: center.map(round),
    radius: round(radius),
    lines: lines.map(formatPositions),
    boundaries: boundaries.map((corners) =>
      formatPositions(densify(corners).map((position) => rotate(FROM_B1875, position))),
    ),
    stars: brightStars.map(toStarRecord),
  };
}

// 依視星等的整數部分分組，由亮到暗；多星系統的各顆在圖上是同一點
function buildBackgroundStars() {
  const groups = Array.from({ length: MAGNITUDE_GROUPS }, () => new Set<string>());
  const seen = new Set<string>();
  for (const star of stars) {
    const position = formatPositions([star.position]);
    if ((star.magnitude <= BACKGROUND_MAGNITUDE || lineStars.has(star)) && !seen.has(position)) {
      seen.add(position);
      groups[Math.min(Math.max(0, Math.floor(star.magnitude)), MAGNITUDE_GROUPS - 1)].add(position);
    }
  }
  return groups.map((group) => [...group].join(" "));
}

// 依拉丁文名稱排列；巨蛇座有兩筆，只留一個
const ids = new Set(
  [...names]
    .sort((a, b) => a.properties.name.localeCompare(b.properties.name, "en"))
    .map(({ id }) => id.toLowerCase()),
);
const constellations = [...ids].map(buildConstellation);
const backgroundStars = buildBackgroundStars();
writeFileSync(
  new URL("../src/lib/astronomy/constellation-data.json", import.meta.url),
  `${JSON.stringify({ backgroundStars, constellations }, null, 2)}\n`,
);
console.log(`已寫入 ${constellations.length} 個星座`);
