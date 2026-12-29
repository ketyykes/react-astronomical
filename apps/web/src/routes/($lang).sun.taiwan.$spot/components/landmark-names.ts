import type { FigurePoint, SkylineFigure } from "@/lib/sun-spots/skyline.server";
import type { LandmarkId, SunSpotKind } from "@/lib/sun-spots/sun-spots";

/** 看到太陽的時刻字比較大，往上移這麼多（圖的單位），才不會蓋住天際線 */
export const FIRST_TIME_OFFSET = 10;

// 圖在各種螢幕上的寬度（px），由最窄的手機到最寬
const FIGURE_WIDTHS = [288, 360, 430, 540, 640];
// 山名的上緣在山頂下方多少（圖的單位）：從最近的開始試，再往下就看不出是哪座山
const NAME_OFFSETS = [5, 8, 11, 14, 17, 20, 23];
const NAME_HEIGHT = 16;
// 文字之間、文字與虛線之間至少留這麼多空隙（px）
const GAP = 3;

type Side = "start" | "middle" | "end";

export interface LandmarkName extends FigurePoint {
  id: LandmarkId;
  name: string;
  // 山名的上緣（圖的單位），以及山頂對齊山名的開頭、中間或結尾
  nameY: number;
  side: Side;
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface FigureTexts {
  kind: SunSpotKind;
  // 每個太陽旁邊的時刻，以及虛線起點的說明
  times: string[];
  flat: string;
}

/** 估計文字的寬度（px），寧可高估：中文字是正方形，數字與大寫字母約 0.6、其他約 0.58 */
function getTextWidth(text: string, size: number): number {
  let width = 0;
  for (const character of text) {
    if (character > "\u2e7f") width += 1;
    else width += /[\dA-Z]/.test(character) ? 0.6 : 0.58;
  }
  return width * size;
}

/** 圖是某個寬度（px）時，時刻與說明佔的範圍，和 skyline-figure.tsx 的樣式一致 */
export function getTimeBoxes(
  { width: units, suns, hidden }: SkylineFigure,
  { kind, times, flat }: FigureTexts,
  width: number,
): Box[] {
  const scale = width / units;
  const boxes = suns.map(({ x, y }, index) => {
    const isFirst = index === 0;
    const center = (y - (isFirst ? FIRST_TIME_OFFSET : 0)) * scale;
    const left = x * scale + 8;
    const half = isFirst ? 10 : 7.5;
    return {
      left,
      right: left + getTextWidth(times[index], isFirst ? 14 : 12) + 4,
      top: center - half,
      bottom: center + half,
    };
  });
  if (!hidden) return boxes;

  const [start] = hidden;
  const textWidth = getTextWidth(flat, 12);
  const left = start.x * scale + (kind === "sunrise" ? 8 : -8 - textWidth);
  const top = start.y * scale;
  return [...boxes, { left, right: left + textWidth, top, bottom: top + NAME_HEIGHT }];
}

/** 圖是某個寬度（px）時，一個山名佔的範圍 */
export function getNameBox(
  { x, nameY, name, side }: Pick<LandmarkName, "x" | "nameY" | "name" | "side">,
  { width: units }: SkylineFigure,
  width: number,
): Box {
  const scale = width / units;
  const textWidth = getTextWidth(name, 12);
  const offsets = { start: 6, middle: -textWidth / 2, end: -6 - textWidth };
  const left = x * scale + offsets[side];
  const top = nameY * scale;
  return { left, right: left + textWidth, top, bottom: top + NAME_HEIGHT };
}

const isOverlapping = (a: Box, b: Box) =>
  a.left < b.right + GAP &&
  b.left < a.right + GAP &&
  a.top < b.bottom + GAP &&
  b.top < a.bottom + GAP;

/** 虛線經過的位置（圖的單位），每一段再分成 4 份，才不會從兩點之間穿過文字 */
export function getHiddenPoints({ hidden }: Pick<SkylineFigure, "hidden">): FigurePoint[] {
  return (hidden ?? []).flatMap((point, index, points) => {
    const next = points[index + 1] ?? point;
    return [0, 1, 2, 3].map((step) => ({
      x: point.x + ((next.x - point.x) * step) / 4,
      y: point.y + ((next.y - point.y) * step) / 4,
    }));
  });
}

/** 山名是不是整個在山的剪影裡；超出去會和天空的顏色混在一起 */
function isOnTerrain({ outline, width: units }: SkylineFigure, box: Box, width: number): boolean {
  const scale = width / units;
  const step = width / (outline.length - 1);
  return outline.every((y, index) => {
    const x = index * step;
    return x < box.left || x > box.right || y * scale <= box.top + GAP;
  });
}

/**
 * 決定每座山的名字放在哪裡：依優先順序逐一放上去，在任何寬度會超出山影，或遮住時刻、虛線與其他山名時，
 * 換一側或往下移，都放不下就不標。landmarks 愈前面愈優先，nearSun 是太陽旁邊的那一座
 */
export function placeLandmarkNames(
  figure: SkylineFigure,
  texts: FigureTexts,
  landmarks: { id: LandmarkId; name: string; x: number; y: number }[],
  nearSun: LandmarkId | null,
): LandmarkName[] {
  const { height } = figure;
  const hiddenPoints = getHiddenPoints(figure);
  const placed: LandmarkName[] = [];

  const isFree = (candidate: LandmarkName) =>
    FIGURE_WIDTHS.every((width) => {
      const scale = width / figure.width;
      const box = getNameBox(candidate, figure, width);
      const obstacles = [
        ...getTimeBoxes(figure, texts, width),
        ...hiddenPoints.map(({ x, y }) => ({
          left: x * scale,
          right: x * scale,
          top: y * scale,
          bottom: y * scale,
        })),
        ...placed.map((item) => getNameBox(item, figure, width)),
      ];
      return (
        box.left >= 0 &&
        box.right <= width &&
        box.bottom <= height * scale &&
        isOnTerrain(figure, box, width) &&
        !obstacles.some((obstacle) => isOverlapping(box, obstacle))
      );
    });

  for (const landmark of landmarks) {
    // 太陽走過的虛線由左下方上來（日落往右下方去），旁邊的山名優先放到另一側
    let sides: Side[] = ["middle", "start", "end"];
    if (landmark.id === nearSun) {
      sides = texts.kind === "sunrise" ? ["start", "middle", "end"] : ["end", "middle", "start"];
    }
    const candidates = NAME_OFFSETS.flatMap((offset) =>
      sides.map((side) => ({ ...landmark, side, nameY: landmark.y + offset })),
    );
    const free = candidates.find(isFree);
    if (free) placed.push(free);
  }
  return placed;
}
