import { expect, test } from "vite-plus/test";

import { getLinkBoxes } from "./link-boxes";
import type { PlacedLabel } from "./place-labels";

const FONT_SIZE = 7.4;
// 320 寬的手機上，邊長 230 的星圖寬 288 像素
const PIXELS_PER_UNIT = 288 / 230;

function createLabel(id: string, text: string, x: number, y: number): PlacedLabel {
  return { id, text, x, y, kind: "constellation", anchor: "middle" };
}

test("isolated_link_is_large_enough_to_tap", () => {
  const [{ box }] = getLinkBoxes([createLabel("ori", "獵戶座", 0, 0)], FONT_SIZE);
  expect((box.right - box.left) * PIXELS_PER_UNIT).toBeGreaterThanOrEqual(24);
  expect((box.bottom - box.top) * PIXELS_PER_UNIT).toBeGreaterThanOrEqual(24);
});

test("crowded_links_shrink_without_covering_text", () => {
  // 上下緊鄰、左右緊鄰與斜角各一
  const links = getLinkBoxes(
    [
      createLabel("cen", "半人馬座", 0, 0),
      createLabel("cru", "南十字座", -2, 9.5),
      createLabel("mus", "蒼蠅座", 28, 1),
      createLabel("car", "船底座", 27, -9),
    ],
    FONT_SIZE,
  );
  for (const [index, { box, text }] of links.entries()) {
    expect(box.left).toBeLessThanOrEqual(text.left);
    expect(box.right).toBeGreaterThanOrEqual(text.right);
    expect(box.top).toBeLessThanOrEqual(text.top);
    expect(box.bottom).toBeGreaterThanOrEqual(text.bottom);
    for (const other of links.slice(index + 1)) {
      const isApart =
        box.right <= other.box.left + 1e-9 ||
        other.box.right <= box.left + 1e-9 ||
        box.bottom <= other.box.top + 1e-9 ||
        other.box.bottom <= box.top + 1e-9;
      expect(isApart, `${index}`).toBe(true);
    }
  }
});
