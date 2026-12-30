import { expect, test } from "vite-plus/test";

import { addDays } from "@/lib/calendar-date";

import { FIRST_STREET_YEAR, getStreetSunsets, LAST_STREET_YEAR, STREETS } from "./street-sunsets";

const MINUTE = 60_000;

/** 中央氣象署《懸日預報》2021 年與 2024 到 2027 年：街道、第一天，以及三天各自時段的中間（台灣時間） */
const CWA_FORECASTS = [
  ["nanping", "2021-01-14", "17:09", "17:08", "17:07"],
  ["jingguo", "2021-01-19", "17:23", "17:22", "17:20"],
  ["qingnian", "2021-01-31", "17:30", "17:27", "17:25"],
  ["minzu-nantou", "2021-02-01", "17:26", "17:24", "17:22"],
  ["minzu-chiayi", "2021-03-11", "17:51", "17:47", "17:43"],
  ["gongyi", "2021-03-23", "17:53", "17:49", "17:46"],
  ["zhongxiao", "2021-04-29", "18:08", "18:05", "18:03"],
  ["emei", "2021-05-02", "18:10", "18:07", "18:04"],
  ["emei", "2021-08-07", "18:11", "18:14", "18:16"],
  ["zhongxiao", "2021-08-10", "18:09", "18:11", "18:14"],
  ["gongyi", "2021-09-17", "17:33", "17:36", "17:39"],
  ["minzu-chiayi", "2021-09-30", "17:25", "17:28", "17:32"],
  ["minzu-nantou", "2021-11-07", "16:51", "16:54", "16:57"],
  ["qingnian", "2021-11-08", "16:55", "16:57", "17:00"],
  ["jingguo", "2021-11-20", "16:54", "16:56", "16:58"],
  ["nanping", "2021-11-25", "16:43", "16:45", "16:47"],
  ["nanping", "2024-01-15", "17:08", "17:07", "17:06"],
  ["jingguo", "2024-01-20", "17:23", "17:21", "17:20"],
  ["qingnian", "2024-02-01", "17:29", "17:27", "17:24"],
  ["minzu-nantou", "2024-02-02", "17:26", "17:23", "17:21"],
  ["minzu-chiayi", "2024-03-11", "17:50", "17:46", "17:42"],
  ["gongyi", "2024-03-23", "17:52", "17:48", "17:45"],
  ["zhongxiao", "2024-04-29", "18:07", "18:05", "18:02"],
  ["emei", "2024-05-02", "18:09", "18:06", "18:04"],
  ["emei", "2024-08-07", "18:12", "18:14", "18:17"],
  ["zhongxiao", "2024-08-10", "18:10", "18:12", "18:15"],
  ["gongyi", "2024-09-17", "17:34", "17:37", "17:40"],
  ["minzu-chiayi", "2024-09-29", "17:23", "17:26", "17:29"],
  ["minzu-nantou", "2024-11-07", "16:52", "16:55", "16:57"],
  ["qingnian", "2024-11-07", "16:53", "16:55", "16:58"],
  ["jingguo", "2024-11-20", "16:55", "16:57", "16:59"],
  ["nanping", "2024-11-24", "16:42", "16:44", "16:46"],
  ["nanping", "2025-01-14", "17:09", "17:08", "17:06"],
  ["jingguo", "2025-01-18", "17:25", "17:23", "17:22"],
  ["qingnian", "2025-01-31", "17:30", "17:27", "17:25"],
  ["minzu-nantou", "2025-02-01", "17:26", "17:24", "17:22"],
  ["minzu-chiayi", "2025-03-11", "17:51", "17:47", "17:43"],
  ["gongyi", "2025-03-22", "17:57", "17:53", "17:49"],
  ["zhongxiao", "2025-04-30", "18:05", "18:02", "18:00"],
  ["emei", "2025-05-02", "18:09", "18:07", "18:04"],
  ["emei", "2025-08-07", "18:12", "18:14", "18:16"],
  ["zhongxiao", "2025-08-10", "18:09", "18:11", "18:14"],
  ["gongyi", "2025-09-18", "17:36", "17:39", "17:43"],
  ["minzu-chiayi", "2025-09-29", "17:22", "17:25", "17:29"],
  ["minzu-nantou", "2025-11-07", "16:52", "16:54", "16:57"],
  ["qingnian", "2025-11-08", "16:55", "16:57", "17:00"],
  ["jingguo", "2025-11-21", "16:56", "16:58", "17:01"],
  ["nanping", "2025-11-25", "16:43", "16:45", "16:47"],
  ["nanping", "2026-01-14", "17:09", "17:08", "17:07"],
  ["jingguo", "2026-01-18", "17:25", "17:24", "17:22"],
  ["qingnian", "2026-02-01", "17:28", "17:25", "17:23"],
  ["minzu-nantou", "2026-02-01", "17:27", "17:25", "17:22"],
  ["minzu-chiayi", "2026-03-12", "17:48", "17:44", "17:40"],
  ["gongyi", "2026-03-22", "17:58", "17:54", "17:50"],
  ["zhongxiao", "2026-04-30", "18:06", "18:03", "18:00"],
  ["emei", "2026-05-03", "18:07", "18:05", "18:02"],
  ["emei", "2026-08-07", "18:11", "18:13", "18:16"],
  ["zhongxiao", "2026-08-10", "18:08", "18:11", "18:13"],
  ["gongyi", "2026-09-18", "17:36", "17:39", "17:42"],
  ["minzu-chiayi", "2026-09-29", "17:21", "17:25", "17:28"],
  ["minzu-nantou", "2026-11-07", "16:51", "16:53", "16:56"],
  ["qingnian", "2026-11-08", "16:54", "16:57", "16:59"],
  ["jingguo", "2026-11-21", "16:56", "16:58", "17:00"],
  ["nanping", "2026-11-25", "16:43", "16:45", "16:47"],
  ["nanping", "2027-01-14", "17:09", "17:08", "17:07"],
  ["jingguo", "2027-01-18", "17:25", "17:24", "17:23"],
  ["qingnian", "2027-02-01", "17:28", "17:26", "17:24"],
  ["minzu-nantou", "2027-02-01", "17:28", "17:25", "17:23"],
  ["minzu-chiayi", "2027-03-12", "17:49", "17:45", "17:41"],
  ["gongyi", "2027-03-22", "17:59", "17:55", "17:51"],
  ["zhongxiao", "2027-04-30", "18:07", "18:04", "18:01"],
  ["emei", "2027-05-03", "18:08", "18:05", "18:03"],
  ["emei", "2027-08-07", "18:10", "18:13", "18:15"],
  ["zhongxiao", "2027-08-11", "18:10", "18:13", "18:15"],
  ["gongyi", "2027-09-18", "17:35", "17:38", "17:41"],
  ["minzu-chiayi", "2027-09-30", "17:24", "17:27", "17:30"],
  ["minzu-nantou", "2027-11-08", "16:53", "16:55", "16:58"],
  ["qingnian", "2027-11-08", "16:54", "16:56", "16:59"],
  ["jingguo", "2027-11-21", "16:55", "16:57", "17:00"],
  ["nanping", "2027-11-25", "16:42", "16:44", "16:46"],
] as const;

/** 公布的三天在哪一次懸日裡；同一條街道的兩次相隔好幾個月 */
function findEvent(street: string, start: string) {
  const year = Number(start.slice(0, 4));
  const isFirstHalf = start.slice(5) < "06-21";
  const event = getStreetSunsets(year).find(
    (item) => item.street === street && item.days[0].date.slice(5) < "06-21" === isFirstHalf,
  );
  return event!;
}

test("street_sunset_dates_match_weather_administration", () => {
  const offsets = CWA_FORECASTS.map(([street, start]) => {
    const [{ date }] = findEvent(street, start).days;
    return { start, days: Math.abs(Date.parse(date) - Date.parse(start)) / (1440 * MINUTE) };
  });
  // 頁面引用這些數字：2025 年起 48 次全部相同，之前 32 次有 24 次相同，其餘差 1 天
  const recent = offsets.filter(({ start }) => start >= "2025");
  const earlier = offsets.filter(({ start }) => start < "2025");
  expect(recent).toHaveLength(48);
  expect(recent.filter(({ days }) => days !== 0)).toEqual([]);
  expect(earlier).toHaveLength(32);
  expect(earlier.filter(({ days }) => days === 0)).toHaveLength(24);
  expect(Math.max(...earlier.map(({ days }) => days))).toBe(1);
});

test("street_sunset_times_match_weather_administration", () => {
  let compared = 0;
  for (const [street, start, ...times] of CWA_FORECASTS) {
    const { days } = findEvent(street, start);
    for (const [index, clock] of times.entries()) {
      const date = addDays(start, index);
      const day = days.find((item) => item.date === date);
      if (!day) continue;
      compared++;
      const published = Date.parse(`${date}T${clock}:00+08:00`);
      expect(Math.abs(day.time - published), `${street} ${date}`).toBeLessThanOrEqual(MINUTE);
    }
  }
  // 日期差幾天的，就少比對幾筆
  expect(compared).toBeGreaterThan(225);
});

test("every_street_has_two_events_every_year", () => {
  for (let year = FIRST_STREET_YEAR; year <= LAST_STREET_YEAR; year++) {
    const events = getStreetSunsets(year);
    expect(events).toHaveLength(2 * STREETS.length);
    const starts = events.map(({ days }) => days[0].time);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    for (const { street, days } of events) {
      expect(
        days.every(({ date }) => date.startsWith(`${year}-`)),
        `${street} ${year}`,
      ).toBe(true);
      // 一定是傍晚，不是方位解不出來時的中午或晚上
      for (const { date, time } of days) {
        expect(time, `${street} ${date}`).toBeGreaterThan(Date.parse(`${date}T16:00:00+08:00`));
        expect(time, `${street} ${date}`).toBeLessThan(Date.parse(`${date}T19:00:00+08:00`));
      }
    }
  }
});
