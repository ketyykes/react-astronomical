import { describe, expect, test } from "vite-plus/test";

import { buildBlackHoleTable, traceRay, type BlackHoleTable } from "./black-hole";
import { getTableIndex } from "./wormhole";

const DEG = Math.PI / 180;
const DISK = { inner: 3, outer: 12 };
const ROWS = 256;
const COLUMNS = 128;

// 解析解：sin α = (3√3/2)(rs/r)√(1 − rs/r)
function getShadowAngle(distance: number): number {
  return Math.asin((1.5 * Math.sqrt(3) * Math.sqrt(1 - 1 / distance)) / distance);
}

// 與著色器相同的查表方式：列與欄各自線性內插，超過光線終點時停在終點（視界或無窮遠）
function sampleRadius(table: BlackHoleTable, viewAngle: number, phi: number): number {
  const half = table.size / 2;
  const isCaptured = viewAngle < table.criticalAngle;
  const row = getTableIndex(table, viewAngle);
  const top = Math.min(Math.floor(row), isCaptured ? half - 2 : table.size - 2);
  const mixRows = (read: (index: number) => number) =>
    read(top) + (read(top + 1) - read(top)) * (row - top);

  const angle = mixRows((index) => table.data[index] ?? Number.NaN);
  const endAngle = isCaptured ? angle : Math.PI - angle;
  const column = Math.min(phi / endAngle, 1) * (table.columns - 1);
  const left = Math.min(Math.floor(column), table.columns - 2);
  const inverseRadius = mixRows((index) => {
    const from = table.inverseRadii[index * table.columns + left] ?? Number.NaN;
    const to = table.inverseRadii[index * table.columns + left + 1] ?? Number.NaN;
    return from + (to - from) * (column - left);
  });
  return 1 / inverseRadius;
}

// 對照用：以極小的等距步長積分 u″ = −u + 1.5u²，回傳 φ 處的 1/r
function integrateInverseRadius(distance: number, viewAngle: number, phi: number): number {
  const steps = 20000;
  const h = phi / steps;
  let u = 1 / distance;
  let v = (u * Math.sqrt(1 - u)) / Math.tan(viewAngle);
  const getForce = (value: number) => 1.5 * value * value - value;
  // 速度 Verlet
  for (let i = 0; i < steps && u > 0 && u < 1; i++) {
    const middle = v + (h / 2) * getForce(u);
    u += h * middle;
    v = middle + (h / 2) * getForce(u);
  }
  return u;
}

describe("black hole", () => {
  test("shadow_matches_analytic_angle", () => {
    for (const distance of [4, 6, 10, 20, 50]) {
      let captured = 0;
      let escaped = Math.PI / 2;
      while (escaped - captured > 1e-7) {
        const middle = (captured + escaped) / 2;
        if (traceRay(distance, middle).isCaptured) {
          captured = middle;
        } else {
          escaped = middle;
        }
      }
      const { criticalAngle } = buildBlackHoleTable(distance, ROWS, COLUMNS);

      expect(Math.abs(captured - getShadowAngle(distance)) / DEG).toBeLessThan(0.001);
      expect(Math.abs(criticalAngle - getShadowAngle(distance)) / DEG).toBeLessThan(0.001);
    }
    // 10 rs 處手算為 14.27 度
    expect(buildBlackHoleTable(10, ROWS, COLUMNS).criticalAngle / DEG).toBeCloseTo(14.27, 2);
  });

  test("weak_deflection_approaches_einstein", () => {
    const impact = 100;
    // 觀察者夠遠時，沒有偏折的光線在 φ = π − viewAngle 抵達無窮遠
    const distance = 1e5;
    const viewAngle = Math.asin((impact * Math.sqrt(1 - 1 / distance)) / distance);
    const { isCaptured, endAngle } = traceRay(distance, viewAngle);
    const deflection = endAngle - (Math.PI - viewAngle);

    expect(isCaptured).toBe(false);
    expect(Math.abs(deflection / (2 / impact) - 1)).toBeLessThan(0.05);
  });

  test("rays_hit_disk_behind_black_hole", () => {
    const distance = 30;
    const elevation = 5 * DEG;
    const table = buildBlackHoleTable(distance, ROWS, COLUMNS);
    const isOnDisk = (radius: number) => radius > DISK.inner && radius < DISK.outer;
    const outside = Array.from(
      { length: 400 },
      (_, i) => table.criticalAngle * (1.001 + (i / 400) * 1.5),
    );

    // 往上的視線在 φ = π − 仰角 穿過黑洞後方的盤面
    expect(outside.some((angle) => isOnDisk(sampleRadius(table, angle, Math.PI - elevation)))).toBe(
      true,
    );
    // 往下的視線先在 φ = 仰角 穿過前方的盤面高度（此處在盤面之外），再於 π + 仰角 碰到後方盤面的底側
    expect(
      outside.some(
        (angle) =>
          !isOnDisk(sampleRadius(table, angle, elevation)) &&
          isOnDisk(sampleRadius(table, angle, Math.PI + elevation)),
      ),
    ).toBe(true);
  });

  test("table_matches_traced_rays", () => {
    for (const distance of [4, 8, 15, 50]) {
      const table = buildBlackHoleTable(distance, ROWS, COLUMNS);
      expect(table.data).toHaveLength(ROWS);
      expect(table.inverseRadii).toHaveLength(ROWS * COLUMNS);

      const ratios = [0.05, 0.3, 0.7, 0.95, 0.99, 1.005, 1.02, 1.1, 1.5, 2.5, 4];
      for (const ratio of ratios) {
        const viewAngle = ratio * table.criticalAngle;
        for (let phi = 0.05; phi < 3 * Math.PI; phi += 0.1) {
          const expected = 1 / integrateInverseRadius(distance, viewAngle, phi);
          if (expected > DISK.inner && expected < DISK.outer) {
            const error = sampleRadius(table, viewAngle, phi) / expected - 1;

            expect(Math.abs(error)).toBeLessThan(0.01);
          }
        }
      }
    }
  });

  test("table_angles_match_traced_rays", () => {
    for (const distance of [4, 15, 50]) {
      const { data, criticalAngle } = buildBlackHoleTable(distance, ROWS, COLUMNS);
      const isRising = (values: Float32Array) =>
        values.every((value, i) => i === 0 || value > (values[i - 1] ?? Number.NaN));

      // 著色器以二分搜尋反查星點位置，兩半都必須單調遞增
      expect(isRising(data.subarray(0, ROWS / 2))).toBe(true);
      expect(isRising(data.subarray(ROWS / 2))).toBe(true);
      expect(data[0]).toBeCloseTo(0, 4);
      expect(data[ROWS - 1]).toBeCloseTo(Math.PI, 4);
      // 光子環：最靠近臨界角的光線至少繞行一圈半，足以第三次穿過盤面
      expect(data[ROWS / 2 - 1]).toBeGreaterThan(3 * Math.PI);
      expect(Math.PI - (data[ROWS / 2] ?? Number.NaN)).toBeGreaterThan(3 * Math.PI);
      expect(traceRay(distance, criticalAngle * 0.9).isCaptured).toBe(true);
    }
  });
});
