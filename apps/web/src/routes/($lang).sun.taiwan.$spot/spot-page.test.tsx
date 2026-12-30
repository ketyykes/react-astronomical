import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getSpot } from "@/lib/sun-spots/sightings.server";
import type { SunSpotId } from "@/lib/sun-spots/sun-spots";
import type { WeatherForecast } from "@/lib/weather.server";
import resources from "@/locales/all.server";

import SunSpot, { loader } from "./route";
import { getSpotDetails } from "./spot-details.server";

const AFTERNOON = "2026-12-29T16:00:00+08:00";
const NEW_YEAR = "2027-01-01";
// 元旦 07:00，阿里山看得到太陽的那個小時
const NEW_YEAR_HOUR = "2026-12-31T23:00:00Z";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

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
  expect(alishan.answer).toMatch(/^看得到太陽 07:05 東南方 11[78] 度，玉山南峰旁邊 /);
  expect(alishan.answer).toContain(
    "平坦的地平線 06:39 就會日出，但前方的天際線有 5 度高，要再等 26 分鐘，太陽才會露出來。",
  );
  expect(alishan.answer).toContain("天空從 06:14 左右開始亮");

  expect(render("sanxiantai", { date: NEW_YEAR }).answer).toMatch(
    /^看得到太陽 06:35 東南方 115 度 和平坦的地平線幾乎同時日出，差不到 4 分鐘。/,
  );
  expect(render("yushan", { date: NEW_YEAR }).answer).toContain(
    "這裡海拔 3,952 公尺，看得比較遠，比平坦的地平線早 11 分鐘看到太陽。",
  );

  // 元旦的太陽離這兩座山 2.6 度，也算在旁邊
  expect(render("waiao", { date: NEW_YEAR }).answer).toContain("東南方 116 度，龜山島旁邊");
  expect(render("sun-moon-lake", { date: NEW_YEAR }).answer).toContain("度，水社大山旁邊");

  const gaomei = render("gaomei", { date: NEW_YEAR });
  expect(gaomei.title).toBe("高美濕地 2027年1月1日 幾點日落？");
  expect(gaomei.answer).toMatch(/^太陽落下 17:19 西南方 245 度 和平坦的地平線幾乎同時日落/);
  expect(gaomei.answer).toMatch(/16:4\d 起光線轉黃，日落後到 17:4\d 天色都還亮著。/);

  const english = render("alishan", { date: NEW_YEAR, locale: "en" });
  expect(english.title).toBe("When does the Sun appear at Alishan on January 1, 2027?");
  expect(english.answer).toMatch(
    /^The Sun appears 07:05 southeast, 11[78]°, next to Yushan South Peak Over a flat horizon at sea level, sunrise would be at 06:39\./,
  );
});

test("spot_defaults_to_the_next_time", () => {
  expect(render("alishan").title).toBe("阿里山明天 幾點看得到日出？");
  expect(render("alishan").answer).toMatch(/^看得到太陽 07:04 /);
  expect(render("alishan", { now: "2026-12-30T05:00:00+08:00" }).title).toBe(
    "阿里山今天 幾點看得到日出？",
  );
  expect(render("gaomei").title).toBe("高美濕地今天 幾點日落？");
  expect(render("alishan", { date: "2027-02-30" }).title).toBe("阿里山明天 幾點看得到日出？");
});

test("skyline_is_described_in_text", () => {
  const { label, toText, html } = render("alishan", { date: NEW_YEAR });
  expect(label).toMatch(
    /^從祝山觀日平台看過去的天際線。太陽 07:05 從東南方 11[78] 度、仰角 5 度的地方出現。圖上標出玉山主峰和玉山南峰。$/,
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
  expect(rows[0]).toMatch(/^1月 07:05 07:0\d 07:0\d$/);
  expect(rows[5]).toMatch(/^6月 05:19 05:2\d 05:2\d$/);
  expect(toText(html)).toContain("阿里山 2027 年的日出時刻");
});

test("spot_shows_the_cloud_forecast", () => {
  const forecast: WeatherForecast = {
    updatedAt: new Date(AFTERNOON),
    // 日月潭 07:38 看得到太陽，最近的整點是 8 點
    clouds: new Map([
      [Date.parse(NEW_YEAR_HOUR), 90],
      [Date.parse(NEW_YEAR_HOUR) + 3_600_000, 90],
    ]),
  };
  const getAnswer = (id: SunSpotId, options = {}) =>
    render(id, { date: NEW_YEAR, forecast, ...options }).answer;

  // 高山也看總雲量：預報分不出雲在山頂的上面還是下面
  for (const id of ["alishan", "sun-moon-lake"] as const) {
    expect(getAnswer(id), id).toContain("預報那時候的雲量是 90%，可能看不到太陽。");
    expect(getAnswer(id), id).toMatch(/雲量是 12月29日 16:00 更新的預報。/);
  }
  // 還沒有預報的日子說明什麼時候才有；過去的日子與來源失效時不寫
  expect(getAnswer("alishan", { date: "2027-02-01" })).toContain("雲量預報要到大約兩天前才有。");
  expect(getAnswer("alishan", { date: "2026-12-01" })).not.toContain("雲量");
  expect(getAnswer("alishan", { date: null, forecast: null })).not.toContain("雲量");
});

test("loader_requests_the_forecast_only_when_it_can_exist", async () => {
  vi.useFakeTimers({ now: new Date(AFTERNOON), toFake: ["Date"] });
  const fetchMock = vi.fn<typeof fetch>(async () =>
    Response.json({
      properties: {
        meta: { updated_at: "2026-12-29T07:00:00Z" },
        timeseries: [
          {
            time: NEW_YEAR_HOUR,
            data: {
              // 合歡山實際遇過的預報：整座山在雲霧裡，雲都算在離地面 2,000 公尺以內的低雲
              instant: { details: { cloud_area_fraction: 97, cloud_area_fraction_low: 97 } },
              next_1_hours: { summary: { symbol_code: "fog" } },
            },
          },
        ],
      },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const load = (id: SunSpotId, search = "") =>
    loader({
      url: new URL(`https://example.com/sun/taiwan/${id}${search}`),
      params: { spot: id },
    } as unknown as Parameters<typeof loader>[0]);

  // 太遠與過去的日子沒有預報，不必請求
  for (const date of ["2027-01-05", "2026-12-28"]) {
    expect((await load("wuling", `?date=${date}`)).clouds, date).toBeNull();
  }
  expect(fetchMock).not.toHaveBeenCalled();

  expect((await load("wuling", `?date=${NEW_YEAR}`)).clouds).toEqual({
    cover: 97,
    rating: "cloudy",
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("links_keep_the_selected_date", () => {
  const { html } = render("alishan", { date: NEW_YEAR });
  for (const path of ["", "/hehuanshan", "/lanyu"]) {
    expect(html).toContain(`href="/sun/taiwan${path}?date=${NEW_YEAR}"`);
  }
  expect(html).not.toContain('href="/sun/taiwan"');

  // 沒有指定或日期無效時不帶
  for (const date of [null, "2027-02-30"]) {
    const other = render("alishan", { date }).html;
    expect(other).toContain('href="/sun/taiwan/hehuanshan"');
    expect(other).not.toMatch(/href="[^"]*[?&]date=/);
  }
});

test("place_warns_about_nearby_spots", () => {
  const { html, toText } = render("wuling", { date: NEW_YEAR });
  expect(toText(html)).toContain(
    "旁邊的停車場，兩端差很多：以 2027 年元旦來說，西南角大約 7:13 就看得到太陽，東北角要到 7:32 左右。",
  );
  expect(toText(render("waiao", { date: NEW_YEAR }).html)).toContain("那裡 6:37 就看得到太陽。");
  expect(toText(render("yushan").html)).toContain("換個位置，時刻就可能差好幾分鐘。");
});

test("year_table_moves_to_next_year_in_december", () => {
  const getYear = (now: string, date: string | null = null) =>
    getSpotDetails(getSpot("alishan")!, new Date(now), date, null).year.year;
  expect(getYear("2026-11-20T12:00:00+08:00")).toBe(2026);
  expect(getYear("2026-12-05T12:00:00+08:00")).toBe(2027);
  // 自己選的日期列那一年
  expect(getYear(AFTERNOON, "2020-12-15")).toBe(2020);
});

test("spot_warns_about_closures", () => {
  const closed = render("sandiaojiao", { date: NEW_YEAR });
  expect(closed.toText(closed.html)).toContain(
    "從 2026 年 12 月 23 日封閉，預計到 2027 年 8 月 1 日",
  );
  expect(closed.html).toMatch(
    /href="https:\/\/www\.motcmpb\.gov\.tw[^>]*>從 2026 年 12 月 23 日封閉/,
  );
  expect(render("sandiaojiao", { date: "2027-08-02" }).html).not.toContain("spot-notices");
  expect(render("alishan", { date: "2027-01-02" }).html).not.toContain("spot-notices");
  // 平日、元旦與除夕的開園時間不同
  const getHours = (date: string) =>
    render("taipingshan", { date }).html.match(/data-testid="spot-notices".*?<\/ul>/)?.[0];
  expect(getHours("2026-12-31")).toContain("平日 6 點");
  expect(getHours("2027-01-01")).not.toContain("平日 6 點");
  expect(getHours("2027-02-05")).toContain("除夕全天休園");
});
