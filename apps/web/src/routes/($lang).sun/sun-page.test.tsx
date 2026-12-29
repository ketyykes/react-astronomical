import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getSunDay } from "@/lib/astronomy/sun-times";
import { type CityId, resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import resources from "@/locales/all.server";

import Sun from "./route";
import { getSunPath } from "./sun-path";

/** 某個時刻開啟頁面；date 是網址的日期 */
function render(
  now: string,
  {
    date,
    cityId = "taipei",
    locale = "zh-TW",
  }: { date?: string; cityId?: CityId; locale?: Locale } = {},
): string {
  const city = resolveCity(cityId);
  const time = new Date(now);
  const loaderData = { city, now: time, today: getLocalDate(time, city.timeZone) };
  const props = { loaderData } as ComponentProps<typeof Sun>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/sun" : "/sun";
  const router = createMemoryRouter([{ path, element: <Sun {...props} /> }], {
    initialEntries: [date ? `${path}?date=${date}` : path],
  });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
}

const toText = (html: string) =>
  html
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll(/\s+/g, " ")
    .trim();

/** 某個 data-testid 的元素到下一個 section 或 figure 之前的文字 */
function getText(html: string, testId: string): string {
  const start = html.indexOf(`data-testid="${testId}"`);
  expect(start, testId).toBeGreaterThan(-1);
  const rest = html.slice(html.indexOf(">", start) + 1);
  return toText(rest.slice(0, rest.search(/<(section|figure)|data-testid=/)));
}

describe("第一個畫面的答案", () => {
  test("answer_follows_the_time_of_day", () => {
    // 06:37:40 日出、17:13:34 日落，隔天 06:38:01 日出
    const day = getText(render("2026-12-29T14:40:00+08:00"), "sun-answer");
    expect(day).toMatch(
      /^日出 06:38 東南方 115 度 日落 17:14 西南方 245 度 離日落還有 2 小時 34 分/,
    );
    expect(day).toMatch(/白天有 10 小時 36 分，比前一天長 1[45] 秒。/);
    expect(day).toMatch(
      /傍晚 16:40 到 17:29 是黃金時刻，接著到 17:39 是藍調時刻，18:35 天色全黑。$/,
    );

    expect(getText(render("2026-12-29T20:00:00+08:00"), "sun-answer")).toContain(
      "今天已經日落，明天 06:38 日出",
    );
    expect(getText(render("2026-12-30T05:00:00+08:00"), "sun-answer")).toContain(
      "離日出還有 1 小時 38 分",
    );
    // 最後不到一分鐘時不寫 0 分
    expect(getText(render("2026-12-29T17:13:30+08:00"), "sun-answer")).toContain(
      "離日落還有 1 分鐘",
    );

    const english = getText(render("2026-12-29T14:40:00+08:00", { locale: "en" }), "sun-answer");
    expect(english).toMatch(
      /^Sunrise 06:38 southeast, 115° Sunset 17:14 southwest, 245° Sunset is in 2 h 34 min/,
    );
    expect(english).toContain(
      "golden hour is from 16:40 to 17:29, followed by blue hour until 17:39.",
    );
  });

  test("answer_for_other_dates_has_no_countdown", () => {
    const html = render("2026-12-29T14:40:00+08:00", { date: "2027-06-21" });
    const text = getText(html, "sun-answer");

    expect(toText(html)).toContain("台北 2027年6月21日 幾點日出日落？");
    expect(text).toMatch(
      /^日出 05:05 東北方 6\d 度 日落 18:46 西北方 29\d 度 白天有 13 小時 42 分/,
    );
    expect(text).not.toMatch(/還有|明天/);
  });

  test("answer_explains_nights_without_darkness", () => {
    const html = render("2027-06-21T12:00:00+01:00", { cityId: "london" });

    expect(getText(html, "sun-answer")).toMatch(/22:09 是藍調時刻，整夜天色都不會全黑。$/);
    expect(getText(html, "light-morning")).not.toContain("天文曙光");
    expect(getText(html, "light-evening")).toMatch(/這一晚不會全黑$/);
  });

  test("darkness_after_midnight_is_the_next_day", () => {
    // 倫敦 5 月 20 日的天文暮光在隔天零時過後才結束
    const html = render("2027-05-20T12:00:00+01:00", { cityId: "london" });

    expect(getText(html, "sun-answer")).toMatch(/隔天 00:\d\d 天色全黑。$/);
  });
});

describe("一天的光線", () => {
  test("light_moments_are_listed_in_order", () => {
    const html = render("2026-12-29T14:40:00+08:00", { date: "2027-01-01" });
    const getTimes = (text: string) => text.match(/\d{2}:\d{2}/g);

    const morning = getText(html, "light-morning");
    expect(getTimes(morning)).toEqual(["05:17", "05:45", "06:14", "06:23", "06:39", "07:13"]);
    expect(morning).toMatch(/天文曙光.*航海曙光.*第一道曙光.*黃金時刻開始.*日出.*黃金時刻結束/);

    const evening = getText(html, "light-evening");
    expect(getTimes(evening)).toEqual(["16:42", "17:15", "17:31", "17:40", "18:09", "18:37"]);
    expect(evening).toMatch(
      /黃金時刻開始.*日落.*藍調時刻開始.*民用暮光結束.*航海暮光結束.*天色全黑/,
    );
  });

  test("phases_explain_first_light", () => {
    const html = render("2026-12-29T14:40:00+08:00");

    expect(getText(html, "light-morning")).toContain(
      "06:13 第一道曙光 也叫民用曙光，地面的東西開始看得清楚。",
    );
    expect(toText(html)).toContain("「第一道曙光」比日出早。它 通常是指民用曙光 ，");
  });
});

test("sun_path_faces_the_right_way", () => {
  const taipei = resolveCity("taipei");
  const winter = getSunDay("2027-01-01", taipei);
  expect(winter.sunriseAzimuth).toBeCloseTo(115.2, 0);
  expect(winter.sunsetAzimuth).toBeCloseTo(244.8, 0);
  expect(winter.noonAltitude).toBeCloseTo(42, 0);

  // 北在上、東在左：由左下升起，中午在正下方，右下落下
  const path = getSunPath(winter, taipei);
  expect(path[0].x).toBeLessThan(-80);
  expect(path[0].y).toBeGreaterThan(30);
  expect(path.at(-1)!.x).toBeGreaterThan(80);
  const lowest = path.reduce((best, point) =>
    Math.abs(point.x) < Math.abs(best.x) ? point : best,
  );
  expect(lowest.y).toBeGreaterThan(40);
  expect(path.every(({ x, y }) => Math.hypot(x, y) <= 100.1)).toBe(true);

  // 南半球的中午，太陽在北方
  const sydney = resolveCity("sydney");
  const june = getSunDay("2027-06-21", sydney);
  expect(june.noonAltitude).toBeCloseTo(33, 0);
  const southern = getSunPath(june, sydney);
  const middle = southern.reduce((best, point) =>
    Math.abs(point.x) < Math.abs(best.x) ? point : best,
  );
  expect(middle.y).toBeLessThan(-40);
});

test("caption_only_mentions_the_lines_on_the_chart", () => {
  const getCaption = (date: string, cityId: CityId = "taipei") => {
    const html = render("2026-12-29T14:40:00+08:00", { date, cityId });
    return toText(html.slice(html.indexOf("<figcaption"), html.indexOf("</figcaption>")));
  };

  // 冬至前後，最短那天的路徑幾乎和當天重疊，沒有畫出來
  expect(getCaption("2026-12-29")).toMatch(/大圓點是太陽現在的位置。 細線是白天最長的 6月21日。$/);
  expect(getCaption("2027-06-25")).toMatch(/小點每小時一個。 細線是白天最短的 12月22日。$/);
  expect(getCaption("2027-03-20")).toMatch(/細線是白天最長的 6月21日和最短的 12月22日。$/);
  // 赤道附近兩個至日的正午一樣高，但方向相反，仍要畫出另一條
  expect(getCaption("2027-06-21", "singapore")).toMatch(/細線是白天最短的 12月21日。$/);
});

test("month_table_lists_every_day", () => {
  const html = render("2026-12-29T14:40:00+08:00", { date: "2027-01-01" });
  const table = html.slice(html.indexOf("<table"), html.indexOf("</table>"));
  const rows = table.split("<tr").slice(2);

  expect(rows).toHaveLength(31);
  expect(toText(rows[0])).toMatch(/1月1日.*06:39 17:15 10 小時 37 分$/);
  expect(toText(rows[30])).toMatch(/1月31日.*06:37 17:37 11 小時$/);
  expect(rows.filter((row) => row.includes('aria-current="date"'))).toHaveLength(1);
  expect(rows[0]).toContain('aria-current="date"');
});

test("year_lists_its_extremes", () => {
  const text = getText(render("2026-12-29T14:40:00+08:00", { date: "2027-01-01" }), "sun-extremes");

  expect(text).toContain("最早的日落 17:04 11月30日");
  expect(text).toContain("最晚的日出 06:41 1月14日");
  expect(text).toContain("白天最短 10 小時 35 分 12月22日");
  expect(text).toContain("白天最長 13 小時 42 分 6月21日");
});

test("clock_note_only_for_daylight_saving_cities", () => {
  const note = "有日光節約時間的日子";
  expect(render("2027-01-01T12:00:00Z", { cityId: "london" })).toContain(note);
  expect(render("2027-01-01T12:00:00Z", { cityId: "taipei" })).not.toContain(note);
});
