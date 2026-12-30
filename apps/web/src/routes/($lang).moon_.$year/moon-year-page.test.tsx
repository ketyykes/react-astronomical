import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getMoonYearPage, TEXT_NAMESPACES } from "./moon-year-page.server";
import MoonYear from "./route";

function render(year: number, { cityId = "taipei", locale = "zh-TW" as Locale } = {}) {
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const loaderData = getMoonYearPage(
    year,
    resolveCity(cityId),
    i18n.getFixedT(locale, TEXT_NAMESPACES),
  );
  const props = { loaderData } as unknown as ComponentProps<typeof MoonYear>;
  const path = `${locale === "en" ? "/en" : ""}/moon/${year}`;
  const router = createMemoryRouter([{ path, element: <MoonYear {...props} /> }], {
    initialEntries: [cityId === "taipei" ? path : `${path}?city=${cityId}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const toText = (part: string) =>
    part
      .replaceAll("</p>", "|")
      .replaceAll(/<[^>]+>/g, " ")
      .replaceAll("&#x27;", "'")
      .replaceAll(/\s+/g, " ")
      .replaceAll(" |", "|")
      .trim();
  const answer = html.slice(html.indexOf('data-testid="moon-year-answer"'));
  const getRows = (index: number) =>
    html
      .split("<tbody")
      [index].split("</tbody>")[0]
      .split("<tr")
      .slice(1)
      .map((row) => toText(row.slice(row.indexOf(">") + 1)));
  return {
    html,
    answer: toText(answer.slice(answer.indexOf(">") + 1, answer.indexOf("</div>"))),
    fullMoons: getRows(1),
    newMoons: getRows(2),
    toText,
  };
}

test("year_answers_first", () => {
  expect(render(2027).answer).toBe(
    "2027 年有 12 次滿月，最大的是 1月22日。| 中秋節是 9月15日，月亮在隔天 07:03 最圓。| 超級月亮有 2 次：1月22日和2月21日。|",
  );
  // 2026 年中秋是 9 月 25 日，兩天後才最圓；2030 年當天就最圓
  expect(render(2026).answer).toContain("中秋節是 9月25日，月亮在 9月27日 00:49 最圓。|");
  expect(render(2030).answer).toMatch(/中秋節是 9月12日，月亮在當天 \d\d:\d\d 最圓。\|/);
  expect(render(2027, { locale: "en", cityId: "london" }).answer).toBe(
    "2027 has 12 full moons, and the largest is on January 22.| The Mid-Autumn Festival is on September 15, and the Moon is full the next day at 00:03.| 2 of them are supermoons: January 22 and February 20.|",
  );
});

test("full_moons_are_marked", () => {
  const { fullMoons, newMoons, html, toText } = render(2027);
  expect(fullMoons).toHaveLength(12);
  expect(fullMoons[0]).toBe("1月22日 週五 農曆十二月十五 年度最大 超級月亮 20:17 357,600");
  expect(fullMoons[1]).toBe(
    "2月21日 週日 農曆正月十六 超級月亮 半影月食，肉眼很難察覺 07:24 363,300",
  );
  expect(fullMoons[8]).toBe("9月16日 週四 農曆八月十六 離中秋節（9月15日）最近 07:03 399,300");
  expect(fullMoons[6]).toContain("年度最小");
  expect(html).toContain('href="/moon?date=2027-01-22"');

  expect(newMoons).toHaveLength(13);
  expect(newMoons[1]).toBe("2月6日 週六 農曆正月初一 春節 日環食，台北看不到 23:56");
  expect(html).toContain('href="/eclipses/annular-solar-eclipse-2027-02-06"');
  expect(newMoons[7]).toContain("日全食，台北看不到");

  // 依實際比例：最小的寬度是最大的 88%
  const figure = html.slice(html.indexOf("<figure"), html.indexOf("</figure>"));
  expect(figure).toMatch(/width:88\.\d+%/);
  expect(toText(figure)).toContain("最大的比最小的寬 14%");
});

test("blue_moon_is_the_second_in_a_month", () => {
  const getBlue = (year: number) =>
    render(year).fullMoons.flatMap((row) => (row.includes("藍月") ? row.split(" ")[0] : []));
  expect(getBlue(2026)).toEqual(["5月31日"]);
  expect(getBlue(2027)).toEqual([]);
  expect(getBlue(2037)).toEqual(["1月31日", "3月31日"]);
});

test("lunar_eclipse_is_linked", () => {
  // 2029 年元旦的月全食在台北看得到；世界時是 2028 年
  const [first] = render(2029).fullMoons;
  expect(first).toContain("1月1日 週一");
  expect(first).toContain("月全食，台北看得到");
  expect(render(2028, { cityId: "london" }).fullMoons.at(-1)).toContain("月全食，倫敦看得到");
});

test("year_page_links_to_related_pages", () => {
  const { html } = render(2027, { cityId: "tokyo" });
  for (const path of ["/moon", "/moon/2026", "/moon/2028", "/eclipses", "/calendar/2027"]) {
    expect(html).toContain(`href="${path}?city=tokyo"`);
  }
  // 整年天象只到 2035 年
  expect(render(2040).html).not.toContain('href="/calendar/');
  expect(render(2026).html).not.toContain('href="/moon/2025');
  expect(render(2050).html).not.toContain('href="/moon/2051');
});
