import { describe, expect, test } from "vite-plus/test";

import {
  getMoonMonth,
  getMoonNight,
  getMoonNow,
  getMoonState,
  getQuarters,
  getTonightDate,
  getUpcomingQuarters,
  resolveMonth,
} from "@/lib/astronomy/moon.server";
import { addDays, FIRST_DATE } from "@/lib/calendar-date";
import { CITIES, resolveCity } from "@/lib/cities";
import { getLocalDate, toLocalIso } from "@/lib/format-time";

const DAY = 86_400_000;
const taipei = resolveCity("taipei");
const toTaipei = (date: Date | null) => date && toLocalIso(date, "Asia/Taipei").slice(0, 16);

describe("朔弦望", () => {
  test("moon_quarters_match_almanac", () => {
    // 臺北市立天文科學教育館《2027 天文年鑑》：新月、上弦、滿月、下弦（台灣時間）
    const reference = `
      01-08T04:24 01-16T04:34 01-22T20:17 01-29T18:55
      02-06T23:56 02-14T15:58 02-21T07:24 02-28T13:16
      03-08T17:29 03-16T00:25 03-22T18:44 03-30T08:54
      04-07T07:51 04-14T06:57 04-21T06:27 04-29T04:18
      05-06T18:59 05-13T12:44 05-20T18:59 05-28T21:58
      06-05T03:40 06-11T18:56 06-19T08:44 06-27T12:54
      07-04T11:02 07-11T02:39 07-18T23:45 07-27T00:55
      08-02T18:05 08-09T12:54 08-17T15:29 08-25T10:27
      09-01T01:41 09-08T02:31 09-16T07:03 09-23T18:20
      09-30T10:36 10-07T19:47 10-15T21:47 10-23T01:29
      10-29T21:36 11-06T16:00 11-14T11:26 11-21T08:48
      11-28T11:24 12-06T13:22 12-14T00:09 12-20T17:11
      12-28T04:12`
      .trim()
      .split(/\s+/);
    const names = ["new", "firstQuarter", "full", "lastQuarter"];
    const quarters = getUpcomingQuarters(new Date("2027-01-01T00:00:00+08:00"), reference.length);

    // 1 月 1 日之後第一個是新月；兩個下弦之間也沒有遺漏
    for (const [index, { name, time }] of quarters.entries()) {
      expect(name).toBe(names[index % 4]);
      expect(toTaipei(time)).toBe(`2027-${reference[index]}`);
    }
  });

  test("moon_quarters_cover_every_selectable_date", () => {
    for (const date of ["1900-01-01T00:00:00Z", "2100-12-31T23:59:00Z"]) {
      const from = new Date(date);
      const quarters = getUpcomingQuarters(from, 4);
      expect(quarters).toHaveLength(4);
      expect(quarters[0].time >= from, date).toBe(true);
      expect(quarters[0].time.getTime() - from.getTime(), date).toBeLessThan(9 * DAY);
    }
    // 剛好在那一分鐘也算
    const [first] = getUpcomingQuarters(new Date("2027-01-01T00:00:00Z"), 1);
    expect(getUpcomingQuarters(first.time, 1)).toEqual([first]);
    expect(getUpcomingQuarters(new Date(first.time.getTime() + 1), 1)).not.toEqual([first]);
  });

  test("next_full_moon_matches_reference", () => {
    const quarters = getUpcomingQuarters(new Date("2026-12-28T00:00:00Z"), 4);
    const full = quarters.find(({ name }) => name === "full");

    expect(full!.time.toISOString()).toBe("2027-01-22T12:17:00.000Z");
  });

  test("moon_state_names_the_phase", () => {
    expect(getMoonState(new Date("2027-01-22T12:17:00Z"))).toMatchObject({ phase: "full" });
    expect(getMoonState(new Date("2027-01-12T12:00:00Z"))).toMatchObject({
      phase: "waxingCrescent",
    });
  });
});

describe("某一天晚上的月亮", () => {
  test("mid_autumn_moon_is_up_all_night", () => {
    // 天文館年鑑：9/15 17:27 月出、23:31 中天，9/16 05:41 月落，07:03 望
    const night = getMoonNight("2027-09-15", taipei);
    expect(night.lunar).toEqual({ year: 2027, month: 8, day: 15, isLeap: false });
    expect(night.festival).toBe("midAutumn");
    expect(night.visibility).toEqual({ kind: "all" });
    expect(night.illumination).toBeGreaterThan(0.99);
    expect(toTaipei(night.rise)).toMatch(/^2027-09-15T17:2[678]$/);
    expect(toTaipei(night.transit)).toMatch(/^2027-09-15T23:3[012]$/);
    expect(toTaipei(night.set)).toMatch(/^2027-09-16T05:4[012]$/);
    expect(night.transitAltitude).toBeGreaterThan(55);
    // 望在隔天早上
    expect(night.quarter).toBeNull();
    expect(getMoonNight("2027-09-16", taipei).quarter?.name).toBe("full");
  });

  test("night_visibility_follows_moonrise_and_moonset", () => {
    const getVisibility = (date: string, cityId = "taipei") => {
      const { visibility } = getMoonNight(date, resolveCity(cityId));
      return "time" in visibility
        ? `${visibility.kind} ${toTaipei(visibility.time)}`
        : visibility.kind;
    };

    // 滿月後四天，晚上才升起；上弦月半夜落下；殘月半夜之後才升起
    expect(getVisibility("2027-01-26")).toMatch(/^afterRise 2027-01-26T21:3\d$/);
    expect(getVisibility("2027-01-15")).toMatch(/^beforeSet 2027-01-15T23:\d\d$/);
    expect(getVisibility("2027-01-31")).toMatch(/^afterRise 2027-02-01T02:2\d$/);
    // 新月前後很細的月亮，只在日出前或日落後
    expect(getVisibility("2027-03-06")).toMatch(/^dawn 2027-03-07T0\d:\d\d$/);
    expect(getVisibility("2027-01-09")).toMatch(/^dusk 2027-01-09T18:3\d$/);

    // 新月當天看不到
    expect(getVisibility("2027-01-07")).toBe("none");
    expect(getVisibility("2027-02-06")).toBe("none");
    expect(getVisibility("2027-02-06", "sydney")).toBe("none");
    // 太細，或日落前後不到半小時就落下、升起，也看不到
    expect(getVisibility("2027-01-06")).toBe("none");
    expect(getVisibility("2027-09-01")).toBe("none");
    expect(getVisibility("2026-10-12", "london")).toBe("none");
    expect(getVisibility("2030-09-28", "london")).toBe("none");
  });

  test("new_moon_day_is_never_visible", () => {
    for (const { name, time } of getQuarters(new Date("2026-01-01T00:00:00+08:00"))) {
      if (time.getUTCFullYear() > 2050) break;
      if (name !== "new") continue;
      const date = getLocalDate(time, "Asia/Taipei");
      expect(getMoonNight(date, taipei).visibility.kind, date).toBe("none");
    }
  });

  test("night_without_moonrise_uses_the_next_day", () => {
    // 天文館年鑑：1 月 28 日 23:35 月出，下一次是 30 日 00:32
    const { visibility, rise } = getMoonNight("2027-01-29", taipei);
    expect(toTaipei(rise)).toMatch(/^2027-01-30T00:3\d$/);
    expect(visibility).toEqual({ kind: "afterRise", time: rise });
  });

  test("night_events_are_in_order", () => {
    // 每個城市、各種月相與季節：月出、中天、月落依序，看得到的時刻也對得上
    for (const city of CITIES) {
      for (let day = 0; day < 73_000; day += 911) {
        const date = addDays(FIRST_DATE, day);
        const { rise, transit, set, visibility } = getMoonNight(date, city);
        const label = `${city.id} ${date}`;
        expect(rise < transit && transit < set, label).toBe(true);
        const { kind } = visibility;
        if (kind === "afterRise" || kind === "dawn") expect(visibility.time, label).toEqual(rise);
        if (kind === "beforeSet" || kind === "dusk") expect(visibility.time, label).toEqual(set);
        // 那次升落碰得到這個日期或隔天凌晨
        expect(getLocalDate(set, city.timeZone) >= date, label).toBe(true);
        expect(getLocalDate(rise, city.timeZone) <= addDays(date, 1), label).toBe(true);
      }
    }
  });

  test("moon_now_follows_the_horizon", () => {
    // 天文館年鑑：台北 1 月 1 日 00:47 月出、12:15 月落
    const getUp = (time: string) => getMoonNow(new Date(`2027-01-01T${time}:00+08:00`), taipei);
    expect(getUp("00:40").isUp).toBe(false);
    expect(getUp("00:55").isUp).toBe(true);
    expect(getUp("12:05").isUp).toBe(true);
    expect(getUp("12:25").isUp).toBe(false);
    expect(getUp("12:25").illumination).toBeCloseTo(0.38, 1);
  });

  test("tonight_lasts_until_sunrise", () => {
    // 台北 12 月 29 日 06:39 日出
    const getDate = (time: string) => getTonightDate(new Date(`${time}:00+08:00`), taipei);
    expect(getDate("2026-12-28T20:00")).toBe("2026-12-28");
    expect(getDate("2026-12-29T02:00")).toBe("2026-12-28");
    expect(getDate("2026-12-29T06:30")).toBe("2026-12-28");
    expect(getDate("2026-12-29T06:45")).toBe("2026-12-29");
    expect(getDate("2026-12-29T12:00")).toBe("2026-12-29");
  });
});

describe("月曆", () => {
  test("month_calendar_has_every_day", () => {
    const { days, firstWeekday, previous, next } = getMoonMonth("2027-01", taipei);

    expect(days).toHaveLength(31);
    expect(days.map(({ date }) => date)).toEqual(
      Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`),
    );
    expect(days.filter(({ phase }) => phase === "full").map(({ date }) => date)).toEqual([
      "2027-01-22",
    ]);
    expect(days[21].quarter?.name).toBe("full");
    expect({ firstWeekday, previous, next }).toEqual({
      firstWeekday: 5,
      previous: "2026-12",
      next: "2027-02",
    });
  });

  test("month_lists_rise_and_set_by_date", () => {
    // 時刻依當地日期列出；沒有月出或月落的日子是 null
    for (const [month, cityId] of [
      ["2027-01", "taipei"],
      // 日光節約時間在 3 月 28 日開始、10 月 31 日結束
      ["2027-03", "london"],
      ["2027-10", "london"],
      ["2027-04", "sydney"],
    ]) {
      const city = resolveCity(cityId);
      const { days } = getMoonMonth(month, city);
      let previous: Date | null = null;
      for (const { date, rise, set } of days) {
        for (const time of [rise, set]) {
          if (time) expect(toLocalIso(time, city.timeZone).slice(0, 10), date).toBe(date);
        }
        // 月出相隔 24 到 26 小時，沒有月出的日子也不會漏掉一次
        if (rise && previous) {
          const hours = (rise.getTime() - previous.getTime()) / 3_600_000;
          expect(hours, date).toBeGreaterThan(24);
          expect(hours, date).toBeLessThan(26.5);
        }
        previous = rise ?? previous;
      }
      expect(days.filter(({ rise }) => rise === null).length, `${month} ${cityId}`).toBe(1);
      expect(days.filter(({ set }) => set === null).length, `${month} ${cityId}`).toBe(1);
    }
    const january = getMoonMonth("2027-01", taipei).days;
    expect(january[28]).toMatchObject({ date: "2027-01-29", rise: null });
    expect(january[15]).toMatchObject({ date: "2027-01-16", set: null });
  });

  test("rounded_times_belong_to_their_date", { timeout: 30_000 }, () => {
    // 台南 2027 年 1 月 15 日 23:59 多的月落，四捨五入是 16 日 00:00
    const { days } = getMoonMonth("2027-01", resolveCity("tainan"));
    expect(days[14]).toMatchObject({ date: "2027-01-15", set: null });
    expect(toTaipei(days[15].set)).toBe("2027-01-16T00:00");
    for (const city of CITIES) {
      for (let month = 0; month < 60; month += 1) {
        const id = new Date(Date.UTC(2026, month, 1)).toISOString().slice(0, 7);
        for (const { date, rise, set } of getMoonMonth(id, city).days) {
          for (const time of [rise, set]) {
            if (time) expect(getLocalDate(time, city.timeZone), `${city.id} ${date}`).toBe(date);
          }
        }
      }
    }
  });

  test("daily_delay_matches_the_text", () => {
    // 常見問題寫的數字：平均約 50 分鐘；在台灣每天差 30 到 70 分鐘
    const rises = Array.from({ length: 48 }, (_, index) => {
      const month = new Date(Date.UTC(2025, index, 1)).toISOString().slice(0, 7);
      return getMoonMonth(month, taipei).days.flatMap(({ rise }) => rise ?? []);
    }).flat();
    const delays = rises
      .slice(1)
      .map((rise, index) => (rise.getTime() - rises[index].getTime()) / 60_000 - 1440);
    const average = delays.reduce((sum, delay) => sum + delay, 0) / delays.length;
    expect(average).toBeCloseTo(50.5, 0);
    expect(Math.min(...delays)).toBeGreaterThan(27);
    expect(Math.max(...delays)).toBeLessThan(75);
  });

  test("month_calendar_marks_lunar_festivals", () => {
    const getFestivals = (month: string) =>
      getMoonMonth(month, taipei).days.flatMap(({ date, festival }) =>
        festival ? [`${date} ${festival}`] : [],
      );
    expect(getFestivals("2027-02")).toEqual([
      "2027-02-05 newYearEve",
      "2027-02-06 newYear",
      "2027-02-20 lantern",
    ]);
    expect(getFestivals("2027-09")).toEqual(["2027-09-15 midAutumn"]);
    expect(getMoonMonth("2028-07", taipei).days[5].lunar).toMatchObject({
      month: 5,
      day: 14,
      isLeap: true,
    });
  });

  test("month_calendar_is_separate_for_each_month_and_city", () => {
    // 2027-01-22 12:17Z 滿月，雪梨同為 22 日；2027-02-20 23:23Z 滿月，雪梨已是 21 日
    const getFullMoon = (month: string, cityId: string) =>
      getMoonMonth(month, resolveCity(cityId)).days.find(({ phase }) => phase === "full")?.date;

    expect(getFullMoon("2027-01", "london")).toBe("2027-01-22");
    expect(getFullMoon("2027-02", "london")).toBe("2027-02-20");
    expect(getFullMoon("2027-02", "sydney")).toBe("2027-02-21");
    expect(getFullMoon("2027-01", "london")).toBe("2027-01-22");
  });

  test("invalid_month_is_ignored", () => {
    for (const value of ["2027-13", "1899-12", "2101-01", "abc", null]) {
      expect(resolveMonth(value)).toBeNull();
    }
    expect(resolveMonth("1900-01")).toBe("1900-01");
    expect(getMoonMonth("1900-01", taipei).previous).toBeNull();
    expect(getMoonMonth("2100-12", taipei).next).toBeNull();
  });

  test("month_calendar_reports_supported_range", () => {
    expect(getMoonMonth("2027-01", taipei)).toMatchObject({ first: "1900-01", last: "2100-12" });
  });
});
