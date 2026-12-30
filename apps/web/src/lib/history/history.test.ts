import { describe, expect, test } from "vite-plus/test";

import { SUPPORTED_LOCALES } from "@/i18n/config";
import { getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";
import { EXOPLANET_HIGHLIGHTS } from "@/lib/exoplanets/highlights.server";
import { MARS_LANDINGS, MOON_LANDINGS } from "@/lib/landings/landings.server";
import { PUBLIC_PAGES } from "@/lib/site-pages";

import { HISTORY_EVENTS } from "./history-events.server";
import { getHistoryOn, getPreviousHistory, getTodaysHistory } from "./history.server";

const DAY = 86_400_000;

/** 站內路徑實際存在；查詢參數指定的項目也要存在 */
function isKnownPath(path: string): boolean {
  const { pathname, searchParams } = new URL(path, "https://example.com");
  const site = searchParams.get("site");
  const planet = searchParams.get("planet");

  if (pathname === "/moon-landings" && site) return MOON_LANDINGS.some(({ id }) => id === site);
  if (pathname === "/mars-landings" && site) return MARS_LANDINGS.some(({ id }) => id === site);
  if (pathname === "/exoplanets" && planet) {
    return EXOPLANET_HIGHLIGHTS.planets.some(({ id }) => id === planet);
  }
  if (searchParams.size > 0) return false;
  return (
    PUBLIC_PAGES.some((page) => page.path === pathname) ||
    getAllEclipses().some(({ slug }) => pathname === `/eclipses/${slug}`)
  );
}

test("history_events_are_complete", () => {
  expect(HISTORY_EVENTS.length).toBeGreaterThanOrEqual(120);
  expect(new Set(HISTORY_EVENTS.map(({ id }) => id)).size).toBe(HISTORY_EVENTS.length);

  for (const { id, date, source, path, text } of HISTORY_EVENTS) {
    // 不存在的日期會被換成別的日期或變成 NaN
    expect(new Date(date).toISOString().slice(0, 10), id).toBe(date);
    expect(Date.parse(date), id).toBeLessThan(Date.now());
    expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    // 月份的錨點是 month-1 到 month-12
    expect(id).not.toMatch(/^month-/);
    expect(source, id).toMatch(/^https:\/\/\S+$/);
    if (path) expect(isKnownPath(path), `${id} ${path}`).toBe(true);

    for (const locale of SUPPORTED_LOCALES) {
      const { title, description } = text[locale];
      expect(title, `${id} ${locale}`).toMatch(/[^。.\s]$/);
      expect(description, `${id} ${locale}`).toMatch(/[。.]$/);
    }
    expect(text["zh-TW"].title, id).toMatch(/[一-鿿]/);
    expect(text.en.title + text.en.description, id).not.toMatch(/[一-鿿]/);
  }

  // 依月日排列，同一天的由早到晚，每天最多三則
  const keys = HISTORY_EVENTS.map(({ date }) => `${date.slice(5)}-${date.slice(0, 4)}`);
  expect(keys).toEqual([...keys].sort());
  const days = [...new Set(HISTORY_EVENTS.map(({ date }) => date.slice(5)))];
  for (const day of days) {
    const count = HISTORY_EVENTS.filter(({ date }) => date.endsWith(day)).length;
    expect(count, day).toBeLessThanOrEqual(3);
  }

  for (let month = 1; month <= 12; month++) {
    const prefix = String(month).padStart(2, "0");
    const count = HISTORY_EVENTS.filter(({ date }) => date.slice(5, 7) === prefix).length;
    expect(count, `${month} 月`).toBeGreaterThanOrEqual(6);
  }

  // 相鄰兩則之間不超過兩週，跨年也算
  const times = days.map((day) => Date.parse(`2023-${day}`)).filter(Number.isFinite);
  times.push(times[0] + 365 * DAY);
  for (let index = 1; index < times.length; index++) {
    expect(times[index] - times[index - 1]).toBeLessThanOrEqual(14 * DAY);
  }
});

describe("todays_events_use_local_date", () => {
  const taipei = resolveCity("taipei");
  const getIds = (events: { id: string }[]) => events.map(({ id }) => id);

  test("lists_every_event_of_the_day_with_years", () => {
    const { date, events } = getTodaysHistory(new Date("2027-07-20T04:00:00Z"), taipei);

    expect(date).toBe("2027-07-20");
    expect(getIds(events)).toEqual(["apollo-11-landing", "viking-1"]);
    expect(events.map(({ years }) => years)).toEqual([58, 51]);
  });

  test("uses_the_date_in_the_city", () => {
    // 台北已是 7 月 21 日，洛杉磯還是 7 月 20 日
    const now = new Date("2027-07-20T18:00:00Z");

    expect(getIds(getTodaysHistory(now, taipei).events)).toEqual(["first-step"]);
    expect(getIds(getTodaysHistory(now, resolveCity("los-angeles")).events)).toContain(
      "apollo-11-landing",
    );
  });

  test("next_event_can_be_in_the_next_year", () => {
    const { events, next } = getTodaysHistory(new Date("2026-12-28T04:00:00Z"), taipei);

    expect(events).toEqual([]);
    expect(next).toMatchObject({ date: "2027-01-01", days: 4 });
    expect(getIds(next.events)).toEqual(["ceres-discovered", "arrokoth-flyby"]);
    expect(next.events[0].years).toBe(226);
  });

  test("leap_day_only_counts_in_leap_years", () => {
    const inLeapYear = getTodaysHistory(new Date("2028-02-29T04:00:00Z"), taipei);
    expect(getIds(inLeapYear.events)).toEqual(["reiter-returns"]);
    expect(inLeapYear.events[0].years).toBe(32);

    // 平年沒有 2 月 29 日，下一則直接到三月
    const lastOfFebruary = getTodaysHistory(new Date("2027-02-28T04:00:00Z"), taipei);
    expect(lastOfFebruary.events).toEqual([]);
    expect(lastOfFebruary.next).toMatchObject({ date: "2027-03-02", days: 2 });
    const firstOfMarch = getTodaysHistory(new Date("2027-03-01T04:00:00Z"), taipei);
    expect(firstOfMarch.events).toEqual([]);

    // 直接查詢 2 月 29 日時，不論今年是不是閏年都查得到
    expect(getIds(getHistoryOn("02-29", 2027).events)).toEqual(["reiter-returns"]);
    expect(getHistoryOn("02-29", 2027).next).toMatchObject({ date: "2027-03-02" });
  });
});

test("previous_event_skips_missing_leap_day", () => {
  // 平年沒有 2 月 29 日；閏年有
  expect(getPreviousHistory("2027-03-01")).toMatchObject({ date: "2027-02-22", days: 7 });
  expect(getPreviousHistory("2028-03-01")).toMatchObject({ date: "2028-02-29", days: 1 });
  // 1 月 1 日往前找是去年最後一則
  expect(getPreviousHistory("2027-01-01")).toMatchObject({ date: "2026-12-25", days: 7 });
});
