import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getUpcomingShowers } from "../upcoming-showers.server";
import { ShowerList } from "./shower-list";

function getRow(now: Date, name: string): string {
  const city = resolveCity("taipei");
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: "zh-TW", interpolation: { escapeValue: false }, initAsync: false });

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter(
          [
            {
              path: "*",
              element: <ShowerList showers={getUpcomingShowers(now, city)} city={city} />,
            },
          ],
          { initialEntries: ["/"] },
        )}
      />
    </I18nextProvider>,
  );
  return html.split("<li").find((row) => row.includes(name))!;
}

describe("流星雨列表", () => {
  test("list_peak_date_is_rounded_to_hour", () => {
    // 2029 年極大在台北 1 月 3 日 23:40，取整點後與專頁同為 1 月 4 日
    const row = getRow(new Date("2028-12-30T00:00:00+08:00"), "象限儀座流星雨");

    expect(row).toContain("1月4日</time>");
  });

  test("list_shows_one_kind_of_rate", () => {
    const row = getRow(new Date("2026-12-28T00:00:00+08:00"), "象限儀座流星雨");

    expect(row).toMatch(/每小時約 \d+ 顆/);
    expect(row).not.toContain("ZHR");
  });
});
