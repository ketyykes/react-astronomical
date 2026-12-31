import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { addDays } from "@/lib/calendar-date";
import { getSighting, getSpot } from "@/lib/sun-spots/sightings.server";
import type { SunSpotId } from "@/lib/sun-spots/sun-spots";
import type { WeatherForecast } from "@/lib/weather.server";
import resources from "@/locales/all.server";

import SunSpots from "./route";
import { getSpotList } from "./spot-list.server";

const NEW_YEAR = "2027-01-01";

const noForecast = async () => null;
const getList = (now: string, date: string | null = null) =>
  getSpotList(new Date(now), date, noForecast);

/** 每個地點的雲量，沒有列出的是 cover；時刻不限 */
function createForecasts(covers: Partial<Record<SunSpotId, number>>, cover = 100) {
  return async ({ id }: { id: SunSpotId }): Promise<WeatherForecast> => ({
    updatedAt: new Date("2026-12-30T17:23:00+08:00"),
    clouds: { get: () => covers[id] ?? cover } as unknown as Map<number, number>,
  });
}

/** 某個時刻開啟頁面；date 是網址的日期 */
async function render(
  now: string,
  {
    date = null as string | null,
    locale = "zh-TW" as Locale,
    forecasts = noForecast as Parameters<typeof getSpotList>[2],
  } = {},
) {
  const loaderData = await getSpotList(new Date(now), date, forecasts);
  const props = { loaderData } as ComponentProps<typeof SunSpots>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/sun/taiwan" : "/sun/taiwan";
  const router = createMemoryRouter([{ path, element: <SunSpots {...props} /> }], {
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
  /** 某個 data-testid 的元素到下一個之前的文字 */
  const getText = (testId: string) => {
    const start = html.indexOf(`data-testid="${testId}"`);
    expect(start, testId).toBeGreaterThan(-1);
    const rest = html.slice(html.indexOf(">", start) + 1);
    return toText(rest.slice(0, rest.search(/data-testid=|<section/)));
  };
  return { html, text: toText(html), getText };
}

test("list_answers_who_sees_it_first", async () => {
  const { getText } = await render("2026-12-29T16:00:00+08:00", { date: "2027-01-01" });

  expect(getText("spots-answer")).toBe(
    "2027年1月1日最早看得到日出的，山上是玉山，06:27；平地是蘭嶼，06:32。 雲量預報要到大約兩天前才有。 這裡的時刻算進了前方的山，所以常比新聞寫的晚。例如阿里山要到 07:05 才看得到太陽，比平坦的地平線晚 26 分鐘。 出發前請先看官方公告，連結在每個地點的專頁。",
  );

  const sunrise = getText("spots-sunrise");
  expect(sunrise).toMatch(/^06:27 玉山 主峰山頂 東南方 114 度 站得高，早 11 分鐘 06:32 蘭嶼 /);
  expect(sunrise).toMatch(/07:05 阿里山 祝山觀日平台 東南方 11[78] 度 被擋住，晚 26 分鐘/);
  expect(sunrise).toMatch(/07:38 日月潭 朝霧碼頭 東南方 12\d 度 被擋住，晚 59 分鐘$/);
  expect(sunrise).toContain("三仙台 遊憩區海邊 東南方 115 度 和平地差不多");
  const sunset = getText("spots-sunset");
  expect(sunset).toMatch(/^17:16 淡水 .* 和平地差不多/);
  expect(sunset).toMatch(/17:29 二延平步道 .* 站得高，晚 7 分鐘$/);
});

test("list_uses_the_next_sunrise_and_sunset", async () => {
  const getDates = async (now: string, date: string | null = null) => {
    const { sunrise, sunset } = await getList(now, date);
    return [sunrise.date, sunset.date];
  };

  // 下午：今天的日出過了，今天的日落還沒到
  expect(await getDates("2026-12-29T16:00:00+08:00")).toEqual(["2026-12-30", "2026-12-29"]);
  // 天亮前、太陽剛出來（日月潭還沒）、全部都看到了
  expect(await getDates("2026-12-29T05:00:00+08:00")).toEqual(["2026-12-29", "2026-12-29"]);
  expect(await getDates("2026-12-29T07:00:00+08:00")).toEqual(["2026-12-29", "2026-12-29"]);
  expect(await getDates("2026-12-29T07:45:00+08:00")).toEqual(["2026-12-30", "2026-12-29"]);
  expect(await getDates("2026-12-29T20:00:00+08:00")).toEqual(["2026-12-30", "2026-12-30"]);
  // 指定日期時兩個都用那一天；無效時當作沒有指定
  expect(await getDates("2026-12-29T16:00:00+08:00", "2027-06-21")).toEqual([
    "2027-06-21",
    "2027-06-21",
  ]);
  for (const date of ["", "2027-02-30", "1899-12-31", "abc"]) {
    expect(await getDates("2026-12-29T16:00:00+08:00", date), date).toEqual([
      "2026-12-30",
      "2026-12-29",
    ]);
  }

  const { text, getText } = await render("2026-12-29T16:00:00+08:00");
  expect(getText("spots-answer")).toMatch(/^明天最早看得到日出的，山上是玉山，06:26；/);
  expect(text).toContain("明天（12月30日）看得到太陽的時刻，由早到晚，都是台灣時間。");
  expect(text).toContain("今天（12月29日）最後看得到太陽的時刻，由早到晚，都是台灣時間。");
});

test("list_is_sorted_by_the_exact_time", async () => {
  // 同一分鐘看到日出時，寫真正最早的那一個
  let ties = 0;
  for (let day = 0; day < 365; day++) {
    const { sunrise } = await getList("2027-01-01T00:00:00+08:00", addDays(NEW_YEAR, day));
    const times = sunrise.items.map(({ id }) => getSighting(getSpot(id)!, sunrise.date).exactTime);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    if (sunrise.items[0].time === sunrise.items[1].time) ties++;
  }
  expect(ties).toBeGreaterThan(0);
});

test("new_year_link_points_to_the_next_one", async () => {
  const getNewYear = async (now: string) => (await getList(now)).newYear;

  expect(await getNewYear("2026-12-29T16:00:00+08:00")).toBe("2027-01-01");
  // 元旦當天還是今天
  expect(await getNewYear("2027-01-01T05:00:00+08:00")).toBe("2027-01-01");
  expect(await getNewYear("2027-01-02T00:30:00+08:00")).toBe("2028-01-01");

  const { html } = await render("2026-12-29T16:00:00+08:00");
  expect(html).toContain('href="/sun/taiwan?date=2027-01-01"');
  // 每個地點都連到專頁，並保留選擇的日期
  expect(html).toContain('href="/sun/taiwan/alishan"');
  const newYear = await render("2026-12-29T16:00:00+08:00", { date: "2027-01-01" });
  expect(newYear.html).toContain('href="/sun/taiwan/alishan?date=2027-01-01"');
});

test("list_is_available_in_english", async () => {
  const { getText } = await render("2026-12-29T16:00:00+08:00", {
    date: "2027-01-01",
    locale: "en",
  });

  expect(getText("spots-answer")).toMatch(
    /^The first places to see the sunrise on January 1, 2027 are Yushan in the mountains, at 06:27, and Orchid Island on low ground, at 06:32\./,
  );
  expect(getText("spots-sunrise")).toMatch(
    /07:05 Alishan Zhushan viewing platform southeast, 11[78]° blocked, 26 min later/,
  );
});

test("list_shows_where_the_sky_is_clearest", async () => {
  const now = "2026-12-30T18:00:00+08:00";
  const clear = await render(now, {
    date: NEW_YEAR,
    forecasts: createForecasts({ alishan: 0, erliao: 12, wuling: 32 }),
  });
  expect(clear.getText("spots-answer")).toContain(
    "那時候雲最少的是阿里山（0%）、二寮（12%），看得到太陽的機會很大。 雲量是 12月30日 17:23 更新的預報。",
  );
  expect(clear.getText("spots-sunrise")).toMatch(/07:05 阿里山 [^:]*雲量 0%/);

  const cloudy = await render(now, { date: NEW_YEAR, forecasts: createForecasts({ taimali: 78 }) });
  expect(cloudy.getText("spots-answer")).toContain(
    "多數地點是陰天，雲最少的是太麻里（78%），可能看不到太陽。",
  );

  const overcast = await render(now, { date: NEW_YEAR, forecasts: createForecasts({}) });
  expect(overcast.getText("spots-answer")).toContain("有預報的地點都是陰天，可能看不到太陽。");

  // 太陽已經出來的不比較
  const morning = await render("2027-01-01T07:00:00+08:00", {
    forecasts: createForecasts({ longpan: 0, wuling: 20 }),
  });
  expect(morning.getText("spots-answer")).toContain("那時候雲最少的是武嶺（20%），");

  // 太早還沒有預報、來源失效、過去的日子
  const far = await render(now, { date: "2027-01-10", forecasts: createForecasts({}) });
  expect(far.getText("spots-answer")).toContain("雲量預報要到大約兩天前才有。");
  expect((await render(now, { date: NEW_YEAR })).text).not.toMatch(/雲量 \d|雲最少/);
  expect((await render(now, { date: "2026-12-01" })).getText("spots-answer")).not.toContain("雲");
});

test("list_leaves_closures_to_the_official_pages", async () => {
  for (const [now, date] of [
    ["2026-12-30T18:00:00+08:00", NEW_YEAR],
    ["2027-08-02T12:00:00+08:00", null],
  ] as const) {
    const { text } = await render(now, { date, forecasts: createForecasts({}, 5) });
    expect(text).toContain("出發前請先看官方公告");
    expect(text).not.toMatch(/預計到|封路|開園|管制資訊|要先申請|查證過/);
  }
});

test("first_sunrise_answer_follows_the_next_new_year", async () => {
  // 選了其他日期，仍然寫下一個元旦
  const { text } = await render("2026-12-31T12:00:00+08:00", { date: "2026-06-21" });
  expect(text).toContain(
    "這裡列的 16 個地點裡，2027 年元旦最早的，山上是玉山，06:27；平地是蘭嶼，06:32；本島的平地是龍磐公園，06:33。",
  );
  expect(text).toContain("元旦要到 07:05 才看得到太陽，比平坦的地平線晚 26 分鐘");

  // 元旦當天還是今年
  expect((await render("2027-01-01T05:00:00+08:00")).text).toContain(
    "2027 年元旦最早的，山上是玉山",
  );

  // 過了元旦就換成下一年，不必有人修改
  expect((await render("2027-01-02T12:00:00+08:00")).text).toContain(
    "2028 年元旦最早的，山上是玉山",
  );
  const english = (await render("2030-05-01T12:00:00+08:00", { locale: "en" })).text;
  expect(english).toContain("On New Year's Day 2031, the earliest of the 16 places listed here");
  expect(english).not.toContain("{{");
});
