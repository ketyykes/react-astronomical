type Vector = [number, number, number];
type Color = [number, number, number];

/** 每個頂點的數字：位置 3（公尺）、法線 3、顏色 3、反光 1 */
export const MESH_STRIDE = 10;

interface Material {
  color: Color;
  // 0 是粗糙的漆，1 是光滑的金屬
  gloss: number;
}

const WHITE: Material = { color: [0.82, 0.83, 0.84], gloss: 0.25 };
const BACK: Material = { color: [0.55, 0.56, 0.58], gloss: 0.2 };
const BLANKET: Material = { color: [0.13, 0.11, 0.09], gloss: 0.8 };
const METAL: Material = { color: [0.52, 0.53, 0.55], gloss: 0.7 };
const DARK: Material = { color: [0.1, 0.1, 0.11], gloss: 0.3 };
const BOOM: Material = { color: [0.72, 0.62, 0.36], gloss: 0.3 };
const GOLD: Material = { color: [0.95, 0.68, 0.24], gloss: 1 };

/** 碟形天線朝向的方向是 +z，天線的直徑 3.7 公尺 */
export const DISH_RADIUS = 1.83;
const DISH_DEPTH = 0.55;

const add = (a: Vector, b: Vector, scale = 1): Vector => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (vector: Vector): Vector => {
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => value / length) as Vector;
};

class Mesh {
  readonly vertices: number[] = [];
  readonly indices: number[] = [];

  private addVertex(spot: Vector, normal: Vector, { color, gloss }: Material): number {
    this.vertices.push(...spot, ...normal, ...color, gloss);
    return this.vertices.length / MESH_STRIDE - 1;
  }

  private addQuad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }

  /** 繞著 from 到 to 的軸，兩端半徑不同的圓柱；flat 時每一面各有自己的方向，像稜柱 */
  tube(from: Vector, to: Vector, radii: [number, number], material: Material, sides = 10) {
    const axis = normalize(add(to, from, -1));
    const side = normalize(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const other = cross(axis, side);
    const isFlat = sides <= 10 && Math.max(...radii) > 0.15;
    const getRound = (step: number): Vector => {
      const turn = (step / sides) * 2 * Math.PI;
      return add(side.map((value) => value * Math.cos(turn)) as Vector, other, Math.sin(turn));
    };
    for (let step = 0; step < sides; step++) {
      const [first, second] = [getRound(step), getRound(step + 1)];
      const middle = getRound(step + 0.5);
      const [a, b] = isFlat ? [middle, middle] : [first, second];
      this.addQuad(
        this.addVertex(add(from, first, radii[0]), a, material),
        this.addVertex(add(from, second, radii[0]), b, material),
        this.addVertex(add(to, second, radii[1]), b, material),
        this.addVertex(add(to, first, radii[1]), a, material),
      );
      // 兩端的蓋子
      for (const [end, radius, direction] of [
        [from, radii[0], -1],
        [to, radii[1], 1],
      ] as const) {
        const normal = axis.map((value) => value * direction) as Vector;
        this.indices.push(
          this.addVertex(end, normal, material),
          this.addVertex(add(end, first, radius), normal, material),
          this.addVertex(add(end, second, radius), normal, material),
        );
      }
    }
  }

  /** 方形截面的長條，也用來畫箱子 */
  box(from: Vector, to: Vector, width: number, material: Material) {
    this.tube(from, to, [width, width], material, 4);
  }

  /** 桁架：三根長桿與交錯的斜桿 */
  truss(from: Vector, to: Vector, width: number, bays: number, rod: number, material: Material) {
    const axis = normalize(add(to, from, -1));
    const side = normalize(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const other = cross(axis, side);
    const getCorner = (bay: number, corner: number): Vector => {
      const turn = (corner / 3) * 2 * Math.PI;
      const middle = add(from, add(to, from, -1), bay / bays);
      return add(add(middle, side, width * Math.cos(turn)), other, width * Math.sin(turn));
    };
    for (let corner = 0; corner < 3; corner++) {
      this.tube(getCorner(0, corner), getCorner(bays, corner), [rod, rod], material, 4);
      for (let bay = 0; bay < bays; bay++) {
        const next = (corner + 1) % 3;
        this.tube(
          getCorner(bay, corner),
          getCorner(bay + 1, next),
          [rod * 0.6, rod * 0.6],
          material,
          3,
        );
        this.tube(
          getCorner(bay, corner),
          getCorner(bay, next),
          [rod * 0.6, rod * 0.6],
          material,
          3,
        );
      }
    }
  }

  /** 拋物面的碟子，正反兩面顏色不同 */
  dish() {
    const rings = 14;
    const sides = 72;
    for (const [material, face, lift] of [
      [WHITE, 1, 0],
      [BACK, -1, -0.03],
    ] as const) {
      const start = this.vertices.length / MESH_STRIDE;
      for (let ring = 0; ring <= rings; ring++) {
        const radius = (ring / rings) * DISH_RADIUS;
        const slope = (2 * DISH_DEPTH * radius) / DISH_RADIUS ** 2;
        for (let step = 0; step <= sides; step++) {
          const turn = (step / sides) * 2 * Math.PI;
          const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
          const normal = normalize([-slope * cos * face, -slope * sin * face, face]);
          const height = DISH_DEPTH * (radius / DISH_RADIUS) ** 2 + 0.45 + lift;
          this.addVertex([radius * cos, radius * sin, height], normal, material);
        }
      }
      for (let ring = 0; ring < rings; ring++) {
        for (let step = 0; step < sides; step++) {
          const corner = start + ring * (sides + 1) + step;
          this.addQuad(corner, corner + 1, corner + sides + 2, corner + sides + 1);
        }
      }
    }
    // 邊緣
    const rim = DISH_DEPTH + 0.435;
    for (let step = 0; step < sides; step++) {
      const getSpot = (index: number): Vector => {
        const turn = (index / sides) * 2 * Math.PI;
        return [DISH_RADIUS * Math.cos(turn), DISH_RADIUS * Math.sin(turn), rim];
      };
      this.tube(getSpot(step), getSpot(step + 1), [0.025, 0.025], WHITE, 5);
    }
    // 背面的肋
    for (let rib = 0; rib < 12; rib++) {
      const turn = (rib / 12) * 2 * Math.PI;
      for (let part = 0; part < 4; part++) {
        const getSpot = (share: number): Vector => {
          const radius = 0.5 + (DISH_RADIUS - 0.52) * share;
          return [
            radius * Math.cos(turn),
            radius * Math.sin(turn),
            DISH_DEPTH * (radius / DISH_RADIUS) ** 2 + 0.4,
          ];
        };
        this.tube(getSpot(part / 4), getSpot((part + 1) / 4), [0.025, 0.025], BACK, 4);
      }
    }
  }
}

/** 航海家號的簡化外型；大小依 NASA 公布的尺寸，細部是示意 */
export function createVoyager(): { vertices: Float32Array; indices: Uint32Array } {
  const mesh = new Mesh();
  mesh.dish();
  // 天線前方的副反射面與三根支架
  mesh.tube([0, 0, 1.55], [0, 0, 1.68], [0.26, 0.2], DARK, 24);
  mesh.tube([0, 0, 0.46], [0, 0, 0.95], [0.16, 0.1], WHITE, 20);
  for (const turn of [0.5, 2.6, 4.7]) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    mesh.tube([1.15 * cos, 1.15 * sin, 0.67], [0.2 * cos, 0.2 * sin, 1.6], [0.025, 0.02], WHITE, 6);
  }
  // 十邊形的本體，以及中央的燃料槽
  mesh.tube([0, 0, -0.47], [0, 0, 0], [0.89, 0.89], BLANKET, 10);
  mesh.tube([0, 0, -0.75], [0, 0, -0.47], [0.28, 0.36], METAL, 24);
  for (let leg = 0; leg < 6; leg++) {
    const turn = (leg / 6) * 2 * Math.PI;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    mesh.tube([0.75 * cos, 0.75 * sin, 0], [0.55 * cos, 0.55 * sin, 0.5], [0.03, 0.03], METAL, 6);
    mesh.tube([0.7 * cos, 0.7 * sin, -0.47], [0.5 * cos, 0.5 * sin, -1], [0.025, 0.025], METAL, 6);
  }
  // 金唱片
  mesh.tube([0.68, -0.495, -0.24], [0.712, -0.518, -0.24], [0.17, 0.17], GOLD, 32);

  // 三個核電池，離儀器愈遠愈好
  mesh.truss([-0.8, 0, -0.3], [-1.9, 0, -0.55], 0.14, 3, 0.018, METAL);
  for (let index = 0; index < 3; index++) {
    const from = 1.95 + index * 0.6;
    mesh.tube(
      [-from, 0, -0.56 - index * 0.13],
      [-from - 0.52, 0, -0.67 - index * 0.13],
      [0.2, 0.2],
      DARK,
      8,
    );
    for (let fin = 0; fin < 6; fin++) {
      const turn = (fin / 6) * 2 * Math.PI;
      const [y, z] = [0.24 * Math.cos(turn), 0.24 * Math.sin(turn)];
      mesh.tube(
        [-from - 0.03, y, z - 0.57 - index * 0.13],
        [-from - 0.49, y, z - 0.66 - index * 0.13],
        [0.03, 0.03],
        METAL,
        4,
      );
    }
  }

  // 科學儀器的懸臂，末端是裝相機的平台
  mesh.truss([0.8, 0, -0.3], [2.9, 0, -0.35], 0.16, 6, 0.018, METAL);
  mesh.box([1.55, 0, -0.62], [1.55, 0, -0.2], 0.2, BLANKET);
  mesh.box([2.15, 0.1, -0.1], [2.15, 0.1, 0.2], 0.17, WHITE);
  mesh.box([3.05, 0, -0.75], [3.05, 0, 0.1], 0.26, BLANKET);
  mesh.tube([3.05, 0.35, -0.1], [3.05, -0.75, -0.1], [0.13, 0.13], WHITE, 18);
  mesh.tube([3.33, 0.25, -0.45], [3.33, -0.5, -0.45], [0.09, 0.11], DARK, 18);
  mesh.tube([2.8, 0.25, -0.5], [2.8, -0.4, -0.5], [0.16, 0.25], WHITE, 18);

  // 13 公尺長的磁力計懸臂
  mesh.tube([-0.25, 0.75, -0.3], [-0.4, 1.35, -0.38], [0.15, 0.15], METAL, 14);
  mesh.truss([-0.4, 1.35, -0.38], [-3.1, 12.9, -1.9], 0.12, 34, 0.012, BOOM);
  mesh.tube([-3.1, 12.8, -1.89], [-3.14, 13.05, -1.92], [0.09, 0.09], WHITE, 12);
  mesh.tube([-1.72, 7.05, -1.15], [-1.76, 7.25, -1.17], [0.14, 0.14], WHITE, 12);

  // 兩根 10 公尺長的電波天線，互相垂直
  mesh.tube([-0.5, -0.75, -0.4], [-7.6, -7.4, -2.2], [0.016, 0.01], METAL, 5);
  mesh.tube([-0.3, -0.8, -0.4], [6.7, -7.6, -1.6], [0.016, 0.01], METAL, 5);

  return { vertices: new Float32Array(mesh.vertices), indices: new Uint32Array(mesh.indices) };
}
