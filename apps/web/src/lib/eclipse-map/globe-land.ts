import type { GeoPoint, MapPoint } from "@/lib/astronomy/iss-track";
import { createGlobeProjection, GLOBE_RADIUS } from "@/lib/eclipse-map/globe-projection";
import { isLand, LAND_RINGS } from "@/lib/world/land-rings";

// 沿著地球邊緣補點的間隔（弧度），弦與圓弧的差距小於 1 個單位
const LIMB_STEP = Math.PI / 36;
// 比這近的點不影響外觀，略去以縮小體積
const MIN_DISTANCE = 6;

/** 由邊緣上的一點沿著邊緣走到另一點，取較短的方向 */
function walkLimb(from: MapPoint, to: MapPoint) {
  const start = Math.atan2(from.y, from.x);
  const difference = Math.atan2(to.y, to.x) - start;
  const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
  const steps = Math.ceil(Math.abs(turn) / LIMB_STEP);
  const points = Array.from({ length: Math.max(0, steps - 1) }, (_, index) => {
    const angle = start + (turn * (index + 1)) / steps;
    return { x: GLOBE_RADIUS * Math.cos(angle), y: GLOBE_RADIUS * Math.sin(angle) };
  });
  return { turn, points };
}

/**
 * 正射投影的陸地路徑，以 evenodd 填色。
 *
 * 背面的點移到地球邊緣後，外框圍起來的是不含正後方的那一側；正後方若是陸地，加上整個圓反轉即為正確範圍。
 */
export function createLandPath(center: GeoPoint): string {
  const { project } = createGlobeProjection(center);
  const antipode = {
    latitude: -center.latitude,
    longitude: center.longitude > 0 ? center.longitude - 180 : center.longitude + 180,
  };
  let isInverted = isLand(antipode);
  let path = "";

  for (const ring of LAND_RINGS) {
    const points = ring.map(project);
    const outline: MapPoint[] = [];
    let totalTurn = 0;
    for (const [index, point] of points.entries()) {
      const previous = points.at(index - 1)!;
      if (!previous.isFront && !point.isFront) {
        const limb = walkLimb(previous, point);
        totalTurn += limb.turn;
        outline.push(...limb.points);
      }
      outline.push(point);
    }
    if (points.every(({ isFront }) => !isFront)) {
      // 整塊在背面；圍住正後方的那一塊等於整個圓，兩者抵銷
      if (Math.abs(totalTurn) > Math.PI) {
        isInverted = !isInverted;
      }
      continue;
    }

    let last = { x: Math.round(outline[0].x), y: Math.round(outline[0].y) };
    path += `M${last.x} ${last.y}l`;
    for (const { x, y } of outline) {
      const step = { x: Math.round(x) - last.x, y: Math.round(y) - last.y };
      if (Math.hypot(step.x, step.y) < MIN_DISTANCE) continue;
      path += `${step.x} ${step.y} `;
      last = { x: last.x + step.x, y: last.y + step.y };
    }
    path = `${path.trimEnd()}z`;
  }

  const circle = `M-${GLOBE_RADIUS} 0a${GLOBE_RADIUS} ${GLOBE_RADIUS} 0 1 0 ${2 * GLOBE_RADIUS} 0a${GLOBE_RADIUS} ${GLOBE_RADIUS} 0 1 0-${2 * GLOBE_RADIUS} 0z`;
  return (isInverted ? circle : "") + path.replaceAll(" -", "-").replace(/M[^l]*lz/g, "");
}
