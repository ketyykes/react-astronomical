import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";

export interface ChartLabel extends ChartPoint {
  id: string;
  text: string;
  // member 是星座頁上主角星座的星，比全天星圖的 star 多幾個候選位置
  kind: "track" | "body" | "star" | "member" | "constellation";
  // 標記比一般天體大多少，名稱跟著往外移
  extraRadius?: number;
  // 一定要顯示，放不下時選重疊最少的位置；行星、月亮與路徑的時刻不必另外標
  isRequired?: boolean;
}

export interface PlacedLabel extends ChartLabel {
  anchor: "start" | "middle" | "end";
  // 星圖轉動時文字繞著這一點保持正立，與它的相對位置在畫面上不變；沒有時繞著 x、y
  pivot?: ChartPoint;
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// 標籤需留在地平線圓內，與圓周保留一點距離
const LABEL_RADIUS = 98;
// 標籤與天體中心的距離，以及天體本身占用的半徑
export const LABEL_GAP = 3.5;
export const MARKER_RADIUS = 2.5;
const STAR_RADIUS = 1;
// 路徑沿線保留的寬度（一半）與取點間隔
const TRACK_RADIUS = 1.5;
const TRACK_STEP = 2;

// 伺服器無法量測文字，以字寬估計：中文為全形，拉丁字母取 B612 的偏寬值
function estimateWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) {
    width += char > "\u2e7f" ? 1 : 0.62;
  }
  return width * fontSize;
}

export function getSideCandidates(label: ChartLabel, fontSize: number, gap: number): PlacedLabel[] {
  const { x, y } = label;
  const lineGap = gap + fontSize / 2;
  return [
    { ...label, x: x + gap, anchor: "start" },
    { ...label, x: x - gap, anchor: "end" },
    { ...label, y: y + lineGap, anchor: "middle" },
    { ...label, y: y - lineGap, anchor: "middle" },
  ];
}

// 緊鄰天體時文字邊緣對齊中心；gap 越大，水平方向也跟著外移
function getDiagonalCandidates(label: ChartLabel, fontSize: number, gap: number): PlacedLabel[] {
  const { x, y } = label;
  const lineGap = gap + fontSize / 2;
  const shift = gap - LABEL_GAP;
  return [
    { ...label, x: x + shift, y: y + lineGap, anchor: "start" },
    { ...label, x: x - shift, y: y + lineGap, anchor: "end" },
    { ...label, x: x + shift, y: y - lineGap, anchor: "start" },
    { ...label, x: x - shift, y: y - lineGap, anchor: "end" },
  ];
}

export function getCandidates(label: ChartLabel, fontSize: number): PlacedLabel[] {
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

  const sides = getSideCandidates(label, fontSize, LABEL_GAP + (label.extraRadius ?? 0));
  // 路徑會佔去標記兩側的位置，多考慮四個斜角
  if (label.kind === "track") {
    return [...sides, ...getDiagonalCandidates(label, fontSize, LABEL_GAP)];
  }
  // 排成一列的星（例如獵戶座腰帶）兩側都被鄰星佔去，近的位置放不下時才往外找
  if (label.kind === "member") {
    return [LABEL_GAP, LABEL_GAP * 1.6].flatMap((gap) => [
      ...getSideCandidates(label, fontSize, gap),
      ...getDiagonalCandidates(label, fontSize, gap),
    ]);
  }
  return sides;
}

/** 文字占用的範圍 */
export function getBox({ x, y, text, anchor }: PlacedLabel, fontSize: number): Box {
  const width = estimateWidth(text, fontSize);
  let left = x;
  if (anchor === "middle") left = x - width / 2;
  if (anchor === "end") left = x - width;

  return { left, right: left + width, top: y - fontSize * 0.6, bottom: y + fontSize * 0.6 };
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function getOverlapArea(a: Box, b: Box): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return Math.max(width, 0) * Math.max(height, 0);
}

function getTotalOverlap(box: Box, others: Box[]): number {
  return others.reduce((total, other) => total + getOverlapArea(box, other), 0);
}

// 方框離圓心最遠的角
function getReach({ left, right, top, bottom }: Box): number {
  const x = Math.max(Math.abs(left), Math.abs(right));
  const y = Math.max(Math.abs(top), Math.abs(bottom));
  return Math.hypot(x, y);
}

export function isInsideChart(box: Box): boolean {
  return getReach(box) <= LABEL_RADIUS;
}

export function getMarkerBox({ x, y }: ChartPoint, radius: number): Box {
  return { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius };
}

// 標記彼此靠近時（例如路徑很短、月亮旁有行星），文字若離別的標記更近會被讀錯
function isMisleading(
  label: PlacedLabel,
  marker: ChartPoint,
  others: ChartPoint[],
  fontSize: number,
) {
  const { left, right, top, bottom } = getBox(label, fontSize);
  const getDistance = ({ x, y }: ChartPoint) => {
    // 星排得很密，中心的距離都差不多，讀者看的是哪顆星最靠近文字的邊緣
    if (label.kind === "member" || label.isRequired) {
      return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
    }
    return Math.hypot((left + right) / 2 - x, (top + bottom) / 2 - y);
  };
  return others.some((other) => getDistance(other) < getDistance(marker));
}

// 沿著路徑密集取點，標籤才不會壓在線上
function getTrackBoxes(track: ChartPoint[]): Box[] {
  return track.slice(1).flatMap((to, index) => {
    const from = track[index];
    const count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / TRACK_STEP);
    return Array.from({ length: count }, (_, step) => {
      const ratio = step / count;
      const point = {
        x: from.x + ratio * (to.x - from.x),
        y: from.y + ratio * (to.y - from.y),
      };
      return getMarkerBox(point, TRACK_RADIUS);
    });
  });
}

// 四個位置都不適合時的退路：加入朝圓心那側的斜上與斜下，先選圓內重疊最少的，一樣少時避開會讀錯的，
// 都不在圓內才選最靠近圓心的。有過境路徑或較大的標記時更擁擠，再加入離天體較遠的位置
function getFallback(
  label: ChartLabel,
  rivals: ChartPoint[],
  occupied: Box[],
  fontSize: number,
  isCrowded: boolean,
): PlacedLabel {
  const innerAnchor = label.x > 0 ? "end" : "start";
  const candidates = [
    ...getCandidates(label, fontSize),
    ...getDiagonalCandidates(label, fontSize, LABEL_GAP).filter(
      ({ anchor }) => isCrowded || anchor === innerAnchor,
    ),
  ];
  if (isCrowded) {
    for (const gap of [LABEL_GAP * 2, LABEL_GAP * 3, LABEL_GAP * 4]) {
      candidates.push(
        ...getSideCandidates(label, fontSize, gap),
        ...getDiagonalCandidates(label, fontSize, gap),
      );
    }
  }
  const options = candidates.map((candidate) => {
    const box = getBox(candidate, fontSize);
    const overlap = getTotalOverlap(box, occupied);
    return {
      candidate,
      overlap,
      misleading: Number(isMisleading(candidate, label, rivals, fontSize)),
      reach: getReach(box),
      isInside: isInsideChart(box),
    };
  });
  const inside = options.filter(({ isInside }) => isInside);

  if (inside.length > 0) {
    // 旁邊有別的亮星時，指錯星比稍微重疊更糟
    const byOverlap = inside.sort((a, b) => a.overlap - b.overlap || a.misleading - b.misleading);
    const [best] = label.isRequired
      ? byOverlap.sort((a, b) => a.misleading - b.misleading)
      : byOverlap;
    return best.candidate;
  }
  return options.sort((a, b) => a.reach - b.reach)[0].candidate;
}

/**
 * 依序替標籤找位置，避開天體、過境路徑與先放好的標籤；清單越前面越優先。
 * 放得下的位置中，選蓋住最少 stars（肉眼容易看到的恆星）的一個。
 * brightStars 是圖上最亮的恆星，不管有沒有標名稱；isRequired 的星名不會放得離它們比較近。
 * 找不到位置時省略該標籤，但行星、月亮、路徑的時刻與 isRequired 的標籤一定會顯示。x、y 為文字的垂直中心。
 */
export function placeLabels(
  labels: ChartLabel[],
  stars: ChartPoint[],
  fontSize: number,
  track: ChartPoint[] = [],
  brightStars: ChartPoint[] = [],
): PlacedLabel[] {
  const occupied = labels
    .filter((label) => label.kind !== "constellation")
    .map((label) => getMarkerBox(label, MARKER_RADIUS + (label.extraRadius ?? 0)))
    .concat(getTrackBoxes(track));
  const starBoxes = stars.map((star) => getMarkerBox(star, STAR_RADIUS));
  const placed: PlacedLabel[] = [];

  function countCoveredStars(candidate: PlacedLabel): number {
    const box = getBox(candidate, fontSize);
    return starBoxes.filter((star) => overlaps(box, star)).length;
  }

  const isCrowded = track.length > 0 || labels.some(({ extraRadius }) => extraRadius);

  for (const label of labels) {
    const isRequired = label.isRequired || label.kind === "body" || label.kind === "track";
    // 時刻只與時刻、天體只與天體、星只與星容易讀錯
    const rivals: ChartPoint[] =
      isRequired || label.kind === "member"
        ? labels.filter((other) => other.kind === label.kind && other !== label)
        : [];
    if (label.isRequired) {
      rivals.push(...brightStars.filter(({ x, y }) => Math.hypot(x - label.x, y - label.y) > 0.5));
    }
    const available = getCandidates(label, fontSize).filter((candidate) => {
      const box = getBox(candidate, fontSize);
      return (
        isInsideChart(box) &&
        !occupied.some((other) => overlaps(box, other)) &&
        !isMisleading(candidate, label, rivals, fontSize)
      );
    });
    // 蓋住的星星一樣多時，排序會維持候選位置原本的先後
    let [position] = available
      .map((candidate) => ({ candidate, covered: countCoveredStars(candidate) }))
      .sort((a, b) => a.covered - b.covered)
      .map(({ candidate }) => candidate);
    if (!position && isRequired) {
      position = getFallback(label, rivals, occupied, fontSize, isCrowded);
    }

    if (position) {
      placed.push(position);
      occupied.push(getBox(position, fontSize));
    }
  }
  return placed;
}
