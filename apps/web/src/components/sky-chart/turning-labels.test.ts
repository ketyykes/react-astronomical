import { expect, test } from "vite-plus/test";

import { type ChartLabel, getBox, type PlacedLabel, placeLabels } from "./place-labels";
import { getTurningLabels, getTurningLinkBoxes } from "./turning-labels";

const FONT_SIZE = 7.4;

function place(labels: ChartLabel[]) {
  return getTurningLabels(labels, placeLabels(labels, [], FONT_SIZE), FONT_SIZE);
}

// 星圖順時針轉 degrees 度後，文字在畫面上的範圍
function getScreenBox(label: PlacedLabel, degrees: number) {
  const { x, y, pivot = { x, y } } = label;
  const turn = (degrees * Math.PI) / 180;
  const pivotX = pivot.x * Math.cos(turn) - pivot.y * Math.sin(turn);
  const pivotY = pivot.x * Math.sin(turn) + pivot.y * Math.cos(turn);
  return getBox({ ...label, x: pivotX + x - pivot.x, y: pivotY + y - pivot.y }, FONT_SIZE);
}

test("turning_labels_never_overlap", () => {
  // 北方在上時上下錯開，轉 90 度後變成左右相鄰就會重疊；放不下的省略，保留前面的
  const stacked = ["獵戶座", "金牛座", "雙子座", "御夫座", "英仙座"].map((text, index) => {
    return { id: text, kind: "constellation" as const, text, x: 0, y: index * 10 - 20 };
  });
  expect(placeLabels(stacked, [], FONT_SIZE)).toHaveLength(5);
  const kept = place(stacked);
  expect(kept[0].id).toBe("獵戶座");
  expect(kept.length).toBeGreaterThan(1);
  expect(kept.length).toBeLessThan(5);
  for (let degrees = 0; degrees < 360; degrees += 15) {
    const boxes = kept.map((label) => getScreenBox(label, degrees));
    for (const [index, one] of boxes.entries()) {
      for (const other of boxes.slice(index + 1)) {
        const isApart =
          one.right <= other.left + 1e-9 ||
          other.right <= one.left + 1e-9 ||
          one.bottom <= other.top + 1e-9 ||
          other.bottom <= one.top + 1e-9;
        expect(isApart, `${degrees}`).toBe(true);
      }
    }
  }

  // 靠近地平線的行星一定會顯示，文字往天頂移，轉到任何角度都留在圓內
  const [venus] = place([{ id: "venus", kind: "body", text: "金星", x: 0, y: 97 }]);
  expect(venus.pivot).toEqual({ x: venus.x, y: venus.y });
  expect(venus.x).toBeCloseTo(0);
  expect(venus.y).toBeLessThan(88);

  // 三個天體靠在一起時，名稱散開到互相不重疊的位置
  const cluster = place([
    { id: "moon", kind: "body", text: "月亮", x: 0, y: 40 },
    { id: "mars", kind: "body", text: "火星", x: -7, y: 38 },
    { id: "jupiter", kind: "body", text: "木星", x: 6, y: 37 },
  ]);
  const offsets = cluster.map(({ x, y, anchor, pivot }) => {
    return `${anchor} ${Math.sign(x - pivot!.x)} ${Math.sign(y - pivot!.y)}`;
  });
  expect(new Set(offsets).size).toBe(3);

  // 靠近地平線、又靠在一起的行星，名稱也要散開，而且不蓋住任何一個天體
  const low: ChartLabel[] = [
    { id: "venus", kind: "body", text: "金星", x: 0, y: 95 },
    { id: "mars", kind: "body", text: "火星", x: 7, y: 93 },
  ];
  const [first, second] = place(low);
  for (let degrees = 0; degrees < 360; degrees += 15) {
    const [one, other] = [first, second].map((label) => getScreenBox(label, degrees));
    const gap = Math.max(
      other.left - one.right,
      one.left - other.right,
      other.top - one.bottom,
      one.top - other.bottom,
    );
    // 範圍含上下的留白，重疊不到 2 單位（約四分之一個字）時文字沒有碰到
    expect(gap, `${degrees}`).toBeGreaterThan(-2);
    for (const { x, y } of low) {
      const turn = (degrees * Math.PI) / 180;
      const pointX = x * Math.cos(turn) - y * Math.sin(turn);
      const pointY = x * Math.sin(turn) + y * Math.cos(turn);
      for (const { left, right, top, bottom } of [one, other]) {
        const isCovered = pointX > left && pointX < right && pointY > top && pointY < bottom;
        expect(isCovered, `${degrees}`).toBe(false);
      }
    }
  }

  // 其他天體的名稱維持在天體的同一側，轉軸是天體本身
  const [vega] = place([{ id: "vega", kind: "star", text: "織女星", x: 10, y: 20 }]);
  expect(vega).toMatchObject({ x: 13.5, y: 20, anchor: "start", pivot: { x: 10, y: 20 } });
});

test("turning_link_boxes_do_not_overlap", () => {
  const labels: PlacedLabel[] = [0, 29].map((y) => {
    return { id: `c${y}`, kind: "constellation", text: "獵戶座", x: 0, y, anchor: "middle" };
  });
  const turning = getTurningLabels(labels, labels, FONT_SIZE);
  expect(turning).toHaveLength(2);
  // 轉 90 度後左右相鄰，中心相距 29、各寬三個字，各自最多加寬到正中間
  const gap = 29 - 3 * FONT_SIZE;

  const [{ text, box }] = getTurningLinkBoxes(turning, FONT_SIZE);
  expect(text.left - box.left).toBeGreaterThan(0);
  expect(text.left - box.left).toBeLessThanOrEqual(gap / 2);
  // 四周加寬相同，以連結中心旋轉時文字仍在原位
  expect(box.left + box.right).toBeCloseTo(0);
  expect(box.top + box.bottom).toBeCloseTo(0);
});
