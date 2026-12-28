import { MAP_HEIGHT, MAP_WIDTH, type MapPoint } from "@/lib/astronomy/iss-track";
import {
  type Hemisphere,
  POLAR_MAP_RADIUS,
  projectToPolarMap,
  toPolarPath,
} from "@/lib/aurora/polar-map";
import land from "@/lib/world/land-path.json";

// 由世界地圖的陸地外框（等距圓柱投影）換算成極區投影；純函式，前端可匯入

function readRing(path: string): MapPoint[] {
  const [startX, startY, ...steps] = path.match(/-?\d+/g)!.map(Number);
  const ring = [{ x: startX, y: startY }];
  for (let index = 0; index < steps.length; index += 2) {
    const { x, y } = ring.at(-1)!;
    ring.push({ x: x + steps[index], y: y + steps[index + 1] });
  }
  return ring;
}

// 世界地圖的左右與下方邊緣是 180 度經線與南極點，不是海岸
function isMapEdge(from: MapPoint, to: MapPoint) {
  return (
    (from.x === to.x && (from.x === 0 || from.x === MAP_WIDTH)) ||
    (from.y === MAP_HEIGHT && to.y === MAP_HEIGHT)
  );
}

/** 去掉沿著地圖邊緣的線段；沒有碰到邊緣的外框維持原樣 */
function splitAtMapEdge(ring: MapPoint[]): MapPoint[][] {
  const seam = ring.findIndex((point, index) => isMapEdge(ring.at(index - 1)!, point));
  if (seam === -1) {
    return [ring];
  }
  const lines: MapPoint[][] = [];
  let previous = ring.at(seam - 1)!;
  for (const point of [...ring.slice(seam), ...ring.slice(0, seam)]) {
    if (isMapEdge(previous, point)) {
      lines.push([point]);
    } else {
      lines.at(-1)!.push(point);
    }
    previous = point;
  }
  // 只剩一點的是邊緣線段中間的轉角
  return lines.filter(({ length }) => length > 1);
}

/** 把在 180 度經線切開的線段接回封閉的外框 */
function joinRings(lines: MapPoint[][]): MapPoint[][] {
  const rings: MapPoint[][] = [];
  const remaining = [...lines];
  while (remaining.length > 0) {
    const ring = remaining.shift()!;
    const [start] = ring;
    let end = ring.at(-1)!;
    // 各外框的方向一致，因此終點會接到對側最近的起點，可能就是自己的起點
    while (end.x === 0 || end.x === MAP_WIDTH) {
      const getGap = (point: MapPoint) =>
        point.x === MAP_WIDTH - end.x ? Math.abs(point.y - end.y) : Infinity;
      const gaps = remaining.map(([point]) => getGap(point));
      const nearest = Math.min(...gaps, Infinity);
      if (getGap(start) <= nearest) {
        break;
      }
      const [next] = remaining.splice(gaps.indexOf(nearest), 1);
      ring.push(...next);
      end = next.at(-1)!;
    }
    rings.push(ring);
  }
  return rings;
}

function createCoastline(hemisphere: Hemisphere): string {
  const rings = joinRings(
    land.path.split("z").filter(Boolean).map(readRing).flatMap(splitAtMapEdge),
  );
  return rings
    .map((ring) =>
      ring.map(({ x, y }) =>
        projectToPolarMap(
          {
            latitude: 90 - (y / MAP_HEIGHT) * 180,
            longitude: (x / MAP_WIDTH) * 360 - 180,
          },
          hemisphere,
        ),
      ),
    )
    .filter((ring) => ring.some(({ x, y }) => Math.hypot(x, y) < POLAR_MAP_RADIUS))
    .map(toPolarPath)
    .join("");
}

const coastlines = new Map<Hemisphere, string>();

/** 陸地外框，可填色也可描邊；內容固定，第一次使用時計算一次 */
export function getCoastline(hemisphere: Hemisphere): string {
  let path = coastlines.get(hemisphere);
  if (path === undefined) {
    path = createCoastline(hemisphere);
    coastlines.set(hemisphere, path);
  }
  return path;
}
