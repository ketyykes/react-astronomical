import { describe, expect, test } from "vite-plus/test";

import {
  createHeadingReader,
  getAngleDelta,
  type HeadingEvent,
  smoothHeading,
  snapHeading,
} from "@/lib/heading";

/** Android：alpha 以北方為 0、逆時針增加 */
function createAndroidEvent(alpha: number, beta: number, gamma = 0): HeadingEvent {
  return { alpha, beta, gamma, absolute: true, timeStamp: 0 };
}

/** iOS：alpha 的起點任意，方位另外由 webkitCompassHeading 提供；沒有 absolute */
function createIosEvent(heading: number, alpha: number, beta: number, gamma = 0): HeadingEvent {
  return {
    alpha,
    beta,
    gamma,
    webkitCompassHeading: heading,
    webkitCompassAccuracy: 10,
    timeStamp: 0,
  };
}

function readOnce(event: HeadingEvent, screenAngle = 0) {
  return createHeadingReader()(event, screenAngle) as number;
}

describe("裝置方位", () => {
  test("heading_is_read_from_both_platforms", () => {
    for (const heading of [0, 45, 90, 180, 270, 359]) {
      const alpha = (360 - heading) % 360;

      // 平放、一般閱讀角度、直立、舉起對著天空到舉過頭頂，面向的方位都相同
      const readIos = createHeadingReader();
      for (const beta of [0, 45, 80, 90, 100, 135, 170]) {
        const label = `面向 ${heading}，beta ${beta}`;
        // 超過直立後 beta 的範圍仍在 -180 到 180，alpha 不變
        expect(
          getAngleDelta(heading, readOnce(createAndroidEvent(alpha, beta))!),
          label,
        ).toBeCloseTo(0);
        // iOS 的羅盤在手機頂端越過正上方後可能反向，因此只在螢幕朝上時採用
        const compass = beta > 90 ? heading + 180 : heading;
        const event = createIosEvent(compass % 360, (alpha + 77) % 360, beta);
        expect(getAngleDelta(heading, readIos(event, 0) as number), `iOS ${label}`).toBeCloseTo(0);
      }

      // 橫向：手機逆時針轉 90 度（screenAngle 90）後，頂端朝左，螢幕上緣才是面向的方位
      expect(
        getAngleDelta(heading, readOnce(createAndroidEvent((alpha + 90) % 360, 0), 90)!),
      ).toBeCloseTo(0);
      expect(
        getAngleDelta(heading, readOnce(createAndroidEvent((alpha + 270) % 360, 0), 270)!),
      ).toBeCloseTo(0);
      const top = (heading + 270) % 360;
      expect(getAngleDelta(heading, readOnce(createIosEvent(top, 12, 0), 90)!)).toBeCloseTo(0);
      // 橫向直立：gamma 為 -90，螢幕背面朝向面向的方位
      expect(
        getAngleDelta(heading, readOnce(createAndroidEvent((alpha + 90) % 360, 0, -90), 90)!),
      ).toBeCloseTo(0);
    }

    // 從平放舉到頭頂時手稍微歪斜，方位仍然連續，不會突然反向
    for (const gamma of [-15, 15]) {
      const readings = Array.from({ length: 35 }, (_, index) => {
        return readOnce(createAndroidEvent(270, index * 5, gamma))!;
      });
      for (const [index, reading] of readings.entries()) {
        const label = `beta ${index * 5}，gamma ${gamma}`;
        expect(Math.abs(getAngleDelta(90, reading)), label).toBeLessThan(45);
        if (index > 0) {
          expect(Math.abs(getAngleDelta(readings[index - 1], reading)), label).toBeLessThan(6);
        }
      }
    }

    // 沒有絕對方位、還沒校正或沒有資料
    expect(readOnce({ ...createAndroidEvent(10, 0), absolute: false })).toBeNull();
    expect(readOnce({ ...createAndroidEvent(0, 0), alpha: null })).toBeNull();
    expect(readOnce({ ...createIosEvent(0, 10, 0), webkitCompassAccuracy: -1 })).toBeNull();
  });

  test("ios_compass_is_trusted_only_when_reliable", () => {
    // 舉過頭頂時才開啟：羅盤可能反向，要等手機放低
    const readHeading = createHeadingReader();
    expect(readHeading(createIosEvent(300, 317, 150), 0)).toBe("raised");
    expect(readHeading(createIosEvent(120, 317, 45), 0)).toBeCloseTo(120);
    expect(readHeading(createIosEvent(300, 317, 150), 0)).toBeCloseTo(120);

    // 轉身時羅盤較慢，仍以陀螺儀的角度為準；之後才慢慢採用羅盤的方位
    const turned = { ...createIosEvent(120, 227, 0), timeStamp: 16 };
    expect(Math.abs(getAngleDelta(210, readHeading(turned, 0) as number))).toBeLessThan(5);
    const settled = { ...createIosEvent(120, 227, 0), timeStamp: 20_000 };
    expect(Math.abs(getAngleDelta(120, readHeading(settled, 0) as number))).toBeLessThan(1);
  });

  test("heading_smoothing_crosses_north", () => {
    // 359 度到 1 度只轉 2 度，途中不會經過南方
    let heading = 359;
    for (let index = 0; index < 60; index += 1) {
      heading = smoothHeading(heading, 1, 16);
      expect(Math.abs(getAngleDelta(0, heading))).toBeLessThanOrEqual(1.001);
    }
    expect(getAngleDelta(1, heading)).toBeCloseTo(0, 2);
    // 第一筆沒有可以平均的對象，直接採用
    expect(smoothHeading(null, 123, 16)).toBe(123);
    // 一次只跟上一部分；經過的時間相同時，結果與感測器的頻率無關
    expect(smoothHeading(0, 90, 16)).toBeGreaterThan(5);
    expect(smoothHeading(0, 90, 16)).toBeLessThan(30);
    let frequent = 0;
    for (let index = 0; index < 10; index += 1) {
      frequent = smoothHeading(frequent, 90, 10);
    }
    expect(frequent).toBeCloseTo(smoothHeading(0, 90, 100));

    // 小於 1 度的雜訊不更新，跨越正北也一樣
    expect(snapHeading(90, 90.9, 1)).toBe(90);
    expect(snapHeading(0, 359.2, 1)).toBe(0);
    expect(snapHeading(0, 358.6, 1)).toBe(359);
    // 粗略的刻度在交界處不會來回跳動
    expect(snapHeading(null, 98, 15)).toBe(105);
    expect(snapHeading(90, 98, 15)).toBe(90);
    expect(snapHeading(90, 100, 15)).toBe(105);
    expect(snapHeading(315, 359, 45)).toBe(0);
  });
});
