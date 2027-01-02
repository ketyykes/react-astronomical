import { expect, test } from "vite-plus/test";

import { CLIPS, END, getRide, STAGES, START } from "./ride-flight";
import { getParts, getRate, getShot, getSunDirection } from "./ride-scene";

const getTime = (id: string) => STAGES.find((stage) => stage.id === id)!.time;

test("stages_match_the_published_heights", () => {
  // 國家太空中心公布：第一節在 90 公里分離，24 秒後在 132 公里打開整流罩；任務軌道高 720 公里
  expect(getRide(getTime("separation")).altitude).toBeGreaterThan(88);
  expect(getRide(getTime("separation")).altitude).toBeLessThan(96);
  expect(Math.abs(getRide(getTime("fairing")).altitude - 132)).toBeLessThan(3);
  expect(Math.abs(getRide(getTime("orbit")).altitude - 720)).toBeLessThan(6);
  // 720 公里高的圓形軌道每秒 7.5 公里，往南南西飛時相對於地面約 7.58 公里
  expect(getRide(getTime("orbit")).speed).toBeCloseTo(7580, -2);
  expect(getRide(getTime("deploy")).altitude).toBe(getRide(600).altitude);
});

test("stage_clips_play_through_their_stage", () => {
  for (const { id, time } of STAGES) {
    const [from, to] = CLIPS[id];
    expect(from, id).toBeLessThan(time);
    expect(to, id).toBeGreaterThan(time);
    expect(to, id).toBeLessThanOrEqual(END);
  }
});

test("ground_distance_follows_the_recorded_speed", () => {
  // 第 558 秒在 724 公里高，水平速度的累加換算到地面約 1038 公里
  expect(Math.abs(getRide(558).downrange - 1038)).toBeLessThan(5);
});

test("rocket_rises_and_moves_forward_without_jumping_back", () => {
  let before = getRide(START);
  expect(before).toEqual({ altitude: 0, speed: 0, downrange: 0, angle: 90 });
  for (let time = START + 0.5; time <= END; time += 0.5) {
    const now = getRide(time);
    expect(now.altitude, `${time}`).toBeGreaterThanOrEqual(before.altitude - 0.02);
    expect(now.downrange, `${time}`).toBeGreaterThanOrEqual(before.downrange);
    // 每半秒最多前進 4 公里，不會突然跳動
    expect(now.downrange - before.downrange, `${time}`).toBeLessThan(4);
    before = now;
  }
});

test("parts_separate_in_order", () => {
  expect(getParts(-5).first).toBe(0);
  expect(getParts(60)).toMatchObject({ first: 1, second: 0, booster: null, fairing: null });
  expect(getParts(158)).toMatchObject({ first: 0, second: 0 });
  expect(getParts(158).booster!.behind).toBeGreaterThan(5);
  expect(getParts(170).booster!.behind).toBeGreaterThan(300);
  expect(getParts(175).fairing).toBeNull();
  expect(getParts(185).fairing!.aside).toBeGreaterThan(10);
  expect(getParts(600)).toMatchObject({ first: 0, second: 0, satellite: 0 });
  expect(getParts(690).satellite).toBeGreaterThan(5);
});

test("playing_takes_about_a_minute", () => {
  let seconds = 0;
  for (let time = START; time < END; time += 0.1) seconds += 0.1 / getRate(time);
  expect(seconds).toBeGreaterThan(50);
  expect(seconds).toBeLessThan(75);
});

test("camera_moves_smoothly_and_the_sun_is_high_in_the_south", () => {
  for (let time = START; time < END; time += 0.25) {
    expect(
      Math.abs(getShot(time + 0.25).distance - getShot(time).distance),
      `${time}`,
    ).toBeLessThan(3);
  }
  const [ahead, left, up] = getSunDirection();
  // 當地夏令時間 11:51，太陽在東南方約 61 度高；火箭往南飛，所以在左前方
  expect(ahead).toBeGreaterThan(0.2);
  expect(left).toBeGreaterThan(0.1);
  expect(Math.abs(Math.asin(up) * (180 / Math.PI) - 61)).toBeLessThan(1);
});
