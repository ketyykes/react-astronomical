import { expect, test } from "vite-plus/test";

import { getPlanetAxes, type Vector3 } from "@/lib/webgl/planet-axes";

import { getSunDirection, turnVector } from "./planet-scene";

const dot = (a: Vector3, b: Vector3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** 表面上某個地點的方向 */
function getPoint(axes: Vector3[], latitude: number, longitude: number): Vector3 {
  const [lat, lon] = [(latitude * Math.PI) / 180, (longitude * Math.PI) / 180];
  const local = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  return [0, 1, 2].map((i) =>
    axes.reduce((sum, axis, index) => sum + axis[i] * local[index], 0),
  ) as Vector3;
}

test("pole_follows_angle_and_tilt", () => {
  // 北極朝畫面右方，並往我們這一側傾斜 30 度
  const [, , pole] = getPlanetAxes({ axisAngle: 90, axisTilt: 30, longitude: 0 });
  expect(pole[0]).toBeCloseTo(Math.cos(Math.PI / 6));
  expect(pole[1]).toBeCloseTo(0);
  expect(pole[2]).toBeCloseTo(0.5);
});

test("facing_longitude_is_in_the_middle_and_east_is_right", () => {
  const axes = getPlanetAxes({ axisAngle: 0, axisTilt: -12, longitude: 75 });
  // 南極朝地球 12 度時，正中央是南緯 12 度
  getPoint(axes, -12, 75).forEach((value, i) => expect(value).toBeCloseTo([0, 0, 1][i]));
  // 北方朝上時，行星的東邊在畫面右方，和看地球儀相同
  expect(getPoint(axes, 0, 95)[0]).toBeGreaterThan(0.3);
  // 三個軸互相垂直
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [0, 2],
  ]) {
    expect(dot(axes[a], axes[b])).toBeCloseTo(0);
  }
});

test("sun_direction_gives_the_phase_and_side", () => {
  // 照亮一半、亮的一側朝右
  getSunDirection({ sunAngle: 90, illumination: 0.5 }).forEach((value, i) =>
    expect(value).toBeCloseTo([1, 0, 0][i]),
  );
  // 全亮時太陽在我們背後
  expect(getSunDirection({ sunAngle: 20, illumination: 1 })[2]).toBeCloseTo(1);
  // 月牙時太陽在行星的另一側，亮的一側朝下
  const crescent = getSunDirection({ sunAngle: 180, illumination: 0.1 });
  expect(crescent[1]).toBeLessThan(0);
  expect(crescent[2]).toBeCloseTo(-0.8);
});

test("surface_follows_the_drag", () => {
  const front: Vector3 = [0, 0, 1];
  // 往右拖曳（yaw 為負）時正面往右，往下拖曳（pitch 為正）時正面往下
  expect(turnVector(front, { yaw: -0.3, pitch: 0 })[0]).toBeGreaterThan(0);
  expect(turnVector(front, { yaw: 0, pitch: 0.3 })[1]).toBeLessThan(0);
  expect(turnVector(front, { yaw: 0, pitch: 0 })).toEqual(front);
});
