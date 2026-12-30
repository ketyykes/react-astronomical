import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getSolarTerms, getSolarTermsOn } from "@/lib/astronomy/solar-terms.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { SolarTerms } from "./solar-terms";

/** 當地日期是 today 時，year 那一年的節氣區塊 */
function render(
  today: string,
  year: number,
  { locale = "zh-TW" as Locale, cityId = "taipei" } = {},
) {
  const city = resolveCity(cityId);
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const element = (
    <SolarTerms
      year={year}
      terms={getSolarTerms(year)}
      today={today}
      currentTerms={getSolarTermsOn(today, city.timeZone)}
      city={city}
    />
  );
  const path = locale === "en" ? "/en" : "/";
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter([{ path, element }], { initialEntries: [path] })}
      />
    </I18nextProvider>,
  );
  return html.replace(/<li/g, "\n<li").replace(/<[^>]+>/g, "");
}

test("sentence_says_where_today_falls", () => {
  // 兩個節氣之間；和頁面不同年的寫出年份
  expect(render("2026-12-31", 2027)).toContain(
    "現在的節氣是冬至，從 2026年12月22日開始。下一個是小寒，1月5日 22:10，還有 5 天。",
  );
  expect(render("2026-12-31", 2026)).toContain(
    "從 12月22日開始。下一個是小寒，2027年1月5日 22:10，還有 5 天。",
  );
  expect(render("2027-01-04", 2027)).toContain("下一個是小寒，就是明天，1月5日 22:10。");
  expect(render("2027-01-05", 2027)).toContain("今天是小寒，交節的時刻是 22:10。下一個是大寒，");

  const en = { locale: "en" as const };
  expect(render("2027-01-04", 2027, en)).toContain(
    "which began on December 22, 2026. Next is Minor Cold, which begins tomorrow, January 5, at 22:10.",
  );
  expect(render("2027-01-05", 2027, en)).toContain(
    "Today is Minor Cold; the exact moment is 22:10. Next is Major Cold on",
  );
});

test("list_marks_the_current_term_of_that_year", () => {
  const getMarked = (text: string) => text.split("\n").filter((line) => line.includes("現在"));
  expect(getMarked(render("2026-12-31", 2026)).at(-1)).toMatch(/^冬至 現在/);
  // 下一年的清單沒有去年的冬至，只有開頭那一句
  expect(getMarked(render("2026-12-31", 2027))).toHaveLength(1);
});

test("southern_cities_explain_the_names", () => {
  expect(render("2027-06-22", 2027, { cityId: "sydney" })).toContain("依北半球的季節");
  expect(render("2027-06-22", 2027)).not.toContain("依北半球的季節");
});
