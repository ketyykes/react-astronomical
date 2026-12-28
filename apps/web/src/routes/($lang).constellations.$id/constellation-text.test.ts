import i18next from "i18next";
import { describe, expect, test } from "vite-plus/test";

import { SUPPORTED_LOCALES, type Locale } from "@/i18n/config";
import { CONSTELLATIONS } from "@/lib/astronomy/constellations.server";
import { CITIES } from "@/lib/cities";
import resources from "@/locales";

import { getCityView } from "./constellation-details.server";
import { type ConstellationText, getPageText } from "./constellation-text";

const NOW = new Date("2026-12-28T04:00:00Z");

const i18n = i18next.createInstance({ resources, interpolation: { escapeValue: false } });
await i18n.init();

function getText(locale: Locale): ConstellationText {
  return i18n.getFixedT(locale, ["constellations", "common", "cities"]);
}

describe("星座頁的文字", () => {
  test("constellation_titles_and_descriptions_are_unique", () => {
    const pages = SUPPORTED_LOCALES.flatMap((locale) =>
      CONSTELLATIONS.map((constellation) =>
        getPageText(
          getText(locale),
          getCityView(constellation, NOW, CITIES[0], locale),
          constellation.stars[0].id,
          CITIES[0].id,
          locale,
        ),
      ),
    );

    expect(new Set(pages.map(({ title }) => title)).size).toBe(176);
    expect(new Set(pages.map(({ description }) => description)).size).toBe(176);
    for (const { title, description } of pages) {
      expect(title + description).not.toMatch(/undefined|\{\{|detail\./);
    }
  });
});
