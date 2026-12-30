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
  const { nights, betterNight } = getShowerDetails(findShower("quadrantids")!, now, taipei);
  expect(betterNight).toBeNull();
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
  expect(rows[3]).toMatch(/^1月3日 週日 0\d:\d\d–0\d:\d\d \d+ 顆 最多 無$/);
  expect(rows.filter((row) => row.includes("最多"))).toHaveLength(1);

  // 整夜看不到的城市不比較
  const sydney = getShowerDetails(findShower("ursids")!, now, resolveCity("sydney"));
  expect(sydney.nights).toEqual([]);
});

test("other_night_can_be_better", () => {
  const taipei = resolveCity("taipei");
  // 2035 年雙子座極大那晚月光很強，前一晚的顆數多很多
  const geminids = getShowerDetails(
    findShower("geminids")!,
    new Date("2035-12-01T12:00:00+08:00"),
    taipei,
  );
  expect(geminids.nights.filter(({ isMost }) => isMost)).toHaveLength(1);
  expect(geminids.betterNight?.best!.rate).toBeGreaterThan(geminids.best!.rate * 1.2);

  // 顆數取整數後相同的夜晚，也只標一晚
  const orionids = getShowerDetails(
    findShower("orionids")!,
    new Date("2027-10-01T12:00:00+08:00"),
    taipei,
  );
  expect(orionids.nights.filter(({ isMost }) => isMost)).toHaveLength(1);
});

test("shower_page_stays_until_nearby_nights_are_over", () => {
  const taipei = resolveCity("taipei");
  const getDetails = (time: string) =>
    getShowerDetails(findShower("perseids")!, new Date(time), taipei);

  // 極大在 8 月 13 日凌晨；後三晚還沒過時仍是今年
  expect(getDetails("2027-08-13T03:00:00+08:00").isPast).toBe(false);
  const after = getDetails("2027-08-14T20:00:00+08:00");
  expect(after.isPast).toBe(true);
  expect(after.peak.getUTCFullYear()).toBe(2027);
  expect(after.nights.at(-1)!.nightStart.getTime()).toBeGreaterThan(
    Date.parse("2027-08-14T20:00:00+08:00"),
  );
  // 往後幾年的預報從下一次開始
  expect(after.forecasts[0].peak.getUTCFullYear()).toBe(2028);

  const later = getDetails("2027-08-20T12:00:00+08:00");
  expect(later.isPast).toBe(false);
  expect(later.peak.getUTCFullYear()).toBe(2028);
});
