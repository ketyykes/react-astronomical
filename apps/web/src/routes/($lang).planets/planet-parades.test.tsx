import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getPlanetParades } from "@/lib/astronomy/planet-parades.server";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { PlanetParades } from "./components/planet-parades";

function render(cityId: CityId, locale: Locale = "zh-TW", now = "2026-12-31T12:00:00+08:00") {
  const city = resolveCity(cityId);
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const element = <PlanetParades parades={getPlanetParades(new Date(now), city, 4)} city={city} />;
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter([{ path: "*", element }], {
          initialEntries: [locale === "en" ? "/en/planets" : "/planets"],
        })}
      />
    </I18nextProvider>,
  );
  return { html, text: html.replaceAll(/<[^>]+>/g, "") };
}

test("parades_answer_for_the_city", () => {
  const taipei = render("taipei");
  expect(taipei.text).toContain(
    "台北下一次同時看得到四顆以上的肉眼行星，是 2028年6月25日到 7月6日的清晨。五顆到齊最好的機會是 2028年10月23日清晨，只有約 4 分鐘。",
  );
  // 連到那一晚的行星頁
  expect(taipei.html).toMatch(/href="\/planets\?date=2028-0[67]-\d\d"/);
  // 中途換了行星時分段寫
  expect(taipei.text).toContain("2028年10月15日到 10月22日：水星、金星、火星和土星");
  expect(taipei.html.match(/<h3/g)).toHaveLength(4);

  const london = render("london");
  expect(london.text).toContain("到 2035 年底，在倫敦沒有同時看得到四顆以上肉眼行星的時候。");
  expect(london.html).not.toContain("<ol");

  const sydney = render("sydney", "en");
  expect(sydney.text).toMatch(
    /The next time four or more naked-eye planets are up at once in Sydney is June 20, 2028 to July 4, 2028, before sunrise\. All five are never 10° up at once in Sydney/,
  );
  expect(sydney.text).not.toMatch(/\{\{|undefined/);
});
