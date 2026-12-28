import { expect, test } from "vite-plus/test";

import enMars from "@/locales/en/mars-missions.server";
import enMoon from "@/locales/en/moon-missions.server";
import zhMars from "@/locales/zh-TW/mars-missions.server";
import zhMoon from "@/locales/zh-TW/moon-missions.server";

import { DATA_DATE, MARS_LANDINGS, MOON_LANDINGS } from "./landings.server";

// NSSDCA 依 LRO 影像測得的登月小艇座標（北緯、東經為正）
const APOLLO_SITES = {
  "apollo-11": [0.67416, 23.47314],
  "apollo-12": [-3.0128, -23.4219],
  "apollo-14": [-3.64589, -17.47194],
  "apollo-15": [26.13239, 3.6333],
  "apollo-16": [-8.9734, 15.5011],
  "apollo-17": [20.1911, 30.7723],
};

test("landing_data_is_complete_and_consistent", () => {
  // 月球：無人的 Luna 8 次、Surveyor 5 次、2013 年起 9 次，加上六次阿波羅
  expect(MOON_LANDINGS).toHaveLength(28);
  expect(MARS_LANDINGS).toHaveLength(12);

  for (const [landings, zh, en] of [
    [MOON_LANDINGS, zhMoon, enMoon],
    [MARS_LANDINGS, zhMars, enMars],
  ] as const) {
    const ids = landings.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(zh).sort()).toEqual([...ids].sort());
    expect(Object.keys(en).sort()).toEqual([...ids].sort());

    const dates = landings.map(({ date }) => date);
    expect(dates).toEqual([...dates].sort());
    expect(dates.at(-1)! <= DATA_DATE).toBe(true);

    for (const { id, date, latitude, longitude, source } of landings) {
      expect(new Date(date).toISOString().slice(0, 10), id).toBe(date);
      expect(Math.abs(latitude), id).toBeLessThanOrEqual(90);
      expect(Math.abs(longitude), id).toBeLessThanOrEqual(180);
      expect(source, id).toMatch(/^https:\/\//);
      for (const texts of [zh, en]) {
        const { name, place, summary, status } = (
          texts as Record<string, (typeof zhMoon)["luna-9"]>
        )[id];
        for (const text of [name, place, summary, status]) {
          expect(text, id).toMatch(/\S/);
        }
      }
    }
  }

  const crewed = MOON_LANDINGS.filter(({ isCrewed }) => isCrewed);
  expect(
    Object.fromEntries(crewed.map(({ id, latitude, longitude }) => [id, [latitude, longitude]])),
  ).toEqual(APOLLO_SITES);
  expect(MARS_LANDINGS.some(({ isCrewed }) => isCrewed)).toBe(false);
  expect(MARS_LANDINGS.filter(({ outcome }) => outcome === "active").map(({ id }) => id)).toEqual([
    "curiosity",
    "perseverance",
  ]);
});
