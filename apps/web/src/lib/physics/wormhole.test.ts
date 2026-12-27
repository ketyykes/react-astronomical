import { describe, expect, test } from "vite-plus/test";

import {
  buildDeflectionTable,
  getCriticalAngle,
  getTableIndex,
  integrateRay,
  traceRay,
  type DeflectionTable,
} from "./wormhole";

const DEG = Math.PI / 180;

// Carlson 橢圓積分 R_F，用來取得與數值積分無關的對照值
function carlsonRf(x: number, y: number, z: number): number {
  for (let i = 0; i < 60; i++) {
    const shift = Math.sqrt(x * y) + Math.sqrt(y * z) + Math.sqrt(z * x);
    x = (x + shift) / 4;
    y = (y + shift) / 4;
    z = (z + shift) / 4;
  }
  return 1 / Math.sqrt((x + y + z) / 3);
}

// φ = B·∫dl / √((1+l²)(1+l²−B²)) 的解析解；向內的光線要扣除觀察者外側那一段
function getExactAngle(position: number, viewAngle: number): number {
  const sin = Math.sin(viewAngle);
  const cos = Math.cos(viewAngle);
  const radiusSquared = 1 + position ** 2;
  const momentum = Math.sqrt(radiusSquared) * sin;
  const outer = carlsonRf(position ** 2, radiusSquared, radiusSquared * cos ** 2);
  if (cos <= 0) {
    return Math.PI - momentum * outer;
  }
  // 1 − B²，寫成乘積以保留臨界角附近的精度
  const barrier = (cos - position * sin) * (cos + position * sin);
  if (barrier > 0) {
    return momentum * (2 * carlsonRf(0, 1, barrier) - outer);
  }
  return Math.PI - momentum * (2 * carlsonRf(0, momentum ** 2, -barrier) - outer);
}

// 與著色器相同的查表方式：相鄰兩格線性內插
function sampleTable(table: DeflectionTable, viewAngle: number): number {
  const index = getTableIndex(table, viewAngle);
  const lower = Math.min(Math.floor(index), table.size - 2);
  const from = table.data[lower] ?? Number.NaN;
  const to = table.data[lower + 1] ?? Number.NaN;
  return from + (to - from) * (index - lower);
}

describe("wormhole", () => {
  test("critical_angle_matches_theory", () => {
    expect(getCriticalAngle(5) / DEG).toBeCloseTo(11.31, 2);
    expect(traceRay(5, 11.2 * DEG).side).toBe(-1);
    expect(traceRay(5, 11.4 * DEG).side).toBe(1);
  });

  test("rays_facing_away_are_not_deflected", () => {
    const { side, angle } = traceRay(5, Math.PI);

    expect(side).toBe(1);
    expect(angle).toBeCloseTo(Math.PI, 10);
  });

  test("throat_splits_view_in_half", () => {
    expect(traceRay(0, 89 * DEG).side).toBe(-1);
    expect(traceRay(0, 91 * DEG).side).toBe(1);
  });

  test("ray_through_center_goes_straight", () => {
    const { side, angle } = traceRay(5, 0);

    expect(side).toBe(-1);
    expect(angle).toBeCloseTo(0, 10);
  });

  test("null_condition_is_conserved", () => {
    for (const degrees of [1, 11.2, 11.4, 30, 90, 150]) {
      const { l, radialMomentum, angularMomentum } = integrateRay(5, degrees * DEG);
      const norm = radialMomentum ** 2 + angularMomentum ** 2 / (1 + l ** 2);

      expect(Math.abs(norm - 1)).toBeLessThan(1e-6);
    }
  });

  test("angles_match_elliptic_integral", () => {
    for (const position of [0, 0.3, 1, 5, 30, 1000]) {
      const critical = getCriticalAngle(position);
      const viewAngles = [0.2, 0.9, 0.999, 1.001, 1.1, 1.5].map((ratio) => ratio * critical);
      for (const viewAngle of [...viewAngles, 100 * DEG, 170 * DEG]) {
        const error = traceRay(position, viewAngle).angle - getExactAngle(position, viewAngle);

        expect(Math.abs(error) / DEG).toBeLessThan(0.05);
      }
    }
  });

  test("critical_ray_stays_finite", () => {
    for (const position of [0, 5, 1000]) {
      expect(Number.isFinite(traceRay(position, getCriticalAngle(position)).angle)).toBe(true);
    }
  });

  test("opposite_side_is_mirrored", () => {
    for (const degrees of [5, 20, 90, 160]) {
      expect(traceRay(-5, degrees * DEG)).toEqual(traceRay(5, degrees * DEG));
    }

    // 穿越喉部時中心方向反轉，同一視線的夾角由 α 變成 π − α，看到的天空必須連續
    const before = traceRay(1e-6, 60 * DEG);
    const after = traceRay(-1e-6, 120 * DEG);
    expect(before.side).toBe(-1);
    expect(after.side).toBe(1);
    expect(before.angle).toBeCloseTo(Math.PI - after.angle, 4);
  });

  test("distant_wormhole_leaves_view_unchanged", () => {
    for (const degrees of [5, 30, 60, 90, 120, 180]) {
      const { side, angle } = traceRay(1000, degrees * DEG);

      expect(side).toBe(1);
      expect(Math.abs(angle / DEG - degrees)).toBeLessThan(0.02);
    }
  });

  test("table_matches_direct_integration", () => {
    for (const position of [0, 0.5, 5, -5, 30]) {
      const table = buildDeflectionTable(position, 1024);
      const critical = getCriticalAngle(position);
      expect(table.data).toHaveLength(1024);
      expect(getTableIndex(table, 0)).toBeCloseTo(0);
      expect(getTableIndex(table, Math.PI)).toBeCloseTo(1023);

      for (let i = 0; i <= 700; i++) {
        const viewAngle = (Math.PI * i) / 700;
        // 只排除臨界角 0.1% 以內，遠小於一個像素
        if (Math.abs(viewAngle - critical) > critical * 1e-3) {
          const error = sampleTable(table, viewAngle) - traceRay(position, viewAngle).angle;

          expect(Math.abs(error) / DEG).toBeLessThan(0.5);
        }
      }
    }
  });

  test("table_halves_match_sides", () => {
    const table = buildDeflectionTable(5, 1024);

    for (const degrees of [0, 5, 11, 11.3]) {
      expect(getTableIndex(table, degrees * DEG)).toBeLessThanOrEqual(511);
    }
    for (const degrees of [11.32, 12, 90, 180]) {
      expect(getTableIndex(table, degrees * DEG)).toBeGreaterThanOrEqual(512);
    }
  });
});
