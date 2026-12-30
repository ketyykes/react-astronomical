import i18next from "i18next";
import { describe, expect, test } from "vite-plus/test";

import { SUPPORTED_LOCALES, type Locale } from "@/i18n/config";
import { CONSTELLATIONS, getConstellation } from "@/lib/astronomy/constellations.server";
import { CITIES, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getCityView } from "./constellation-details.server";
import {
  type ConstellationText,
  getAnswerSentences,
  getNextMonthText,
  getPageText,
} from "./constellation-text";

const NOW = new Date("2026-12-28T04:00:00Z");

const i18n = i18next.createInstance({ resources, interpolation: { escapeValue: false } });
await i18n.init();

function getText(locale: Locale): ConstellationText {
  return i18n.getFixedT(locale, ["constellations", "common", "cities"]);
}

function getAnswer(id: string, cityId: string, locale: Locale = "zh-TW") {
  const city = resolveCity(cityId);
  const view = getCityView(getConstellation(id)!, NOW, city, locale);
  return getAnswerSentences(getText(locale), view, city, locale).join("");
}

describe("星座頁的文字", () => {
  test("constellation_titles_and_descriptions_are_unique", () => {
    const pages = SUPPORTED_LOCALES.flatMap((locale) =>
      CONSTELLATIONS.map((constellation) =>
        getPageText(
          getText(locale),
          getCityView(constellation, NOW, CITIES[0], locale),
          constellation.stars[0].id,
          CITIES[0],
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

  test("altitude_near_limits_is_not_contradictory", () => {
    // 天壇座中心在台北最高 9.71 度，看得清楚的緯度取整數後和台北相同
    const ara = getAnswer("ara", "taipei");
    expect(ara).toContain("它的中心最高不到 10 度，");
    expect(ara).toContain("要比台北再往南一點才看得清楚整個星座。");
    expect(ara).not.toMatch(/約 10 度|北緯/);
    const english = getAnswer("ara", "taipei", "en");
    expect(english).toContain("less than 10° up");
    expect(english).toContain("a little farther south than Taipei");

    // 顯微鏡座中心在倫敦最高 0.46 度，不是永遠在地平線下
    const mic = getAnswer("mic", "london");
    expect(mic).toContain("它的中心最高不到 1 度，幾乎貼著地平線");
    expect(mic).not.toContain("永遠在地平線下");

    expect(getAnswer("cru", "london")).toContain("它的中心永遠在地平線下");
    // 還升得上來的不可說看不到，下一段會寫台灣哪裡有機會
    expect(getAnswer("cru", "taipei")).toContain(
      "在台北很難看到南十字座：它的中心最高約 5 度，幾乎貼著地平線",
    );
    expect(getAnswer("cru", "taipei")).not.toContain("看不到南十字座");
    expect(getAnswer("cru", "taipei")).toContain("要到北緯約 20 度以南才看得清楚。");
  });

  test("next_month_in_the_following_year_is_labeled", () => {
    // 適合的月份只有這個月、今晚又看不到時，下一次是一整年後
    expect(getNextMonthText(getText("zh-TW"), 4, 4, "zh-TW")).toBe("明年 4月");
    expect(getNextMonthText(getText("en"), 4, 4, "en")).toBe("April next year");
    expect(getNextMonthText(getText("zh-TW"), 5, 4, "zh-TW")).toBe("5月");
  });
});
