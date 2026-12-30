import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getBirthdaySky } from "@/lib/astronomy/birthday.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import Birthday from "./route";

/** 農曆生日那一節的文字；now 是台北時間 */
function getLunarText(date: string, { now = "2026-12-31", locale = "zh-TW" as Locale } = {}) {
  const city = resolveCity("taipei");
  const time = new Date(`${now}T20:00:00+08:00`);
  const loaderData = { city, date, now: time, error: null, sky: getBirthdaySky(date, city, time) };
  const props = { loaderData } as unknown as ComponentProps<typeof Birthday>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = `${locale === "en" ? "/en" : ""}/birthday`;
  const router = createMemoryRouter([{ path, element: <Birthday {...props} /> }], {
    initialEntries: [`${path}?date=${date}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  expect(html).toContain('href="#lunar-birthday"');
  const section = html.slice(html.indexOf('id="lunar-birthday"'));
  const text = section.slice(0, section.indexOf("</section>")).replace(/<[^>]+>/g, "|");
  // 沒有缺字，也沒有沒填的變數
  expect(text).not.toMatch(/\{\{|lunar\.|undefined/);
  return text;
}

test("lunar_birthday_has_dates_and_same_day_years", () => {
  const text = getLunarText("1995-08-17");
  expect(text).toContain("農曆七月廿二");
  expect(text).toContain("下一次農曆生日是國曆 2027年8月23日星期一。");
  expect(text).toContain("2028年9月10日星期日");
  expect(text).not.toMatch(/閏|廿九/);
  expect(getLunarText("1995-08-17", { now: "2027-08-23" })).toContain("今天就是你的農曆生日。");

  const english = getLunarText("1995-08-17", { locale: "en" });
  expect(english).toContain("Your next lunar birthday is Monday, August 23, 2027.");
});

test("lunar_birthday_explains_special_dates", () => {
  // 閏月出生
  const leap = getLunarText("1995-10-09");
  expect(leap).toContain("農曆閏八月十五");
  expect(leap).toContain("有的年份用閏八月，沒有的年份用八月");
  // 三十日出生
  const thirtieth = getLunarText("1984-02-01");
  expect(thirtieth).toContain("那個月沒有三十，用廿九");
  // 到 100 歲都不會同一天
  expect(getLunarText("1944-07-20")).toContain(
    "到 2044 年為止，你的國曆生日和農曆生日都不會落在同一天。",
  );
  // 剛出生的人與兩種語系的各種日期都寫得出來
  for (const locale of ["zh-TW", "en"] as const) {
    for (const date of ["2026-12-31", "2000-02-29", "1900-01-01", "1984-02-01", "1995-10-09"]) {
      expect(getLunarText(date, { locale }).length, `${locale} ${date}`).toBeGreaterThan(100);
    }
  }
});
