import { expect, test } from "vite-plus/test";

import { getTurn, isDaylit, project, turnView, unproject } from "./globe-view";

const POINTS = [
  { latitude: 0.67, longitude: 23.47 },
  { latitude: -45.46, longitude: 177.59 },
  { latitude: 14.6, longitude: -179.9 },
  { latitude: -89.9, longitude: 40 },
  { latitude: 84.8, longitude: -150 },
];

test("globe_projection_round_trips", () => {
  for (const center of POINTS) {
    // 選取的地點在正中央
    const middle = project(center, center);
    expect(middle.x).toBeCloseTo(0, 9);
    expect(middle.y).toBeCloseTo(0, 9);
    expect(middle.depth).toBeCloseTo(1, 9);

    for (const point of POINTS) {
      const { x, y, depth } = project(point, center);
      expect(x * x + y * y + depth * depth).toBeCloseTo(1, 9);
      if (depth > 0.001) {
        // 用兩點的投影比對，兩極與換日線的經度才不會誤判
        const back = project(unproject(x, y, center)!, center);
        expect(back.x).toBeCloseTo(x, 6);
        expect(back.y).toBeCloseTo(y, 6);
      }
    }
    // 正對面在背面
    const opposite = {
      latitude: -center.latitude,
      longitude: center.longitude > 0 ? center.longitude - 180 : center.longitude + 180,
    };
    expect(project(opposite, center).depth).toBeCloseTo(-1, 9);
  }

  // 北方朝上、東方在右，跨過換日線也一樣
  const center = { latitude: 0, longitude: 179 };
  expect(project({ latitude: 0, longitude: -179 }, center).x).toBeCloseTo(0.0349, 3);
  expect(project({ latitude: 10, longitude: 179 }, center).y).toBeCloseTo(0.1736, 3);
  const back = unproject(0.0349, 0, center)!;
  expect(back.longitude).toBeCloseTo(-179, 1);
  expect(back.latitude).toBeCloseTo(0, 9);
  // 圓盤以外沒有地面
  expect(unproject(0.8, 0.8, center)).toBeNull();
});

test("globe_turns_follow_pointer_and_shortest_path", () => {
  // 往右拖曳會看到西邊，往下拖曳會看到北邊
  const start = { latitude: 0, longitude: -179.5 };
  const turned = turnView(start, 0.1, -0.1);
  expect(turned.longitude).toBeCloseTo(174.77, 1);
  expect(turned.latitude).toBeCloseTo(5.73, 1);
  // 緯度停在兩極，不會翻過去
  expect(turnView({ latitude: 85, longitude: 0 }, 0, -1).latitude).toBe(90);

  // 由東經 170 到西經 170 只轉 20 度，不繞遠路
  const from = { latitude: 10, longitude: 170 };
  const to = { latitude: -10, longitude: -170 };
  expect(Math.abs(getTurn(from, to, 0.5).longitude)).toBeCloseTo(180, 6);
  expect(getTurn(from, to, 0.5).latitude).toBeCloseTo(0, 6);
  expect(getTurn(from, to, 1)).toEqual(to);
});

test("daylight_depends_on_sun_direction", () => {
  const sun = { latitude: 1, longitude: 90 };
  expect(isDaylit({ latitude: 0, longitude: 5 }, sun)).toBe(true);
  expect(isDaylit({ latitude: 0, longitude: -5 }, sun)).toBe(false);
  expect(isDaylit({ latitude: 60, longitude: 179 }, sun)).toBe(true);
});
