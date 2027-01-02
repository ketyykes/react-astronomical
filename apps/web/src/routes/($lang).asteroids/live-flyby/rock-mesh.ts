/** 每個頂點的數字：位置 3、法線 3、明暗 1 */
export const ROCK_STRIDE = 7;
const LATITUDES = 150;
const LONGITUDES = 260;
const CRATERS = 90;
const ROWS_PER_TASK = 15;

type Vector = [number, number, number];

/** 固定的亂數，每次的形狀相同 */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

function hash(x: number, y: number, z: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43_758.5453;
  return value - Math.floor(value);
}

const smooth = (part: number) => part * part * (3 - 2 * part);
const mix = (a: number, b: number, ratio: number) => a + (b - a) * ratio;

function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = smooth(x - i);
  const v = smooth(y - j);
  const plane = (depth: number) =>
    mix(
      mix(hash(i, j, depth), hash(i + 1, j, depth), u),
      mix(hash(i, j + 1, depth), hash(i + 1, j + 1, depth), u),
      v,
    );
  return mix(plane(k), plane(k + 1), smooth(z - k));
}

function fractal(x: number, y: number, z: number, octaves: number): number {
  let sum = 0;
  let size = 0.5;
  let scale = 1;
  for (let octave = 0; octave < octaves; octave++) {
    sum += size * (noise(x * scale + octave * 9.7, y * scale, z * scale) - 0.5);
    size *= 0.5;
    scale *= 2.05;
  }
  return sum;
}

/** 隕石坑：中間凹下、邊緣隆起 */
function createCraters() {
  const random = createRandom(99_942);
  return Array.from({ length: CRATERS }, () => {
    const z = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - z * z);
    // 小的多、大的少
    const radius = 0.045 + 0.3 * random() ** 4;
    return {
      direction: [flat * Math.cos(angle), flat * Math.sin(angle), z] as Vector,
      radius,
      // 隆起的邊緣到 1.6 倍為止；夾角的餘弦比這個小就碰不到
      reach: Math.cos(1.6 * radius),
    };
  });
}

/**
 * 阿波菲斯的形狀（最長的半徑約為 1）。雷達影像顯示它是長形、像兩塊相連，
 * 但細部還不清楚，因此坑洞與起伏都是示意。計算要 0.1 秒以上，分段進行，捲動才不會停頓
 */
export async function createRock(): Promise<{ vertices: Float32Array; indices: Uint32Array }> {
  const craters = createCraters();

  const getSpot = (direction: Vector): { spot: Vector; shade: number } => {
    const [x, y, z] = direction;
    // 兩塊大小不同的橢球相連，中間較細
    const waist = Math.exp(-(((x - 0.12) / 0.3) ** 2));
    let radius = 1 / Math.sqrt((x / 1) ** 2 + (y / 0.56) ** 2 + (z / 0.5) ** 2);
    radius *= 1 - 0.13 * waist + 0.1 * Math.max(0, -x);
    radius *= 1 + 0.34 * fractal(x * 1.7, y * 1.7, z * 1.7, 3);
    let dent = 0;
    for (const { direction: middle, radius: size, reach } of craters) {
      const facing = x * middle[0] + y * middle[1] + z * middle[2];
      if (facing <= reach) continue;
      const ratio = Math.acos(Math.min(1, facing)) / size;
      dent += size * (ratio < 1 ? 0.3 * (ratio * ratio - 0.82) : 0.054 * ((1.6 - ratio) / 0.6));
    }
    const rough = fractal(x * 9, y * 9, z * 9, 4);
    radius += dent + 0.075 * rough;
    return {
      spot: [x * radius, y * radius, z * radius],
      shade: Math.min(1, Math.max(0.35, 0.85 + dent * 3.2 + rough * 0.5)),
    };
  };

  const columns = LONGITUDES + 1;
  const spots: Vector[] = [];
  const shades: number[] = [];
  for (let row = 0; row <= LATITUDES; row++) {
    if (row % ROWS_PER_TASK === 0) await new Promise((resolve) => setTimeout(resolve));
    const polar = (row / LATITUDES) * Math.PI;
    for (let column = 0; column < columns; column++) {
      const angle = ((column % LONGITUDES) / LONGITUDES) * Math.PI * 2;
      // 長軸通過兩極，極點附近的細長三角形才不會在側面
      const { spot, shade } = getSpot([
        Math.cos(polar),
        Math.sin(polar) * Math.cos(angle),
        Math.sin(polar) * Math.sin(angle),
      ]);
      spots.push(spot);
      shades.push(shade);
    }
  }

  const indices = new Uint32Array(LATITUDES * LONGITUDES * 6);
  const normals = new Float64Array(spots.length * 3);
  let count = 0;
  const addTriangle = (first: number, second: number, third: number) => {
    const [a, b, c] = [spots[first], spots[second], spots[third]];
    const [px, py, pz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [qx, qy, qz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    for (const index of [first, second, third]) {
      indices[count++] = index;
      normals[index * 3] += py * qz - pz * qy;
      normals[index * 3 + 1] += pz * qx - px * qz;
      normals[index * 3 + 2] += px * qy - py * qx;
    }
  };
  for (let row = 0; row < LATITUDES; row++) {
    for (let column = 0; column < LONGITUDES; column++) {
      const corner = row * columns + column;
      addTriangle(corner, corner + columns, corner + 1);
      addTriangle(corner + 1, corner + columns, corner + columns + 1);
    }
  }
  // 接縫兩側與極點的法線要相同
  for (let row = 0; row <= LATITUDES; row++) {
    const first = row * columns;
    const same =
      row === 0 || row === LATITUDES
        ? Array.from({ length: columns }, (_, column) => first + column)
        : [first, first + LONGITUDES];
    for (const axis of [0, 1, 2]) {
      const sum = same.reduce((total, index) => total + normals[index * 3 + axis], 0);
      for (const index of same) normals[index * 3 + axis] = sum;
    }
  }

  const vertices = new Float32Array(spots.length * ROCK_STRIDE);
  for (const [index, spot] of spots.entries()) {
    const normal = normals.subarray(index * 3, index * 3 + 3);
    const length = Math.hypot(normal[0], normal[1], normal[2]) || 1;
    const start = index * ROCK_STRIDE;
    vertices.set(spot, start);
    for (const axis of [0, 1, 2]) vertices[start + 3 + axis] = normal[axis] / length;
    vertices[start + 6] = shades[index];
  }
  return { vertices, indices };
}
