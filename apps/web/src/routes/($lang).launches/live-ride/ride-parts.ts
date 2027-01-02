// 火箭、發射台與衛星的形狀，單位是公尺。火箭的軸是 z，引擎的底部是 0。尺寸取自 SpaceX 公布的規格，細節是示意

/** 表面的材質，和 ride-shaders 的 getPaint 對應 */
const PAINT = { white: 0, dark: 1, metal: 2, bell: 3, foil: 4, panel: 5, concrete: 6, inside: 7 };
type Paint = keyof typeof PAINT;

/** 每個頂點的數字：位置 3、法線 3、材質 1 */
export const PART_STRIDE = 7;

type Point = [number, number, number];

class Shape {
  values: number[] = [];

  /** 一個四邊形；法線沒有給時由形狀算出 */
  addQuad(corners: Point[], paint: Paint, normals?: Point[]) {
    const [a, b, , d] = corners;
    const [u, v] = [b, d].map((end) => end.map((value, axis) => value - a[axis]));
    const flat: Point = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    for (const index of [0, 1, 2, 0, 2, 3]) {
      this.values.push(...corners[index], ...(normals?.[index] ?? flat), PAINT[paint]);
    }
  }

  /** 繞軸旋轉的形狀；profile 由下往上是高度與半徑，sweep 是轉幾度 */
  addLathe(
    profile: [number, number][],
    paint: Paint,
    {
      at = [0, 0],
      sides = 48,
      sweep = 360,
    }: { at?: [number, number]; sides?: number; sweep?: number } = {},
  ) {
    for (let index = 1; index < profile.length; index++) {
      const [[low, wide], [high, narrow]] = [profile[index - 1], profile[index]];
      const slope = Math.atan2(wide - narrow, high - low || 1e-6);
      for (let side = 0; side < sides; side++) {
        const turns = [side, side + 1].map((value) => ((value / sides) * sweep * Math.PI) / 180);
        const place = (turn: number, radius: number, z: number): Point => [
          at[0] + Math.cos(turn) * radius,
          at[1] + Math.sin(turn) * radius,
          z,
        ];
        const normal = (turn: number) =>
          place(turn, 0, 0).map((_, axis) =>
            axis === 2 ? Math.sin(slope) : [Math.cos(turn), Math.sin(turn)][axis] * Math.cos(slope),
          ) as Point;
        const [from, to] = turns;
        this.addQuad(
          [
            place(from, wide, low),
            place(to, wide, low),
            place(to, narrow, high),
            place(from, narrow, high),
          ],
          paint,
          [normal(from), normal(to), normal(to), normal(from)],
        );
      }
    }
  }

  /** 一根由 from 到 to 的方形橫桿 */
  addBeam(from: Point, to: Point, width: number, paint: Paint) {
    const along = to.map((value, axis) => value - from[axis]);
    const isUpright = Math.abs(along[2]) > Math.abs(along[0]) + Math.abs(along[1]);
    const [u, v] = isUpright ? [0, 1] : [along[0] === 0 ? 0 : 1, 2];
    const place = (end: Point, a: number, b: number) => {
      const spot: Point = [...end];
      spot[u] += (a * width) / 2;
      spot[v] += (b * width) / 2;
      return spot;
    };
    const edges = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [index, [a, b]] of edges.entries()) {
      const [c, d] = edges[(index + 1) % 4];
      this.addQuad([place(from, a, b), place(from, c, d), place(to, c, d), place(to, a, b)], paint);
    }
  }

  /** 方塊；中心、邊長，以及繞 z 軸轉幾度 */
  addBox(center: Point, size: Point, paint: Paint, turn = 0) {
    const [cosine, sine] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
    const place = (x: number, y: number, z: number): Point => {
      const [a, b] = [center[0] + (x * size[0]) / 2, center[1] + (y * size[1]) / 2];
      return [a * cosine - b * sine, a * sine + b * cosine, center[2] + (z * size[2]) / 2];
    };
    for (const axis of [0, 1, 2]) {
      for (const side of [-1, 1]) {
        const corner = (u: number, v: number) => {
          const spot: Point = [0, 0, 0];
          spot[axis] = side;
          spot[(axis + 1) % 3] = u * side;
          spot[(axis + 2) % 3] = v;
          return place(...spot);
        };
        this.addQuad([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], paint);
      }
    }
  }
}

const WIDTH = 1.83;
const FAIRING = 2.6;
const NOSE: [number, number][] = [
  [57, 1.9],
  [58.6, FAIRING],
  [64.2, FAIRING],
  [65.8, 2.42],
  [67.3, 2.0],
  [68.6, 1.4],
  [69.5, 0.75],
  [70, 0],
];

function createBooster(): Shape {
  const shape = new Shape();
  for (let index = 0; index < 9; index++) {
    const turn = (index / 8) * 2 * Math.PI;
    const at: [number, number] =
      index === 8 ? [0, 0] : [Math.cos(turn) * 1.22, Math.sin(turn) * 1.22];
    shape.addLathe(
      [
        [0, 0.46],
        [0.4, 0.4],
        [0.9, 0.27],
        [1.4, 0.16],
      ],
      "bell",
      { at, sides: 16 },
    );
  }
  shape.addLathe(
    [
      [1.2, 0],
      [1.2, 1.9],
      [2.2, 1.9],
    ],
    "dark",
  );
  shape.addLathe(
    [
      [2.2, WIDTH],
      [41, WIDTH],
    ],
    "white",
  );
  // 兩節之間的接環，分離之後看得到裡面
  shape.addLathe(
    [
      [41, WIDTH + 0.02],
      [41.2, WIDTH + 0.02],
      [47.2, WIDTH + 0.02],
    ],
    "metal",
  );
  shape.addLathe(
    [
      [47.2, WIDTH - 0.05],
      [42.2, WIDTH - 0.06],
      [42.1, 0],
    ],
    "inside",
  );
  for (const turn of [45, 135, 225, 315]) {
    // 收起來的著陸腳與格柵翼
    shape.addBox([WIDTH + 0.12, 0, 6.6], [0.32, 1.5, 9], "white", turn);
    shape.addBox([WIDTH + 0.1, 0, 11.6], [0.3, 0.7, 1.2], "dark", turn);
    shape.addBox([WIDTH + 0.18, 0, 44.4], [0.24, 1.2, 1.5], "metal", turn);
  }
  shape.addBox([0, WIDTH + 0.05, 21], [0.36, 0.22, 36], "white");
  return shape;
}

function createSecond(): Shape {
  const shape = new Shape();
  shape.addLathe(
    [
      [42.6, 1.55],
      [43.4, 1.38],
      [44.4, 1.05],
      [45.3, 0.62],
      [45.9, 0.28],
    ],
    "bell",
  );
  shape.addLathe(
    [
      [45.8, 0.3],
      [47, 0.34],
    ],
    "metal",
    { sides: 20 },
  );
  shape.addLathe(
    [
      [47, 0],
      [47, 1.3],
      [47.5, WIDTH],
      [56.4, WIDTH],
    ],
    "white",
  );
  shape.addLathe(
    [
      [56.4, WIDTH],
      [57, 1.86],
      [57.05, 1.2],
      [58.2, 0.6],
      [58.9, 0.6],
      [58.9, 0],
    ],
    "dark",
  );
  shape.addBox([0, -WIDTH - 0.05, 52], [0.3, 0.2, 8], "white");
  return shape;
}

/** 半片整流罩，外側在 +y */
function createFairing(): Shape {
  const shape = new Shape();
  shape.addLathe(NOSE, "white", { sides: 28, sweep: 180 });
  const inner = NOSE.map(([z, radius]): [number, number] => [z, Math.max(0, radius - 0.06)]);
  shape.addLathe(inner.reverse(), "inside", { sides: 28, sweep: 180 });
  return shape;
}

/** 福衛五號：八角柱，高 2.8 公尺，直徑 1.6 公尺；太陽能板還收在側面 */
function createSatellite(): Shape {
  const shape = new Shape();
  shape.addLathe(
    [
      [58.9, 0],
      [58.9, 0.8],
      [61.3, 0.8],
      [61.3, 0],
    ],
    "foil",
    { sides: 8 },
  );
  for (let side = 0; side < 8; side += 2) {
    shape.addBox([0.78, 0, 60], [0.05, 0.56, 2.1], "panel", side * 45 + 22.5);
  }
  // 遙測相機的遮光罩
  shape.addLathe(
    [
      [61.3, 0.42],
      [61.9, 0.42],
      [61.9, 0.36],
      [61.35, 0.36],
      [61.35, 0],
    ],
    "dark",
    { sides: 24 },
  );
  return shape;
}

/** 發射台：火箭底座、往後倒的支撐架與四根避雷塔 */
function createPad(): Shape {
  const shape = new Shape();
  shape.addBox([0, 0, -2.6], [13, 13, 4], "concrete");
  shape.addBox([-9, 0, -3.6], [26, 22, 2], "concrete");
  // 支撐架在起飛前向後倒；一格一格的桁架
  const place = (x: number, y: number, step: number): Point => [x - step * 0.9, y, step * 4];
  for (let step = 0; step < 15; step++) {
    for (const y of [-2, 2]) {
      for (const x of [-4.4, -7.4])
        shape.addBeam(place(x, y, step), place(x, y, step + 1), 0.42, "metal");
      shape.addBeam(place(-4.4, y, step), place(-7.4, y, step + 1), 0.26, "metal");
      shape.addBeam(place(-4.4, y, step), place(-7.4, y, step), 0.26, "metal");
    }
    for (const x of [-4.4, -7.4])
      shape.addBeam(place(x, -2, step), place(x, 2, step), 0.26, "metal");
  }
  for (const [x, y] of [
    [48, 30],
    [-34, 44],
    [30, -48],
    [-48, -30],
  ]) {
    shape.addLathe(
      [
        [-4, 1.1],
        [58, 0.35],
        [70, 0.08],
      ],
      "metal",
      { at: [x, y], sides: 8 },
    );
  }
  shape.addLathe(
    [
      [-4.6, 0],
      [-4.6, 8],
      [9, 8],
      [12, 5],
      [13, 0],
    ],
    "white",
    { at: [-36, 88] },
  );
  shape.addBox([-96, 20, 1], [44, 22, 11], "white");
  shape.addBox([-150, 70, 0], [30, 16, 8], "white", 20);
  return shape;
}

const SHAPES = {
  booster: createBooster,
  second: createSecond,
  fairing: createFairing,
  satellite: createSatellite,
  pad: createPad,
};
export type PartId = keyof typeof SHAPES;

export function createPart(id: PartId): Float32Array<ArrayBuffer> {
  return new Float32Array(SHAPES[id]().values);
}
