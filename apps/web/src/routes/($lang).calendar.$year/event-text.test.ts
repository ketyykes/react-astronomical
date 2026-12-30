import i18next from "i18next";
import { describe, expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getYearEvents } from "@/lib/astronomy/year-events.server";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getEventDetails, getHighlightText, TEXT_NAMESPACES } from "./event-text";

const i18n = i18next.createInstance();
void i18n.init({ resources, interpolation: { escapeValue: false }, initAsync: false });

/** 某一天的滿月，或以網址代稱指定的日食與月食，在清單與重點的說明 */
function getTexts(cityId: CityId, date: string, slug?: string, locale: Locale = "zh-TW") {
  const city = resolveCity(cityId);
  const event = getYearEvents(Number(date.slice(0, 4)), city).find((item) =>
    slug ? item.id === slug : item.type === "fullMoon" && item.date === date,
  )!;
  expect(event.date).toBe(date);
  const options = { t: i18n.getFixedT(locale, TEXT_NAMESPACES), locale, city };
  return { details: getEventDetails(event, options), highlight: getHighlightText(event, options) };
}

describe("滿月", () => {
  test.each([
    // 凌晨最圓的，屬於前一天晚上
    ["taipei", "2027-12-14", "凌晨 00:09 最圓，前一天晚上到這天清晨整夜可見"],
    ["new-york", "2026-01-03", "凌晨 05:03 最圓，前一天晚上到這天清晨整夜可見"],
    // 上午最圓的，前後兩晚差不多
    ["taipei", "2027-04-21", "06:27 最圓，前一晚和當晚都很圓"],
    ["taipei", "2027-11-14", "11:26 最圓，前一晚和當晚都很圓"],
    ["sydney", "2026-12-24", "12:28 最圓，當天晚上整夜可見"],
    ["taipei", "2027-07-18", "23:45 最圓，當天晚上整夜可見"],
  ] as const)("full_moon_text_names_the_right_night %s %s", (cityId, date, text) => {
    expect(getTexts(cityId, date).details).toContain(text);
  });
});

describe("月食", () => {
  const eclipse2029 = "total-lunar-eclipse-2029-12-20";

  test("hidden_totality_is_described_as_partial", () => {
    // 東京的月亮在全食開始前落下
    const { details, highlight } = getTexts("tokyo", "2029-12-21", eclipse2029);
    expect(details).toBe("凌晨 05:55 到 06:47 看得到月偏食，全食時月亮在地平線下");
    expect(highlight).toBe("凌晨 05:55 到 06:47 看得到月偏食；全食的時候，月亮在地平線下。");
  });

  test("penumbral_maximum_below_horizon_is_explained", () => {
    // 台北 06:21 月落，食甚在 07:13
    const { details } = getTexts("taipei", "2027-02-21", "penumbral-lunar-eclipse-2027-02-20");
    expect(details).toBe("看不出來：變化很小，而且 07:13 食甚時月亮在地平線下");
  });

  test("moonset_during_totality_is_not_called_maximum", () => {
    const { details, highlight } = getTexts("taipei", "2029-12-21", eclipse2029);
    const course = "凌晨 04:55 到 06:36 看得到，06:14 起全食，月亮 06:36 落下時還沒到食甚";
    expect(details).toBe(course);
    expect(highlight).toBe(`整個月面會變成暗紅色，用肉眼就能看。${course}。`);

    const newYork = getTexts("new-york", "2026-03-03", "total-lunar-eclipse-2026-03-03", "en");
    expect(newYork.details).toContain("totality starts at 06:04");
    expect(newYork.details).toContain("sets at 06:27 before maximum eclipse");
    expect(newYork.highlight).not.toContain("deepest at");
  });

  test("maximum_after_midnight_is_marked_next_day", () => {
    const slug = "total-lunar-eclipse-2028-12-31";
    expect(getTexts("taipei", "2028-12-31", slug).details).toMatch(
      /^23:07 到隔天 \d{2}:\d{2} 看得到，隔天 00:5\d 月面完全在地球本影裡$/,
    );
  });

  test("slight_partial_eclipse_is_not_oversold", () => {
    const { details, highlight } = getTexts(
      "new-york",
      "2028-01-11",
      "partial-lunar-eclipse-2028-01-12",
    );
    expect(details).toBe("22:44 到 23:42 看得到，但只有邊緣一小角變暗，不容易察覺");
    expect(highlight).toContain("不容易察覺");
    expect(highlight).not.toContain("用肉眼就能看");
    // 遮住 33% 的照常說明
    expect(getTexts("taipei", "2028-07-07", "partial-lunar-eclipse-2028-07-06").details).toContain(
      "33%",
    );
  });
});

describe("當地看不到的日食與月食", () => {
  test("other_cities_are_listed_with_what_they_see", () => {
    // 地點的代碼由頁面的 loader 換成名稱，EG 是埃及、AU 是澳洲
    const partial = getTexts("taipei", "2027-08-02", "total-solar-eclipse-2027-08-02");
    expect(partial.details).toBe("台北看不到；新加坡和倫敦看得到日偏食，時間最長的地方在EG");
    expect(partial.highlight).toBe(
      "台北看不到；新加坡和倫敦看得到日偏食。在EG，太陽會完全被遮住約 6 分 23 秒。",
    );
    // 雪梨在全食帶上
    expect(getTexts("taipei", "2028-07-22", "total-solar-eclipse-2028-07-22").details).toBe(
      "台北看不到；雪梨看得到日全食，新加坡看得到日偏食，時間最長的地方在AU",
    );
    expect(getTexts("taipei", "2028-07-22", "total-solar-eclipse-2028-07-22", "en").details).toBe(
      "Not visible from Taipei; total from Sydney, partial from Singapore; longest: AU",
    );
    expect(getTexts("taipei", "2026-08-28", "partial-lunar-eclipse-2026-08-28").details).toContain(
      "看得到月偏食",
    );
  });

  test("penumbral_eclipse_elsewhere_is_hard_to_notice", () => {
    expect(getTexts("taipei", "2027-08-17", "penumbral-lunar-eclipse-2027-08-17").details).toBe(
      "台北看不到；這時月亮在雪梨、紐約和洛杉磯的地平線上，但肉眼也幾乎看不出來",
    );
  });
});

test("local_totality_uses_local_duration", () => {
  // 最長的地點是 5 分 10 秒，雪梨只有不到 4 分鐘
  const { highlight } = getTexts("sydney", "2028-07-22", "total-solar-eclipse-2028-07-22");
  expect(highlight).toBe("雪梨看得到日全食，14:01 太陽會完全被遮住，前後約 3 分 49 秒。");
});

test("annular_highlight_uses_longest_place", () => {
  const slug = "annular-solar-eclipse-2032-05-09";
  expect(getTexts("taipei", "2032-05-09", slug).highlight).toContain(
    "在indian-ocean，太陽會剩下一圈光環，最久約 42 秒。",
  );
  expect(getTexts("taipei", "2032-05-09", slug, "en").highlight).toContain(
    "A ring of sunlight lasts up to about 42 s (indian-ocean).",
  );
});
