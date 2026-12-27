import { describe, expect, test } from "vite-plus/test";

import { buildCalendarFeed, escapeText, foldLine } from "@/lib/calendar-feed.server";
import { resolveCity } from "@/lib/cities";
import { loader } from "@/routes/calendar[.]ics";

const encoder = new TextEncoder();
const taipei = resolveCity("taipei");

// 接回折行後取出各事件的內容，以 UID 為鍵
function getEvents(ics: string): Map<string, string> {
  const blocks = ics.replaceAll("\r\n ", "").match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) ?? [];
  return new Map(blocks.map((block) => [/^UID:(.*)\r$/m.exec(block)![1], block]));
}

describe("行事曆訂閱", () => {
  test("calendar_feed_is_valid_ics", async () => {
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
    expect(body).toContain("ISO 12312-2");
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
