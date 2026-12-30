// 資料來源與授權見 constellations.server.ts
import constellationData from "@/lib/astronomy/constellation-data.json";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import type { ChartPoint, SkyChart } from "@/lib/astronomy/sky-chart.server";

// 圓心 (0, 0) 為星座中心、半徑 100 為圖的邊緣；x 向右、y 向下，北在上、東在左。
// 路徑的格式與 SkyChart 相同，超出圓的部分已裁掉
export interface ConstellationChart {
  // 圓心到邊緣的角度，讀者可據此得知圖的大小
  radiusDegrees: number;
  // 比 SkyChart 多一級（5 等），由亮到暗共 6 級
  stars: SkyChart["stars"];
  lines: string;
  neighborLines: string;
  // IAU 劃定的範圍，超出圖的部分不畫
  boundary: string;
  // 與 Constellation 的 stars 相同順序
  brightStars: ({ id: string } & ChartPoint)[];
  // 依圖上露出的連線長度排列，最長的在前；位置一定在該星座的範圍內，因此不會落在主角星座上，
  // 只在邊緣露出一點、範圍內放不下名稱的不列
  neighborLabels: ({ id: IauConstellationId } & ChartPoint)[];
}

const CHART_RADIUS = 100;
// 圖的範圍是星座的幾倍；亮星名稱要放得下，也要看得到相鄰的星座
const MARGIN = 1.35;
// 太小的星座放得太大時，周圍沒有可以對照的星
const MIN_RADIUS_DEGREES = 10;
// 標得出名稱的相鄰星座少於此數時，依序把範圍放大到這些倍數，讀者才知道往哪裡找
const MIN_NEIGHBORS = 2;
const ZOOM_OUTS = [1, 1.1, 1.2, 1.3, 1.45, 1.6];
// 相鄰星座的名稱離圓心的上限，太靠近邊緣時文字會超出圖外；第一個距離內放不下時才用第二個
const LABEL_RADII = [80, 90];
// 相鄰星座露出的連線短於此值時不標示名稱
const MIN_LABELED_LENGTH = 10;
// 沿著露出的連線每隔這個距離取一個可以放名稱的位置
const LABEL_STEP = 4;
// 名稱的中心與該星座邊界的最小距離
const LABEL_CLEARANCE = 1.5;

const DEGREE = Math.PI / 180;

type Point3 = [x: number, y: number, z: number];
// 立體投影在背面會放得很大，離圖中央超過 120 度時為 null
type Project = (point: Point3) => ChartPoint | null;

function toPoint3(rightAscension: number, declination: number): Point3 {
  const cos = Math.cos(declination * DEGREE);
  return [
    cos * Math.cos(rightAscension * DEGREE),
    cos * Math.sin(rightAscension * DEGREE),
    Math.sin(declination * DEGREE),
  ];
}

// 資料檔把座標寫成「赤經 赤緯 赤經 赤緯…」以縮小檔案
function parsePoints(text: string): Point3[] {
  const values = text.split(" ").map(Number);
  return Array.from({ length: values.length / 2 }, (_, index) =>
    toPoint3(values[index * 2], values[index * 2 + 1]),
  );
}

function parseCatalog() {
  return {
    starGroups: constellationData.backgroundStars.map(parsePoints),
    shapes: constellationData.constellations.map(({ id, lines, boundaries }) => ({
      id: id as IauConstellationId,
      lines: lines.map(parsePoints),
      boundaries: boundaries.map(parsePoints),
    })),
  };
}

let catalog: ReturnType<typeof parseCatalog> | undefined;

// 只有星座頁用得到，第一次使用時才解析
function getCatalog() {
  catalog ??= parseCatalog();
  return catalog;
}

// 以星座中心為切點的立體投影，天極附近與跨赤經 0 度都不需特別處理
function createProjection(
  rightAscension: number,
  declination: number,
  radiusDegrees: number,
): Project {
  const [centerX, centerY, centerZ] = toPoint3(rightAscension, declination);
  // 圖中央的正東與正北方向
  const [eastX, eastY] = toPoint3(rightAscension + 90, 0);
  const [northX, northY, northZ] = toPoint3(rightAscension, declination + 90);
  const radius = CHART_RADIUS / Math.tan((radiusDegrees / 2) * DEGREE);

  return ([x, y, z]) => {
    const depth = x * centerX + y * centerY + z * centerZ;
    if (depth <= -0.5) {
      return null;
    }
    const scale = radius / (1 + depth);
    return {
      x: -(x * eastX + y * eastY) * scale,
      y: -(x * northX + y * northY + z * northZ) * scale,
    };
  };
}

function isInside({ x, y }: ChartPoint): boolean {
  return Math.hypot(x, y) <= CHART_RADIUS;
}

// 取到小數一位以縮小 HTML；無條件捨去可確保不會因進位而超出圓周
function truncate({ x, y }: ChartPoint): ChartPoint {
  return { x: Math.trunc(x * 10) / 10, y: Math.trunc(y * 10) / 10 };
}

// 線段在圓內的部分；完全在圓外時為 null
function clipSegment(from: ChartPoint, to: ChartPoint): [ChartPoint, ChartPoint] | null {
  if (isInside(from) && isInside(to)) {
    return [from, to];
  }
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  // 解 |from + t × (to - from)| = 半徑
  const a = dx * dx + dy * dy;
  const b = from.x * dx + from.y * dy;
  const c = from.x ** 2 + from.y ** 2 - CHART_RADIUS ** 2;
  const root = Math.sqrt(b * b - a * c);
  const start = Math.max(0, (-b - root) / a);
  const end = Math.min(1, (-b + root) / a);
  // 直線沒有碰到圓時 root 為 NaN，比較結果為 false
  if (!(start < end)) {
    return null;
  }
  const getPoint = (ratio: number) => ({ x: from.x + ratio * dx, y: from.y + ratio * dy });
  return [getPoint(start), getPoint(end)];
}

function clipLines(lines: Point3[][], project: Project) {
  let path = "";
  const segments: [ChartPoint, ChartPoint][] = [];
  let length = 0;

  for (const line of lines) {
    const points = line.map(project);
    let lastEnd: ChartPoint | undefined;
    for (const [index, to] of points.slice(1).entries()) {
      const from = points[index];
      const segment = from && to && clipSegment(from, to);
      if (!segment) {
        continue;
      }
      const [start, end] = segment;
      if (start !== lastEnd) {
        const { x, y } = truncate(start);
        path += `M${x} ${y}`;
      }
      // M 之後接續的座標視為 L，可省略指令
      const { x, y } = truncate(end);
      path += ` ${x} ${y}`;
      segments.push(segment);
      length += Math.hypot(end.x - start.x, end.y - start.y);
      lastEnd = end;
    }
  }
  return { path, segments, length };
}

function buildStarPath(points: Point3[], project: Project): string {
  let path = "";
  for (const star of points) {
    const point = project(star);
    if (point && isInside(point)) {
      const { x, y } = truncate(point);
      path += `M${x} ${y}h0`;
    }
  }
  return path;
}

// 射線法：向右的水平線與邊界相交奇數次即在內部
function isInRing({ x, y }: ChartPoint, ring: ChartPoint[]): boolean {
  let inside = false;
  for (const [index, to] of ring.entries()) {
    const from = ring.at(index - 1)!;
    if (
      from.y > y !== to.y > y &&
      x < from.x + ((y - from.y) / (to.y - from.y)) * (to.x - from.x)
    ) {
      inside = !inside;
    }
  }
  return inside;
}

// 四周也要在內部，名稱才不會壓在邊界上
function isWellInRing({ x, y }: ChartPoint, ring: ChartPoint[]): boolean {
  return [
    { x: x - LABEL_CLEARANCE, y },
    { x: x + LABEL_CLEARANCE, y },
    { x, y: y - LABEL_CLEARANCE },
    { x, y: y + LABEL_CLEARANCE },
  ].every((point) => isInRing(point, ring));
}

function samplePoints([from, to]: [ChartPoint, ChartPoint]): ChartPoint[] {
  const count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / LABEL_STEP);
  return Array.from({ length: count }, (_, step) => {
    const ratio = (step + 0.5) / count;
    return { x: from.x + ratio * (to.x - from.x), y: from.y + ratio * (to.y - from.y) };
  });
}

// 相鄰星座的名稱放在露出的連線上，取最靠近露出部分中間的一點；太靠近邊緣的點先往圓心移。
// 露出的部分可能分成幾段（例如蛇夫座兩側的巨蛇座），直接取平均會落到別的星座裡
function getLabelPoint(
  segments: [ChartPoint, ChartPoint][],
  rings: ChartPoint[][],
): ChartPoint | undefined {
  const samples = segments.flatMap(samplePoints);
  const middle = {
    x: samples.reduce((sum, { x }) => sum + x, 0) / samples.length,
    y: samples.reduce((sum, { y }) => sum + y, 0) / samples.length,
  };
  const getDistance = ({ x, y }: ChartPoint) => Math.hypot(x - middle.x, y - middle.y);
  for (const radius of LABEL_RADII) {
    const [nearest] = samples
      .map(({ x, y }) => {
        const scale = Math.min(1, radius / Math.hypot(x, y));
        return truncate({ x: x * scale, y: y * scale });
      })
      .filter((point) => rings.some((ring) => isWellInRing(point, ring)))
      .sort((a, b) => getDistance(a) - getDistance(b));
    if (nearest) {
      return nearest;
    }
  }
  return undefined;
}

type Shape = ReturnType<typeof getCatalog>["shapes"][number];

// id 是主角星座，不算在內；沒有主角時為 null
function getNeighbors(shapes: Shape[], id: IauConstellationId | null, project: Project) {
  const neighbors = shapes
    .filter((shape) => shape.id !== id)
    .map((shape) => ({ shape, ...clipLines(shape.lines, project) }))
    .sort((a, b) => b.length - a.length);

  return {
    lines: neighbors.map(({ path }) => path).join(""),
    labels: neighbors
      .filter(({ length }) => length >= MIN_LABELED_LENGTH)
      .flatMap(({ shape, segments }) => {
        const rings = shape.boundaries.map((ring) =>
          ring.map(project).filter((point) => point !== null),
        );
        const point = getLabelPoint(segments, rings);
        return point ? [{ id: shape.id, ...point }] : [];
      }),
  };
}

export interface FinderChart {
  radiusDegrees: number;
  // 由亮到暗，和 ConstellationChart 相同
  stars: SkyChart["stars"];
  lines: string;
  // 圖上有名字的亮星，由亮到暗
  namedStars: ({ id: string; magnitude: number } & ChartPoint)[];
  constellations: ConstellationChart["neighborLabels"];
}

/**
 * 以天上任意一點為中心的星圖，找天王星與海王星用。
 * northAngle 是天北極在圖上的方向，從正上方順時針算（度），圖才能和抬頭看到的方向一致
 */
export function getFinderChart(
  { rightAscension, declination }: { rightAscension: number; declination: number },
  northAngle: number,
  radiusDegrees: number,
): FinderChart {
  const { starGroups, shapes } = getCatalog();
  const northUp = createProjection(rightAscension, declination, radiusDegrees);
  const [sin, cos] = [Math.sin(northAngle * DEGREE), Math.cos(northAngle * DEGREE)];
  const project: Project = (star) => {
    const point = northUp(star);
    return point && { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
  };
  const { lines, labels } = getNeighbors(shapes, null, project);

  return {
    radiusDegrees,
    stars: starGroups.map((points, magnitude) => ({
      magnitude,
      path: buildStarPath(points, project),
    })),
    lines,
    namedStars: constellationData.constellations
      .flatMap(({ stars }) => stars)
      .flatMap((star) => {
        const point = project(toPoint3(star[5] as number, star[6] as number));
        return point && isInside(point)
          ? [{ id: star[0] as string, magnitude: star[3] as number, ...truncate(point) }]
          : [];
      })
      .sort((a, b) => a.magnitude - b.magnitude),
    constellations: labels,
  };
}

/** 以星座為中心的放大星圖；與時間、城市無關 */
export function getConstellationChart(id: IauConstellationId): ConstellationChart {
  const { starGroups, shapes } = getCatalog();
  const index = shapes.findIndex((shape) => shape.id === id);
  const { center, radius, stars } = constellationData.constellations[index];
  const baseRadius = Math.max(MIN_RADIUS_DEGREES, radius * MARGIN);
  const getView = (zoomOut: number) => {
    const radiusDegrees = baseRadius * zoomOut;
    const project = createProjection(center[0], center[1], radiusDegrees);
    return { radiusDegrees, project, neighbors: getNeighbors(shapes, id, project) };
  };

  // 放大也湊不滿時，取標得出最多的最小範圍
  let view = getView(ZOOM_OUTS[0]);
  for (const zoomOut of ZOOM_OUTS.slice(1)) {
    if (view.neighbors.labels.length >= MIN_NEIGHBORS) {
      break;
    }
    const wider = getView(zoomOut);
    if (wider.neighbors.labels.length > view.neighbors.labels.length) {
      view = wider;
    }
  }
  const { radiusDegrees, project, neighbors } = view;

  return {
    radiusDegrees,
    stars: starGroups.map((points, magnitude) => ({
      magnitude,
      path: buildStarPath(points, project),
    })),
    lines: clipLines(shapes[index].lines, project).path,
    neighborLines: neighbors.lines,
    // 資料的末點不重複起點，補上才會封閉
    boundary: clipLines(
      shapes[index].boundaries.map((ring) => [...ring, ring[0]]),
      project,
    ).path,
    brightStars: stars.map((star) => ({
      id: star[0] as string,
      // 圖的範圍包含清單上的每一顆星，不會是 null
      ...truncate(project(toPoint3(star[5] as number, star[6] as number))!),
    })),
    neighborLabels: neighbors.labels,
  };
}

// 太多時讀者看不完，只取露出最多的幾個
const MAX_NEARBY = 8;

/** 附近的星座，由圖上露出最多的開始；頁面的清單與公開 API 共用 */
export function getNearbyConstellations({ neighborLabels }: ConstellationChart) {
  return neighborLabels.slice(0, MAX_NEARBY);
}
