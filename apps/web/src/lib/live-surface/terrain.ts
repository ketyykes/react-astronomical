import { createRandom } from "@/lib/random";
import { fractal, noise } from "@/lib/webgl/noise";

/** 地面的形狀 */
export interface Ground {
  // 近處的起伏有多大
  rough: number;
  // 遠處的山最高幾公尺；圓的山像月球，尖的像地球
  mountain: number;
  isRound?: boolean;
  // 有沒有大大小小的隕石坑
  hasCraters?: boolean;
  // 石頭有幾顆，散布在多遠以內（公尺）
  rocks: number;
  reach: number;
  // 中央這麼多公尺以內是平的，讓人站
  flat?: number;
  // 鏡頭的位置，旁邊不放石頭
  eye?: [x: number, y: number];
}

/** 每個頂點的數字：位置 3（公尺）、法線 3 */
export const TERRAIN_STRIDE = 6;
const SECTORS = 320;
const RINGS = 150;
const NEAREST = 0.5;
const FARTHEST = 26_000;
// 鏡頭這麼多公尺以內不放石頭
const EYE_CLEARANCE = 5;

export interface Mesh {
  vertices: Float32Array;
  indices: Uint32Array;
}

type HeightFunction = (x: number, y: number) => number;

const smoothStep = (from: number, to: number, value: number) => {
  const ratio = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return ratio * ratio * (3 - 2 * ratio);
};

/** 山脊：雜訊在中間值附近折起來 */
function getRidge(x: number, y: number, octaves: number): number {
  let sum = 0;
  let size = 0.5;
  let scale = 1;
  for (let octave = 0; octave < octaves; octave++) {
    const fold = 1 - Math.abs(2 * noise(x * scale + octave * 17.3, y * scale, 3.1) - 1);
    sum += size * fold * fold;
    size *= 0.5;
    scale *= 2.1;
  }
  return sum;
}

/** 隕石坑：每一格裡有一個，大小與位置不同，中央凹、邊緣隆起 */
function getCrater(x: number, y: number, size: number): number {
  const [column, row] = [Math.floor(x / size), Math.floor(y / size)];
  const pick = (layer: number) => noise(column * 7.3 + 0.5, row * 5.9 + 0.5, layer + size);
  const radius = size * (0.12 + 0.22 * pick(1.5));
  const space = size - 3 * radius;
  const away = Math.hypot(
    x - column * size - 1.5 * radius - space * pick(2.5),
    y - row * size - 1.5 * radius - space * pick(3.5),
  );
  const ratio = away / radius;
  if (ratio > 1.5) return 0;
  const rim = (1 - smoothStep(1, 1.5, ratio)) * 0.07;
  return radius * (ratio < 1 ? 0.3 * ratio ** 2 - 0.23 : rim);
}

/** 地面的高度（公尺）；人站的地方是 0，遠處有山 */
function getGroundHeight({ rough, mountain, isRound, hasCraters, flat }: Ground): HeightFunction {
  return (x, y) => {
    const away = Math.hypot(x, y);
    // 影響是 0 的起伏不必計算：小起伏只在近處看得到，山只在遠處
    const layers: [weight: number, getLayer: () => number][] = [
      [1 - smoothStep(900, 2500, away), () => fractal(x / 9, y / 9, 2.3, 5) * rough],
      [smoothStep(12, 220, away), () => fractal(x / 130, y / 130, 7.7, 3) * 14 * rough],
      [
        smoothStep(700, 9000, away),
        () =>
          isRound
            ? (0.5 + fractal(x / 6500, y / 6500, 3.1, 4)) ** 2 * mountain
            : getRidge(x / 5200, y / 5200, 6) ** 1.6 * mountain,
      ],
    ];
    if (hasCraters) {
      layers.push(
        [1 - smoothStep(60, 200, away), () => getCrater(x, y, 5)],
        [1 - smoothStep(900, 2500, away), () => getCrater(x + 9, y + 4, 34)],
        [smoothStep(40, 120, away), () => getCrater(x, y + 90, 420)],
      );
    }
    const height = layers.reduce(
      (sum, [weight, getLayer]) => (weight > 0 ? sum + weight * getLayer() : sum),
      0,
    );
    return flat ? height * smoothStep(flat * 0.6, flat * 2.5, away) : height;
  };
}

// 連續算這麼久（毫秒）就讓出來，捲動與換行星時才不會停頓
const MAX_TASK = 8;

/** 傳回的函式在算太久時才等下一個工作 */
function createPause() {
  let start = performance.now();
  return async () => {
    if (performance.now() - start < MAX_TASK) return;
    await new Promise((resolve) => setTimeout(resolve));
    start = performance.now();
  };
}

/** 以人為中心的一圈圈網格，愈遠愈稀疏 */
export async function createTerrain(ground: Ground): Promise<Mesh> {
  const pause = createPause();
  const getRaw = getGroundHeight(ground);
  const origin = getRaw(0, 0);
  const columns = SECTORS + 1;
  const vertices = new Float32Array((1 + RINGS * columns) * TERRAIN_STRIDE);
  let count = 0;
  const addSpot = (x: number, y: number) => {
    const height = getRaw(x, y);
    // 取樣的間隔隨距離變大，遠處的山才不會因細節而閃爍
    const step = Math.max(0.12, Math.hypot(x, y) * 0.016);
    const slopeX = (getRaw(x + step, y) - height) / step;
    const slopeY = (getRaw(x, y + step) - height) / step;
    const length = Math.hypot(slopeX, slopeY, 1);
    vertices.set(
      [x, y, height - origin, -slopeX / length, -slopeY / length, 1 / length],
      count++ * TERRAIN_STRIDE,
    );
  };
  addSpot(0, 0);
  for (let ring = 0; ring < RINGS; ring++) {
    await pause();
    const radius = NEAREST * (FARTHEST / NEAREST) ** (ring / (RINGS - 1));
    for (let sector = 0; sector < columns; sector++) {
      const angle = ((sector % SECTORS) / SECTORS) * 2 * Math.PI;
      addSpot(radius * Math.cos(angle), radius * Math.sin(angle));
    }
  }

  const indices: number[] = [];
  for (let sector = 0; sector < SECTORS; sector++) indices.push(0, 1 + sector, 2 + sector);
  for (let ring = 0; ring < RINGS - 1; ring++) {
    for (let sector = 0; sector < SECTORS; sector++) {
      const corner = 1 + ring * columns + sector;
      indices.push(corner, corner + columns, corner + 1);
      indices.push(corner + 1, corner + columns, corner + columns + 1);
    }
  }
  return { vertices, indices: new Uint32Array(indices) };
}

/** 把正二十面體的每一面分成四塊，再推到球面上 */
function createSphere() {
  const t = (1 + Math.sqrt(5)) / 2;
  const spots = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ].map((spot) => spot.map((value) => value / Math.hypot(1, t)));
  let faces = [
    0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1,
    8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
  ];
  const middles = new Map<string, number>();
  const getMiddle = (a: number, b: number) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    const found = middles.get(key);
    if (found !== undefined) return found;
    const sum = spots[a].map((value, axis) => value + spots[b][axis]);
    const length = Math.hypot(...sum);
    spots.push(sum.map((value) => value / length));
    middles.set(key, spots.length - 1);
    return spots.length - 1;
  };
  const split: number[] = [];
  for (let face = 0; face < faces.length; face += 3) {
    const [a, b, c] = faces.slice(face, face + 3);
    const [ab, bc, ca] = [getMiddle(a, b), getMiddle(b, c), getMiddle(c, a)];
    split.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  faces = split;
  return { spots, faces };
}

/** 散落的石頭，小的多、大的少；每一面各有自己的方向，邊緣才銳利 */
export async function createRocks(ground: Ground): Promise<Mesh> {
  const pause = createPause();
  const random = createRandom(7);
  const { rocks, reach, eye } = ground;
  const getHeight = getGroundHeight(ground);
  const origin = getHeight(0, 0);
  const sphere = createSphere();
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let rock = 0; rock < rocks; rock++) {
    await pause();
    const angle = random() * 2 * Math.PI;
    const away = 2.6 + (reach - 4) * random() ** 1.5;
    // 近處只放小石頭，免得擋住視線
    const size = Math.min(away * 0.06, 0.05 + 1.5 * random() ** 9 + 0.1 * random() ** 2);
    const [x, y] = [away * Math.cos(angle), away * Math.sin(angle)];
    if (eye && Math.hypot(x - eye[0], y - eye[1]) < EYE_CLEARANCE) continue;
    const z = getHeight(x, y) - origin;
    const stretch = [0.8 + 0.5 * random(), 0.8 + 0.5 * random(), 0.55 + 0.3 * random()];
    const seed = random() * 90;
    const spots = sphere.spots.map(([a, b, c]) => {
      const radius = size * (0.78 + 1.1 * fractal(a * 1.3 + seed, b * 1.3, c * 1.3, 3));
      return [
        x + a * radius * stretch[0],
        y + b * radius * stretch[1],
        z + c * radius * stretch[2] + size * 0.22,
      ];
    });
    for (let face = 0; face < sphere.faces.length; face += 3) {
      const [a, b, c] = sphere.faces.slice(face, face + 3).map((index) => spots[index]);
      const [p, q] = [b, c].map((to) => to.map((value, axis) => value - a[axis]));
      const normal = [
        p[1] * q[2] - p[2] * q[1],
        p[2] * q[0] - p[0] * q[2],
        p[0] * q[1] - p[1] * q[0],
      ];
      const length = Math.hypot(...normal) || 1;
      for (const spot of [a, b, c]) {
        indices.push(vertices.length / TERRAIN_STRIDE);
        vertices.push(...spot, ...normal.map((value) => value / length));
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}
