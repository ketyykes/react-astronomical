import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";

import { BLACK_HOLES, getFallFacts } from "./black-hole-fall";

const KM = 1000;
const AU = KM_PER_AU * KM;
export const LIGHT_SPEED = SPEED_OF_LIGHT_KM_S * KM;
/** 光走一個儒略年（365.25 天）的距離（公尺） */
export const LIGHT_YEAR = LIGHT_SPEED * 365.25 * 86_400;

const PLANET_FACTS = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/";
const SUN_FACTS = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html";
const SUN_DIAMETER = 2 * 695_700 * KM;
const EARTH_DIAMETER = 12_756 * KM;
const MOON_DIAMETER = 3475 * KM;
const JUPITER_DIAMETER = 142_984 * KM;

const BLACK_HOLE = BLACK_HOLES.find(({ id }) => id === "holmberg-15a")!;

interface ScaleObject {
  id: string;
  /** 直徑或最長的一邊（公尺） */
  meters: number;
  /** 圖形的寬度是 meters 的幾倍，預設為 1 */
  width?: number;
  /** 圖形的高度是 meters 的幾倍，預設為 1 */
  height?: number;
  /** 站在地面上；其他的以中心對齊 */
  isGrounded?: true;
  source: string;
}

/** 由小到大排列，相鄰的不超過 100 倍；星雲以上的邊界不明確，數字都是約略值 */
export const SCALE_OBJECTS = [
  // 1996 年出生的成年人，全球平均男性 171 公分、女性 159 公分
  {
    id: "human",
    meters: 1.7,
    width: 0.27,
    isGrounded: true,
    source: "https://ourworldindata.org/human-height",
  },
  // 科學家量過最長的個體是 29.9 公尺
  {
    id: "blue-whale",
    meters: 30,
    height: 0.17,
    isGrounded: true,
    source: "https://en.wikipedia.org/wiki/Blue_whale",
  },
  {
    id: "taipei-101",
    meters: 508,
    width: 0.13,
    isGrounded: true,
    source: "https://www.skyscrapercenter.com/building/taipei-101/117",
  },
  // 2020 年公布的海拔 8848.86 公尺；山的寬度是示意
  {
    id: "everest",
    meters: 8849,
    width: 1.3,
    isGrounded: true,
    source: "https://en.wikipedia.org/wiki/Mount_Everest",
  },
  {
    id: "neutron-star",
    meters: 20 * KM,
    isGrounded: true,
    source: "https://imagine.gsfc.nasa.gov/science/objects/neutron_stars1.html",
  },
  {
    id: "taiwan",
    meters: 394 * KM,
    width: 0.52,
    source: "https://en.wikipedia.org/wiki/Geography_of_Taiwan",
  },
  { id: "moon", meters: MOON_DIAMETER, source: PLANET_FACTS },
  { id: "earth", meters: EARTH_DIAMETER, source: PLANET_FACTS },
  { id: "jupiter", meters: JUPITER_DIAMETER, source: PLANET_FACTS },
  { id: "sun", meters: SUN_DIAMETER, source: SUN_FACTS },
  // 太陽的 25.4 倍
  {
    id: "arcturus",
    meters: 25.4 * SUN_DIAMETER,
    source: "https://en.wikipedia.org/wiki/Arcturus",
  },
  // 估計值從太陽的 640 倍到 764 倍
  {
    id: "betelgeuse",
    meters: 764 * SUN_DIAMETER,
    source: "https://en.wikipedia.org/wiki/Betelgeuse",
  },
  // 半長軸的兩倍
  {
    id: "neptune-orbit",
    meters: 2 * 30.069 * AU,
    source: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html",
  },
  // 事件視界的直徑，由質量換算，和黑洞頁相同
  {
    id: "black-hole",
    meters: 2 * getFallFacts(BLACK_HOLE.solarMasses).horizonRadius,
    source: "https://arxiv.org/abs/1907.10608",
  },
  // 半徑約 100 角秒；ESO 的新聞稿寫距離 410 光年、大小 12,500 天文單位，換算起來那是半徑
  {
    id: "dark-cloud",
    meters: 25_000 * AU,
    height: 0.83,
    source: "https://arxiv.org/abs/astro-ph/0211507",
  },
  // 外緣的估計從 1 萬到 10 萬天文單位，取最大值
  {
    id: "oort-cloud",
    meters: 2 * 100_000 * AU,
    source: "https://science.nasa.gov/solar-system/oort-cloud/facts/",
  },
  {
    id: "orion-nebula",
    meters: 25 * LIGHT_YEAR,
    source: "https://en.wikipedia.org/wiki/Orion_Nebula",
  },
  {
    id: "hercules-cluster",
    meters: 145 * LIGHT_YEAR,
    source: "https://esahubble.org/images/potw1011a/",
  },
  {
    id: "tarantula-nebula",
    meters: 1000 * LIGHT_YEAR,
    source: "https://www.eso.org/public/news/eso0650/",
  },
  {
    id: "large-magellanic-cloud",
    meters: 32_200 * LIGHT_YEAR,
    height: 0.95,
    source: "https://en.wikipedia.org/wiki/Large_Magellanic_Cloud",
  },
  {
    id: "milky-way",
    meters: 100_000 * LIGHT_YEAR,
    source: "https://imagine.gsfc.nasa.gov/science/objects/milkyway1.html",
  },
  {
    id: "hercules-a",
    meters: 1.5e6 * LIGHT_YEAR,
    height: 0.31,
    source: "https://esahubble.org/images/opo1247a/",
  },
  {
    id: "local-group",
    meters: 1e7 * LIGHT_YEAR,
    source: "https://imagine.gsfc.nasa.gov/features/cosmic/local_group_info.html",
  },
  {
    id: "local-supercluster",
    meters: 1e8 * LIGHT_YEAR,
    height: 0.55,
    source: "https://imagine.gsfc.nasa.gov/features/cosmic/local_supercluster_info.html",
  },
  {
    id: "sloan-great-wall",
    meters: 1.37e9 * LIGHT_YEAR,
    height: 0.23,
    source: "https://arxiv.org/abs/astro-ph/0310571",
  },
  {
    id: "observable-universe",
    meters: 9.3e10 * LIGHT_YEAR,
    source: "https://en.wikipedia.org/wiki/Observable_universe",
  },
] as const satisfies readonly ScaleObject[];

export type ScaleObjectId = (typeof SCALE_OBJECTS)[number]["id"];

function getIndex(id: ScaleObjectId): number {
  return SCALE_OBJECTS.findIndex((object) => object.id === id);
}

export const DEFAULT_INDEX = getIndex("earth");

// 圖上的長度單位：畫面寬度固定為 1000，縮放時改變的是它代表幾公尺
export const FRAME_WIDTH = 1000;
/** 縮放的中心，愈小的東西愈靠近這裡 */
export const ORIGIN_X = 36;
// 停在某一站時，物體最多占畫面寬度的一半，而且右側一定看得到下一個物體的邊緣
const STATION_SHARE = 0.5;
const NEXT_LEFT = 0.9;
// 最後一站右邊沒有東西了，畫大一點
const LAST_STATION_SHARE = 0.64;
// 與右邊物體的間隔，是自己大小的幾倍
const GAP = 0.45;
// 太小的不畫
const MIN_SIZE = 2;

// 所有物體由左到右排在同一條線上，left 是左緣離原點幾公尺
const LAYOUT = (() => {
  let left = 0;
  return SCALE_OBJECTS.map((object: ScaleObject) => {
    const { id, meters, width = 1, height = 1, isGrounded = false } = object;
    const item = { id: id as ScaleObjectId, meters, width, height, isGrounded, left };
    left += (width + GAP) * meters;
    return item;
  });
})();

/** 停在某一站時的縮放值：畫面寬度代表幾公尺，取以 10 為底的對數 */
export function getStation(index: number): number {
  const { meters, width } = LAYOUT[index];
  const longest = meters * Math.max(width, 1);
  if (index === LAYOUT.length - 1) {
    return Math.log10(longest / LAST_STATION_SHARE);
  }
  return Math.log10(Math.max(longest / STATION_SHARE, LAYOUT[index + 1].left / NEXT_LEFT));
}

const STATIONS = LAYOUT.map((_, index) => getStation(index));
export const MIN_ZOOM = STATIONS[0];
export const MAX_ZOOM = STATIONS.at(-1)!;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** 最接近目前縮放值的一站 */
export function getNearestIndex(zoom: number): number {
  let nearest = 0;
  for (const [index, station] of STATIONS.entries()) {
    if (Math.abs(station - zoom) < Math.abs(STATIONS[nearest] - zoom)) {
      nearest = index;
    }
  }
  return nearest;
}

export interface Placement {
  id: ScaleObjectId;
  /** 在 SCALE_OBJECTS 的位置 */
  index: number;
  /** 左緣 */
  x: number;
  /** 直徑或最長的一邊 */
  size: number;
  /** 圖形的寬度與高度 */
  width: number;
  height: number;
  isGrounded: boolean;
}

/** 畫面上看得到的物體，全部使用同一個比例 */
export function getPlacements(zoom: number): Placement[] {
  const unitsPerMeter = FRAME_WIDTH / 10 ** zoom;
  return LAYOUT.map(({ id, meters, width, height, isGrounded, left }, index) => ({
    id,
    index,
    x: ORIGIN_X + left * unitsPerMeter,
    size: meters * unitsPerMeter,
    width: meters * width * unitsPerMeter,
    height: meters * height * unitsPerMeter,
    isGrounded,
  })).filter(({ x, size }) => size >= MIN_SIZE && x < FRAME_WIDTH);
}

/** 把地球縮小成日常物品；直徑由規定的圓周換算，彈珠大小不一，取常見的尺寸 */
export const EARTH_MODELS = {
  marble: { meters: 0.016, source: "https://en.wikipedia.org/wiki/Marble_(toy)" },
  // 圓周 9 到 9.25 英寸
  baseball: { meters: 0.074, source: "https://en.wikipedia.org/wiki/Baseball_(ball)" },
  // NBA 用球，圓周 29.5 英寸
  basketball: { meters: 0.2385, source: "https://en.wikipedia.org/wiki/Basketball_(ball)" },
} as const;

export type EarthModel = keyof typeof EARTH_MODELS;

/** 縮小後要換算的天體；月球與太陽是離地球的距離，其他是離太陽的距離 */
export const NEIGHBORS = [
  { id: "moon", meters: MOON_DIAMETER, distance: 384_400 * KM, from: "earth" },
  { id: "sun", meters: SUN_DIAMETER, distance: 149.6e6 * KM, from: "earth" },
  { id: "jupiter", meters: JUPITER_DIAMETER, distance: 778.5e6 * KM, from: "sun" },
  { id: "neptune", meters: 49_528 * KM, distance: 30.069 * AU, from: "sun" },
  // 半徑是太陽的 0.162 倍，https://en.wikipedia.org/wiki/Proxima_Centauri
  { id: "proxima", meters: 0.162 * SUN_DIAMETER, distance: 4.2465 * LIGHT_YEAR, from: "sun" },
] as const;

/** 地球的直徑變成 earthMeters 時，其他天體的直徑與距離（公尺） */
export function shrinkNeighbors(earthMeters: number) {
  const scale = earthMeters / EARTH_DIAMETER;
  return NEIGHBORS.map(({ id, meters, distance, from }) => ({
    id,
    from,
    size: meters * scale,
    distance: distance * scale,
  }));
}
