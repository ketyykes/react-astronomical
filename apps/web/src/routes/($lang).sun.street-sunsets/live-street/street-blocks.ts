import { createRandom } from "@/lib/random";

/** 街道的半寬（公尺）：兩側建築物的牆面離中央多遠 */
export const HALF_WIDTH = 17;
/** 眼睛的高度（公尺）：站在天橋上 */
export const EYE_HEIGHT = 6.5;
// 建築物由多遠開始、到多遠為止；更遠只有低矮的房子，太陽落到地平線附近時仍在兩排建築物中間
export const NEAR = 32;
export const CELL = 16;
export const CELL_COUNT = 76;
// 每隔幾棟有一個路口
export const CROSSING_EVERY = 9;
/** 前排建築物的深度，以及後面一排大樓離牆面多近、多遠（公尺） */
export const DEPTH = 18;
export const TOWER_FROM = 24;
export const TOWER_TO = 44;
export const MAX_HEIGHT = 80;

/** 每個方塊的數字：中心（3）、大小（3）、顏色（3）、種類、亂數 */
export const BLOCK_FLOATS = 11;
export const KIND = { building: 0, plain: 1, sign: 2, car: 3, ground: 4, tree: 5 };

type Triple = [number, number, number];

// 台灣街道常見的磁磚與水泥牆
const WALLS: Triple[] = [
  [0.52, 0.47, 0.4],
  [0.42, 0.4, 0.38],
  [0.58, 0.54, 0.5],
  [0.44, 0.32, 0.26],
  [0.5, 0.42, 0.36],
  [0.34, 0.37, 0.4],
];
const SIGNS: Triple[] = [
  [1, 0.16, 0.1],
  [1, 0.72, 0.2],
  [0.2, 0.75, 0.4],
  [0.25, 0.5, 1],
];
const METAL: Triple = [0.3, 0.31, 0.32];

export interface Street3d {
  blocks: Float32Array<ArrayBuffer>;
  // 兩側每一格建築物的高度（公尺），先左後右；路口是 0
  heights: Float32Array<ArrayBuffer>;
  // 每一格後面那排大樓的高度，沒有大樓是 0
  towers: Float32Array<ArrayBuffer>;
  // 路燈的位置
  lamps: Triple[];
}

export const getCellStart = (index: number) => NEAR + index * CELL;

/** 街道的形狀是示意，每條街道用不同的亂數 */
export function createStreet(seed: number): Street3d {
  const random = createRandom(seed);
  const pick = <Item>(items: Item[]) => items[Math.floor(random() * items.length)];
  const blocks: number[] = [];
  const add = (center: Triple, size: Triple, color: Triple, kind: number) =>
    blocks.push(...center, ...size, ...color, kind, random());
  const heights = new Float32Array(2 * CELL_COUNT);
  const lamps: Triple[] = [];
  const towers = new Float32Array(2 * CELL_COUNT);
  add([0, 2000, -0.5], [6000, 4000, 1], [0.1, 0.1, 0.105], KIND.ground);

  for (let index = 0; index < CELL_COUNT; index++) {
    const start = getCellStart(index);
    const middle = start + CELL / 2;
    if (index % CROSSING_EVERY === CROSSING_EVERY - 1) continue;
    for (const [row, side] of [-1, 1].entries()) {
      const at = (x: number) => side * (HALF_WIDTH + x);
      // 遠處的房子矮一些，接近地平線的太陽才不會被擋住
      const limit = index > 50 ? 17 : 60;
      const floors = 3 + Math.floor(random() ** 1.6 * 13);
      const height = Math.min(limit, floors * 3.3 + 1.2);
      heights[row * CELL_COUNT + index] = height;
      const wall = pick(WALLS);
      add([at(DEPTH / 2), middle, height / 2], [DEPTH, CELL - 0.1, height], wall, KIND.building);
      // 屋頂：樓梯間、水塔與鐵皮加蓋
      const stair = 2.6 + random() * 1.5;
      add([at(5 + random() * 6), middle - 3, height + stair / 2], [4, 5, stair], wall, KIND.plain);
      if (random() < 0.7) {
        add([at(3 + random() * 5), middle + 3, height + 1.3], [1.9, 1.9, 1.7], METAL, KIND.plain);
      }
      if (random() < 0.3 && height < 30) {
        add([at(6), middle + 1, height + 1.4], [10, 11, 2.8], [0.2, 0.28, 0.26], KIND.plain);
      }
      // 伸到人行道上方的直式招牌
      const signs = Math.floor(random() * 3.4);
      for (let sign = 0; sign < signs; sign++) {
        const tall = 2.6 + random() * 4.4;
        const base = 4.5 + random() * Math.max(0, Math.min(height, 18) - tall - 5);
        const width = 0.8 + random() * 0.7;
        const y = start + 2 + random() * (CELL - 4);
        add([at(-width / 2 - 0.2), y, base + tall / 2], [width, 0.3, tall], pick(SIGNS), KIND.sign);
      }
      // 後面一排較高的大樓，屋頂露在前排上方
      if (random() < 0.3 && index < 45) {
        const tower = height + 8 + random() * 26;
        towers[row * CELL_COUNT + index] = tower;
        const size: Triple = [TOWER_TO - TOWER_FROM, CELL, tower];
        add([at((TOWER_FROM + TOWER_TO) / 2), middle, tower / 2], size, pick(WALLS), KIND.building);
      }
      // 行道樹
      for (const offset of [2, 10]) {
        if (random() < 0.25) continue;
        const size = 3.4 + random() * 2.2;
        const [x, y] = [at(-3.2), start + offset + random() * 2];
        add([x, y, 1.6], [0.25, 0.25, 3.2], [0.16, 0.12, 0.09], KIND.plain);
        add(
          [x, y, 3 + size * 0.45],
          [size * 1.15, size * 1.15, size],
          [0.075, 0.1, 0.045],
          KIND.tree,
        );
      }
      if (index % 2 === row) {
        const x = at(-4.2);
        add([x, middle, 4.5], [0.16, 0.16, 9], METAL, KIND.plain);
        add([x - side * 1.3, middle, 9], [2.7, 0.14, 0.12], METAL, KIND.plain);
        lamps.push([x - side * 2.5, middle, 8.9]);
      }
    }
  }
  // 街道盡頭之外低矮的房子
  for (let index = 0; index < 90; index++) {
    const y = getCellStart(CELL_COUNT) + 150 + random() * 1600;
    const height = 4 + random() * 7;
    const x = (random() - 0.5) * 1400;
    add([x, y, height / 2], [20 + random() * 50, 20, height], pick(WALLS), KIND.plain);
  }
  return { blocks: new Float32Array(blocks), heights, towers, lamps };
}

export interface Glow {
  place: Triple;
  color: Triple;
  // 光點的大小（公尺）
  size: number;
}

// 每個車道：離中央多遠、往哪個方向。台灣靠右行駛，往前看時右側的車離開、左側的車迎面而來
const LANES = [
  { x: 2.2, way: 1 },
  { x: 5.6, way: 1 },
  { x: 9, way: 1 },
  { x: -2.2, way: -1 },
  { x: -5.6, way: -1 },
  { x: -9, way: -1 },
];
const CARS_PER_LANE = 9;
const CAR_COLORS: Triple[] = [
  [0.55, 0.55, 0.55],
  [0.12, 0.12, 0.13],
  [0.3, 0.32, 0.35],
  // 計程車
  [0.75, 0.5, 0.05],
  [0.7, 0.7, 0.7],
  [0.25, 0.05, 0.04],
];
const TRAFFIC_LENGTH = 900;

/** 第 clock 秒的車與車燈；車流是示意 */
export function getTraffic(clock: number): { blocks: number[]; glows: Glow[] } {
  const random = createRandom(7);
  const blocks: number[] = [];
  const glows: Glow[] = [];
  for (const { x, way } of LANES) {
    const speed = 7 + random() * 4;
    for (let index = 0; index < CARS_PER_LANE; index++) {
      const start = ((index + random() * 0.7) * TRAFFIC_LENGTH) / CARS_PER_LANE;
      const along =
        (((start + way * speed * clock) % TRAFFIC_LENGTH) + TRAFFIC_LENGTH) % TRAFFIC_LENGTH;
      const y = 50 + along;
      const color = CAR_COLORS[Math.floor(random() * CAR_COLORS.length)];
      const seed = random();
      blocks.push(x, y, 0.72, 1.8, 4.4, 0.85, ...color, KIND.car, seed);
      blocks.push(x, y + 0.2 * way, 1.35, 1.55, 2.3, 0.62, ...color, KIND.car, seed);
      for (const side of [-0.65, 0.65]) {
        glows.push({
          place: [x + side, y - 2.3, 0.75],
          color: way > 0 ? [1, 0.05, 0.02] : [1, 0.9, 0.72],
          size: way > 0 ? 0.5 : 0.8,
        });
      }
    }
  }
  return { blocks, glows };
}
