import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getRetrogrades } from "@/lib/astronomy/retrogrades.server";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { Retrogrades } from "./retrogrades";

function render(time: string, cityId: CityId = "taipei", locale: Locale = "zh-TW"): string {
  const now = new Date(time);
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/planets" : "/planets";
  const element = (
    <Retrogrades retrogrades={getRetrogrades(now, 4)} now={now} city={resolveCity(cityId)} />
  );
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter([{ path, element }], { initialEntries: [path] })}
      />
    </I18nextProvider>,
  ).replaceAll(/<[^>]+>/g, "");
}

test("planets_page_explains_retrograde", () => {
  const taipei = render("2026-12-30T12:00:00+08:00");
  expect(taipei).toContain("下一次水星逆行是 2027年2月10日到 2027年3月3日。");
  expect(taipei).toContain("水星並沒有真的倒退");
  expect(taipei).toContain("木星2026年12月13日到 2027年4月13日 （正在逆行）");
  expect(taipei).toContain("火星2027年1月10日到 2027年4月1日");

  // 日期是當地日期
  expect(render("2026-12-30T12:00:00+08:00", "new-york")).toContain(
    "下一次水星逆行是 2027年2月9日到 2027年3月3日。",
  );
  expect(render("2027-02-20T12:00:00+08:00")).toContain("水星正在逆行，到 2027年3月3日結束。");
  expect(render("2026-12-30T12:00:00+08:00", "taipei", "en")).toContain(
    "Mercury is next retrograde from February 10, 2027 to March 3, 2027.",
  );
});
