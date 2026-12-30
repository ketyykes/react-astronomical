import { describe, expect, test } from "vite-plus/test";

import { getTonight } from "@/lib/astronomy/tonight.server";
import { getUpcomingItems } from "@/lib/astronomy/upcoming-items.server";
import { resolveCity } from "@/lib/cities";
import { formatTime, getLocalDate } from "@/lib/format-time";

const taipei = resolveCity("taipei");

function getItems(time: string) {
  const now = new Date(time);
  return getUpcomingItems(now, taipei, getTonight(now, taipei).sunrise, 5);
}

describe("首頁的天象預告", () => {
  test("upcoming_items_count_local_days", () => {
    // 台北已是 1 月 2 日；象限儀座最佳時段在 1 月 4 日清晨
    const items = getItems("2027-01-01T17:00:00Z");

    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({ type: "meteorShower", id: "quadrantids", when: 2 });
    expect(items[1]).toMatchObject({ type: "fullMoon", when: 20 });
  });

  test("events_before_dawn_belong_to_tonight", () => {
    // 1 月 3 日晚上看，1 月 4 日清晨的時段屬於今晚
    const [quadrantids] = getItems("2027-01-03T20:00:00+08:00");

    expect(quadrantids).toMatchObject({ id: "quadrantids", when: "tonight" });
  });

  test("daytime_full_moon_is_seen_tonight", () => {
    // 台北 2027-02-21 07:24 滿月
    expect(getItems("2027-02-21T12:00:00+08:00")[0]).toMatchObject({
      type: "fullMoon",
      when: "tonight",
      isDaytime: true,
      isSuper: true,
    });
    // 2027-01-22 20:17 滿月，已經天黑
    expect(getItems("2027-01-21T12:00:00+08:00")[0]).toMatchObject({
      type: "fullMoon",
      when: "tomorrow",
      isDaytime: false,
      isSuper: true,
    });
  });

  test("mars_opposition_has_magnitude", () => {
    const [opposition] = getItems("2027-02-19T20:00:00+08:00");

    expect(opposition).toMatchObject({ type: "marsOpposition", when: "tonight", path: "/mars" });
    expect("magnitude" in opposition && opposition.magnitude).toBeCloseTo(-1.2, 1);
    // 列出看得到的起訖：台北 18:31 到隔天 05:56
    expect(opposition.time.toISOString()).toBe("2027-02-19T10:32:00.000Z");
    expect("end" in opposition && opposition.end.toISOString()).toBe("2027-02-19T21:57:00.000Z");
  });

  test("planet_events_use_viewing_time", () => {
    // 金星與土星在 5 月 8 日清晨看，5 月 7 日晚上起算是今晚
    const [conjunction] = getItems("2027-05-07T20:00:00+08:00");
    expect(conjunction).toMatchObject({
      type: "conjunction",
      planets: ["venus", "saturn"],
      when: "tonight",
      isMorning: true,
      path: "/sky?date=2027-05-08&time=04%3A49",
    });
    expect(formatTime(conjunction.time, "zh-TW", taipei.timeZone)).toBe("04:49");
    expect("azimuth" in conjunction && conjunction.azimuth).toBeCloseTo(88, 0);

    // 金星與火星在 11 月 25 日傍晚看
    expect(getItems("2027-11-24T12:00:00+08:00")[0]).toMatchObject({
      type: "conjunction",
      when: "tomorrow",
      isMorning: false,
    });

    // 土星衝在 2028-10-31 01:17，要在 10 月 30 日晚上看
    const [opposition] = getItems("2028-10-29T12:00:00+08:00");
    expect(opposition).toMatchObject({ type: "opposition", planet: "saturn", when: "tomorrow" });
    expect(getLocalDate(opposition.time, taipei.timeZone)).toBe("2028-10-30");
  });

  test("solar_eclipse_is_today_not_tonight", () => {
    // 台北 2030-06-01 的日食在下午
    expect(getItems("2030-06-01T09:00:00+08:00")[0]).toMatchObject({
      type: "solar",
      kind: "partial",
      when: "today",
    });
    expect(getItems("2030-05-31T20:00:00+08:00")[0]).toMatchObject({ when: "tomorrow" });
  });
});
