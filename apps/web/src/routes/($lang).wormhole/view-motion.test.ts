import { expect, test } from "vite-plus/test";

import {
  advance,
  getMotionView,
  getPosition,
  getSliderValue,
  SLIDER_LIMIT,
  START_VIEW,
  turnView,
  type Motion,
} from "./view-motion";

test("slider_maps_to_both_sides", () => {
  expect(getPosition(-SLIDER_LIMIT)).toBeCloseTo(8, 10);
  expect(getPosition(0)).toBeCloseTo(0, 10);
  expect(getPosition(SLIDER_LIMIT)).toBeCloseTo(-8, 10);
  expect(getPosition(START_VIEW.slider)).toBeCloseTo(3.6, 1);
  expect(getPosition(getSliderValue(4))).toBeCloseTo(-4, 10);
});

test("travel_ends_facing_wormhole_from_other_side", () => {
  const travel = (from: Motion["from"], progress: number) =>
    getMotionView({ kind: "travel", from, progress, isSteered: false });

  // 出發前背對蟲洞並抬頭，穿過喉部時已經面向前方
  const start = { slider: -40, yaw: 3, pitch: 0.5 };
  expect(travel(start, 0)).toEqual(start);
  const middle = travel(start, 0.4);
  expect(middle.yaw).toBeCloseTo(0, 10);
  expect(middle.pitch).toBeCloseTo(0, 10);

  const arrived = travel(start, 1);
  expect(arrived.slider).toBe(-START_VIEW.slider);
  expect(arrived.yaw).toBeCloseTo(Math.PI, 10);

  // 穿越回來後回到一開始的畫面，方向可以多轉一圈
  const returned = travel(arrived, 1);
  expect(returned.slider).toBe(START_VIEW.slider);
  expect(Math.cos(returned.yaw)).toBeCloseTo(1, 10);
  expect(returned.pitch).toBeCloseTo(0, 10);
});

test("turn_takes_shortest_way_to_wormhole", () => {
  const turned = getMotionView({
    kind: "turn",
    from: { slider: 30, yaw: -2.5, pitch: -1 },
    progress: 1,
    isSteered: false,
  });
  expect(turned).toEqual({ slider: 30, yaw: -Math.PI, pitch: 0 });
});

test("dragging_during_travel_keeps_chosen_heading", () => {
  const travel = { kind: "travel", from: START_VIEW, progress: 0, isSteered: false } as const;
  const halfway = advance({ view: START_VIEW, motion: travel }, 4000);
  const dragged = turnView(halfway, -0.5, 0.2);
  const arrived = advance(dragged, 8000);

  expect(arrived.motion).toBeNull();
  expect(arrived.view).toEqual({ ...dragged.view, slider: -START_VIEW.slider });
});
