import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";

export interface ChartLabel extends ChartPoint {
  id: string;
  text: string;
  kind: "body" | "star" | "constellation";
}

export interface PlacedLabel extends ChartLabel {
  anchor: "start" | "middle" | "end";
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// 標籤需留在地平線圓內，與圓周保留一點距離
const LABEL_RADIUS = 98;
// 標籤與天體中心的距離，以及天體本身占用的半徑
const LABEL_GAP = 3.5;
const MARKER_RADIUS = 2.5;
const STAR_RADIUS = 1;

// 伺服器無法量測文字，以字寬估計：中文為全形，拉丁字母取 B612 的偏寬值
function estimateWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) {
    width += char > "\u2e7f" ? 1 : 0.62;
  }
  return width * fontSize;
}

function getCandidates(label: ChartLabel, fontSize: number): PlacedLabel[] {
  const { x, y } = label;

  // 星座名稱沒有對應的點，優先放在正中央，其次上下左右微調
  if (label.kind === "constellation") {
    const shift = fontSize * 1.2;
    const offsets = [
      [0, 0],
      [0, shift],
      [0, -shift],
      [shift * 2, 0],
      [-shift * 2, 0],
      [0, shift * 2],
      [0, -shift * 2],
    ];
    return offsets.map(([dx, dy]) => ({ ...label, x: x + dx, y: y + dy, anchor: "middle" }));
  }

  const lineGap = LABEL_GAP + fontSize / 2;
  return [
    { ...label, x: x + LABEL_GAP, anchor: "start" },
    { ...label, x: x - LABEL_GAP, anchor: "end" },
    { ...label, y: y + lineGap, anchor: "middle" },
    { ...label, y: y - lineGap, anchor: "middle" },
  ];
}

function getBox({ x, y, text, anchor }: PlacedLabel, fontSize: number): Box {
  const width = estimateWidth(text, fontSize);
  let left = x;
  if (anchor === "middle") left = x - width / 2;
  if (anchor === "end") left = x - width;

  return { left, right: left + width, top: y - fontSize * 0.6, bottom: y + fontSize * 0.6 };
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function isInsideChart({ left, right, top, bottom }: Box): boolean {
  const x = Math.max(Math.abs(left), Math.abs(right));
  const y = Math.max(Math.abs(top), Math.abs(bottom));
  return Math.hypot(x, y) <= LABEL_RADIUS;
}

function getMarkerBox({ x, y }: ChartPoint, radius: number): Box {
  return { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius };
}

/**
 * 依序替標籤找位置，避開天體與先放好的標籤；清單越前面越優先。
 * 放得下的位置中，選蓋住最少 stars（肉眼容易看到的恆星）的一個。
 * 找不到位置時省略該標籤，但行星與月亮一定會顯示。x、y 為文字的垂直中心。
 */
export function placeLabels(
  labels: ChartLabel[],
  stars: ChartPoint[],
  fontSize: number,
): PlacedLabel[] {
  const occupied = labels
    .filter((label) => label.kind !== "constellation")
    .map((label) => getMarkerBox(label, MARKER_RADIUS));
  const starBoxes = stars.map((star) => getMarkerBox(star, STAR_RADIUS));
  const placed: PlacedLabel[] = [];

  function countCoveredStars(candidate: PlacedLabel): number {
    const box = getBox(candidate, fontSize);
    return starBoxes.filter((star) => overlaps(box, star)).length;
  }

  for (const label of labels) {
    const candidates = getCandidates(label, fontSize);
    const available = candidates.filter((candidate) => {
      const box = getBox(candidate, fontSize);
      return isInsideChart(box) && !occupied.some((other) => overlaps(box, other));
    });
    // 蓋住的星星一樣多時，排序會維持候選位置原本的先後
    let [position] = available
      .map((candidate) => ({ candidate, covered: countCoveredStars(candidate) }))
      .sort((a, b) => a.covered - b.covered)
      .map(({ candidate }) => candidate);
    if (!position && label.kind === "body") {
      position = candidates[0];
    }

    if (position) {
      placed.push(position);
      occupied.push(getBox(position, fontSize));
    }
  }
  return placed;
}
