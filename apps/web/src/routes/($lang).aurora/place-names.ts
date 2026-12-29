import { POLAR_MAP_RADIUS } from "@/lib/aurora/polar-map";

// 地圖最窄時的字級（地圖的單位），polar-map.tsx 的樣式改變時也要改；較寬時字比較小，不會更擠
const FONT_SIZE = 42;
// 名稱離標記中心多遠，與標記的半徑
const OFFSET = 0.75 * FONT_SIZE;
const MARKER_RADIUS = 0.35 * FONT_SIZE;
// 所選地點的兩側都有其他標記時，名稱往下或往上移這麼多，再以引線連到標記
const SHIFTS = [0, 45, -45, 70, -70];

interface MapMarker {
  id: string;
  name: string;
  x: number;
  y: number;
}

interface Position {
  side: "left" | "right";
  // 往下移多少（地圖的單位），負值是往上；0 代表就在標記旁邊
  shift: number;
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
export function getNameBox({ name, x, y }: Omit<MapMarker, "id">, { side, shift }: Position): Box {
  const width = getTextWidth(name);
  const left = side === "left" ? x - OFFSET - width : x + OFFSET;
  const middle = y + shift;
  return {
    left,
    right: left + width,
    top: middle - FONT_SIZE / 2,
    bottom: middle + FONT_SIZE / 2,
  };
}

/** 名稱會不會蓋住標記 */
export function isMarkerCovered({ left, right, top, bottom }: Box, { x, y }: MapMarker): boolean {
  return (
    x > left - MARKER_RADIUS &&
    x < right + MARKER_RADIUS &&
    y > top - MARKER_RADIUS &&
    y < bottom + MARKER_RADIUS
  );
}

const isOverlapping = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * 決定地圖上要寫哪些名稱、寫在標記的哪一側。order 是要寫名稱的地點，愈前面愈優先，第一個（所選的）一定會寫，
 * 旁邊放不下時移到空的地方；其他的會碰到已經寫上的名稱或蓋住標記時就不寫
 */
export function placeNames<T extends MapMarker>(markers: T[], order: T["id"][]): (T & Position)[] {
  const placed: { marker: T; position: Position; box: Box }[] = [];

  for (const [index, id] of order.entries()) {
    const marker = markers.find((item) => item.id === id);
    if (!marker) continue;

    const candidates = (index === 0 ? SHIFTS : [0]).flatMap((shift) =>
      (["right", "left"] as const).map((side) => ({ side, shift })),
    );
    const free = candidates.find((position) => {
      const box = getNameBox(marker, position);
      return (
        box.left >= -POLAR_MAP_RADIUS &&
        box.right <= POLAR_MAP_RADIUS &&
        !markers.some((other) => isMarkerCovered(box, other)) &&
        !placed.some((item) => isOverlapping(item.box, box))
      );
    });
    // 地點增加後連所選的都放不下時，仍寫在右邊
    const position = free ?? (index === 0 ? candidates[0] : null);
    if (position) placed.push({ marker, position, box: getNameBox(marker, position) });
  }
  return placed.map(({ marker, position }) => ({ ...marker, ...position }));
}
