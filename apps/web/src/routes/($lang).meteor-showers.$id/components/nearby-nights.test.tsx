import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getShowerDetails } from "../shower-details.server";
import { NearbyNights } from "./nearby-nights";

test("shower_page_compares_nights", () => {
  const taipei = resolveCity("taipei");
  const now = new Date("2026-12-30T12:00:00+08:00");
  const { nights } = getShowerDetails(findShower("quadrantids")!, now, taipei);
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: "zh-TW",
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const router = createMemoryRouter([
    { path: "/", element: <NearbyNights nights={nights} city={taipei} /> },
  ]);
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const rows = [...html.matchAll(/<tr.*?<\/tr>/g)].slice(1).map(([row]) =>
    row
      .replaceAll(/<[^>]+>/g, " ")
      .replaceAll(/\s+/g, " ")
      .trim(),
  );
  expect(rows).toHaveLength(7);
  expect(rows[0]).toBe("12月31日 週四 不到 1 顆");
  expect(rows[3]).toMatch(/^1月3日 週日 0\d:\d\d–0\d:\d\d \d+ 顆 最多 沒有影響$/);
  expect(rows.filter((row) => row.includes("最多"))).toHaveLength(1);

  // 整夜看不到的城市不比較
  const sydney = getShowerDetails(findShower("ursids")!, now, resolveCity("sydney"));
  expect(sydney.nights).toEqual([]);
});
