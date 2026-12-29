import { describe, expect, test } from "vite-plus/test";

import { CITIES, resolveCity } from "@/lib/cities";
import "@/locales/texts/constellations";

import { getConstellationList } from "./constellation-list.server";
import { findMatches } from "./find-matches";

describe("星座列表", () => {
  test("list_is_complete_in_every_season", () => {
    for (const city of CITIES) {
      for (let month = 0; month < 12; month++) {
        const now = new Date(Date.UTC(2027, month, 21, 12));
        const { tonight, tonightCount, later, partial, hidden, highlights } = getConstellationList(
          now,
          city,
          "zh-TW",
          { stage: "before", verdict: null, window: null },
        );
        const tonightItems = tonight.flatMap(({ items }) => items);
        const label = `${city.id} ${month + 1}`;

        const ids = [tonightItems, later.flatMap(({ items }) => items), partial, hidden]
          .flat()
          .map(({ id }) => id);
        expect(new Set(ids).size, label).toBe(88);
        expect(ids, label).toHaveLength(88);
        expect(tonightItems, label).toHaveLength(tonightCount);
        // 開頭句固定寫出三個
        expect(highlights, label).toHaveLength(3);
        // 分組之後仍依時刻排列
        const times = tonightItems.map(({ bestTime }) => bestTime.getTime());
        expect(times, label).toEqual([...times].sort((a, b) => a - b));
      }
    }
  });

  test("night_highlights_are_still_up", () => {
    const getHighlights = (time: string, cityId: string) =>
      getConstellationList(new Date(time), resolveCity(cityId), "zh-TW", {
        stage: "during",
        verdict: "clear",
        window: null,
      }).highlights;

    // 台北 12 月底半夜，天鵝座早已落下
    const midnight = getHighlights("2026-12-29T00:30:00+08:00", "taipei");
    expect(midnight.map(({ id }) => id)).toEqual(["ori", "uma", "leo"]);
    for (const city of CITIES) {
      for (let hour = 0; hour < 24; hour += 3) {
        const highlights = getHighlights(
          new Date(Date.UTC(2027, 5, 21, hour)).toISOString(),
          city.id,
        );
        expect(highlights.length).toBeLessThanOrEqual(3);
        for (const { id, altitude } of highlights) {
          expect(altitude, `${city.id} ${hour} ${id}`).toBeGreaterThanOrEqual(25);
        }
      }
    }
  });

  test("highlights_fit_the_clearest_window", () => {
    const now = new Date("2026-12-29T11:00:00+08:00");
    const getHighlights = (start: string, end: string) =>
      getConstellationList(now, resolveCity("taipei"), "zh-TW", {
        stage: "before",
        verdict: "mixed",
        window: {
          start: new Date(`${start}:00+08:00`),
          end: new Date(`${end}:00+08:00`),
          cloud: 62,
        },
      }).highlights;

    // 凌晨 4 點起，獵戶座、仙后座和天鵝座都已經很低或落下
    const early = getHighlights("2026-12-30T04:00", "2026-12-30T05:44");
    expect(early.map(({ id }) => id)).toEqual(["uma", "leo", "gem"]);
    for (const { id, bestTime } of early) {
      expect(bestTime.getTime(), id).toBeGreaterThanOrEqual(Date.parse("2026-12-30T04:00+08:00"));
      expect(bestTime.getTime(), id).toBeLessThanOrEqual(Date.parse("2026-12-30T05:44+08:00"));
    }
    // 整晚都放晴時和沒有建議時段時相同
    const allNight = getHighlights("2026-12-29T18:07", "2026-12-30T05:44").map(({ id }) => id);
    expect(allNight).toEqual(
      getConstellationList(now, resolveCity("taipei"), "zh-TW", {
        stage: "before",
        verdict: null,
        window: null,
      }).highlights.map(({ id }) => id),
    );
  });

  test("cloudy_night_highlights_wait_for_the_window", () => {
    // 台北 2026-12-29 的實際預報：18 點多雲，凌晨 4 點起雲較少
    const window = {
      start: new Date("2026-12-30T04:00:00+08:00"),
      end: new Date("2026-12-30T05:44:00+08:00"),
      cloud: 62,
    };
    const getList = (verdict: "cloudy" | "mixed") =>
      getConstellationList(new Date("2026-12-29T18:20:00+08:00"), resolveCity("taipei"), "zh-TW", {
        stage: "during",
        verdict,
        window,
      });

    const cloudy = getList("cloudy");
    expect(cloudy.highlightPeriod).toBe("window");
    expect(cloudy.highlights.map(({ id }) => id)).toEqual(["uma", "leo", "gem"]);
    // 現在還有機會看到時，仍說現在的
    expect(getList("mixed").highlightPeriod).toBe("now");
  });

  test("seasons_follow_hemisphere", () => {
    const getSeasons = (cityId: string) =>
      getConstellationList(new Date("2026-12-28T04:00:00Z"), resolveCity(cityId), "zh-TW", {
        stage: "before",
        verdict: null,
        window: null,
      }).later.map(({ firstMonth, season }) => [firstMonth, season]);
    expect(getSeasons("taipei")).toEqual([
      [6, "summer"],
      [9, "autumn"],
    ]);
    expect(getSeasons("sydney")[0]).toEqual([3, "autumn"]);
    expect(getSeasons("singapore").every(([, season]) => season === null)).toBe(true);
  });

  test("filter_accepts_aliases_and_abbreviations", () => {
    expect([...findMatches("水瓶")]).toEqual(["aqr"]);
    expect([...findMatches("處女座")]).toEqual(["vir"]);
    expect([...findMatches(" Scorpio ")]).toEqual(["sco"]);
    expect([...findMatches("UMa")]).toEqual(["uma"]);
    expect([...findMatches("北斗")]).toEqual(["uma"]);
    for (const [query, id] of [
      ["Southern Cross", "cru"],
      ["Little Dipper", "umi"],
      ["little bear", "umi"],
      ["Great Bear", "uma"],
      ["swan", "cyg"],
      ["Northern Cross", "cyg"],
    ]) {
      expect([...findMatches(query)], query).toEqual([id]);
    }
    expect([...findMatches("大")].sort()).toEqual(["cma", "uma"]);
    expect(findMatches("").size).toBe(88);
    expect(findMatches("xyz").size).toBe(0);
  });
});
