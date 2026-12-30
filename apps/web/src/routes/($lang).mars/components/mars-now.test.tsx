import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getMarsStatus, getNextOppositions } from "@/lib/astronomy/mars.server";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getMarsNights, getMarsViewing } from "../mars-viewing.server";
import { MarsNow } from "./mars-now";

/** 某個時刻、某個城市的結論與時段，段落之間以 || 分隔 */
function getText(time: string, cityId: CityId, locale: Locale = "zh-TW"): string {
  const now = new Date(time);
  const city = resolveCity(cityId);
  const status = getMarsStatus(now);
  const [nextOpposition] = getNextOppositions(now, 1);
  const nights = getMarsNights(now, nextOpposition.time, city);
  const viewing = getMarsViewing(now, status, nextOpposition, nights.tonight.planet.isVisible);
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/mars" : "/mars";
  const element = <MarsNow {...{ status, viewing, nights, nextOpposition, now, city }} />;
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter([{ path, element }], { initialEntries: [path] })}
      />
    </I18nextProvider>,
  );
  const paragraphs = [...html.slice(0, html.indexOf("<dl")).matchAll(/<p[ >].*?<\/p>/gs)];
  return paragraphs.map(([p]) => p.replaceAll(/<[^>]+>/g, "")).join("||");
}

test("viewing_verdict_agrees_with_tonight", () => {
  expect(getText("2026-12-30T20:00:00+08:00", "taipei")).toMatch(
    /^現在適合看火星。.*2027年2月19日的火星衝前後。\|\|台北今晚看得到火星的時段是 12月30日 22:3\d 到隔天 06:1\d，04:0\d 最高，在南方，仰角約 76 度。\|\|火星衝的那一晚是 2月19日晚上。在台北，18:32 到隔天 05:57 看得到，00:14 最高，幾乎在頭頂。那時它只比全天最亮的恆星天狼星暗一點。前後一個月都很好看/,
  );

  // 離太陽很近，但天剛黑時還看得到一小段
  expect(getText("2027-11-20T12:00:00+08:00", "taipei")).toMatch(
    /^現在不是看火星的好時候。.*一小段時間看得到.*\|\|台北今晚看得到火星的時段是 11月20日 17:[23]\d 到 1[78]:\d\d/,
  );
  // 高緯度的城市整晚太低，不說看得到
  expect(getText("2027-09-15T12:00:00+01:00", "london")).toMatch(
    /^現在在倫敦看不到火星，它天黑以後整晚都太低；[^|]*$/,
  );
  // 倫敦 2033 年衝那晚也很低，不說前後一個月都好看
  const low = getText("2033-06-01T12:00:00+01:00", "london");
  expect(low).toContain("火星衝的那一晚是");
  expect(low).not.toContain("不必非挑那一晚");
});

test("mars_window_is_dated_after_midnight", () => {
  // 過了午夜才造訪，時段寫出日期
  expect(getText("2028-10-21T03:30:00+08:00", "taipei")).toContain(
    "台北今晚看得到火星的時段是 10月21日凌晨 02:1",
  );
  expect(getText("2027-07-15T23:00:00+08:00", "taipei")).toMatch(
    /時段是 7月15日 19:1\d 到 21:3\d，已經過了；/,
  );
  // 衝剛過的那一晚，不催人把握時間
  expect(getText("2027-02-20T00:30:00+08:00", "taipei")).toMatch(/^現在正是看火星的時候。/);
  expect(getText("2027-04-01T12:00:00+08:00", "taipei")).toMatch(/要把握時間/);
  expect(getText("2026-12-30T20:00:00+08:00", "taipei", "en")).toMatch(
    /\|\|Tonight you can see Mars from Taipei during this time: December 30, 22:3\d to 06:1\d the next day\. It is highest at 04:0\d, about 76° up in the south\./,
  );
});
