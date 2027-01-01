/** 一顆星：位置以光年表示，地球在原點；從地球看出去，x 往右、y 往上（北）、z 往遠處 */
export interface DepthStar {
  position: Vector3;
  magnitude: number;
  // 色指數 B−V，越大越偏紅
  color: number;
  // 太遠而距離量不準，畫在量得準的最遠處
  isBeyond: boolean;
  name: string | null;
}

export interface DepthFigure {
  stars: DepthStar[];
  // 連線經過的星，以 stars 的順序表示
  lines: number[][];
  // 最遠的星離地球多遠（光年）
  reach: number;
}

export type Vector3 = [x: number, y: number, z: number];

/** 繞著看的角度（弧度）；0 是從地球看 */
export interface Orbit {
  yaw: number;
  pitch: number;
}

export interface ScenePoint {
  x: number;
  y: number;
}

// 圖的寬與高的一半
export const HALF_WIDTH = 150;
export const HALF_HEIGHT = 100;
export const EARTH_VIEW: Orbit = { yaw: 0, pitch: 0 };
export const SIDE_VIEW: Orbit = { yaw: 0.95, pitch: 0.42 };
// 四周留給名稱
const MARGIN = { x: 26, y: 16 };
// 離開地球後，鏡頭最多退後多遠，以最遠的星的距離為 1
const PULL_BACK = 1.6;
// 離開地球的前面這一段（弧度），由地球看到的形狀漸漸換成實際的位置；
// 幾光年外的星只要稍微移動就會跑很遠，直接畫會突然跳開
const BLEND_ANGLE = 0.5;
const ARC_POINTS = 24;
// 距離的弧線比星座左右各寬一點，至少這麼寬，才看得出是以地球為中心的圓（弧度）
const ARC_MARGIN = 0.1;
const MIN_ARC = 0.5;

const dot = (a: Vector3, b: Vector3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 1、2、5 開頭的整數間隔，大約分成四段 */
export function getRingStep(reach: number): number {
  const rough = reach / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const ratio = rough / power;
  if (ratio < 1.5) return power;
  if (ratio < 3.5) return 2 * power;
  return ratio < 7.5 ? 5 * power : 10 * power;
}

/** 放大並移到正中央，讓所有的點剛好放得下 */
function getPlacement(points: ScenePoint[]) {
  const getRange = (axis: "x" | "y") => {
    const values = points.map((point) => point[axis]);
    const low = Math.min(...values);
    const high = Math.max(...values);
    return { center: (low + high) / 2, half: (high - low) / 2 };
  };
  const x = getRange("x");
  const y = getRange("y");
  const scale = Math.min(
    (HALF_WIDTH - MARGIN.x) / Math.max(x.half, 1e-6),
    (HALF_HEIGHT - MARGIN.y) / Math.max(y.half, 1e-6),
  );
  return (point: ScenePoint): ScenePoint => ({
    x: (point.x - x.center) * scale,
    y: (point.y - y.center) * scale,
  });
}

/** 在這個角度看到的樣子，座標在圖的範圍內，y 往下 */
export function getDepthView({ stars, reach }: DepthFigure, { yaw, pitch }: Orbit) {
  // 繞著星座與地球的中間轉
  const middle = reach / 2;
  const outward: Vector3 = [
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  ];
  const right: Vector3 = [Math.cos(yaw), 0, Math.sin(yaw)];
  const up: Vector3 = [
    -Math.sin(yaw) * Math.sin(pitch),
    Math.cos(pitch),
    Math.cos(yaw) * Math.sin(pitch),
  ];
  const angle = Math.acos(Math.min(1, Math.max(-1, -outward[2])));
  const pull = 1 - Math.exp(-3 * angle);
  const distance = middle + pull * PULL_BACK * reach;
  const progress = Math.min(1, angle / BLEND_ANGLE);
  // 離開地球多少，0 是還在地球上
  const away = progress * progress * (3 - 2 * progress);

  const project = (point: Vector3): ScenePoint => {
    const offset: Vector3 = [point[0], point[1], point[2] - middle];
    const depth = distance - dot(offset, outward);
    return { x: dot(offset, right) / depth, y: -dot(offset, up) / depth };
  };

  const points = stars.map(({ position }) => project(position));
  const earth = away > 0 ? project([0, 0, 0]) : null;
  const place = getPlacement(earth ? [...points, earth] : points);
  const skyPoints = stars.map(({ position: [x, y, z] }) => ({ x: x / z, y: -y / z }));
  const placeSky = getPlacement(skyPoints);
  return {
    away,
    stars: points.map((point, index) => {
      const from = placeSky(skyPoints[index]);
      const to = place(point);
      return { x: from.x + (to.x - from.x) * away, y: from.y + (to.y - from.y) * away };
    }),
    earth: earth && place(earth),
    rings: earth ? getRings() : [],
  };

  // 離地球一樣遠的弧線，畫在星座正中央的平面上
  function getRings() {
    const angles = stars.map(({ position }) => Math.atan2(position[0], position[2]));
    const from = Math.min(-MIN_ARC, Math.min(...angles) - ARC_MARGIN);
    const to = Math.max(MIN_ARC, Math.max(...angles) + ARC_MARGIN);
    const step = getRingStep(reach);
    return Array.from({ length: Math.floor(reach / step + 0.05) }, (_, index) => {
      const lightYears = step * (index + 1);
      return {
        lightYears,
        points: Array.from({ length: ARC_POINTS + 1 }, (_point, arc) => {
          const angle = from + ((to - from) * arc) / ARC_POINTS;
          return place(project([lightYears * Math.sin(angle), 0, lightYears * Math.cos(angle)]));
        }),
      };
    });
  }
}

export type DepthView = ReturnType<typeof getDepthView>;

/** 星的半徑，亮的星比較大 */
export function getStarRadius(magnitude: number): number {
  return Math.max(0.9, 3 - magnitude * 0.42);
}

interface Label extends ScenePoint {
  text: string;
  kind: "name" | "ring";
}

/** 依重要性放上名稱，和前面的重疊、蓋住別顆星或超出範圍的省略；x 是文字的左端，y 是中線 */
export function getLabels(
  figure: DepthFigure,
  view: DepthView,
  {
    fontSize,
    earth,
    formatRing,
  }: {
    fontSize: number;
    earth: string;
    formatRing: (lightYears: number) => string;
  },
): Label[] {
  const placed: (Label & { width: number })[] = [];
  const dots = view.earth && view.away > 0.5 ? [view.earth, ...view.stars] : view.stars;
  const add = (point: ScenePoint, text: string, kind: Label["kind"], gap: number) => {
    // 中文字的寬度等於字級，英文與數字大約六成
    const width =
      [...text].reduce((sum, letter) => sum + (letter.charCodeAt(0) > 255 ? 1 : 0.6), 0) * fontSize;
    // 幾乎在同一點的星不算
    const others = dots.filter((dot) => Math.hypot(dot.x - point.x, dot.y - point.y) > 5);
    const isInside = Math.abs(point.x) < HALF_WIDTH && Math.abs(point.y) < HALF_HEIGHT;
    const isFree = (x: number, y: number) =>
      isInside &&
      x >= 2 - HALF_WIDTH &&
      x + width <= HALF_WIDTH - 2 &&
      Math.abs(y) <= HALF_HEIGHT - fontSize / 2 &&
      placed.every(
        (other) =>
          Math.abs(other.y - y) > fontSize * 1.1 ||
          x > other.x + other.width + 2 ||
          x + width + 2 < other.x,
      ) &&
      others.every(
        (dot) => Math.abs(dot.y - y) > fontSize * 0.55 || dot.x < x - 1 || dot.x > x + width + 1,
      );
    // 依序試右邊、左邊、上面、下面；地球常和附近的星疊在一起，先試下面
    const spots: [number, number][] = [
      [point.x + gap, point.y],
      [point.x - gap - width, point.y],
      [point.x - width / 2, point.y - gap - fontSize / 2],
      [point.x - width / 2, point.y + gap + fontSize / 2],
    ];
    if (point === view.earth) spots.unshift(spots[3]);
    const spot = spots.find(([x, y]) => isFree(x, y));
    if (!spot) return false;
    placed.push({ x: spot[0], y: spot[1], text, kind, width });
    return true;
  };

  if (view.earth && view.away > 0.5) add(view.earth, earth, "name", 5);
  for (const [index, { name, magnitude }] of figure.stars.entries()) {
    if (name) add(view.stars[index], name, "name", getStarRadius(magnitude) + 2);
  }
  if (view.away > 0.5) {
    for (const { lightYears, points } of view.rings) {
      // 標在比較低的那一端，放不下時換另一端，再不行就標在中間
      const ends = [points[0], points.at(-1)!].sort((a, b) => b.y - a.y);
      [...ends, points[points.length >> 1]].some((point) =>
        add(point, formatRing(lightYears), "ring", 3),
      );
    }
  }
  return placed;
}
