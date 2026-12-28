import { describe, expect, test } from "vite-plus/test";

import { BLACK_HOLES, getFallFacts } from "./black-hole-fall";

const STANDARD_GRAVITY = 9.80665;

function getFactsById(id: string) {
  const blackHole = BLACK_HOLES.find((item) => item.id === id);
  if (!blackHole) {
    throw new Error(`找不到黑洞 ${id}`);
  }
  return getFallFacts(blackHole.solarMasses);
}

// 相對誤差
function getError(actual: number, expected: number): number {
  return Math.abs(actual / expected - 1);
}

describe("black hole fall", () => {
  test("fall_facts_match_known_values", () => {
    // 手算：GM☉/c² = 1.47663 公里、GM☉/c³ = 4.92549 微秒
    const stellar = getFactsById("ten-solar-masses");
    expect(stellar.horizonRadius / 1000).toBeCloseTo(29.53, 2);
    // 2GMh/rs³ = 2 × 1.32712e21 × 1.7 / 29532.5³
    expect(getError(stellar.horizonTide, 1.7518e8)).toBeLessThan(1e-3);
    expect(stellar.isIntactAtHorizon).toBe(false);
    expect(stellar.breakupRadius).toBeGreaterThan(stellar.horizonRadius);
    // π × 49.2549 微秒
    expect(getError(stellar.maxTimeToCenter, 1.54739e-4)).toBeLessThan(1e-3);

    // M87*：65 億倍太陽質量，視界約 192 億公里（約 128 天文單位），27.9 小時抵達中心
    const m87 = getFactsById("m87");
    expect(getError(m87.horizonRadius, 1.91962e13)).toBeLessThan(1e-3);
    expect(getError(m87.horizonTide, 4.1464e-10)).toBeLessThan(1e-3);
    expect(m87.horizonTide / STANDARD_GRAVITY).toBeLessThan(1e-6);
    expect(m87.isIntactAtHorizon).toBe(true);
    expect(m87.breakupRadius).toBeLessThan(m87.horizonRadius);
    expect(m87.maxTimeToCenter / 3600).toBeCloseTo(27.94, 1);
  });

  test("black_holes_have_sources", () => {
    for (const { id, solarMasses, massRange, lightYears, sources } of BLACK_HOLES) {
      if (id === "ten-solar-masses") {
        // 典型例子不是特定天體，沒有觀測值
        expect([massRange, lightYears]).toEqual([null, null]);
        continue;
      }
      expect(massRange?.[0]).toBeLessThan(solarMasses);
      expect(massRange?.[1]).toBeGreaterThan(solarMasses);
      expect(lightYears).toBeGreaterThan(0);
      expect(sources.length).toBeGreaterThan(0);
    }
  });
});
