import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import MeteorShowerDetail from "./route";
import { getShowerDetails } from "./shower-details.server";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00+08:00"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function renderHtml(id: string, cityId = "taipei", locale: Locale = "zh-TW") {
  const city = resolveCity(cityId);
  const loaderData = { details: getShowerDetails(findShower(id)!, new Date(), city), city };
  const props = { loaderData } as unknown as ComponentProps<typeof MeteorShowerDetail>;
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = `${locale === "en" ? "/en" : ""}/meteor-showers/${id}`;
  const router = createMemoryRouter([{ path, element: <MeteorShowerDetail {...props} /> }], {
    initialEntries: [`${path}?city=${cityId}`],
  });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
}

const getText = (html: string) =>
  html
    .replaceAll("<!-- -->", "")
    .replaceAll(/<svg.*?<\/svg>/g, " ")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll(/\s+/g, " ");

test("page_shows_where_meteors_come_from", () => {
  const html = renderHtml("quadrantids");
  const text = getText(html);
  expect(text).toContain("流星從哪裡飛出來？");
  expect(text).toMatch(/輻射點在北斗七星斗柄末端的搖光[左右上下]+方，約 1\d 度遠。/);
  expect(html).toMatch(/aria-label="[^"]*1月4日 0\d:\d\d[^"]*輻射點在東?北[東]?方[^"]*"/);
  expect(html).toMatch(/href="\/sky\?date=2027-01-04&amp;time=0\d%3A\d\d&amp;city=taipei"/);

  // 文字提到的亮星，圖上也要有名稱；窄版與寬版各一次
  expect(html.match(/<text[^>]*>搖光<\/text>/g)).toHaveLength(2);
  expect(renderHtml("lyrids").match(/<text[^>]*>織女星<\/text>/g)).toHaveLength(2);

  const english = getText(renderHtml("quadrantids", "london", "en"));
  expect(english).toMatch(
    /The radiant is about 1\d° (above|below|to the [a-z ]+ of) Alkaid, the star at the end of the Big Dipper’s handle\./,
  );
});

test("guide_star_is_named_on_the_chart", () => {
  // 北河二離雙子座流星雨的輻射點只有 1 度多，會被標記蓋住，改用北河三
  const html = renderHtml("geminids");
  expect(getText(html)).toMatch(/輻射點在雙子座最亮的北河三[左右上下]+方，約 6 度遠。/);
  expect(html.match(/<text[^>]*>北河三<\/text>/g)).toHaveLength(2);
});

test("every_shower_and_city_has_complete_text", () => {
  for (const { id } of METEOR_SHOWERS) {
    // 其餘城市和這四個的情形相同，全部畫一次太久
    for (const cityId of ["taipei", "sydney", "london", "los-angeles"]) {
      const city = resolveCity(cityId);
      for (const locale of ["zh-TW", "en"] as const) {
        const html = renderHtml(id, city.id, locale);
        const label = `${id} ${city.id} ${locale}`;
        expect(html, label).not.toMatch(/\{\{|undefined|NaN|\[object|detail\.|meteors:|sky:/);
        const { best } = getShowerDetails(findShower(id)!, new Date(), city);
        const title = resources[locale].meteors.detail.sky.title;
        expect(html.includes(title), label).toBe(best !== null);
      }
    }
  }
});
