import { expect, test } from "vite-plus/test";

import { getCamera } from "@/lib/webgl/lens-renderer";

import { START_VIEW, turnView, type OrbitView } from "./orbit-view";

/** 盤面離觀察者最近的一點，在新視角的畫面上往右與往上移動多少 */
function getNearSideShift(from: OrbitView, to: OrbitView) {
  const near = [-3 * Math.sin(from.azimuth), 0, -3 * Math.cos(from.azimuth)];
  const project = ({ azimuth, elevation }: OrbitView) => {
    const camera = getCamera(azimuth, (-elevation * Math.PI) / 180);
    const dot = (axis: number) =>
      near.reduce((sum, value, i) => sum + value * (camera[axis * 3 + i] ?? Number.NaN), 0);
    return { right: dot(0), up: dot(1) };
  };
  return {
    right: project(to).right - project(from).right,
    up: project(to).up - project(from).up,
  };
}

test("near_side_of_disk_follows_pointer", () => {
  // LiveFigure 傳入的轉動量：往右拖曳為負、往下拖曳為正
  const draggedRight = turnView(START_VIEW, -0.2, 0);
  expect(getNearSideShift(START_VIEW, draggedRight).right).toBeGreaterThan(0.1);

  const draggedDown = turnView(START_VIEW, 0, 0.2);
  expect(getNearSideShift(START_VIEW, draggedDown).up).toBeLessThan(-0.1);
});
