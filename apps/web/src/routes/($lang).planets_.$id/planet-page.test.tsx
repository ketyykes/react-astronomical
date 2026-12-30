import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { PLANET_PAGE_IDS } from "@/lib/planet-path";
import { getSitePaths } from "@/lib/site-pages";
import resources from "@/locales/all.server";

import PlanetDetail, { loader } from "./route";

const fetchWeather = vi.fn<() => Promise<Response>>();

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00+08:00"), toFake: ["Date"] });
  fetchWeather.mockImplementation(async () => new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", fetchWeather);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function load(id: string, search = "", locale: Locale = "zh-TW") {
  const lang = locale === "en" ? "en" : undefined;
  const url = new URL(`https://example.com${lang ? "/en" : ""}/planets/${id}?${search}`);
  return loader({ url, params: { lang, id } } as unknown as Parameters<typeof loader>[0]);
}

async function renderHtml(id: string, search = "", locale: Locale = "zh-TW") {
  const loaderData = await load(id, search, locale);
  const props = { loaderData } as unknown as ComponentProps<typeof PlanetDetail>;
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = `${locale === "en" ? "/en" : ""}/planets/${id}`;
  const router = createMemoryRouter([{ path, element: <PlanetDetail {...props} /> }], {
    initialEntries: [`${path}?${search}`],
  });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
}

async function render(id: string, search = "", locale: Locale = "zh-TW") {
  const html = await renderHtml(id, search, locale);
  return html
    .slice(html.indexOf("<h1"))
    .replaceAll(/<svg.*?<\/svg>/g, " ")
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll(/\s+/g, " ")
    .trim();
}

/** 每小時一筆的雲量預報；結果依城市快取，每次要換一個城市 */
function stubCloud(getCloud: (time: Date) => number) {
  const start = Date.parse("2026-12-31T00:00:00Z");
  const timeseries = Array.from({ length: 60 }, (_, hour) => {
    const time = new Date(start + hour * 3_600_000);
    return {
      time: time.toISOString(),
      data: {
        instant: { details: { cloud_area_fraction: getCloud(time) } },
        next_1_hours: {},
      },
    };
  });
  fetchWeather.mockImplementation(async () =>
    Response.json({
      properties: { meta: { updated_at: new Date(start).toISOString() }, timeseries },
    }),
  );
}

test("every_planet_has_a_page_in_both_locales", async () => {
  const keys = /planet-pages[:.]|planets:|\{\{|undefined|NaN|\[object/;
  for (const id of PLANET_PAGE_IDS) {
    for (const locale of ["zh-TW", "en"] as const) {
      for (const search of ["", "city=sydney", "date=2027-06-20&city=london", "date=2045-03-01"]) {
        const html = await renderHtml(id, search, locale);
        expect(html, `${id} ${locale} ${search}`).not.toMatch(keys);
        expect(html.match(/<h1/g)).toHaveLength(1);
      }
    }
    expect(getSitePaths()).toContain(`/planets/${id}`);
  }
  expect(getSitePaths()).not.toContain("/planets/mars");
});

test("mars_redirects_and_unknown_planets_are_missing", async () => {
  const redirected = await load("mars", "city=tokyo", "en").catch((error: unknown) => error);
  expect((redirected as Response).headers.get("Location")).toBe("/en/mars?city=tokyo");
  for (const id of ["pluto", "earth", "Jupiter"]) {
    const missing = await load(id).catch((error: unknown) => error);
    expect(missing, id).toMatchObject({ init: { status: 404 } });
  }
});

test("verdict_follows_the_time_and_clouds", async () => {
  // 沒有預報
  expect(await render("jupiter")).toMatch(
    /^今晚在台北 看得到木星嗎？ 看得到。\d+:\d\d 到隔天 \d+:\d\d 在天上，沒有算進雲量。 \d+:\d\d 位置最高，在[^。]*方、仰角約 \d+ 度。/,
  );

  stubCloud(() => 5);
  vi.setSystemTime(new Date("2026-12-31T11:59:00+08:00"));
  expect(await render("jupiter", "city=kaohsiung")).toMatch(/雲不多/);
  stubCloud(() => 90);
  expect(await render("jupiter", "city=taichung")).toMatch(/多半被雲遮住/);
  stubCloud((time) => (time.getUTCHours() % 2 ? 90 : 5));
  expect(await render("jupiter", "city=hualien")).toMatch(/要看雲/);
});

test("verdict_changes_through_the_night", async () => {
  // 其他測試沒用過、沒有預報的城市
  const at = async (time: string) => {
    vi.setSystemTime(new Date(time));
    return render("jupiter", "city=tainan");
  };
  // 天黑了還沒升起、正在天上
  expect(await at("2026-12-31T19:00:00+08:00")).toMatch(/嗎？ 再等一下，/);
  const up = await at("2027-01-01T01:00:00+08:00");
  expect(up).toMatch(
    /嗎？ 現在就在天上，沒有算進雲量。 現在在[^。]*方、仰角約 \d+ 度，06:\d\d 以後就/,
  );
  // 木星 1 月 1 日清晨的時段過了，還沒日出
  expect(await at("2027-01-01T06:35:00+08:00")).toMatch(/這一晚的時段過了/);
});

test("hidden_planet_links_to_the_next_night", async () => {
  // 2026 年底水星貼近太陽
  const html = await renderHtml("mercury");
  expect(html).toMatch(/看不到。/);
  const [, next] = /href="\/planets\/mercury\?date=(\d{4}-\d\d-\d\d)"/.exec(html)!;
  expect(html).toContain("這是下一次看得到的那一晚");
  const other = await render("mercury", `date=${next}`);
  expect(other).toMatch(/水星 ?嗎？ 看得到。/);

  // 資料範圍以外看不到時，沒有下一次也沒有圖
  const beyond = await renderHtml("jupiter", "date=2049-07-20");
  if (beyond.includes("看不到。")) expect(beyond).not.toContain("<figure");
});

test("other_dates_do_not_mention_clouds", async () => {
  fetchWeather.mockClear();
  const text = await render("jupiter", "date=2027-02-11");
  expect(text).toMatch(/^2027年2月11日在台北 看得到木星嗎？ 看得到。/);
  expect(text).toContain("那一晚離地球多遠？");
  expect(text).not.toMatch(/雲量|挪威/);
  expect(fetchWeather).not.toHaveBeenCalled();
  expect(await render("jupiter", "date=2026-12-31")).toBe(await render("jupiter"));
});

test("figure_describes_what_the_telescope_shows", async () => {
  expect(await render("jupiter", "date=2027-02-11")).toMatch(/由(左到右|上到下)是[^。]*木星/);
  // 2027 年元旦前後土星環約 6 度，2032 年約 27 度
  expect(await render("saturn")).toMatch(/環張開 [67] 度，看起來扁扁的/);
  expect(await render("saturn", "date=2032-01-10")).toMatch(/環張開 2[67] 度，張得很開/);
  // 金星 1 月 3 日西大距，大約照亮一半
  expect(await render("venus", "date=2027-01-03")).toMatch(/照亮 (49|50|51)%，像半個月亮/);
  expect(await render("neptune", "date=2027-10-01")).toMatch(
    /海王星在[^，]+座，從[^（]+（[\d.]+ 等）/,
  );
});

test("highlights_and_neighbours", async () => {
  const html = await renderHtml("jupiter", "city=tokyo");
  const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
  expect(table).toMatch(/<tbody><tr.*?2027年2月11日/);
  expect(table.match(/<tr/g)).toHaveLength(6);
  expect(html).toContain('href="/mars?city=tokyo"');
  expect(html).toContain('href="/planets/saturn?city=tokyo"');
  // 最內側與最外側只有一邊
  expect(await renderHtml("mercury")).not.toContain("內側一顆");
  expect(await renderHtml("neptune")).not.toContain("外側一顆");
  // 只有水星和金星提醒不要對著太陽找
  expect(await renderHtml("venus")).toContain(resources["zh-TW"].planets.events.warning.slice(-6));
});
