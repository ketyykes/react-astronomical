import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { getBrightStars } from "@/components/sky-chart/chart-stars";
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
  expect(text).toMatch(/輻射點離北斗七星斗柄末端的搖光大約 1\d 度。/);
  expect(text).toContain("把圖轉到你面對的方位朝下");
  expect(html).toMatch(/aria-label="[^"]*1月4日 0\d:\d\d[^"]*輻射點在東?北[東]?方[^"]*"/);
  expect(html).toMatch(/href="\/sky\?date=2027-01-04&amp;time=0\d%3A\d\d&amp;city=taipei"/);

  // 文字提到的亮星，圖上也要有名稱；窄版與寬版各一次
  expect(html.match(/<text[^>]*>搖光<\/text>/g)).toHaveLength(2);
  expect(renderHtml("lyrids").match(/<text[^>]*>織女星<\/text>/g)).toHaveLength(2);

  const english = getText(renderHtml("quadrantids", "london", "en"));
  expect(english).toMatch(
    /The radiant is about 1\d° from Alkaid, the star at the end of the Big Dipper’s handle\./,
  );
});

test("guide_star_is_always_named_on_the_chart", () => {
  // 月亮或別的標記擠在旁邊時，名稱也不能省略；這幾組曾經缺少
  const cases = [
    ["geminids", "london", "北河三"],
    ["geminids", "taipei", "北河三"],
    ["lyrids", "tainan", "織女星"],
    ["lyrids", "singapore", "織女星"],
    ["eta-aquariids", "london", "危宿三"],
  ];
  for (const [id, cityId, name] of cases) {
    const html = renderHtml(id, cityId);
    expect(getText(html), id).toContain(name);
    expect(
      html.match(new RegExp(`<text[^>]*>${name}</text>`, "g")),
      `${id} ${cityId}`,
    ).toHaveLength(2);
  }
});

test("guide_star_name_points_at_the_right_star", () => {
  // 窄版沒有標南河三，名稱曾經被擠到它旁邊
  const cases = [
    ["geminids", "london", "Pollux"],
    ["geminids", "taipei", "Pollux"],
    ["leonids", "hong-kong", "Regulus"],
    ["leonids", "singapore", "Regulus"],
  ];
  for (const [id, cityId, name] of cases) {
    const { chart, guide } = getShowerDetails(
      findShower(id)!,
      new Date(),
      resolveCity(cityId),
    ).sky!;
    const others = getBrightStars(chart.stars).filter(
      ({ x, y }) => Math.hypot(x - guide!.x, y - guide!.y) > 0.5,
    );
    const texts = [
      ...renderHtml(id, cityId, "en").matchAll(
        /<text x="(\S+)" y="(\S+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]+)</g,
      ),
    ];
    const [narrow] = texts.filter(([, , , , text]) => text === name);
    const width = name.length * 0.62 * 7.4;
    const x = Number(narrow[1]);
    const left = { start: x, middle: x - width / 2, end: x - width }[narrow[3]]!;
    const getDistance = (star: { x: number; y: number }) =>
      Math.hypot(
        Math.max(left - star.x, 0, star.x - left - width),
        Math.max(Math.abs(star.y - Number(narrow[2])) - 7.4 * 0.6, 0),
      );
    const nearest = Math.min(...others.map(getDistance));
    expect(getDistance(guide!), `${id} ${cityId}`).toBeLessThanOrEqual(nearest);
  }
});

// 每場流星雨一個測試：全部畫在同一個裡會超過單一測試的時間上限
test.each(METEOR_SHOWERS.map(({ id }) => id))("%s_has_complete_text_in_every_city", (id) => {
  // 全部的城市畫一次太久，挑南北半球與高低緯度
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
});

test("page_shows_the_busiest_hour_after_the_answer", () => {
  const text = getText(renderHtml("quadrantids"));
  expect(text.indexOf("最熱鬧的一小時")).toBeGreaterThan(text.indexOf("每小時"));
  expect(text).toMatch(/這一小時估計的 \d+ 顆流星全部疊在一張圖上/);
  // 看不到的城市沒有這一區
  expect(getText(renderHtml("ursids", "sydney"))).not.toContain("最熱鬧的一小時");
});
