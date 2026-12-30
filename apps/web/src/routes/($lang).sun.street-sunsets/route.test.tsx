import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";

import { getPageData } from "./page-data.server";
import StreetSunsets from "./route";

/** 某個時刻（台灣時間）開啟頁面 */
function render(now: string, { year = null as string | null, locale = "zh-TW" as Locale } = {}) {
  const loaderData = getPageData(new Date(`${now}+08:00`), year);
  const props = { loaderData } as ComponentProps<typeof StreetSunsets>;
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/sun/street-sunsets" : "/sun/street-sunsets";
  const router = createMemoryRouter([{ path, element: <StreetSunsets {...props} /> }], {
    initialEntries: [year === null ? path : `${path}?year=${year}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const answer = html.slice(html.indexOf('data-testid="next-sunset"'), html.indexOf("<figure"));
  const toText = (part: string) =>
    part
      .slice(part.indexOf(">") + 1)
      .replaceAll(/<[^>]+>/g, " ")
      .replaceAll(/\s+/g, " ")
      .trim();
  return { answer: toText(answer), html, loaderData };
}

test("answer_names_next_sunset", () => {
  const { answer, loaderData } = render("2026-12-31T12:00:00");
  expect(answer).toContain("下一次懸日是 2027年1月14日起的三天，在桃園市桃園區的南平路。");
  expect(answer).toContain("1月14日 17:09 1月15日 17:08 1月16日 17:07");
  expect(answer).toContain("站在經國路以西的路段，往西南方看");
  expect(loaderData.year).toBe(2027);
});

test("answer_follows_the_three_days", () => {
  expect(render("2027-08-06T20:00:00").answer).toContain(
    "明天傍晚看得到懸日，在台北市的峨眉街（18:10 前後）。",
  );
  // 8 月 8 日的時刻是 18:13，時段到 18:23
  expect(render("2027-08-08T12:00:00").answer).toContain(
    "今天傍晚看得到懸日，在台北市的峨眉街（18:13 前後）。",
  );
  expect(render("2027-08-08T18:22:00").answer).toContain("今天傍晚");
  expect(render("2027-08-08T18:25:00").answer).toContain("明天傍晚");
  expect(render("2027-08-09T18:30:00").answer).toContain(
    "下一次懸日是 2027年8月11日起的三天，在台北市的忠孝東西路。",
  );
});

test("answer_lists_streets_on_the_same_day", () => {
  const { answer } = render("2027-11-08T10:00:00");
  expect(answer).toContain("南投縣南投市的民族路");
  expect(answer).toContain("高雄市苓雅區的青年一、二路");
  expect(answer).toContain("，以及");
});

test("year_can_be_changed", () => {
  const getYear = (value: string | null, now = "2026-12-31T12:00:00") =>
    render(now, { year: value }).loaderData;
  expect(getYear("2030").year).toBe(2030);
  expect(getYear("2030").events).toHaveLength(16);
  for (const value of ["2024", "2051", "abcd", ""]) {
    expect(getYear(value).year, value).toBe(2027);
  }
  // 換年份不影響第一個畫面的答案
  expect(render("2026-12-31T12:00:00", { year: "2030" }).answer).toContain("2027年1月14日");
  // 頭尾的年份只有一邊的連結
  expect(render("2026-12-31T12:00:00", { year: "2025" }).html).not.toContain("year=2024");
  expect(render("2026-12-31T12:00:00", { year: "2050" }).html).not.toContain("year=2051");
});

test("default_year_stays_in_range", () => {
  // 2050 年的最後一次結束後，下一次在 2051 年，超出可以查的範圍
  const { answer, loaderData } = render("2050-12-15T12:00:00");
  expect(answer).toContain("2051年1月");
  expect(loaderData.year).toBe(2050);
});

test("english_answer", () => {
  expect(render("2026-12-31T12:00:00", { locale: "en" }).answer).toContain(
    "The next street sunset starts on January 14, 2027 and lasts three days: Nanping Road in Taoyuan District, Taoyuan.",
  );
});
