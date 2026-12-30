import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import type { AsteroidApproach } from "@/lib/asteroids/asteroid";
import { getLargeApproaches, LARGE_APPROACHES } from "@/lib/asteroids/large-approaches";
import resources from "@/locales/all.server";

import Asteroids from "./route";

const NOW = new Date("2027-01-10T03:00:00Z");
const APPROACH: AsteroidApproach = {
  designation: "2014 BP",
  name: "2014 BP",
  time: new Date("2027-01-13T15:42:00Z"),
  timeUncertaintyMinutes: 1,
  distanceKm: { nominal: 40_000, min: 39_900, max: 40_100 },
  speedKmPerSecond: 10,
  diameterMeters: { min: 1100, max: 2400 },
};

function render(
  approaches: AsteroidApproach[] | null,
  locale: Locale = "zh-TW",
  now = NOW,
): string {
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ lng: locale, resources, defaultNS: "common", interpolation: { escapeValue: false } });
  const data = approaches && { approaches, updatedAt: NOW };
  const large = getLargeApproaches(now);
  const props = { loaderData: { data, large } } as unknown as ComponentProps<typeof Asteroids>;
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter([{ path: "*", element: <Asteroids {...props} /> }], {
          initialEntries: [locale === "en" ? "/en/asteroids" : "/asteroids"],
        })}
      />
    </I18nextProvider>,
  );
  return html.replaceAll(/<[^>]+>/g, "");
}

test("answer_follows_uncertainty", () => {
  // 誤差大的只寫日期與範圍；最近的可能距離在地球之內時，不說不會撞上
  const uncertain: AsteroidApproach = {
    ...APPROACH,
    timeUncertaintyMinutes: 5 * 60,
    distanceKm: { nominal: 300_000, min: 5000, max: 3_000_000 },
  };
  const page = render([uncertain, { ...APPROACH, designation: "99942", name: "Apophis" }]);
  expect(page).toContain("2014 BP 的軌道還不夠確定，最新的評估請看 JPL 的撞擊風險表");
  expect(page).toContain("其他的都不會撞上地球");
  expect(page).not.toContain("這份名單上的小行星都不會撞上地球");
  expect(page).toContain(
    "下一顆是 2014 BP，約 1月13日最接近，距離在月球距離的 0.01 到 7.8 倍之間，軌道還不夠確定。",
  );
  expect(page).toContain("前後 5 小時");
  // 沒有其他顆時，不提其他的
  const single = render([uncertain]);
  expect(single).toContain("最新的評估請看 JPL 的撞擊風險表。下一顆是");
  expect(single).not.toContain("其他的都不會撞上");
  expect(render([uncertain], "en")).not.toContain("None of the others");
  expect(render([uncertain], "en")).toContain(
    "The next one, 2014 BP, comes closest around January 13, somewhere between 0.01 and 7.8 times the distance to the Moon.",
  );

  // 比月球近、直徑超過 1 公里、時刻誤差半小時
  const close = render([{ ...APPROACH, timeUncertaintyMinutes: 30 }]);
  expect(close).toContain(
    "1月13日約 23:42（台灣時間）最接近，距離約 4 萬公里，是月球距離的 0.10 倍。估計寬 1.1 到 2.4 公里，大約是一座山的大小。",
  );
});

test("empty_list_differs_from_missing_list", () => {
  const empty = render([]);
  expect(empty).toContain("未來 60 天，沒有已知的小行星會進入 10 倍月球距離以內。");
  expect(empty).toContain("阿波菲斯 2029 年會撞上地球嗎？");
  const missing = render(null);
  expect(missing).toContain("現在暫時拿不到 JPL 的小行星名單");
  expect(missing).not.toContain("沒有已知的小行星");
});

test("large_approaches_match_jpl", () => {
  const times = LARGE_APPROACHES.map(({ time }) => Date.parse(time));
  expect(times).toEqual([...times].sort((a, b) => a - b));

  const page = render([]);
  // 日期是台灣時間，阿波菲斯和下面的說明一致
  expect(page).toContain("2027年8月7日1999 AN10最近 1.0 倍月球距離 大小：0.7 到 1.5 公里");
  expect(page).toContain("2029年4月14日阿波菲斯最近 0.10 倍月球距離 大小：約 340 公尺");
  expect(page).toContain("2028年10月26日1997 XF11最近 2.4 倍月球距離 大小：約 704 公尺");
  // 誤差大的寫範圍與「約」
  expect(page).toContain("約 2028年10月16日2024 QP2最近 0.57 到 0.92 倍月球距離");
  expect(page).toContain("和月球差不多遠，不會撞上地球");
  expect(render([], "en")).toContain(
    "April 13, 2029Apophis0.10 lunar distances at its closest about 340 m wide",
  );
});

test("past_approaches_are_hidden", () => {
  const page = render([], "zh-TW", new Date("2027-09-01T00:00:00Z"));
  expect(page).not.toContain("1999 AN10");
  expect(page).toContain("2001 WN5");
  expect(page).toContain("2024 YR4 會撞上地球或月球嗎？都不會。");
  // 全部過去後，整個區塊不顯示
  expect(render([], "zh-TW", new Date("2037-01-01T00:00:00Z"))).not.toContain("2036 年以前");
});

test("large_asteroid_stays_listed_on_the_night_it_can_be_seen", () => {
  const getNames = (time: string) =>
    getLargeApproaches(new Date(time)).map(({ designation }) => designation);
  // 最接近是 8 月 7 日 07:10（世界時），台灣當晚 20:00 起看得到
  expect(getNames("2027-08-07T12:00:00Z")).toContain("1999 AN10");
  expect(getNames("2027-08-08T12:00:00Z")).not.toContain("1999 AN10");
});
