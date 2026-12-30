import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import * as upcomingEvents from "@/lib/astronomy/upcoming-events.server";
import {
  buildCalendarFeed,
  escapeText,
  foldLine,
  getCalendarFeed,
} from "@/lib/calendar-feed.server";
import { resolveCity } from "@/lib/cities";
import { loader } from "@/routes/calendar[.]ics";

vi.mock("@/lib/astronomy/upcoming-events.server", { spy: true });

const encoder = new TextEncoder();
const taipei = resolveCity("taipei");

// 還原 vi.setSystemTime 固定的時間
afterEach(() => {
  vi.useRealTimers();
});

// 接回折行後取出各事件的內容，以 UID 為鍵
function getEvents(ics: string): Map<string, string> {
  const blocks = ics.replaceAll("\r\n ", "").match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) ?? [];
  return new Map(blocks.map((block) => [/^UID:(.*)\r$/m.exec(block)![1], block]));
}

describe("行事曆訂閱", () => {
  test("calendar_feed_is_valid_ics", async () => {
    // 路由以現在時刻產生內容，固定時間才不會隨執行日期改變
    vi.setSystemTime("2026-12-28T00:00:00Z");
    const response = loader({
      request: new Request("https://example.com/calendar.ics?city=taipei"),
    });
    const body = await response.text();

    expect(response.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    expect(response.headers.get("Content-Disposition")).toBe(
      'inline; filename="skywell-taipei.ics"',
    );
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=21600");

    expect(body.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(body.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(body.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
    for (const line of body.split("\r\n")) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
    const count = (text: string) => body.split("\r\n").filter((line) => line === text).length;
    expect(count("BEGIN:VEVENT")).toBeGreaterThan(20);
    expect(count("END:VEVENT")).toBe(count("BEGIN:VEVENT"));
    expect(body.replaceAll("\r\n ", "")).toContain("象限儀座流星雨：最佳觀賞時段");
  });

  test("calendar_covers_next_yearly_shower", async () => {
    // 2027 年的象限儀座剛結束，下一次在 365 天多之後
    vi.setSystemTime("2027-01-04T00:00:00Z");
    const response = loader({
      request: new Request("https://example.com/calendar.ics?city=taipei"),
    });
    const events = getEvents(await response.text());

    expect([...events.keys()]).not.toContain("quadrantids-2027-taipei@skywell");
    expect([...events.keys()]).toContain("quadrantids-2028-taipei@skywell");
  });

  test("calendar_uids_are_stable", () => {
    const build = (from: string) =>
      getEvents(
        buildCalendarFeed({
          from: new Date(from),
          city: taipei,
          locale: "zh-TW",
          origin: "https://example.com",
        }),
      );
    const first = build("2026-12-28T00:00:00Z");
    const second = build("2027-01-02T00:00:00Z");
    const common = [...first.keys()].filter((uid) => second.has(uid));

    expect(common).toContain("quadrantids-2027-taipei@skywell");
    expect(common.length).toBeGreaterThan(20);
    for (const uid of common) {
      expect(second.get(uid)).toBe(first.get(uid));
    }
  });

  test("calendar_uses_requested_language_and_city", () => {
    const body = buildCalendarFeed({
      from: new Date("2026-12-28T00:00:00Z"),
      city: resolveCity("london"),
      locale: "en",
      origin: "https://example.com",
    }).replaceAll("\r\n ", "");

    expect(body).toContain("SUMMARY:Quadrantids: best viewing hours");
    expect(body).toContain("URL:https://example.com/en/meteor-showers/quadrantids?city=london");
    expect(body).toContain("URL:https://example.com/en/moon?date=2027-01-22&city=london");
    expect(body).toContain("ISO 12312-2");
    expect(body).toContain("SUMMARY:Partial solar eclipse (");
    expect(body).toContain("DESCRIPTION:Expected rate: about ");
  });

  test("whole_night_events_take_three_hours", () => {
    const events = getEvents(
      buildCalendarFeed({
        from: new Date("2026-12-28T00:00:00Z"),
        city: taipei,
        locale: "zh-TW",
        origin: "https://example.com",
      }),
    );
    const getTimes = (block: string) =>
      [...block.matchAll(/^DT(?:START|END):(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z\r$/gm)].map(
        ([, year, month, day, hour, minute, second]) =>
          Date.parse(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`),
      );

    const opposition = events.get("mars-opposition-2027-02-19-taipei@skywell")!;
    const [oppositionBegin, oppositionEnd] = getTimes(opposition);
    expect(oppositionEnd - oppositionBegin).toBe(3 * 3_600_000);
    // 台北 2 月 19 日 18:31:32 起看得到火星，四捨五入到分
    expect(new Date(oppositionBegin).toISOString()).toBe("2027-02-19T10:32:00.000Z");
    expect(opposition).toContain("2月19日 23:44（台北時間）");
    expect(opposition).toContain("URL:https://example.com/mars?city=taipei\r\n");

    // 滿月時刻在早上，事件放在當天晚上
    const fullMoon = events.get("full-moon-2027-02-20-taipei@skywell")!;
    const [fullMoonBegin, fullMoonEnd] = getTimes(fullMoon);
    expect(fullMoonEnd - fullMoonBegin).toBe(3 * 3_600_000);
    expect(new Date(fullMoonBegin).toISOString()).toMatch(/^2027-02-21T10:/);
    expect(fullMoon).toContain("2月21日 07:24（台北時間）");
    expect(fullMoon).toContain("URL:https://example.com/moon?date=2027-02-21&city=taipei\r\n");
  });

  test("short_opposition_ends_when_planet_is_no_longer_visible", () => {
    const events = getEvents(
      buildCalendarFeed({
        from: new Date("2033-06-01T00:00:00Z"),
        city: resolveCity("london"),
        locale: "zh-TW",
        origin: "https://example.com",
      }),
    );

    // 倫敦只有約 1.6 小時看得到，不到 3 小時
    const opposition = events.get("mars-opposition-2033-06-28-london@skywell")!;
    expect(opposition).toContain("DTSTART:20330627T2318");
    expect(opposition).toContain("DTEND:20330628T0052");
    expect(opposition).toContain("00:18 到 01:52 看得到火星");
  });

  test("calendar_includes_planet_events", () => {
    const build = (locale: "zh-TW" | "en") =>
      getEvents(
        buildCalendarFeed({
          from: new Date("2026-12-28T00:00:00Z"),
          city: taipei,
          locale,
          origin: "https://example.com",
        }),
      );
    const zhTW = build("zh-TW");
    const conjunctionId = "venus-saturn-conjunction-2027-05-07-taipei@skywell";
    const oppositionId = "jupiter-opposition-2027-02-11-taipei@skywell";

    // 觀賞時刻 04:49 前後各 30 分鐘
    const conjunction = zhTW.get(conjunctionId)!;
    expect(conjunction).toContain("DTSTART:20270507T2019");
    expect(conjunction).toContain("DTEND:20270507T2119");
    expect(conjunction).toContain("SUMMARY:金星與土星靠得很近\r\n");
    expect(conjunction).toContain("清晨 04:49（台北時間）往東方看，仰角約 11 度");
    expect(conjunction).toContain("最接近的時刻是 5月8日 02:40，相距約 0.6 度");
    expect(conjunction).toContain(
      "URL:https://example.com/sky?date=2027-05-08&time=04%3A49&city=taipei\r\n",
    );

    // 從開始看得到時起，佔 3 小時
    const opposition = zhTW.get(oppositionId)!;
    expect(opposition).toContain("DTSTART:20270211T1024");
    expect(opposition).toContain("DTEND:20270211T1324");
    expect(opposition).toContain("SUMMARY:木星衝\r\n");
    expect(opposition).toContain("2月11日 08:17（台北時間）");
    expect(opposition).toContain("18:24 到 05:49 看得到木星");

    const en = build("en");
    expect(en.get(conjunctionId)).toContain("SUMMARY:Venus and Saturn close together\r\n");
    expect(en.get(conjunctionId)).toContain("Look east at 04:49 (Taipei time)\\, before sunrise");
    expect(en.get(oppositionId)).toContain("SUMMARY:Jupiter at opposition\r\n");
  });

  test("feed_follows_subscription_rules", () => {
    const body = buildCalendarFeed({
      from: new Date("2026-12-28T00:00:00Z"),
      city: taipei,
      locale: "zh-TW",
      origin: "https://example.com",
    });
    const stamps = new Set(body.match(/^DTSTAMP:.*$/gm));

    // METHOD 屬於會議邀請（iTIP），訂閱用的行事曆不需要
    expect(body).not.toContain("METHOD:");
    // 沒有 METHOD 時，DTSTAMP 是事件最後修訂的時間，不是發生的時間
    expect(stamps).toEqual(new Set(["DTSTAMP:20261230T000000Z"]));
  });

  test("feed_is_reused_within_a_day", () => {
    const search = vi.mocked(upcomingEvents.getUpcomingEvents);
    const request = {
      now: new Date("2027-03-01T01:00:00Z"),
      city: taipei,
      locale: "zh-TW",
      origin: "https://example.com",
    } as const;
    search.mockClear();

    const first = getCalendarFeed(request);
    expect(getCalendarFeed({ ...request, now: new Date("2027-03-01T23:00:00Z") })).toBe(first);
    expect(search).toHaveBeenCalledTimes(1);

    // 城市、語系與網域不同時各自產生
    expect(getCalendarFeed({ ...request, city: resolveCity("london") })).toContain("倫敦");
    expect(getCalendarFeed({ ...request, locale: "en" })).toContain("Taipei");
    expect(getCalendarFeed({ ...request, origin: "https://preview.example.com" })).toContain(
      "https://preview.example.com",
    );
    expect(search).toHaveBeenCalledTimes(4);

    // 隔天重新計算
    getCalendarFeed({ ...request, now: new Date("2027-03-02T00:00:00Z") });
    expect(search).toHaveBeenCalledTimes(5);
  });

  test("long_lines_are_folded_without_splitting_characters", () => {
    const line = `SUMMARY:${"象限儀座流星雨🌠".repeat(10)}`;
    const folded = foldLine(line).split("\r\n");

    expect(folded.length).toBeGreaterThan(1);
    for (const part of folded) {
      expect(encoder.encode(part).length).toBeLessThanOrEqual(75);
    }
    expect(folded.slice(1).every((part) => part.startsWith(" "))).toBe(true);
    expect(foldLine(line).replaceAll("\r\n ", "")).toBe(line);
    expect(foldLine("A".repeat(75))).toBe("A".repeat(75));
  });

  test("text_values_are_escaped", () => {
    expect(escapeText("a\\b;c,d\ne")).toBe("a\\\\b\\;c\\,d\\ne");
  });
});
