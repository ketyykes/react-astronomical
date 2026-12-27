import { describe, expect, test } from "vite-plus/test";

import { type ChartLabel, type PlacedLabel, placeLabels } from "./place-labels";

const FONT_SIZE = 7.4;
const CHART_RADIUS = 100;

function createLabel(id: string, x: number, y: number, kind: ChartLabel["kind"]): ChartLabel {
  return { id, text: id, x, y, kind };
}

// 拉丁字母的字寬以 0.62 個字級估計
function getTextBox({ x, y, text, anchor }: PlacedLabel) {
  const width = text.length * 0.62 * FONT_SIZE;
  const left = { start: x, middle: x - width / 2, end: x - width }[anchor];
  return { left, right: left + width, top: y - FONT_SIZE * 0.6, bottom: y + FONT_SIZE * 0.6 };
}

// 文字方框離圓心最遠的角
function getFarthestCorner(label: PlacedLabel) {
  const { left, right, top, bottom } = getTextBox(label);
  return Math.hypot(
    Math.max(Math.abs(left), Math.abs(right)),
    Math.max(Math.abs(top), Math.abs(bottom)),
  );
}

// 文字中央到天體的距離
function getCenterDistance(label: PlacedLabel, { x, y }: ChartLabel) {
  const { left, right } = getTextBox(label);
  return Math.hypot((left + right) / 2 - x, label.y - y);
}

function placeMercury(x: number, y: number, others: ChartLabel[] = []) {
  const labels = [createLabel("Mercury", x, y, "body"), ...others];
  return placeLabels(labels, [], FONT_SIZE).find(({ id }) => id === "Mercury")!;
}

describe("星圖標籤", () => {
  test("planet_labels_stay_inside_chart", () => {
    // 右緣行星的右、左、下、上四個位置都有其他天體
    const label = placeMercury(75, 0, [
      createLabel("a", 90, 0, "star"),
      createLabel("b", 60, 0, "star"),
      createLabel("c", 75, 7, "star"),
      createLabel("d", 75, -7, "star"),
    ]);

    expect(getFarthestCorner(label)).toBeLessThanOrEqual(CHART_RADIUS);
  });

  test("crowded_planet_labels_do_not_cover_each_other", () => {
    // 2027-10-02T09:00Z 的台北：月亮、水星與火星擠在西側地平線附近
    const bodies = [
      createLabel("Moon", 84, 38, "body"),
      createLabel("Mercury", 90, 31, "body"),
      createLabel("Mars", 65, 37, "body"),
    ];
    const placed = placeLabels(bodies, [], FONT_SIZE);

    for (const label of placed) {
      const box = getTextBox(label);
      const obstacles = [
        ...placed.filter(({ id }) => id !== label.id).map(getTextBox),
        ...bodies.map(({ x, y }) => ({ left: x, right: x, top: y, bottom: y })),
      ];
      const covered = obstacles.filter(
        (other) =>
          box.left < other.right &&
          other.left < box.right &&
          box.top < other.bottom &&
          other.top < box.bottom,
      );
      expect(covered, label.id).toEqual([]);
    }
  });

  test("planet_label_faces_center_when_no_position_fits", () => {
    // 斜角邊緣：四個位置都超出標籤範圍
    expect(placeMercury(69, 69).anchor).toBe("end");
    expect(placeMercury(-69, 69).anchor).toBe("start");
  });

  test("track_labels_avoid_path_and_each_other", () => {
    // 三條路徑：接近水平且通過天頂、低仰角的短路徑、貼近地平線右下角
    const tracks = [
      [-30, -6, -15, -3, 0, 0, 15, 3, 30, 6],
      [-20, 80, -12, 82, -4, 83, 4, 83, 12, 82],
      [70, 45, 66, 50, 62, 55, 57, 60, 52, 64],
    ].map((values) =>
      values.flatMap((x, index) => (index % 2 === 0 ? [{ x, y: values[index + 1] }] : [])),
    );

    for (const track of tracks) {
      const markers = [track[2], track[0], track[4]].map(({ x, y }, index) =>
        createLabel(`19:0${index}`, x, y, "track"),
      );
      // 行星緊鄰最高點，標籤仍要讓開路徑與時刻
      const planet = createLabel("Venus", track[2].x + 4, track[2].y - 4, "body");
      const placed = placeLabels([...markers, planet], [], FONT_SIZE, track);
      expect(placed).toHaveLength(4);

      for (const label of placed) {
        const box = getTextBox(label);
        expect(getFarthestCorner(label), label.id).toBeLessThanOrEqual(CHART_RADIUS);
        const obstacles = [
          ...placed.filter(({ id }) => id !== label.id).map(getTextBox),
          ...track.map(({ x, y }) => ({ left: x, right: x, top: y, bottom: y })),
        ];
        const covered = obstacles.filter(
          (other) =>
            box.left < other.right &&
            other.left < box.right &&
            box.top < other.bottom &&
            other.top < box.bottom,
        );
        expect(covered, label.id).toEqual([]);
      }
    }
  });

  test("track_label_is_not_closer_to_another_marker", () => {
    // 兩個標記很近；起點右側雖然放得下，文字中央卻離終點更近
    const start = createLabel("20:50", 0, 0, "track");
    const end = createLabel("20:51", 10, 8, "track");
    const [label] = placeLabels([start, end], [], FONT_SIZE);

    const { left, right } = getTextBox(label);
    const center = (left + right) / 2;
    expect(label.id).toBe(start.id);
    expect(Math.hypot(center - start.x, label.y - start.y)).toBeLessThan(
      Math.hypot(center - end.x, label.y - end.y),
    );
  });

  test("body_label_is_not_closer_to_another_body", () => {
    // 金星在月亮右下方：月亮右側雖然放得下，文字中央卻離金星更近
    const moon = createLabel("Moon", 0, 0, "body");
    const venus = createLabel("Venus", 10, 8, "body");
    const [label] = placeLabels([moon, venus], [], FONT_SIZE);

    expect(label.id).toBe(moon.id);
    expect(getCenterDistance(label, moon)).toBeLessThan(getCenterDistance(label, venus));
  });

  test("body_labels_in_fallback_positions_do_not_swap", () => {
    // 2027-01-03T21:12Z 的台南：過境終點、月亮與金星擠在一起，月亮的四個位置都放不下
    const track = [
      { x: -66, y: 26.8 },
      { x: -69.7, y: 37.3 },
      { x: -71.8, y: 43.3 },
    ];
    const end = createLabel("05:15", -71.8, 43.3, "track");
    const moon = createLabel("Moon", -57.5, 46, "body");
    const venus = createLabel("Venus", -54.2, 33.7, "body");
    const placed = placeLabels([end, moon, venus], [], FONT_SIZE, track);

    for (const [body, other] of [
      [moon, venus],
      [venus, moon],
    ]) {
      const label = placed.find(({ id }) => id === body.id)!;
      expect(getCenterDistance(label, body), body.id).toBeLessThan(getCenterDistance(label, other));
    }
  });
});
