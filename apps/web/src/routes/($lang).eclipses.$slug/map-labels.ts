import type { MapPoint } from "@/lib/astronomy/iss-track";
import { GLOBE_RADIUS } from "@/lib/eclipse-map/globe-projection";

/** 窄螢幕的字級（地圖座標）；寬螢幕的字較小，窄的排得下就一定排得下 */
export const LABEL_SIZE = 84;
export interface MapLabel extends MapPoint {
  text: string;
  textAnchor: "start" | "middle" | "end";
}

/** 需要名稱的標記；radius 是標記的半徑 */
export interface MapMarker extends MapPoint {
  text: string;
  radius: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function getWidth(text: string): number {
  // 中日韓文字約 1 個字級寬，英數字約 0.6
  return [...text].reduce((sum, char) => sum + (char > "\u2e80" ? 1 : 0.6), 0) * LABEL_SIZE;
}

function getBox({ x, y, text, textAnchor }: MapLabel): Box {
  const width = getWidth(text);
  let left = x;
  if (textAnchor === "middle") left = x - width / 2;
  if (textAnchor === "end") left = x - width;
  return { left, right: left + width, top: y - LABEL_SIZE * 0.9, bottom: y + LABEL_SIZE * 0.25 };
}

function getOverlap(a: Box, b: Box): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return Math.max(0, width) * Math.max(0, height);
}

/** 超出地圖的面積；加上其他文字與標記的重疊面積，愈小愈好 */
function getOverflow({ left, right, top, bottom }: Box): number {
  const outside = Math.max(0, -GLOBE_RADIUS - left) + Math.max(0, right - GLOBE_RADIUS);
  const above = Math.max(0, -GLOBE_RADIUS - top) + Math.max(0, bottom - GLOBE_RADIUS);
  return (outside + above) * LABEL_SIZE * 10;
}

function getMarkerBox({ x, y, radius }: MapMarker): Box {
  return { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius };
}

/** 標記的名稱依序試右、左、下、上，選不重疊且不超出地圖的位置 */
function getCandidates({ x, y, text, radius }: MapMarker): MapLabel[] {
  const gap = radius + 10;
  const middle = y + LABEL_SIZE * 0.35;
  return [
    { x: x + gap, y: middle, text, textAnchor: "start" },
    { x: x - gap, y: middle, text, textAnchor: "end" },
    { x, y: y + gap + LABEL_SIZE * 0.85, text, textAnchor: "middle" },
    { x, y: y - gap - LABEL_SIZE * 0.2, text, textAnchor: "middle" },
    { x: x + gap / 2, y: y + LABEL_SIZE * 1.1, text, textAnchor: "start" },
    { x: x - gap / 2, y: y + LABEL_SIZE * 1.1, text, textAnchor: "end" },
    { x: x + gap / 2, y: y - LABEL_SIZE * 0.6, text, textAnchor: "start" },
    { x: x - gap / 2, y: y - LABEL_SIZE * 0.6, text, textAnchor: "end" },
  ];
}

/** 地圖上的文字：標記的名稱一定要有，等遮蔽線的數字放不下就省略 */
export function layoutLabels(markers: MapMarker[], levels: (MapPoint & { text: string })[]) {
  const taken = markers.map(getMarkerBox);
  const names = markers.map((marker) => {
    const [best] = getCandidates(marker)
      .map((label) => {
        const box = getBox(label);
        const overlap = taken.reduce((sum, other) => sum + getOverlap(box, other), 0);
        return { label, box, penalty: overlap + getOverflow(box) };
      })
      // 排序是穩定的，同分時維持原本的優先順序
      .sort((a, b) => a.penalty - b.penalty);
    taken.push(best.box);
    return best.label;
  });
  const numbers = levels.flatMap(({ x, y, text }) => {
    const label: MapLabel = { x, y: y + LABEL_SIZE * 0.35, text, textAnchor: "middle" };
    const box = getBox(label);
    if (taken.some((other) => getOverlap(box, other) > 0)) {
      return [];
    }
    taken.push(box);
    return [label];
  });
  return { names, numbers };
}
