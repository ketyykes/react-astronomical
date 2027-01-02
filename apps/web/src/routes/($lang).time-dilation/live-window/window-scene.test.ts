import { describe, expect, test } from "vite-plus/test";

import {
  advanceFlight,
  type FlightState,
  getForwardShift,
  getShipAxes,
  getShownAngle,
  getWindowAxes,
  HEADINGS,
  mixSpeed,
  placeForward,
  startMotion,
  turnFlight,
  turnView,
} from "./window-scene";

describe("光行差", () => {
  test("front_half_of_the_sky_shrinks_to_the_known_angle", () => {
    // 原本在正側面的星，看起來的角度餘弦就是速度
    expect(getShownAngle(90, 0)).toBeCloseTo(90);
    expect(getShownAngle(90, 0.9)).toBeCloseTo(25.84, 2);
    expect(getShownAngle(90, 0.99)).toBeCloseTo(8.11, 2);
    expect(getShownAngle(0, 0.9)).toBe(0);
    expect(getShownAngle(180, 0.9)).toBeCloseTo(180);
  });

  test("light_ahead_is_shifted_by_the_known_factor", () => {
    expect(getForwardShift(0)).toBe(1);
    expect(getForwardShift(0.6)).toBeCloseTo(2);
    expect(getForwardShift(0.9)).toBeCloseTo(4.36, 2);
  });
});

test("speed_changes_without_reaching_light_speed", () => {
  expect(mixSpeed(0, 0.99, 0)).toBe(0);
  expect(mixSpeed(0, 0.99, 1)).toBeCloseTo(0.99, 10);
  expect(mixSpeed(0, 0.999999, 0.5)).toBeLessThan(0.999999);
  expect(mixSpeed(0.9, 0.99, 0.5)).toBeGreaterThan(0.9);
});

describe("鏡頭", () => {
  const dot = (a: number[], b: number[]) =>
    a.reduce((sum, value, axis) => sum + value * b[axis], 0);

  test("looking_ahead_points_at_the_destination_with_north_up", () => {
    for (const heading of Object.values(HEADINGS)) {
      const axes = getWindowAxes(heading, { yaw: 0, pitch: 0 });
      const [right, up, forward] = getShipAxes(heading);
      expect(dot(axes.slice(6), forward)).toBeCloseTo(-1);
      expect(dot(axes.slice(0, 3), right)).toBeCloseTo(1);
      expect(dot(axes.slice(3, 6), up)).toBeCloseTo(1);
      expect(up[2]).toBeGreaterThan(0);
      // 從裡面看天球，赤經較大的星在左邊
      const [ra, dec] = heading.map((value) => (value * Math.PI) / 180);
      const east = [
        Math.cos(dec) * Math.cos(ra + 0.1),
        Math.cos(dec) * Math.sin(ra + 0.1),
        Math.sin(dec),
      ];
      expect(dot(east, right)).toBeLessThan(0);
    }
  });

  test("turning_right_moves_the_destination_left", () => {
    expect(placeForward({ yaw: 0, pitch: 0 })).toEqual({ x: -0, y: 0 });
    expect(placeForward({ yaw: 20, pitch: 0 })!.x).toBeLessThan(0);
    // 抬頭時目的地往下移；y 往下為正
    expect(placeForward({ yaw: 0, pitch: 20 })!.y).toBeGreaterThan(0);
    expect(placeForward({ yaw: 180, pitch: 0 })).toBeNull();
    expect(turnView({ yaw: 170, pitch: 0 }, Math.PI / 9, 0).yaw).toBeCloseTo(-170);
    expect(turnView({ yaw: 0, pitch: 70 }, 0, 1).pitch).toBe(80);
  });
});

describe("速度與方向的變化", () => {
  const still = { flight: { beta: 0.9, view: { yaw: 0, pitch: 0 } }, motion: null };

  test("turning_while_accelerating_keeps_both", () => {
    let state: FlightState = startMotion(still, { beta: 0.99 }, 1000);
    state = advanceFlight(state, 300);
    state = turnFlight(state, 0.5, 0.1);
    const { yaw, pitch } = state.flight.view;
    expect(yaw).toBeCloseTo((0.5 * 180) / Math.PI);
    state = advanceFlight(state, 300);
    expect(state.flight.view).toEqual({ yaw, pitch });
    expect(state.flight.beta).toBeGreaterThan(0.95);
    state = advanceFlight(state, 500);
    expect(state).toEqual({ flight: { beta: 0.99, view: { yaw, pitch } }, motion: null });
  });

  test("looking_back_takes_the_shorter_way", () => {
    for (const [yaw, end] of [
      [-96, -180],
      [96, 180],
      [-176, -180],
    ]) {
      const from = { flight: { beta: 0.9, view: { yaw, pitch: 0 } }, motion: null };
      const { motion } = startMotion(from, { view: { yaw: 180, pitch: 0 } }, 1000);
      expect(motion!.to.view.yaw).toBeCloseTo(end);
    }
  });
});
