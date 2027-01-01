import { expect, test } from "vite-plus/test";

import { MARS_PLACES } from "../mars-places";
import {
  FAR_CENTER_DISTANCE,
  getCamera,
  getFarPose,
  getFocalLength,
  getNearness,
  mixPose,
  PHOTO_POSE,
  PLACE_POSES,
  turnPose,
} from "./camera";

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

test("whole_planet_is_centered_with_north_up", () => {
  const { position, forward, up, right } = getCamera(getFarPose({ latitude: 0, longitude: 90 }));
  expect(position[1]).toBeCloseTo(FAR_CENTER_DISTANCE);
  expect(forward[1]).toBeCloseTo(-1);
  expect(up[2]).toBeCloseTo(1);
  // 北方朝上時，右邊是東方：經度 90 度的東方是 -x
  expect(right[0]).toBeCloseTo(-1);
});

test("focal_length_keeps_planet_at_disc_size", () => {
  // 鏡頭看到的火星邊緣，視角的正切乘上焦距就是圖上的半徑
  const tangent = 1 / Math.sqrt(FAR_CENTER_DISTANCE ** 2 - 1);
  expect(getFocalLength(240) * tangent).toBeCloseTo(240);
});

test("camera_looks_at_the_place", () => {
  for (const id of MARS_PLACES) {
    const pose = PLACE_POSES[id];
    const { position, forward, up, right } = getCamera(pose);
    const target = getCamera({ ...pose, pitch: 0, distance: 0 }).position;
    const hit = position.map((value, axis) => value + forward[axis] * pose.distance);
    for (const axis of [0, 1, 2]) expect(hit[axis]).toBeCloseTo(target[axis]);
    expect(dot(forward, up)).toBeCloseTo(0);
    expect(dot(forward, right)).toBeCloseTo(0);
    expect(getNearness(pose)).toBeGreaterThan(0.9);
  }
});

test("flights_stay_above_ground", () => {
  const poses = [PHOTO_POSE, ...MARS_PLACES.map((id) => PLACE_POSES[id])];
  for (const from of poses) {
    for (const to of poses) {
      const start = mixPose(from, to, 0);
      const end = mixPose(from, to, 1);
      expect(start.distance).toBeCloseTo(from.distance);
      expect(end.distance).toBeCloseTo(to.distance);
      expect(end.latitude).toBeCloseTo(to.latitude);
      for (let ratio = 0; ratio <= 1; ratio += 0.05) {
        const { position } = getCamera(mixPose(from, to, ratio));
        // 放大 3 倍後最高的山約是半徑的 1.9%
        expect(Math.hypot(...position)).toBeGreaterThan(1.03);
      }
    }
  }
});

test("turning_whole_planet_follows_pointer_and_stops_before_poles", () => {
  const pose = getFarPose({ latitude: 20, longitude: 10 });
  const turned = turnPose(pose, false, Math.PI / 6, Math.PI);
  expect(turned.longitude).toBeCloseTo(40);
  expect(turned.latitude).toBe(75);
  expect(turned.distance).toBe(pose.distance);
});

test("near_ground_follows_pointer_when_looking_around", () => {
  const pose = PLACE_POSES.hellas;
  const { position, right, up } = getCamera(pose);
  // 比畫面中央靠近鏡頭的地面
  const ground = getCamera({ ...pose, distance: 0, latitude: pose.latitude - 8 }).position;
  const getOffset = (camera: ReturnType<typeof getCamera>, axis: "right" | "up") =>
    dot(
      ground.map((value, index) => value - camera.position[index]),
      camera[axis],
    );
  const before = {
    right: dot(
      ground.map((v, i) => v - position[i]),
      right,
    ),
    up: dot(
      ground.map((v, i) => v - position[i]),
      up,
    ),
  };
  // 往右拖是負的 yaw，往下拖是正的 pitch（見 useTurnDrag）
  const dragged = getCamera(turnPose(pose, true, -0.1, 0));
  expect(getOffset(dragged, "right")).toBeGreaterThan(before.right);
  expect(turnPose(pose, true, 0, 0.1).pitch).toBeLessThan(pose.pitch);
});

test("returning_to_same_place_does_not_climb", () => {
  const near = PLACE_POSES.olympus;
  const leaving = { ...near, distance: 0.65 };
  for (let ratio = 0; ratio <= 1; ratio += 0.1) {
    expect(mixPose(leaving, near, ratio).distance).toBeLessThanOrEqual(0.66);
  }
});
