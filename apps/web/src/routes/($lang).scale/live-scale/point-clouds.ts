import type { ScaleObjectId } from "@/lib/physics/cosmic-scale";
import { createRandom } from "@/lib/random";

type Random = () => number;
type Spot = [x: number, y: number, z: number];
type Color = [red: number, green: number, blue: number];

/** 每個點 7 個數字：位置（天體的半徑是 1）、顏色與亮度 */
export const POINT_SIZE = 7;

const BLUE: Color = [0.62, 0.78, 1];
const WHITE: Color = [0.95, 0.95, 1];
const GOLD: Color = [1, 0.8, 0.52];
const ROSE: Color = [1, 0.62, 0.66];

function getDirection(random: Random): Spot {
  const z = random() * 2 - 1;
  const turn = random() * 2 * Math.PI;
  const flat = Math.sqrt(1 - z * z);
  return [flat * Math.cos(turn), z, flat * Math.sin(turn)];
}

/** 平均為 0 的常態分布，大多落在 -1 到 1 之間 */
function getSpread(random: Random): number {
  return ((random() + random() + random() + random()) / 4 - 0.5) * 3.4;
}

function mixColor(from: Color, to: Color, share: number): Color {
  return from.map((value, index) => value + (to[index] - value) * share) as Color;
}

class Cloud {
  readonly values: number[] = [];
  add([x, y, z]: Spot, color: Color, strength: number) {
    this.values.push(x, y, z, ...color, strength);
  }
}

/** 歐特雲：內側較密的圓盤，外側是稀疏的球殼 */
function createOortCloud(random: Random) {
  const cloud = new Cloud();
  for (let index = 0; index < 5200; index++) {
    const [x, y, z] = getDirection(random);
    const isInner = index < 1400;
    const radius = isInner ? 0.06 + 0.3 * random() ** 1.3 : 0.25 + 0.75 * random() ** 0.8;
    const height = isInner ? 0.25 : 1;
    cloud.add([x * radius, y * radius * height, z * radius], BLUE, 0.1 + 0.5 * random() ** 5);
  }
  cloud.add([0, 0, 0], GOLD, 1.6);
  return cloud.values;
}

/** 球狀星團：愈靠近中心愈密，少數是又亮又紅的老年恆星 */
function createCluster(random: Random) {
  const cloud = new Cloud();
  const core = 0.085;
  while (cloud.values.length < 11_000 * POINT_SIZE) {
    const share = random();
    // Plummer 模型的半徑分布
    const radius = core / Math.sqrt(share ** (-2 / 3) - 1);
    if (radius > 1) continue;
    const [x, y, z] = getDirection(random);
    const isGiant = random() < 0.045;
    const color = isGiant ? GOLD : mixColor(WHITE, random() < 0.2 ? BLUE : GOLD, random() * 0.6);
    cloud.add(
      [x * radius, y * radius, z * radius],
      color,
      isGiant ? 0.55 + 0.5 * random() : 0.06 + 0.3 * random() ** 4,
    );
  }
  return cloud.values;
}

/** 大麥哲倫星系外圍較暗的恆星，補在照片的周圍 */
function createGalaxyHalo(random: Random) {
  const cloud = new Cloud();
  for (let index = 0; index < 2600; index++) {
    const turn = random() * 2 * Math.PI;
    const radius = 0.25 + 0.75 * random() ** 0.9;
    const spot: Spot = [radius * Math.cos(turn), radius * 0.95 * Math.sin(turn), 0];
    cloud.add(spot, mixColor(BLUE, ROSE, random()), (0.03 + 0.2 * random() ** 5) * (1.2 - radius));
  }
  return cloud.values;
}

/** 本星系群：銀河系與仙女座星系的位置和比例圖相同，周圍是小星系 */
function createLocalGroup(random: Random) {
  const cloud = new Cloud();
  const homes: Spot[] = [
    [-0.22, -0.12, 0],
    [0.22, 0.14, 0],
  ];
  for (const [x, y, z] of homes) {
    cloud.add([x, y, z], GOLD, 1.5);
    for (let index = 0; index < 90; index++) {
      const turn = random() * 2 * Math.PI;
      const radius = 0.016 * random() ** 0.7;
      const [along, across] = [radius * Math.cos(turn), radius * 0.45 * Math.sin(turn)];
      cloud.add([x + along * 0.85 - across * 0.5, y + along * 0.5 + across * 0.85, z], BLUE, 0.22);
    }
    for (let index = 0; index < 34; index++) {
      const [a, b, c] = getDirection(random);
      const radius = 0.05 + 0.2 * random();
      cloud.add([x + a * radius, y + b * radius, z + c * radius], WHITE, 0.15 + 0.3 * random());
    }
  }
  for (let index = 0; index < 46; index++) {
    const [x, y, z] = getDirection(random);
    const radius = 0.35 + 0.6 * random();
    cloud.add(
      [x * radius, y * radius, z * radius],
      mixColor(WHITE, BLUE, random()),
      0.12 + 0.4 * random() ** 2,
    );
  }
  return cloud.values;
}

/** 本超星系團：中央是室女座星系團，其餘是壓扁分布的星系群 */
function createSupercluster(random: Random) {
  const cloud = new Cloud();
  for (let index = 0; index < 420; index++) {
    const [x, y, z] = getDirection(random);
    const radius = 0.14 * random() ** 1.1;
    cloud.add([x * radius, y * radius, z * radius], GOLD, 0.15 + 0.5 * random() ** 3);
  }
  for (let group = 0; group < 110; group++) {
    const turn = random() * 2 * Math.PI;
    const radius = 0.12 + 0.82 * random() ** 0.8;
    const [x, y] = [radius * Math.cos(turn), radius * 0.5 * Math.sin(turn)];
    const count = 3 + Math.floor(20 * random() ** 2);
    for (let index = 0; index < count; index++) {
      cloud.add(
        [x + 0.045 * getSpread(random), y + 0.03 * getSpread(random), 0],
        mixColor(BLUE, GOLD, random() * 0.7),
        0.08 + 0.4 * random() ** 3,
      );
    }
  }
  // 本星系群在邊緣附近
  cloud.add([-0.84, -0.08, 0], BLUE, 1.3);
  return cloud.values;
}

/** 史隆長城：星系沿著彎曲的長牆聚集成團 */
function createWall(random: Random) {
  const cloud = new Cloud();
  const getMiddle = (x: number) => -0.08 * Math.sin((x + 1) * 3.5) - 0.04 * Math.sin((x + 1) * 8.5);
  for (let index = 0; index < 2400; index++) {
    const x = random() * 2 - 1;
    const y = getMiddle(x) + 0.1 * getSpread(random);
    cloud.add([x, y, 0], mixColor(BLUE, WHITE, random()), 0.05 + 0.25 * random() ** 4);
  }
  for (let group = 0; group < 46; group++) {
    const x = random() * 1.9 - 0.95;
    const y = getMiddle(x) + 0.05 * getSpread(random);
    const count = 12 + Math.floor(75 * random() ** 2);
    for (let index = 0; index < count; index++) {
      cloud.add(
        [x + 0.03 * getSpread(random), y + 0.025 * getSpread(random), 0],
        mixColor(GOLD, WHITE, random() * 0.6),
        0.08 + 0.45 * random() ** 3,
      );
    }
  }
  return cloud.values;
}

/**
 * 可觀測宇宙：原本均勻分布的物質往密的地方聚集（Zel'dovich 近似），自然形成細絲、節點與空洞。
 * 起伏是許多方向與長短不同的波相加，只是示意。計算量大，分段進行，中間讓瀏覽器處理操作
 */
async function createCosmicWeb(random: Random) {
  const cloud = new Cloud();
  const waves = Array.from({ length: 52 }, () => {
    const length = 9 + 17 * random();
    const [x, y, z] = getDirection(random);
    // 位移；波愈短，起伏愈小
    return { x, y, z, length, push: 0.5 / length ** 1.25, phase: random() * 2 * Math.PI };
  });
  const side = 40;
  const getStart = (step: number) => ((step + random()) / side) * 2.2 - 1.1;
  for (let index = 0; index < side ** 3; index++) {
    if (index % (4 * side ** 2) === 0) await new Promise((resolve) => setTimeout(resolve));
    const x = getStart(index % side);
    const y = getStart(Math.floor(index / side) % side);
    const z = getStart(Math.floor(index / side ** 2));
    if (x * x + y * y + z * z > 1.21) continue;
    let [moveX, moveY, moveZ] = [0, 0, 0];
    // 往這一點聚集的程度
    let crowd = 0;
    for (const wave of waves) {
      const angle = wave.length * (wave.x * x + wave.y * y + wave.z * z) + wave.phase;
      const move = wave.push * Math.sin(angle);
      moveX += wave.x * move;
      moveY += wave.y * move;
      moveZ += wave.z * move;
      crowd -= wave.push * wave.length * Math.cos(angle);
    }
    const spot: Spot = [x + moveX, y + moveY, z + moveZ];
    if (Math.hypot(...spot) > 1) continue;
    const dense = Math.min(1, Math.max(0, crowd * 0.45));
    cloud.add(spot, mixColor([0.45, 0.42, 1], [1, 0.78, 0.6], dense), 0.055 + 0.5 * dense ** 2);
  }
  return cloud.values;
}

const CREATORS = {
  "oort-cloud": createOortCloud,
  "hercules-cluster": createCluster,
  "large-magellanic-cloud": createGalaxyHalo,
  "local-group": createLocalGroup,
  "local-supercluster": createSupercluster,
  "sloan-great-wall": createWall,
  "observable-universe": createCosmicWeb,
} satisfies Partial<Record<ScaleObjectId, (random: Random) => number[] | Promise<number[]>>>;

export type CloudId = keyof typeof CREATORS;

export async function createCloud(id: CloudId): Promise<Float32Array> {
  const seed = Object.keys(CREATORS).indexOf(id) * 97 + 5;
  return new Float32Array(await CREATORS[id](createRandom(seed)));
}

export const CLOUD_IDS = Object.keys(CREATORS) as CloudId[];
