import { describe, expect, test } from "vite-plus/test";

import { getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";

import { getUpcomingItems } from "./upcoming-items.server";

const taipei = resolveCity("taipei");

function getItems(time: string) {
  const now = new Date(time);
  return getUpcomingItems(now, taipei, getTonight(now, taipei).sunrise);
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
