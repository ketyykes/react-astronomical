import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { getEclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";

import { getMoment } from "../simulation-moment";
import { getBeads, getRemainingLight } from "./beads";
import { getLimbProfile, LIMB_COLUMNS, LIMB_HEIGHT_STEP, LIMB_LOWEST, LIMB_ROWS } from "./limb";

const FLAT = Math.round(-LIMB_LOWEST / LIMB_HEIGHT_STEP);
const FACE = { longitude: 0, latitude: 0 };

test("flat_moon_has_round_profile", () => {
  const profile = getLimbProfile(new Uint8Array(LIMB_COLUMNS * LIMB_ROWS).fill(FLAT), FACE);
  expect(Math.max(...profile.map(Math.abs))).toBeLessThan(1e-4);
});

test("mountain_sits_at_its_position_angle", () => {
  // 東側（角度 90 度）的一座山，5 公里高
  const pixels = new Uint8Array(LIMB_COLUMNS * LIMB_ROWS).fill(FLAT);
  for (let row = 40; row < 48; row++) pixels[row * LIMB_COLUMNS + LIMB_COLUMNS / 4] = FLAT + 62;
  const profile = getLimbProfile(pixels, FACE);
  expect(profile.indexOf(Math.max(...profile))).toBe(LIMB_COLUMNS / 4);
  expect(Math.max(...profile) * 1737.4).toBeCloseTo(5, 0);
});

test("light_leaks_through_the_valley", () => {
  const profile = new Float32Array(LIMB_COLUMNS);
  // 月面北方順時針 90 度的山谷；月面再順時針轉 90 度，就在畫面正下方
  profile.fill(-0.01, 355, 366);
  const moon = { x: 0, y: 0, coverRadius: 1.003 };
  const right = getBeads(profile, { ...moon, moonAngle: 0 })!;
  const below = getBeads(profile, { ...moon, moonAngle: Math.PI / 2 })!;

  expect(right.beads).toHaveLength(1);
  expect(right.beads[0].x).toBeCloseTo(1, 2);
  expect(below.beads[0].y).toBeCloseTo(-1, 2);
  expect(right.light).toBeGreaterThan(0);
  expect(getBeads(new Float32Array(LIMB_COLUMNS), { ...moon, moonAngle: 0 })!.light).toBe(0);
});

test("uncovered_sun_has_no_beads", () => {
  const profile = new Float32Array(LIMB_COLUMNS);
  expect(getBeads(profile, { x: 1.5, y: 0, coverRadius: 1.03, moonAngle: 0 })).toBeNull();
});

test("last_light_disappears_at_second_contact", () => {
  const file = fileURLToPath(new URL("../../../assets/moon/limb.webp", import.meta.url));
  const pixels = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "gray", "-"],
    { maxBuffer: 1 << 24 },
  );
  const eclipse = findEclipse("total-solar-eclipse-2027-08-02")!;
  const simulation = getEclipseSimulation(eclipse, resolveCity("taipei"))!;
  const profile = getLimbProfile(pixels, simulation.moon);
  const begin = simulation.events.find(({ key }) => key === "totalBegin")!.index;
  const getLight = (position: number) => {
    const moment = getMoment(simulation, position);
    const moonAngle = ((moment.north + simulation.moon.tilt) * Math.PI) / 180;
    return getBeads(profile, { ...moment, coverRadius: simulation.coverRadius, moonAngle })!;
  };

  let position = begin - 0.3;
  while (getLight(position).light > 0) position += 0.002;
  const gap =
    getMoment(simulation, position).time.getTime() - getMoment(simulation, begin).time.getTime();
  expect(Math.abs(gap)).toBeLessThan(5000);

  // 光量一路平順地減少，天空才不會突然變暗
  let previous = null;
  for (let at = begin - 8; at < begin; at += 0.05) {
    const { coverage } = getMoment(simulation, at);
    const light = getRemainingLight(1 - coverage, getLight(at)?.light);
    if (previous !== null) expect(Math.abs(previous - light)).toBeLessThan(0.006);
    previous = light;
  }

  // 太陽最後消失在月亮來的方向的對面
  const { beads } = getLight(begin - 0.05);
  const { x, y } = getMoment(simulation, begin);
  expect(beads[0].x * x + beads[0].y * y).toBeLessThan(0);
});
