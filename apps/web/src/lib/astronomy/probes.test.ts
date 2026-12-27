import { describe, expect, test } from "vite-plus/test";

import { KM_PER_AU } from "@/lib/astronomy/constants";
import { PROBES, type ProbeId } from "@/lib/astronomy/probes";
import { getProbeStatuses } from "@/lib/astronomy/probes.server";

function getStatus(date: Date, id: ProbeId) {
  return getProbeStatuses(date).find((status) => status.id === id)!;
}

describe("深空探測器", () => {
  test("probe_distance_matches_horizons", () => {
    // JPL Horizons 2029-07-01 航海家一號日心座標（AU）
    const reference = Math.hypot(-33.35849107037608, -174.4185617891623, 38.489956336125);
    const { sunDistanceKm } = getStatus(new Date("2029-07-01T00:00:00Z"), "voyager-1");

    expect(Math.abs(sunDistanceKm / KM_PER_AU - reference)).toBeLessThan(0.01);
  });

  test("earth_distance_varies_through_year", () => {
    const distances = Array.from(
      { length: 12 },
      (_, month) =>
        getStatus(new Date(Date.UTC(2027, month, 1)), "voyager-1").earthDistanceKm / KM_PER_AU,
    );

    expect(Math.max(...distances) - Math.min(...distances)).toBeGreaterThan(1);
  });

  test("probe_light_time_is_distance_over_light_speed", () => {
    const statuses = getProbeStatuses(new Date("2026-12-28T00:00:00Z"));

    expect(statuses).toHaveLength(PROBES.length);
    for (const { earthDistanceKm, lightTimeSeconds } of statuses) {
      expect(lightTimeSeconds).toBeCloseTo(earthDistanceKm / 299_792.458, 6);
    }
    const distances = statuses.map(({ earthDistanceKm }) => earthDistanceKm);
    expect(distances).toEqual([...distances].sort((a, b) => b - a));
  });

  test("probe_distance_rates_match_finite_difference", () => {
    // 外推、內插各取一個時刻
    for (const iso of ["2026-12-28T00:00:00Z", "2029-07-01T00:00:00Z", "2033-03-01T00:00:00Z"]) {
      const now = new Date(iso);
      const later = new Date(now.getTime() + 60_000);

      for (const status of getProbeStatuses(now)) {
        const next = getStatus(later, status.id);
        expect((next.sunDistanceKm - status.sunDistanceKm) / 60).toBeCloseTo(status.sunRateKmS, 3);
        expect((next.earthDistanceKm - status.earthDistanceKm) / 60).toBeCloseTo(
          status.earthRateKmS,
          2,
        );
      }
    }
  });
});
