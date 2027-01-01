import { describe, expect, test } from "vite-plus/test";

import { getEclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse } from "@/lib/astronomy/eclipses.server";
import { type CityId, resolveCity } from "@/lib/cities";

import { advance, getMoment } from "./simulation-moment";

function getSimulation(slug: string, cityId: CityId) {
  return getEclipseSimulation(findEclipse(slug)!, resolveCity(cityId))!;
}

describe("食相模擬的影格內插", () => {
  test("moment_keeps_distance_when_direction_flips", () => {
    const simulation = getSimulation("total-lunar-eclipse-2028-12-31", "taipei");
    const frame = simulation.frames[0];
    // 經過天頂時上方翻轉，前後兩格的影子在月亮的兩側
    const flipped = {
      ...simulation,
      frames: [
        { ...frame, x: 3, y: 0.1 },
        { ...frame, x: -3, y: 0.1 },
      ],
    };
    const { x, y } = getMoment(flipped, 0.5);

    expect(Math.hypot(x, y)).toBeCloseTo(Math.hypot(3, 0.1), 3);
    expect(y).toBeGreaterThan(2.9);
  });

  test("phase_names_depend_on_eclipse_type", () => {
    const getPhases = (slug: string, cityId: CityId) => {
      const simulation = getSimulation(slug, cityId);
      const steps = (simulation.frames.length - 1) * 2;
      const phases = Array.from(
        { length: steps + 1 },
        (_, step) => getMoment(simulation, step / 2).phase,
      );
      return phases.filter((phase, index) => phase !== phases[index - 1]);
    };

    expect(getPhases("annular-solar-eclipse-2028-01-26", "taipei")).toEqual([
      "before",
      "partialBegin",
      "partial",
      "totalBegin",
      "annular",
      "peak",
      "annular",
      "totalEnd",
      "partial",
      "partialEnd",
      "after",
    ]);
    // 初虧之前月亮已經在半影裡，不能說尚未開始
    const lunar = getPhases("total-lunar-eclipse-2028-12-31", "taipei");
    expect(lunar[0]).toBe("penumbral");
    expect(lunar).toContain("total");
    expect(lunar.at(-1)).toBe("penumbral");
  });

  test("playback_takes_12_seconds_and_lingers_on_totality", () => {
    const simulation = getSimulation("total-solar-eclipse-2027-08-02", "taipei");
    const last = simulation.frames.length - 1;
    const elapsed = 16;
    let total = 0;
    let totality = 0;
    for (let position = 0; position < last; position = advance(simulation, position, elapsed)) {
      total += elapsed;
      if (getMoment(simulation, position).coverage === 1) {
        totality += elapsed;
      }
    }

    expect(Math.abs(total - 12_000)).toBeLessThan(300);
    expect(Math.abs(totality - 3000)).toBeLessThan(200);
  });

  test("live_playback_slows_down_around_totality_contacts", () => {
    const getDuration = (slug: string, isLive: boolean, elapsed: number) => {
      const simulation = getSimulation(slug, "taipei");
      let total = 0;
      for (let at = 0; at < simulation.frames.length - 1; total += elapsed) {
        at = advance(simulation, at, elapsed, isLive);
      }
      return total;
    };
    // 食既與生光前後各 3.5 秒；每格時間很長時也不會整段跳過
    for (const elapsed of [16, 500]) {
      const extra =
        getDuration("total-solar-eclipse-2027-08-02", true, elapsed) -
        getDuration("total-solar-eclipse-2027-08-02", false, elapsed);
      expect(extra).toBeGreaterThan(6000);
      expect(extra).toBeLessThan(10_000);
    }
    // 月食與環食沒有鑽石環
    for (const slug of ["total-lunar-eclipse-2028-12-31", "annular-solar-eclipse-2030-06-01"]) {
      expect(getDuration(slug, true, 16)).toBe(getDuration(slug, false, 16));
    }
  });
});
