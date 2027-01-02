import { expect, test } from "vite-plus/test";

import { dropOverlaps, getFaintest, getHills, getNightLevel, getPlaneAngle } from "./night-scene";

test("stars_appear_as_the_sky_gets_dark", () => {
  const altitudes = [0, -3, -6, -12, -18, -40];
  const faintest = altitudes.map(getFaintest);
  expect(faintest[0]).toBeLessThan(-1.4);
  expect(faintest.at(-1)).toBe(6.5);
  expect([...faintest].sort((a, b) => a - b)).toEqual(faintest);
  // 太陽在天上時，金星也看不到
  expect(getFaintest(2)).toBeLessThan(-4.9);
  expect(getNightLevel(0)).toBe(0);
  expect(getNightLevel(-18)).toBe(1);
});

test("moon_is_lit_from_the_sun", () => {
  const view = { azimuth: 250, altitude: 30 };
  // 太陽剛從西方落下，上弦月在南方偏高：亮面朝右下
  const moon = { azimuth: 230, altitude: 45 };
  const tilt = getPlaneAngle(view, moon, { azimuth: 270, altitude: -5 })!;
  expect(tilt).toBeGreaterThan(20);
  expect(tilt).toBeLessThan(80);
  // 日出前的殘月在東方：亮面朝左下
  const morning = getPlaneAngle(
    { azimuth: 110, altitude: 30 },
    { azimuth: 130, altitude: 40 },
    { azimuth: 90, altitude: -5 },
  )!;
  expect(morning).toBeGreaterThan(100);
  expect(morning).toBeLessThan(170);
  expect(getPlaneAngle({ azimuth: 50, altitude: 30 }, moon, { azimuth: 270, altitude: -5 })).toBe(
    null,
  );
});

test("crowded_names_move_to_the_other_side", () => {
  const items = [
    { text: "木星", x: 0, y: 2 },
    { text: "土星", x: 2, y: 2, otherY: -8 },
    { text: "火星", x: 1, y: 2, otherY: -8 },
  ];
  expect(dropOverlaps(items).map(({ text, y }) => [text, y])).toEqual([
    ["木星", 2],
    ["土星", -8],
  ]);
});

test("names_do_not_overlap", () => {
  const items = [
    { text: "織女星", x: 0, y: 0 },
    { text: "天琴座", x: 5, y: 2 },
    { text: "天鵝座", x: 30, y: 2 },
    { text: "天鷹座", x: 0, y: 12 },
  ];
  expect(dropOverlaps(items).map(({ text }) => text)).toEqual(["織女星", "天鵝座", "天鷹座"]);
});

test("hills_join_after_a_full_turn", () => {
  expect(getHills({ azimuth: 0, altitude: 30 })).toBe(getHills({ azimuth: 360, altitude: 30 }));
  expect(getHills({ azimuth: 0, altitude: 30 })).not.toMatch(/NaN|null/);
  // 看頭頂時沒有地面，不能寫出無效的路徑
  expect(getHills({ azimuth: 0, altitude: 90 })).toBe("");
});
