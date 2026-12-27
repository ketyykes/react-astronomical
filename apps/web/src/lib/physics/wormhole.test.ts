import { describe, expect, test } from "vite-plus/test";

import {
  buildDeflectionTable,
  getCriticalAngle,
  getTableIndex,
  traceRay,
  type DeflectionTable,
} from "./wormhole";

const DEG = Math.PI / 180;

// 每步的仿射參數為 STEP × r：喉部附近步長小，遠處自動放大
const STEP = 0.05;
// 恰為臨界角的光線會無限繞行喉部，以步數上限停止；一般光線約 300 步
const MAX_STEPS = 2000;

// 直接對運動方程式做數值積分，作為與解析解無關的對照
function integrateRay(
  position: number,
  viewAngle: number,
): { l: number; phi: number; radialMomentum: number; angularMomentum: number } {
  // 度規對 l 對稱，一律把觀察者放在正側
  let l = Math.abs(position);
  let p = -Math.cos(viewAngle);
  let phi = 0;
  const angularMomentum = Math.sqrt(1 + l * l) * Math.sin(viewAngle);
  const momentumSquared = angularMomentum * angularMomentum;
  const farDistance = 2 * l + 50;

  // 四階 Runge–Kutta；迴圈展開以避免每步配置陣列
  for (let i = 0; i < MAX_STEPS && Math.abs(l) < farDistance; i++) {
    let r2 = 1 + l * l;
    const h = STEP * Math.sqrt(r2);

    const l1 = p;
    const phi1 = angularMomentum / r2;
    const p1 = (momentumSquared * l) / (r2 * r2);

    let nextL = l + (h / 2) * l1;
    r2 = 1 + nextL * nextL;
    const l2 = p + (h / 2) * p1;
    const phi2 = angularMomentum / r2;
    const p2 = (momentumSquared * nextL) / (r2 * r2);

    nextL = l + (h / 2) * l2;
    r2 = 1 + nextL * nextL;
    const l3 = p + (h / 2) * p2;
    const phi3 = angularMomentum / r2;
    const p3 = (momentumSquared * nextL) / (r2 * r2);

    nextL = l + h * l3;
    r2 = 1 + nextL * nextL;
    const l4 = p + h * p3;
    const phi4 = angularMomentum / r2;
    const p4 = (momentumSquared * nextL) / (r2 * r2);

    l += (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    phi += (h / 6) * (phi1 + 2 * phi2 + 2 * phi3 + phi4);
    p += (h / 6) * (p1 + 2 * p2 + 2 * p3 + p4);
  }

  return { l, phi, radialMomentum: p, angularMomentum };
}

function getIntegratedAngle(position: number, viewAngle: number): number {
  const { l, phi, angularMomentum } = integrateRay(position, viewAngle);
  // 停止處之外視為平直空間，剩餘的方位角為 asin(B/r)
  const finalPhi = phi + Math.asin(Math.min(1, angularMomentum / Math.sqrt(1 + l * l)));
  if (l < 0) {
    return finalPhi;
  }
  return Math.PI - finalPhi;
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
        const error = traceRay(position, viewAngle).angle - getIntegratedAngle(position, viewAngle);

        expect(Math.abs(error) / DEG).toBeLessThan(0.05);
      }
    }
  });

  test("throat_angles_match_known_values", () => {
    // 觀察者在喉部時 angle = sin α·K(sin α)，K 為第一類完全橢圓積分，數值取自函數表
    expect(traceRay(0, 30 * DEG).angle).toBeCloseTo(0.5 * 1.685750354812596, 12);
    expect(traceRay(0, 45 * DEG).angle).toBeCloseTo(Math.SQRT1_2 * 1.854074677301372, 12);
  });

  test("critical_ray_stays_finite", () => {
    // 2 與 1000 的 1 − B² 恰好算出 0
    for (const position of [0, 2, 5, 1000]) {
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
