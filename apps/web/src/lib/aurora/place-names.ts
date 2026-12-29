import { POLAR_MAP_RADIUS } from "./polar-map";

// 地圖最窄時的字級（地圖的單位），polar-map.tsx 的樣式改變時也要改；較寬時字比較小，不會更擠
const FONT_SIZE = 42;
// 名稱離標記中心多遠，與標記的半徑
const OFFSET = 0.75 * FONT_SIZE;
const MARKER_RADIUS = 0.35 * FONT_SIZE;

interface MapMarker {
  id: string;
  name: string;
  x: number;
  y: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** 估計文字的寬度，寧可高估：中文字是正方形，其他約 0.6 */
function getTextWidth(name: string): number {
  let width = 0;
  for (const character of name) width += character > "\u2e7f" ? 1 : 0.6;
  return width * FONT_SIZE;
}

/** 地圖最窄時，名稱佔的範圍（地圖的單位） */
export function getNameBox({ name, x, y }: Omit<MapMarker, "id">, side: "left" | "right"): Box {
  const width = getTextWidth(name);
  const left = side === "left" ? x - OFFSET - width : x + OFFSET;
  return { left, right: left + width, top: y - FONT_SIZE / 2, bottom: y + FONT_SIZE / 2 };
}

const isOverlapping = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * 決定地圖上要寫哪些名稱、寫在標記的哪一側。order 是要寫名稱的地點，愈前面愈優先，第一個一定會寫；
 * 其他的會碰到已經寫上的名稱或蓋住標記時就不寫
 */
export function placeNames<T extends MapMarker>(
  markers: T[],
  order: T["id"][],
): (T & { side: "left" | "right" })[] {
  const placed: { marker: T; side: "left" | "right"; box: Box }[] = [];

  for (const id of order) {
    const marker = markers.find((item) => item.id === id);
    if (!marker) continue;

    const candidates = (["right", "left"] as const).map((side) => {
      const box = getNameBox(marker, side);
      const covered = markers.filter(
        ({ x, y }) =>
          x > box.left - MARKER_RADIUS &&
          x < box.right + MARKER_RADIUS &&
          y > box.top - MARKER_RADIUS &&
          y < box.bottom + MARKER_RADIUS,
      ).length;
      const isInside = box.left >= -POLAR_MAP_RADIUS && box.right <= POLAR_MAP_RADIUS;
      const isBlocked = placed.some((item) => isOverlapping(item.box, box));
      return { marker, side, box, covered, isFree: isInside && !isBlocked };
    });
    // 先選不超出地圖、不碰到其他名稱的，再選蓋住的標記比較少的一側
    const [best] = candidates.sort(
      (a, b) => Number(b.isFree) - Number(a.isFree) || a.covered - b.covered,
    );
    if (placed.length === 0 || (best.isFree && best.covered === 0)) placed.push(best);
  }
  return placed.map(({ marker, side }) => ({ ...marker, side }));
}
