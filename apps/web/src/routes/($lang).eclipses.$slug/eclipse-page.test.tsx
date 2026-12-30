import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getEclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";
import { getEclipseMapView } from "@/lib/eclipse-map/eclipse-map.server";
import { getTotalityCities } from "@/lib/eclipse-map/totality-cities.server";
import resources from "@/locales/all.server";

import { getEclipseDetails } from "./eclipse-details.server";
import { getPageMeta } from "./eclipse-text";
import EclipseDetail from "./route";

const TOTAL = "total-solar-eclipse-2027-08-02";

function render(
  slug: string,
  cityId: string,
  locale: Locale = "zh-TW",
  now = new Date("2026-12-30T12:00:00Z"),
) {
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const eclipse = findEclipse(slug)!;
  const city = resolveCity(cityId);
  const details = getEclipseDetails(eclipse, city, now);
  const loaderData = {
    ...details,
    city,
    map: getEclipseMapView(slug, locale),
    simulation: getEclipseSimulation(eclipse, city),
    totalityCities: getTotalityCities(slug),
    page: getPageMeta(i18n.getFixedT(locale, "eclipses"), locale, details.eclipse, details.facts),
  };
  const props = { loaderData } as unknown as ComponentProps<typeof EclipseDetail>;
  const path = `${locale === "en" ? "/en" : ""}/eclipses/${slug}`;
  const router = createMemoryRouter([{ path, element: <EclipseDetail {...props} /> }], {
    initialEntries: [`${path}?city=${cityId}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(([, title]) => title);
  return { html, headings, text: html.replaceAll(/<[^>]+>/g, " ").replaceAll(/\s+/g, " ") };
}

test("safety_follows_visibility", () => {
  const reminder = "不可以直接用眼睛看太陽，要戴日食眼鏡。";
  const london = render(TOTAL, "london");
  expect(london.text.indexOf(reminder)).toBeGreaterThan(0);
  expect(london.text.indexOf(reminder)).toBeLessThan(london.text.indexOf(london.headings[0]));
  expect(london.html).toContain('href="#eye-safety"');
  expect(london.html).toContain('id="eye-safety"');

  const taipei = render(TOTAL, "taipei");
  expect(taipei.text).not.toContain(reminder);
  // 完整說明都有，排在模擬與地圖之後
  for (const { headings, text } of [london, taipei]) {
    const order = ["怎麼遮住", "哪裡看得到", "全食帶裡的城市", "保護眼睛"].map((name) =>
      headings.findIndex((title) => title.includes(name)),
    );
    expect(order[0], headings.join("、")).toBe(0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(text).toContain("ISO 12312-2");
  }

  // 看得到全食的城市，說明只有那幾分鐘例外
  expect(render("total-solar-eclipse-2028-07-22", "sydney").text).toContain(
    "除了太陽完全被遮住的那幾分鐘，都不可以直接用眼睛看太陽",
  );

  const lunar = render("total-lunar-eclipse-2028-12-31", "taipei");
  expect(lunar.text).not.toContain(reminder);
  expect(lunar.text).toContain("肉眼");
});

test("totality_cities_are_listed", () => {
  const { text } = render(TOTAL, "taipei");
  // 埃及夏天是 UTC+3
  expect(text).toMatch(/埃及路克索 13:0\d 8月2日 6 分 2\d 秒 8\d°/);
  expect(text).toMatch(/摩洛哥丹吉爾 08:4\d 8月2日/);
  expect(text).toMatch(/西班牙加的斯 10:4\d 8月2日 2 分 \d+ 秒 37°/);
  expect(render("annular-solar-eclipse-2030-06-01", "taipei").text).not.toContain("全食帶裡的城市");
});

test("answer_tells_where_and_when_to_see_one", () => {
  const taipei = render(TOTAL, "taipei").text;
  expect(taipei).toMatch(/全食最久的地方在埃及路克索附近，約 6 分 23 秒/);
  expect(taipei).toContain("世紀日食");
  expect(taipei).toMatch(/台北下一次看得到的日食是 2030年6月1日日環食 ，在當地是日偏食。/);
  // 看得到的城市不寫下一次
  expect(render(TOTAL, "london").text).not.toContain("下一次看得到");
  expect(render("annular-solar-eclipse-2027-02-06", "taipei").text).not.toContain("世紀日食");
});

test("past_eclipse_points_to_a_future_one", () => {
  const eclipse = findEclipse("annular-solar-eclipse-2026-02-17")!;
  const getNext = (now: string) =>
    getEclipseDetails(eclipse, resolveCity("london"), new Date(now)).nextVisible?.eclipse.slug;
  expect(getNext("2026-01-01T00:00:00Z")).toBe("total-solar-eclipse-2026-08-12");
  expect(getNext("2026-12-30T00:00:00Z")).toBe("total-solar-eclipse-2027-08-02");
});

test("english_sentences_keep_their_subject", () => {
  // 主詞換成月亮或全食的時間時，後面要有 it
  expect(render("penumbral-lunar-eclipse-2027-02-20", "taipei", "en").text).toMatch(
    /the Moon is below the horizon at the deepest point, and it is still in progress when the Moon sets/,
  );
  expect(render("total-lunar-eclipse-2028-12-31", "taipei", "en").text).toMatch(
    /It starts at 23:07 .* peaks at 00:52 .* and ends at 02:37\./,
  );
});

test("past_eclipse_says_so_and_points_to_the_next", () => {
  const during = render(TOTAL, "london", "zh-TW", new Date("2027-08-02T11:00:00Z")).text;
  expect(during).not.toContain("這一次已經過了");
  const after = render(TOTAL, "london", "zh-TW", new Date("2027-08-03T00:00:00Z")).text;
  expect(after).toContain("這一次已經過了，以下留著當時的資料。");
  expect(after).not.toContain("要戴日食眼鏡");
  expect(after).toMatch(/倫敦下一次看得到的日食是 2028年1月26日/);
});

test("eclipse_counts_as_past_only_after_it_ends_everywhere", () => {
  const peak = Date.parse(findEclipse(TOTAL)!.peak);
  const isPast = (hours: number) =>
    render(TOTAL, "taipei", "zh-TW", new Date(peak + hours * 3_600_000)).text;
  expect(isPast(3.4)).toContain("收看網路直播時可以對照");
  expect(isPast(3.4)).not.toContain("這一次已經過了");
  expect(isPast(3.6)).toContain("這一次已經過了");
  expect(isPast(3.6)).not.toContain("直播");
});
