import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";

import { type LinkBox, PADDING } from "./link-boxes";
import {
  type Box,
  type ChartLabel,
  getBox,
  getCandidates,
  getMarkerBox,
  getSideCandidates,
  isInsideChart,
  LABEL_GAP,
  MARKER_RADIUS,
  type PlacedLabel,
} from "./place-labels";

// 星座名稱是連結，之間多留一點距離才容易點到
const LINK_SPACING = 5;
// 每隔 15 度檢查一次名稱是否重疊
const TURNS = Array.from({ length: 24 }, (_, index) => (index * Math.PI) / 12);

// 跟著星圖轉動、但保持正立的範圍
interface TurningBox {
  pivot: ChartPoint;
  box: Box;
}

function getTurningBox(label: PlacedLabel, fontSize: number): TurningBox {
  return { pivot: label.pivot ?? { x: label.x, y: label.y }, box: getBox(label, fontSize) };
}

function getTurnedBox({ pivot, box }: TurningBox, turn: number): Box {
  const shiftX = pivot.x * Math.cos(turn) - pivot.y * Math.sin(turn) - pivot.x;
  const shiftY = pivot.x * Math.sin(turn) + pivot.y * Math.cos(turn) - pivot.y;
  return {
    left: box.left + shiftX,
    right: box.right + shiftX,
    top: box.top + shiftY,
    bottom: box.bottom + shiftY,
  };
}

/** 轉動一圈時，兩個範圍最靠近的距離；小於 0 代表會重疊 */
function getClosestGap(a: TurningBox, b: TurningBox): number {
  const gaps = TURNS.map((turn) => {
    const boxA = getTurnedBox(a, turn);
    const boxB = getTurnedBox(b, turn);
    return Math.max(
      boxB.left - boxA.right,
      boxA.left - boxB.right,
      boxB.top - boxA.bottom,
      boxA.top - boxB.bottom,
    );
  });
  return Math.min(...gaps);
}

// 圓外是方位標示，名稱要一直留在圓內
function staysInsideChart(box: TurningBox): boolean {
  return TURNS.every((turn) => isInsideChart(getTurnedBox(box, turn)));
}

function getTurningCandidates(
  label: PlacedLabel,
  marker: ChartLabel,
  fontSize: number,
): PlacedLabel[] {
  if (label.kind === "constellation") {
    return [label, ...getCandidates(marker, fontSize)];
  }
  // 先試天體的四周，行星與月亮靠在一起時可以離遠一點；恆星太多，離遠會認錯。靠近地平線時會超出圓外，
  // 改為固定在天體往天頂的方向，距離足夠讓文字轉到任何角度都不碰到天體；旁邊還有別的天體時再往內、上下錯開
  const { left, right } = getBox(label, fontSize);
  const distance = Math.max(Math.hypot(marker.x, marker.y), 1);
  const pivot = { x: marker.x, y: marker.y };
  const inner = [0, 1, 2, 3, 4, 5].flatMap((step) => {
    const scale = 1 - (LABEL_GAP * (step + 1) + (right - left) / 2) / distance;
    const point = { x: marker.x * scale, y: marker.y * scale };
    return [0, 1.6, -1.6, 2.4, -2.4].map((lines): PlacedLabel => {
      const y = point.y + lines * fontSize;
      return { ...label, x: point.x, y, anchor: "middle", pivot: point };
    });
  });
  const ratios = label.kind === "star" ? [1] : [1, 2, 3, 4];
  const sides = ratios.flatMap((ratio) => {
    return getSideCandidates({ ...label, ...pivot }, fontSize, LABEL_GAP * ratio);
  });
  return [...[label, ...sides].map((candidate) => ({ ...candidate, pivot })), ...inner];
}

/**
 * 從北方在上時排好的名稱 placed 中，選出轉到任何角度都不會互相重疊、也不會蓋住行星與月亮的；
 * 越前面越優先，重疊的省略，但行星與月亮一定會顯示。labels 是天體原本的位置。
 * 結果與目前的角度無關，轉動時名稱不會忽隱忽現
 */
export function getTurningLabels(
  labels: ChartLabel[],
  placed: PlacedLabel[],
  fontSize: number,
): PlacedLabel[] {
  const markers = new Map(labels.map((label) => [label.id, label]));
  const bodies = labels.filter(({ kind }) => kind === "body");
  const kept: PlacedLabel[] = [];

  for (const label of placed) {
    const occupied = [
      ...kept.map((other) => ({
        ...getTurningBox(other, fontSize),
        spacing: label.kind === "constellation" && other.kind === label.kind ? LINK_SPACING : 0,
      })),
      ...bodies.map((body) => {
        return { pivot: body, box: getMarkerBox(body, MARKER_RADIUS), spacing: 0 };
      }),
    ];
    const isRequired = label.kind === "body" || label.kind === "track";
    // 重疊一樣多時，排序會維持候選位置原本的先後
    const [best] = getTurningCandidates(label, markers.get(label.id) ?? label, fontSize)
      .map((candidate) => ({ candidate, box: getTurningBox(candidate, fontSize) }))
      .filter(({ box }) => staysInsideChart(box))
      .map(({ candidate, box }) => {
        const overlaps = occupied.map((other) =>
          Math.max(0, other.spacing - getClosestGap(box, other)),
        );
        return { candidate, overlap: Math.max(0, ...overlaps) };
      })
      .sort((a, b) => a.overlap - b.overlap);
    if (best && (best.overlap === 0 || isRequired)) {
      kept.push(best.candidate);
    }
  }
  return kept;
}

/** 星圖轉動時的連結範圍；四周加寬相同，以中心旋轉才會對齊名稱。靠近時各讓一半，轉到任何角度都不會互相蓋住 */
export function getTurningLinkBoxes(labels: PlacedLabel[], fontSize: number): LinkBox[] {
  const boxes = labels.map((label) => getTurningBox(label, fontSize));
  return boxes.map((current, index) => {
    const gaps = boxes
      .filter((other) => other !== current)
      .map((other) => getClosestGap(current, other));
    const padding = Math.min(fontSize * PADDING, ...gaps.map((gap) => gap / 2));
    const text = current.box;
    const box = {
      left: text.left - padding,
      right: text.right + padding,
      top: text.top - padding,
      bottom: text.bottom + padding,
    };
    return { label: labels[index], text, box };
  });
}
