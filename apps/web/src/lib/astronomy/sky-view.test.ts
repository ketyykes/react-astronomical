import { expect, test } from "vite-plus/test";

import { getMoonState } from "@/lib/astronomy/moon.server";
import { getMoonLight, type StarData } from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import {
  getNoonToNoon,
  type LocalMoment,
  parseMoment,
  toInstant,
  toLocalMoment,
} from "@/lib/astronomy/sky-time";
import { findDarkness, getSkyView, SKY_SIDES } from "@/lib/astronomy/sky-view";
import starData from "@/lib/astronomy/star-data.json";
import { resolveCity } from "@/lib/cities";

const STARS = starData as unknown as StarData;

function getView(date: string, time: string, cityId = "taipei") {
  const city = resolveCity(cityId);
  const moment = { date, time };
  const { start, end } = getNoonToNoon(moment, city.timeZone);
  const frame = createSkyFrame(start, end, city);
  const instant = toInstant(moment, city.timeZone);
  return { frame, instant, city, view: getSkyView(STARS, frame, instant) };
}

test("directions_list_what_is_up", () => {
  const { view } = getView("2027-01-01", "21:00");
  const getIds = (side: (typeof SKY_SIDES)[number]) => view.sides[side].map(({ id }) => id);

  // 冬季晚上 9 點：獵戶座在東南，仰角約 50 度；天狼星較低；北極星在北方、仰角等於緯度
  expect(view.light).toBe("night");
  expect(getIds("e")).toEqual(expect.arrayContaining(["ori", "sirius", "gem", "procyon"]));
  const find = (id: string) =>
    SKY_SIDES.flatMap((side) => view.sides[side]).find((item) => item.id === id)!;
  expect(find("betelgeuse").azimuth).toBeGreaterThan(100);
  expect(find("betelgeuse").azimuth).toBeLessThan(130);
  expect(Math.abs(find("polaris").altitude - 25)).toBeLessThan(1);
  expect(getIds("n")).toContain("polaris");
  // 夏季的星座不在天上
  expect(SKY_SIDES.flatMap(getIds)).not.toContain("sco");

  // 每一項都夠高，而且同類由高到低
  for (const side of SKY_SIDES) {
    for (const { kind, altitude } of view.sides[side]) {
      expect(altitude).toBeGreaterThanOrEqual(kind === "constellation" ? 20 : 10);
    }
  }
});

test("sky_light_follows_the_sun", () => {
  // 台北 2027 年 1 月 1 日 17:15 日落、17:40 夠暗、18:09 天黑、18:37 全黑
  const getLight = (time: string) => getView("2027-01-01", time).view.light;
  expect(getLight("12:00")).toBe("day");
  expect(getLight("17:14")).toBe("day");
  expect(getLight("17:20")).toBe("bright");
  expect(getLight("17:45")).toBe("dusk");
  expect(getLight("18:12")).toBe("dark");
  expect(getLight("18:40")).toBe("night");

  // 天色不夠暗時不列任何東西，但找得到之後夠暗的時刻
  const { frame, instant, view, city } = getView("2027-01-01", "12:00");
  expect(view.planets).toEqual([]);
  expect(SKY_SIDES.flatMap((side) => view.sides[side])).toEqual([]);
  expect(toLocalMoment(findDarkness(frame, instant)!, city.timeZone).time).toMatch(/^17:4[01]$/);
  // 早上之後，這一天裡不會再變暗
  const morning = getView("2027-01-02", "07:00");
  expect(findDarkness(morning.frame, morning.instant)).toBeNull();
});

test("moon_light_matches_the_moon_page", () => {
  // 1 月 22 日 20:17 滿月，月亮傍晚就在東方；1 月 8 日新月，晚上沒有月光
  const full = getView("2027-01-22", "20:00").view;
  expect(full.isMoonUp).toBe(true);
  expect(full.moonIllumination).toBeGreaterThan(0.99);
  expect(getView("2027-01-08", "21:00").view.isMoonUp).toBe(false);

  for (const date of ["2027-01-05", "2027-01-12", "2027-01-22", "2027-01-28"]) {
    const { frame, instant } = getView(date, "02:00");
    const { illumination } = getMoonLight(frame, instant);
    expect(illumination, date).toBeCloseTo(getMoonState(new Date(instant)).illumination, 1);
  }
});

test("sky_time_is_resolved", () => {
  const toIso = (moment: LocalMoment, timeZone: string) =>
    new Date(toInstant(moment, timeZone)).toISOString();
  expect(toIso({ date: "2027-01-01", time: "21:00" }, "Asia/Taipei")).toBe(
    "2027-01-01T13:00:00.000Z",
  );
  // 倫敦 2027 年 3 月 28 日 01:00 直接跳到 02:00
  const skipped = toInstant({ date: "2027-03-28", time: "01:30" }, "Europe/London");
  expect(toLocalMoment(skipped, "Europe/London")).toEqual({ date: "2027-03-28", time: "02:30" });
  // 紐約 2027 年 3 月 14 日 02:00 直接跳到 03:00
  const forward = toInstant({ date: "2027-03-14", time: "02:30" }, "America/New_York");
  expect(toLocalMoment(forward, "America/New_York").time).toBe("03:30");
  // 10 月 31 日 01:30 有兩次，選其中一次，寫回網址時不變
  const repeated = toInstant({ date: "2027-10-31", time: "01:30" }, "Europe/London");
  expect(toLocalMoment(repeated, "Europe/London")).toEqual({ date: "2027-10-31", time: "01:30" });

  // 午夜後仍屬於前一天正午開始的那一天；調整時鐘的那天是 23 或 25 小時
  const getHours = (date: string, time: string) => {
    const { start, end } = getNoonToNoon({ date, time }, "Europe/London");
    return { start: toLocalMoment(start, "Europe/London"), hours: (end - start) / 3_600_000 };
  };
  expect(getHours("2027-01-02", "02:00")).toEqual({
    start: { date: "2027-01-01", time: "12:00" },
    hours: 24,
  });
  expect(getHours("2027-03-27", "21:00").hours).toBe(23);
  expect(getHours("2027-10-31", "03:00").hours).toBe(25);

  const parse = (search: string) => parseMoment(new URLSearchParams(search));
  expect(parse("date=2027-01-01&time=03:20")).toEqual({ date: "2027-01-01", time: "03:20" });
  // 只有日期時看晚上 9 點
  expect(parse("date=2027-01-01")).toEqual({ date: "2027-01-01", time: "21:00" });
  for (const search of [
    "",
    "time=21:00",
    "date=2027-02-30&time=21:00",
    "date=2027-01-01&time=25:00",
    "date=2027-01-01&time=9:00",
  ]) {
    expect(parse(search), search).toBeNull();
  }
});
