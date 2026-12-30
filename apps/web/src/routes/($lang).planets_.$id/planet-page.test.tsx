import { Horizon, Observer } from "astronomy-engine";
import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { MOON_SIDES } from "@/lib/astronomy/moon-neighbors.server";
import { getSinglePlanetNight } from "@/lib/astronomy/planets.server";
import { getJupiterMoons, getSkyPosition } from "@/lib/astronomy/telescope-view.server";
import { getAfternoon } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import { CITIES, resolveCity } from "@/lib/cities";
import { PLANET_PAGE_IDS } from "@/lib/planet-path";
import { getSitePaths } from "@/lib/site-pages";
import resources from "@/locales/all.server";

import { JUPITER_FIELD_RADII } from "./jupiter-field";
import { getPlanetDetails } from "./planet-details.server";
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

  // 前半夜放晴、後半夜多雲：和行星頁一樣說看得到，並寫出雲最少的時段
  stubCloud((time) => (time < new Date("2027-01-01T02:00:00+08:00") ? 5 : 80));
  expect(await render("jupiter", "city=penghu")).toMatch(
    /嗎？ 看得到。21:\d\d 到隔天 06:\d\d 在天上，其中 21:\d\d 到隔天 02:00 雲最少。/,
  );

  // 時段的平均不到 30%，但木星升起時已經有 55%：和行星頁一樣要看雲
  const start = Date.parse("2026-12-31T20:00:00+08:00");
  const clouds = [0, 55];
  stubCloud((time) => clouds[(time.getTime() - start) / 3_600_000] ?? 90);
  expect(await render("jupiter", "city=taoyuan")).toMatch(
    /嗎？ 21:\d\d 到隔天 0\d:\d\d 在天上，看不看得到要看雲。/,
  );
});

test("verdict_changes_through_the_night", async () => {
  // 其他測試沒用過、沒有預報的城市
  const at = async (time: string) => {
    vi.setSystemTime(new Date(time));
    return render("jupiter", "city=tainan");
  };
  // 天黑了還沒升起、正在天上
  expect(await at("2026-12-31T19:00:00+08:00")).toMatch(
    /嗎？ 還沒到時候。21:\d\d 到隔天 06:\d\d 在天上/,
  );
  const up = await at("2027-01-01T01:00:00+08:00");
  expect(up).toMatch(
    /嗎？ 現在就在天上，沒有算進雲量。 現在在[^。]*方、仰角約 \d+ 度，06:\d\d 以後就/,
  );
  // 木星 1 月 1 日清晨的時段過了，還沒日出
  expect(await at("2027-01-01T06:35:00+08:00")).toMatch(/這一晚的時段過了.*看下一晚/);

  // 金星要等到清晨：午夜前寫隔天，過了午夜就是當天
  vi.setSystemTime(new Date("2026-12-31T19:00:00+08:00"));
  expect(await render("venus", "city=tainan")).toMatch(/還沒到時候。隔天凌晨 0\d:\d\d 到 06:\d\d/);
  vi.setSystemTime(new Date("2027-01-01T01:00:00+08:00"));
  expect(await render("venus", "city=tainan")).toMatch(/還沒到時候。0\d:\d\d 到 06:\d\d 在天上/);
});

test("hidden_planet_links_to_the_next_night", async () => {
  // 2026 年底水星貼近太陽
  const html = await renderHtml("mercury");
  expect(html).toMatch(/看不到。/);
  const [, next] = /href="\/planets\/mercury\?date=(\d{4}-\d\d-\d\d)"/.exec(html)!;
  expect(html).toContain("這是下一次看得到的那一晚");
  const other = await render("mercury", `date=${next}`);
  expect(other).toMatch(/水星 ?嗎？ 看得到。/);

  // 資料範圍以外看不到時，沒有下一次也沒有圖；2049 年 7 月 20 日木星在太陽旁邊
  const beyond = await renderHtml("jupiter", "date=2049-07-20");
  expect(beyond).toContain("看不到。");
  expect(beyond).not.toContain("<figure");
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
  expect((await renderHtml("jupiter")).replaceAll("<!-- -->", "")).toMatch(/核對過。木星/);
  // 只有水星和金星提醒不要對著太陽找
  expect(await renderHtml("venus")).toContain(resources["zh-TW"].planets.events.warning.slice(-6));
});

test("faint_planets_say_what_you_need", async () => {
  expect(await render("uranus")).toMatch(/嗎？ 用雙筒望遠鏡看得到。/);
  expect(await render("neptune")).toMatch(/嗎？ 用望遠鏡看得到。/);
  expect(await render("neptune", "", "en")).toMatch(
    /tonight\? Yes, with binoculars or a telescope\./,
  );
});

test("highlights_agree_with_the_night_they_link_to", () => {
  const now = new Date();
  for (const city of CITIES) {
    for (const id of PLANET_PAGE_IDS) {
      const context = { now, night: "2026-12-31", outlook: null, forecast: null };
      for (const { night, altitude } of getPlanetDetails(id, context, city, "zh-TW").highlights) {
        const planet = getSinglePlanetNight(id, getAfternoon(night, city), city);
        expect(altitude, `${id} ${city.id} ${night}`).toBe(
          planet.isVisible ? planet.altitude : null,
        );
      }
    }
  }
});

test("elongation_dates_match_their_links", () => {
  // 傍晚的連到同一天，清晨的連到前一天開始的那一晚
  for (const city of CITIES) {
    const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: city.timeZone });
    for (const id of ["mercury", "venus"] as const) {
      const context = { now: new Date(), night: "2026-12-31", outlook: null, forecast: null };
      for (const event of getPlanetDetails(id, context, city, "zh-TW").highlights) {
        const isEvening = event.type === "elongation" && event.direction === "east";
        const day = isEvening ? event.night : addDays(event.night, 1);
        expect(formatter.format(event.date), `${city.id} ${id}`).toBe(day);
      }
    }
  }
});

test("jupiter_moons_are_drawn_as_seen_from_the_city", () => {
  // 位置最高時木星在正南（台北）或正北（雪梨）：台北看東邊在左，雪梨看東邊在右、上下也相反
  for (const [cityId, sign] of [
    ["taipei", -1],
    ["sydney", 1],
  ] as const) {
    const city = resolveCity(cityId);
    const context = { now: new Date(), night: "2027-03-10", outlook: null, forecast: null };
    const { figure } = getPlanetDetails("jupiter", context, city, "zh-TW");
    for (const { id, x, y } of figure!.moons!) {
      const { east, north } = getJupiterMoons(figure!.time).find((moon) => moon.id === id)!;
      const scale = 100 / (JUPITER_FIELD_RADII * (figure!.diameter / 2));
      expect(Math.abs(x - sign * east * scale), `${cityId} ${id}`).toBeLessThan(3);
      expect(Math.abs(y - sign * north * scale), `${cityId} ${id}`).toBeLessThan(3);
    }
  }
});

test("finder_points_from_the_star_to_the_planet", async () => {
  // 2027 年 1 月 10 日台北，天王星在昴宿六的東南方；由兩者的方位與仰角另外核對方向
  const city = resolveCity("taipei");
  const context = { now: new Date(), night: "2027-01-10", outlook: null, forecast: null };
  const { figure } = getPlanetDetails("uranus", context, city, "zh-TW");
  const { guide } = figure!.finder!;
  expect(guide!.name).toBe("昴宿六");
  const observer = new Observer(city.latitude, city.longitude, 0);
  const uranus = getSkyPosition("uranus", figure!.time);
  const star = Horizon(figure!.time, observer, 56.871 / 15, 24.105);
  const planet = Horizon(figure!.time, observer, uranus.rightAscension / 15, uranus.declination);
  const degree = Math.PI / 180;
  const right = (planet.azimuth - star.azimuth) * Math.cos(star.altitude * degree);
  const up = planet.altitude - star.altitude;
  const index = (Math.round(Math.atan2(right, up) / degree / 45) + 8) % 8;
  expect(guide!.side).toBe(MOON_SIDES[index]);
  const [from, to] = [star.altitude * degree, planet.altitude * degree];
  const turn = (planet.azimuth - star.azimuth) * degree;
  const separation = Math.acos(
    Math.sin(from) * Math.sin(to) + Math.cos(from) * Math.cos(to) * Math.cos(turn),
  );
  expect(guide!.degrees).toBeCloseTo(separation / degree, 0);

  // 附近沒有夠亮的星時也要有文字
  expect(await render("uranus", "date=2051-10-24")).toMatch(
    /天王星在哪幾顆星之間 ：天王星在[^。]+座，附近沒有/,
  );
  // 太近時不寫「約 0 度」
  for (const date of ["2016-06-24", "2038-12-13"]) {
    expect(await render("neptune", `date=${date}`)).not.toContain("約 0 度");
  }
});

test("drawings_face_the_right_way", async () => {
  const { figure } = (await load("venus", "date=2027-01-03")).details;
  // 亮面畫在右側，再轉到太陽的方向
  expect(await renderHtml("venus", "date=2027-01-03")).toContain(
    `rotate(${figure!.sunAngle - 90})`,
  );
  // 2027 年南面對著地球，環靠近我們的半圈在本體的上半部
  expect(figure!.time.getUTCFullYear()).toBe(2027);
  expect((await load("saturn")).details.figure!.axisTilt).toBeLessThan(0);
  expect(await renderHtml("saturn")).toMatch(
    /<clipPath[^>]*><path d="M-38 0A38 [\d.]+ 0 0 1 38 0Z"/,
  );
});

test("every_constellation_a_planet_passes_has_a_name", async () => {
  // 盾牌座、巨爵座與長蛇座很少經過
  expect(await render("venus", "city=sydney&date=2014-01-27")).toContain("在盾牌座");
  for (const { constellations } of [resources["zh-TW"].planets, resources.en.planets]) {
    expect(Object.keys(constellations)).toEqual(expect.arrayContaining(["sct", "crt", "hya"]));
  }
});
