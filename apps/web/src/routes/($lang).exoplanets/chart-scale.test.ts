import { expect, test } from "vite-plus/test";

import {
  findNearest,
  findNext,
  getPosition,
  LIQUID_WATER_STARLIGHT,
  SOLAR_SYSTEM,
} from "./chart-scale";

const SIZE = { width: 600, height: 450 };

function createPoint(id: string, starlight: number | null, radius: number | null) {
  return { id, starlight, radius };
}

test("chart_positions_follow_log_axes", () => {
  const earth = getPosition({ starlight: 1, radius: 1 });
  const venus = getPosition({ starlight: 1.91, radius: 0.949 });
  const jupiter = getPosition({ starlight: 0.037, radius: 11.21 });
  // 星光愈強愈左邊，愈大愈上面
  expect(venus.x).toBeLessThan(earth.x);
  expect(jupiter.x).toBeGreaterThan(earth.x);
  expect(jupiter.y).toBeLessThan(earth.y);
  // 對數軸：每 10 倍的距離相同
  const step = earth.x - getPosition({ starlight: 10, radius: 1 }).x;
  expect(getPosition({ starlight: 0.1, radius: 1 }).x - earth.x).toBeCloseTo(step, 10);
  expect(getPosition({ starlight: 100, radius: 1 }).x).toBeCloseTo(earth.x - 2 * step, 10);

  // 資料中的最大與最小值都在圖內
  for (const point of [
    { starlight: 636_352, radius: 0.31 },
    { starlight: 0.0001, radius: 77.3 },
  ]) {
    const { x, y } = getPosition(point);
    expect(Math.min(x, y)).toBeGreaterThan(0);
    expect(Math.max(x, y)).toBeLessThan(1);
  }

  // 太陽系八顆行星；地球在液態水的範圍裡，水星與木星不在
  const values = SOLAR_SYSTEM.map(({ id, starlight, radius }) => [
    id,
    Number(starlight.toPrecision(2)),
    radius,
  ]);
  expect(values).toEqual([
    ["mercury", 6.7, 0.383],
    ["venus", 1.9, 0.949],
    ["earth", 1, 1],
    ["mars", 0.43, 0.532],
    ["jupiter", 0.037, 11.21],
    ["saturn", 0.011, 9.45],
    ["uranus", 0.0027, 4.01],
    ["neptune", 0.0011, 3.88],
  ]);
  // 說明文字寫 0.2 到 1.8 倍
  expect(LIQUID_WATER_STARLIGHT).toEqual([0.2, 1.8]);
  const [min, max] = LIQUID_WATER_STARLIGHT;
  const inside = SOLAR_SYSTEM.filter(({ starlight }) => starlight > min && starlight < max);
  expect(inside.map(({ id }) => id)).toEqual(["earth", "mars"]);

  // 點選圖上的位置會找到那一顆；太遠時不選
  const points = [
    createPoint("earth", 1, 1),
    createPoint("hot", 1000, 1.2),
    createPoint("big", 1, 10),
    createPoint("unknown", null, 1),
  ];
  const target = { x: earth.x * SIZE.width + 6, y: earth.y * SIZE.height - 5 };
  expect(findNearest(points, target, SIZE)?.id).toBe("earth");
  expect(findNearest(points, { x: target.x + 60, y: target.y }, SIZE)).toBeNull();

  // 方向鍵移到那個方向最近的點，沒有時留在原處
  expect(findNext(points, points[0], "ArrowLeft", SIZE)?.id).toBe("hot");
  expect(findNext(points, points[0], "ArrowUp", SIZE)?.id).toBe("big");
  expect(findNext(points, points[0], "ArrowRight", SIZE)).toBeNull();
  // 目前的行星不在圖上時，從地球的位置開始
  expect(findNext(points, points[3], "ArrowUp", SIZE)?.id).toBe("big");
});
