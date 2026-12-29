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
          false,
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
      getConstellationList(new Date(time), resolveCity(cityId), "zh-TW", true).highlights;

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
        for (const { id, current } of highlights) {
          expect(current!.altitude, `${city.id} ${hour} ${id}`).toBeGreaterThanOrEqual(25);
        }
      }
    }
  });

  test("seasons_follow_hemisphere", () => {
    const getSeasons = (cityId: string) =>
      getConstellationList(
        new Date("2026-12-28T04:00:00Z"),
        resolveCity(cityId),
        "zh-TW",
        false,
      ).later.map(({ firstMonth, season }) => [firstMonth, season]);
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
