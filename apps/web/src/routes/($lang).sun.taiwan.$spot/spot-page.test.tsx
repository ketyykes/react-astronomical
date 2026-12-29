import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getSpot } from "@/lib/sun-spots/sightings.server";
import type { SunSpotId } from "@/lib/sun-spots/sun-spots";
import type { WeatherForecast } from "@/lib/weather.server";
import resources from "@/locales/all.server";

import SunSpot from "./route";
import { getSpotDetails } from "./spot-details.server";

const AFTERNOON = "2026-12-29T16:00:00+08:00";
const NEW_YEAR = "2027-01-01";

/** 某個時刻開啟地點的專頁；date 是網址的日期 */
function render(
  id: SunSpotId,
  {
    now = AFTERNOON,
    date = null as string | null,
    forecast = null as WeatherForecast | null,
    locale = "zh-TW" as Locale,
  } = {},
) {
  const loaderData = getSpotDetails(getSpot(id)!, new Date(now), date, forecast);
  const props = { loaderData } as ComponentProps<typeof SunSpot>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = `${locale === "en" ? "/en" : ""}/sun/taiwan/${id}`;
  const router = createMemoryRouter([{ path, element: <SunSpot {...props} /> }], {
    initialEntries: [date === null ? path : `${path}?date=${date}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const toText = (part: string) =>
    part
      .replaceAll(/<[^>]+>/g, " ")
      .replaceAll("&#x27;", "'")
      .replaceAll(/\s+/g, " ")
      .trim();
  const answer = html.slice(html.indexOf(">", html.indexOf('data-testid="spot-answer"')) + 1);
  return {
    html,
    title: toText(html.slice(html.indexOf("<h1"), html.indexOf("</h1>"))),
    answer: toText(answer.slice(0, answer.indexOf("<figure"))),
    label: html.match(/role="img" aria-label="([^"]*)"/)?.[1],
    toText,
  };
}

test("spot_explains_the_delay", () => {
  const alishan = render("alishan", { date: NEW_YEAR });
  expect(alishan.title).toBe("阿里山 2027年1月1日 幾點看得到日出？");
  expect(alishan.answer).toMatch(/^看得到太陽 07:04 東南方 11[78] 度，玉山南峰旁邊 /);
  expect(alishan.answer).toContain(
    "沒有山的話 06:39 就會日出，但前方的天際線有 5 度高，要再等 25 分鐘，太陽才會露出來。",
  );
  expect(alishan.answer).toContain("天空從 06:14 左右開始亮");

  expect(render("sanxiantai", { date: NEW_YEAR }).answer).toMatch(
    /^看得到太陽 06:35 東南方 115 度 和平坦的地平線幾乎同時日出，差不到 4 分鐘。/,
  );
  expect(render("yushan", { date: NEW_YEAR }).answer).toContain(
    "這裡海拔 3,952 公尺，看得比較遠，比平坦的地平線早 9 分鐘看到太陽。",
  );

  const gaomei = render("gaomei", { date: NEW_YEAR });
  expect(gaomei.title).toBe("高美濕地 2027年1月1日 幾點日落？");
  expect(gaomei.answer).toMatch(/^太陽落下 17:20 西南方 245 度 和平坦的地平線幾乎同時日落/);
  expect(gaomei.answer).toMatch(/16:4\d 起光線轉黃，日落後到 17:4\d 天色都還亮著。/);

  const english = render("alishan", { date: NEW_YEAR, locale: "en" });
  expect(english.title).toBe("When does the Sun appear at Alishan on January 1, 2027?");
  expect(english.answer).toMatch(
    /^The Sun appears 07:04 southeast, 11[78]°, next to Yushan South Peak Without the mountains, sunrise would be at 06:39\./,
  );
});

test("spot_defaults_to_the_next_time", () => {
  expect(render("alishan").title).toBe("阿里山明天 幾點看得到日出？");
  expect(render("alishan").answer).toMatch(/^看得到太陽 07:03 /);
  expect(render("alishan", { now: "2026-12-30T05:00:00+08:00" }).title).toBe(
    "阿里山今天 幾點看得到日出？",
  );
  expect(render("gaomei").title).toBe("高美濕地今天 幾點日落？");
  expect(render("alishan", { date: "2027-02-30" }).title).toBe("阿里山明天 幾點看得到日出？");
});

test("skyline_is_described_in_text", () => {
  const { label, toText, html } = render("alishan", { date: NEW_YEAR });
  expect(label).toMatch(
    /^從祝山觀日平台看過去的天際線。太陽 07:04 從東南方 11[78] 度、仰角 5 度的地方出現。圖上標出玉山主峰和玉山南峰。$/,
  );
  const caption = toText(html.slice(html.indexOf("<figcaption"), html.indexOf("</figcaption>")));
  expect(caption).toContain("虛線是太陽被山擋住的那一段。");

  const sea = render("sanxiantai", { date: NEW_YEAR });
  expect(sea.label).toMatch(/仰角 0 度的地方出現。$/);
  expect(sea.html).not.toContain("虛線是");
  expect(render("gaomei", { date: NEW_YEAR }).label).toContain("的地方消失。");
});

test("spot_lists_the_whole_year", () => {
  const { html, toText } = render("alishan", { date: NEW_YEAR });
  const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
  const rows = table
    .split("<tr")
    .slice(2)
    .map((row) => toText(row.slice(row.indexOf(">") + 1)));

  expect(rows).toHaveLength(12);
  expect(rows[0]).toMatch(/^1月 07:04 07:0\d 07:0\d$/);
  expect(rows[5]).toMatch(/^6月 05:19 05:2\d 05:2\d$/);
  expect(toText(html)).toContain("阿里山 2027 年的日出時刻");
});

test("spot_shows_the_cloud_forecast", () => {
  const hour = Date.parse("2026-12-31T23:00:00Z");
  const forecast: WeatherForecast = {
    updatedAt: new Date(AFTERNOON),
    clouds: new Map([[hour, 90]]),
    layers: new Map([[hour, { low: 90, medium: 5, high: 0 }]]),
  };
  const getAnswer = (id: SunSpotId, options = {}) =>
    render(id, { date: NEW_YEAR, forecast, ...options }).answer;

  expect(getAnswer("alishan")).toContain(
    "預報那時候 2,000 公尺以上的雲量是 5%，看得到太陽的機會很大。2,000 公尺以下的雲量是 90%，這些雲可能在腳下，變成雲海。",
  );
  // 日月潭在 758 公尺，看總雲量
  expect(getAnswer("sun-moon-lake")).toContain("預報那時候的雲量是 90%，可能看不到太陽。");
  // 還沒有預報的日子說明什麼時候才有；過去的日子與來源失效時不寫
  expect(getAnswer("alishan", { date: "2027-02-01" })).toContain("雲量預報要到大約兩天前才有。");
  expect(getAnswer("alishan", { date: "2026-12-01" })).not.toContain("雲量");
  expect(getAnswer("alishan", { date: null, forecast: null })).not.toContain("雲量");
});
