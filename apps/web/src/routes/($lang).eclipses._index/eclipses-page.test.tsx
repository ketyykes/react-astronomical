import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";

import Eclipses, { loader } from "./route";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T12:00:00+08:00"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function render(search = "", locale: Locale = "zh-TW") {
  const path = `${locale === "en" ? "/en" : ""}/eclipses`;
  const url = new URL(`https://example.com${path}?${search}`);
  const params = locale === "en" ? { lang: "en" } : {};
  const loaderData = loader({ url, params } as Parameters<typeof loader>[0]);
  const props = { loaderData } as unknown as ComponentProps<typeof Eclipses>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const router = createMemoryRouter([{ path, element: <Eclipses {...props} /> }], {
    initialEntries: [`${path}?${search}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const text = html
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll(/\s+/g, " ");
  return { html, text, rows: html.match(/<li class="border-b">/g)?.length ?? 0 };
}

test("list_shows_visible_by_default", () => {
  const visible = render();
  const all = render("visible=all");
  const [, hidden] = visible.text.match(/另外 (\d+) 次在台北看不到，或肉眼難以察覺/)!;
  expect(visible.rows).toBeGreaterThan(5);
  expect(visible.rows + Number(hidden)).toBe(all.rows);
  expect(all.text).not.toContain("次在台北看不到");
  // 舊的連結仍然是只列看得到的
  expect(render("visible=1").rows).toBe(visible.rows);
  expect(visible.html).toContain('href="/eclipses?visible=all"');
  expect(all.html).toContain('href="/eclipses"');
});

test("city_total_eclipse_is_answered", () => {
  const taipei = render().text;
  expect(taipei).toContain("台北什麼時候看得到日全食？");
  expect(taipei).toContain("從現在到 2100 年，台北都看不到日全食和日環食，只看得到日偏食。");
  expect(taipei).toContain(
    "2070 年 4 月 11 日：鵝鑾鼻和蘭嶼看得到日全食，台北看到的是遮住約 93% 的日偏食。",
  );

  const sydney = render("city=sydney");
  expect(sydney.text).toContain("雪梨下一次看得到日全食是 2028年7月22日 。");
  expect(sydney.html).toContain('href="/eclipses/total-solar-eclipse-2028-07-22?city=sydney"');
  expect(sydney.text).not.toContain("鵝鑾鼻");

  // 只有其中一種時，兩句各自成立
  const newYork = render("city=new-york").text;
  expect(newYork).toMatch(/紐約下一次看得到日全食是 2079年5月1日 。/);
  expect(newYork).toContain("從現在到 2100 年，紐約都看不到日環食。");
  vi.setSystemTime(new Date("2030-12-01T00:00:00Z"));
  const later = render("city=sydney").text;
  expect(later).toContain("從現在到 2100 年，雪梨都看不到日全食。");
  expect(later).toMatch(/雪梨下一次看得到日環食是 2089年4月11日 。/);
  vi.setSystemTime(new Date("2026-12-30T04:00:00Z"));
  expect(render("city=new-york", "en").text).toMatch(
    /The next total solar eclipse visible from New York is on May 1, 2079/,
  );
});

test("next_blood_moon_is_answered", () => {
  // 台北下一次月食是 2028 年 7 月的月偏食，血月要等到跨年
  const taipei = render();
  expect(taipei.text).toMatch(/台北下一次看得到的月食是 2028年7月7日的月偏食/);
  expect(taipei.text).toMatch(
    /下一次看得到「血月」（月全食）要等 2029年1月1日 ，看得到暗紅色的月亮約 7\d 分鐘。/,
  );
  expect(taipei.html).toContain('href="/eclipses/total-lunar-eclipse-2028-12-31"');

  // 下一次月食本身就是血月時，不重複日期
  vi.setSystemTime(new Date("2028-12-01T00:00:00Z"));
  const later = render().text;
  expect(later).toContain("全食時月亮會變成暗紅色，就是常說的「血月」。");
  expect(later).not.toContain("（月全食）要等");
  expect(render("city=new-york", "en").text).toMatch(/“blood moon”/);

  // 全食 01:28 結束後不再說這一次是血月
  vi.setSystemTime(new Date("2029-01-01T01:40:00+08:00"));
  expect(render().text).toMatch(/（月全食）要等 2029年12月21日/);
});
