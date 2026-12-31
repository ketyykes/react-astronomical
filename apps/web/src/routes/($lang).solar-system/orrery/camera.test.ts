import { describe, expect, test } from "vite-plus/test";

import { mixPose, overheadPose, panoramaPose, project } from "./camera";

describe("orrery camera", () => {
  test("overhead view matches the flat map", () => {
    // 俯瞰圖的 x 向右、y 向下，黃經逆時針增加
    const point = project(overheadPose, [40, 25, 0]);
    expect(point.x).toBeCloseTo(40);
    expect(point.y).toBeCloseTo(-25);
    expect(point.scale).toBeCloseTo(1);
  });

  test("tilted view shows the near side larger and lower", () => {
    const pose = panoramaPose({ yaw: 0, pitch: 0.5 });
    const near = project(pose, [0, -50, 0]);
    const far = project(pose, [0, 50, 0]);
    expect(near.y).toBeGreaterThan(0);
    expect(far.y).toBeLessThan(0);
    expect(near.scale).toBeGreaterThan(far.scale);
    // 高於黃道面的點畫在上方
    expect(project(pose, [0, 0, 5]).y).toBeLessThan(0);
  });

  test("yaw turns the view around the sun", () => {
    const pose = panoramaPose({ yaw: Math.PI / 2, pitch: Math.PI / 2 });
    const point = project(pose, [0, 30, 0]);
    expect(point.x).toBeCloseTo(30);
    expect(point.y).toBeCloseTo(0);
  });

  test("mixing poses starts and ends exactly", () => {
    const end = panoramaPose({ yaw: 1, pitch: 0.5 });
    expect(mixPose(overheadPose, end, 0)).toEqual(overheadPose);
    const mixed = mixPose(overheadPose, end, 1);
    expect(mixed.yaw).toBeCloseTo(end.yaw);
    expect(mixed.pitch).toBeCloseTo(end.pitch);
    expect(mixed.distance).toBeCloseTo(end.distance);
  });

  test("points behind the camera are not visible", () => {
    const close = { ...panoramaPose({ yaw: 0, pitch: 0 }), distance: 10 };
    expect(project(close, [0, -50, 0]).scale).toBe(0);
  });
});
