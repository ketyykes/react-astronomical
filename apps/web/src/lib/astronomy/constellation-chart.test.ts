import { Constellation } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import {
  type ConstellationChart,
  getConstellationChart,
  getFinderChart,
} from "@/lib/astronomy/constellation-chart.server";
import constellationData from "@/lib/astronomy/constellation-data.json";
import { CONSTELLATION_IDS, type IauConstellationId } from "@/lib/astronomy/constellation-ids";
import { CONSTELLATIONS, getConstellation } from "@/lib/astronomy/constellations.server";
import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";

// 拆成一條一條的折線
function readLines(path: string): ChartPoint[][] {
  return path
    .split("M")
    .filter(Boolean)
    .map((line) =>
      [...line.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({
        x: Number(x),
        y: Number(y),
      })),
    );
}

// 不經過投影，直接由資料檔的座標求兩點的角距（度）
function getSeparations(line: string): number[] {
  const values = line.split(" ").map((value) => Number(value) * (Math.PI / 180));
  return Array.from({ length: values.length / 2 - 1 }, (_, index) => {
    const [ra1, dec1, ra2, dec2] = values.slice(index * 2, index * 2 + 4);
    const cos =
      Math.sin(dec1) * Math.sin(dec2) + Math.cos(dec1) * Math.cos(dec2) * Math.cos(ra1 - ra2);
    return Math.acos(Math.min(1, cos)) / (Math.PI / 180);
  });
}

// 由圖上的位置反推天球座標，再查該處屬於哪個星座
function getConstellationAt(
  id: string,
  { radiusDegrees }: ConstellationChart,
  { x, y }: ChartPoint,
) {
  const degree = Math.PI / 180;
  const { rightAscension, declination } = getConstellation(id)!;
  const dec0 = declination * degree;
  const scale = Math.tan((radiusDegrees / 2) * degree) / 100;
  const distance = 2 * Math.atan(Math.hypot(x, y) * scale);
  // 由北往東（左）量
  const bearing = Math.atan2(-x, -y);
  const dec = Math.asin(
    Math.sin(dec0) * Math.cos(distance) + Math.cos(dec0) * Math.sin(distance) * Math.cos(bearing),
  );
  const ra = Math.atan2(
    Math.sin(bearing) * Math.sin(distance) * Math.cos(dec0),
    Math.cos(distance) - Math.sin(dec0) * Math.sin(dec),
  );
  const hours = (rightAscension / 15 + ra / degree / 15 + 24) % 24;
  return Constellation(hours, dec / degree).symbol.toLowerCase();
}

describe("星座的星圖", () => {
  test("every_constellation_chart_names_a_neighbor", () => {
    const missing = CONSTELLATION_IDS.filter(
      (id) => getConstellationChart(id).neighborLabels.length === 0,
    );
    expect(missing).toEqual([]);

    // 只在需要時放大範圍，星座仍佔圖的四成以上
    for (const { id, radius } of constellationData.constellations) {
      const { radiusDegrees } = getConstellationChart(id as IauConstellationId);
      expect(radiusDegrees, id).toBeLessThanOrEqual(Math.max(16, radius * 2.2));
    }
  });

  test("constellation_chart_fits_whole_shape", () => {
    for (const id of CONSTELLATION_IDS) {
      const chart = getConstellationChart(id);
      const lines = readLines(chart.lines);
      const { stars } = getConstellation(id)!;

      expect(lines.length, id).toBeGreaterThan(0);
      for (const { x, y } of lines.flat()) {
        // 四周留邊，標籤才放得下
        expect(Math.hypot(x, y), id).toBeLessThanOrEqual(90);
      }
      // 清單上的亮星都在圖上
      expect(chart.brightStars.map((star) => star.id)).toEqual(stars.map((star) => star.id));
      for (const { x, y } of chart.brightStars) {
        expect(Math.hypot(x, y), id).toBeLessThanOrEqual(90);
      }
      expect(chart.stars.map(({ magnitude }) => magnitude)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(readLines(chart.stars.map(({ path }) => path).join("")).length, id).toBeGreaterThan(8);

      // 其他內容裁到圓內
      const others = [chart.neighborLines, chart.boundary, ...chart.stars.map(({ path }) => path)];
      for (const { x, y } of [...others.flatMap(readLines).flat(), ...chart.neighborLabels]) {
        expect(Math.hypot(x, y), id).toBeLessThanOrEqual(100);
      }
      expect(chart.neighborLabels.map((label) => label.id)).not.toContain(id);
    }
  });

  test("constellation_lines_keep_true_length", () => {
    // 天極附近與跨赤經 0 度的線段若橫跨畫面，長度會與實際角距不成比例
    for (const { id, lines } of constellationData.constellations) {
      const chart = getConstellationChart(id as IauConstellationId);
      const drawn = readLines(chart.lines).flatMap((line) =>
        line.slice(1).map((to, index) => Math.hypot(to.x - line[index].x, to.y - line[index].y)),
      );
      const separations = lines.flatMap(getSeparations);

      expect(drawn.length, id).toBe(separations.length);
      for (const [index, separation] of separations.entries()) {
        const expected = (separation / chart.radiusDegrees) * 100;
        expect(drawn[index], id).toBeGreaterThan(expected * 0.75 - 0.3);
        expect(drawn[index], id).toBeLessThan(expected * 1.25 + 0.3);
      }
    }
  });

  test("constellation_chart_has_north_up_and_east_left", () => {
    const getStar = (chart: ReturnType<typeof getConstellationChart>, id: string) =>
      chart.brightStars.find((star) => star.id === id)!;
    const orion = getConstellationChart("ori");
    const betelgeuse = getStar(orion, "betelgeuse");
    const rigel = getStar(orion, "rigel");

    // 參宿四在東北、參宿七在西南
    expect(betelgeuse.x).toBeLessThan(rigel.x);
    expect(betelgeuse.y).toBeLessThan(rigel.y);
    // 每條連線的端點都落在恆星上
    const stars = new Set(
      readLines(orion.stars.map(({ path }) => path).join("")).map(([{ x, y }]) => `${x} ${y}`),
    );
    const missing = readLines(orion.lines)
      .flat()
      .filter(({ x, y }) => !stars.has(`${x} ${y}`));
    expect(missing).toEqual([]);
    expect(orion.neighborLabels.map(({ id }) => id)).toEqual(
      expect.arrayContaining(["tau", "gem", "mon"]),
    );
  });

  test("neighbor_labels_stay_in_their_own_constellation", () => {
    for (const id of CONSTELLATION_IDS) {
      const chart = getConstellationChart(id);
      for (const label of chart.neighborLabels) {
        expect(getConstellationAt(id, chart, label), `${id} 圖上的 ${label.id}`).toBe(label.id);
      }
    }

    const getLabelIds = (id: IauConstellationId) =>
      getConstellationChart(id).neighborLabels.map((label) => label.id);
    expect(getLabelIds("oph")).toContain("ser");
    expect(getLabelIds("for")).toContain("eri");
    expect(getLabelIds("sex")).toContain("hya");
    expect(getLabelIds("psc")).toContain("tri");
  });

  test("constellation_charts_have_enough_background_stars", () => {
    const counts = CONSTELLATIONS.map(({ id }) => {
      const { stars } = getConstellationChart(id);
      return readLines(stars.map(({ path }) => path).join("")).length;
    });

    expect(Math.min(...counts)).toBeGreaterThan(8);
    expect(Math.max(...counts)).toBeLessThan(900);
  });
});

test("finder_chart_is_centered_and_turned", () => {
  // 參宿四的位置，獵戶座在圖的範圍內
  const betelgeuse = { rightAscension: 88.793, declination: 7.407 };
  const northUp = getFinderChart(betelgeuse, 0, 12);
  const [brightest] = northUp.namedStars;
  // 最亮的有名恆星就是參宿四，在正中央
  expect(Math.hypot(brightest.x, brightest.y)).toBeLessThan(0.5);
  expect(northUp.constellations.map(({ id }) => id)).toContain("ori");
  expect(northUp.lines).not.toBe("");

  // 參宿五在參宿四的西南方（北朝上時在右下），天北極轉到右邊時跟著順時針轉 90 度
  const bellatrix = CONSTELLATIONS.find(({ id }) => id === "ori")!.stars.find(
    ({ rightAscension }) => Math.abs(rightAscension - 81.28) < 0.1,
  )!;
  const find = (chart: typeof northUp) => chart.namedStars.find(({ id }) => id === bellatrix.id)!;
  const before = find(northUp);
  expect(before.x).toBeGreaterThan(0);
  expect(before.y).toBeGreaterThan(0);
  const after = find(getFinderChart(betelgeuse, 90, 12));
  expect(after.x).toBeCloseTo(-before.y, 0);
  expect(after.y).toBeCloseTo(before.x, 0);
  // 兩星相距約 7.5 度，圖的半徑是 12 度
  expect((Math.hypot(before.x, before.y) / 100) * 12).toBeCloseTo(7.5, 0);
});
