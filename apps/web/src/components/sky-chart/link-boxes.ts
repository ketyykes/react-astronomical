import { type Box, getBox, type PlacedLabel } from "./place-labels";

// 文字很小，連結四周加寬到容易點的大小；以字級的倍數表示
export const PADDING = 0.72;

export interface LinkBox {
  label: PlacedLabel;
  // 文字本身的範圍
  text: Box;
  // 可以點的範圍
  box: Box;
}

/**
 * 星座名稱的連結範圍，以星圖座標為單位。名稱排得很密時只加寬到兩個名稱的正中間，
 * 點在哪個名稱上就會到哪個星座
 */
export function getLinkBoxes(labels: PlacedLabel[], fontSize: number): LinkBox[] {
  const padding = fontSize * PADDING;
  const links = labels.map((label) => {
    const text = getBox(label, fontSize);
    const box = {
      left: text.left - padding,
      right: text.right + padding,
      top: text.top - padding,
      bottom: text.bottom + padding,
    };
    return { label, text, box };
  });

  for (const [index, a] of links.entries()) {
    for (const b of links.slice(index + 1)) {
      separate(a, b);
    }
  }
  return links;
}

// 文字彼此不重疊，因此左右或上下至少有一個方向是分開的；由間隔較大的方向縮到兩者的正中間
function separate(a: LinkBox, b: LinkBox) {
  const [left, right] = a.text.left <= b.text.left ? [a, b] : [b, a];
  const [upper, lower] = a.text.top <= b.text.top ? [a, b] : [b, a];
  const gapX = right.text.left - left.text.right;
  const gapY = lower.text.top - upper.text.bottom;

  if (gapX > gapY) {
    const middle = left.text.right + gapX / 2;
    left.box.right = Math.min(left.box.right, middle);
    right.box.left = Math.max(right.box.left, middle);
  } else {
    const middle = upper.text.bottom + gapY / 2;
    upper.box.bottom = Math.min(upper.box.bottom, middle);
    lower.box.top = Math.max(lower.box.top, middle);
  }
}
