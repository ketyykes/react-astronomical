import { describe, expect, test } from "vite-plus/test";

import {
  getLaunchWindows,
  getNextOppositions,
  getOrbitSamples,
  type OrbitSample,
} from "@/lib/astronomy/mars.server";
import { KM_PER_AU } from "@/lib/astronomy/probes";

const DAY = 86_400_000;
const FROM = new Date("2026-12-28T00:00:00Z");

// 依時間線性內插兩顆行星的位置，再算出平面上的連線距離（公里）
function getDistanceKm(samples: OrbitSample[], time: Date): number {
  const index = samples.findIndex((sample) => Date.parse(sample.time) > time.getTime());
  const start = samples[index - 1];
  const end = samples[index];
  const ratio =
    (time.getTime() - Date.parse(start.time)) / (Date.parse(end.time) - Date.parse(start.time));

  const [earth, mars] = (["earth", "mars"] as const).map((planet) => {
    const turn = ((end[planet].longitude - start[planet].longitude + 540) % 360) - 180;
    const angle = ((start[planet].longitude + turn * ratio) * Math.PI) / 180;
    const radius =
      start[planet].distanceAu + (end[planet].distanceAu - start[planet].distanceAu) * ratio;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });

  return Math.hypot(mars[0] - earth[0], mars[1] - earth[1]) * KM_PER_AU;
}

describe("火星天文計算", () => {
  test("next_opposition_matches_reference", () => {
    const [next] = getNextOppositions(FROM, 1);

    expect(next.time.toISOString().slice(0, 10)).toBe("2027-02-19");
    expect(Math.abs(next.distanceKm - 101_000_000) / 101_000_000).toBeLessThan(0.01);
  });

  test("launch_windows_repeat_every_26_months", () => {
    const windows = getLaunchWindows(new Date("2027-02-01T00:00:00Z"), 3);

    expect(windows).toHaveLength(3);
    expect(windows[0].date.getTime()).toBeGreaterThanOrEqual(Date.parse("2028-11-01T00:00:00Z"));
    expect(windows[0].date.getTime()).toBeLessThan(Date.parse("2029-03-01T00:00:00Z"));

    for (const [i, { date, arrival }] of windows.entries()) {
      const flightDays = (arrival.getTime() - date.getTime()) / DAY;
      expect(flightDays).toBeGreaterThanOrEqual(250);
      expect(flightDays).toBeLessThanOrEqual(270);

      if (i > 0) {
        const months = (date.getTime() - windows[i - 1].date.getTime()) / (DAY * 30.44);
        expect(months).toBeGreaterThanOrEqual(24);
        expect(months).toBeLessThanOrEqual(28);
      }
    }
  });

  test("orbit_samples_match_distance_at_opposition", () => {
    const samples = getOrbitSamples(FROM, 3, 5);
    const oppositions = getNextOppositions(FROM, 2);

    for (const { time, distanceKm } of oppositions) {
      expect(Math.abs(getDistanceKm(samples, time) - distanceKm) / distanceKm).toBeLessThan(0.01);
    }
    expect(JSON.stringify(samples).length).toBeLessThan(25 * 1024);
  });
});
