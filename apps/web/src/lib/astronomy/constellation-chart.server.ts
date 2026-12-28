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
  // 依圖上露出的連線長度排列，最長的在前
  neighborLabels: ({ id: IauConstellationId } & ChartPoint)[];
}

const CHART_RADIUS = 100;
// 圖的範圍是星座的幾倍；亮星名稱要放得下，也要看得到相鄰的星座
const MARGIN = 1.35;
// 太小的星座放得太大時，周圍沒有可以對照的星
const MIN_RADIUS_DEGREES = 10;
// 相鄰星座的名稱離圓心的上限，太靠近邊緣時文字會超出圖外
const LABEL_RADIUS = 80;
// 相鄰星座露出的連線短於此值時不標示名稱
const MIN_LABELED_LENGTH = 10;

const DEGREE = Math.PI / 180;

type Point3 = [x: number, y: number, z: number];
// 立體投影在背面會放得很大，超出半個天球時為 null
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
    if (depth <= 0) {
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
  const visiblePoints: ChartPoint[] = [];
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
        visiblePoints.push(start);
      }
      // M 之後接續的座標視為 L，可省略指令
      const { x, y } = truncate(end);
      path += ` ${x} ${y}`;
      visiblePoints.push(end);
      length += Math.hypot(end.x - start.x, end.y - start.y);
      lastEnd = end;
    }
  }
  return { path, visiblePoints, length };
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

// 露出部分的中間；靠近邊緣時往圓心移
function getLabelPoint(points: ChartPoint[]): ChartPoint {
  const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const scale = Math.min(1, LABEL_RADIUS / Math.hypot(x, y));
  return truncate({ x: x * scale, y: y * scale });
}

/** 以星座為中心的放大星圖；與時間、城市無關 */
export function getConstellationChart(id: IauConstellationId): ConstellationChart {
  const { starGroups, shapes } = getCatalog();
  const index = shapes.findIndex((shape) => shape.id === id);
  const { center, radius, stars } = constellationData.constellations[index];
  const radiusDegrees = Math.max(MIN_RADIUS_DEGREES, radius * MARGIN);
  const project = createProjection(center[0], center[1], radiusDegrees);

  const neighbors = shapes
    .filter((shape) => shape.id !== id)
    .map((shape) => ({ id: shape.id, ...clipLines(shape.lines, project) }))
    .sort((a, b) => b.length - a.length);

  return {
    radiusDegrees,
    stars: starGroups.map((points, magnitude) => ({
      magnitude,
      path: buildStarPath(points, project),
    })),
    lines: clipLines(shapes[index].lines, project).path,
    neighborLines: neighbors.map(({ path }) => path).join(""),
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
    neighborLabels: neighbors
      .filter(({ length }) => length >= MIN_LABELED_LENGTH)
      .map((neighbor) => ({ id: neighbor.id, ...getLabelPoint(neighbor.visiblePoints) })),
  };
}
