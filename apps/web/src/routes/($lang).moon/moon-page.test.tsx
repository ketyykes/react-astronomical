import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";

import { getMoonPage } from "./moon-page.server";
import Moon from "./route";

const EVENING = "2026-12-30T20:00:00+08:00";

/** 某個時刻開啟月相頁；search 是網址參數 */
function render(search = "", { now = EVENING, locale = "zh-TW" as Locale } = {}) {
  const page = getMoonPage(new Date(now), new URLSearchParams(search));
  const loaderData = { ...page, monthName: page.calendar.month, title: "" };
  const props = { loaderData } as unknown as ComponentProps<typeof Moon>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = `${locale === "en" ? "/en" : ""}/moon`;
  const router = createMemoryRouter([{ path, element: <Moon {...props} /> }], {
    initialEntries: [`${path}?${search}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const toText = (part: string) =>
    part
      .replaceAll("</p>", "|")
      .replaceAll(/<[^>]+>/g, " ")
      .replaceAll("&#x27;", "'")
      .replaceAll(/\s+/g, " ")
      .replaceAll(" |", "|")
      .trim();
  const getSection = (title: string) => {
    const start = html.indexOf("<section", html.lastIndexOf("</section>", html.indexOf(title)));
    return html.slice(start, html.indexOf("</section>", start));
  };
  const answer = html.slice(html.indexOf('data-testid="moon-answer"'));
  return {
    html,
    title: toText(html.slice(html.indexOf("<h1"), html.indexOf("</h1>"))),
    answer: toText(answer.slice(answer.indexOf(">") + 1, answer.indexOf("</div>"))),
    facts: toText(html.slice(html.indexOf("<dl"), html.indexOf("</dl>"))),
    getSection,
    toText,
  };
}

test("night_visibility_answers_first", () => {
  // 天文館年鑑：下一次朔 1 月 8 日 04:24、望 1 月 22 日 20:17
  const tonight = render();
  expect(tonight.title).toBe("台北 今晚的月亮");
  expect(tonight.answer).toMatch(
    /^接近下弦月，23:5\d 升起後看得到。\| 農曆十一月廿二。現在（20:00）月亮在地平線下，月面有 5\d% 被照亮。\| 這一晚月亮旁邊 10 度內，沒有[^|]+\| 下一次新月是 2027年1月8日 04:24，還有 9 天。\| 下一次滿月是 2027年1月22日 20:17，還有 23 天。\|$/,
  );

  const getHeadline = (date: string, options = {}) =>
    render(`date=${date}`, options).answer.split("|")[0];
  expect(getHeadline("2027-09-15")).toBe("接近滿月，整晚看得到。");
  expect(getHeadline("2027-09-16")).toMatch(
    /^滿月，1[78]:\d\d 升起後看得到。$|^滿月，整晚看得到。$/,
  );
  expect(getHeadline("2027-01-15")).toMatch(/^接近上弦月，傍晚就看得到，23:5\d 落下。$/);
  expect(getHeadline("2027-01-16")).toMatch(/^上弦月，傍晚就看得到，隔天 00:5\d 落下。$/);
  expect(getHeadline("2027-01-31")).toMatch(/^殘月，隔天 02:2\d 升起後看得到。$/);
  expect(getHeadline("2027-01-09")).toMatch(/^眉月，日落後在西邊低空，18:3\d 落下。$/);
  expect(getHeadline("2027-03-06")).toMatch(/^殘月，隔天 0\d:\d\d 升起，日出前在東邊低空。$/);
  expect(getHeadline("2027-01-06")).toBe("殘月，整晚看不到。");
  expect(getHeadline("2027-09-01")).toBe("新月，整晚看不到。");
  expect(getHeadline("2027-01-08")).toBe("新月，整晚看不到。");
  expect(getHeadline("2027-01-07")).toBe("接近新月，整晚看不到。");

  const en = { locale: "en" as Locale };
  expect(getHeadline("2027-09-15", en)).toBe("close to full moon, up all night.");
  expect(getHeadline("2027-01-16", en)).toMatch(
    /^first quarter, visible from dusk until it sets at 00:5\d the next day\.$/,
  );
  expect(render("", en).answer).toMatch(
    /Right now \(20:00\) the Moon is below the horizon and 5\d% lit\. In the Chinese lunar calendar it is day 22 of month 11\.\|/,
  );
});

test("night_after_midnight_keeps_the_same_night", () => {
  // 過了午夜仍是同一晚，時刻以現在的日期為準，不寫隔天
  const { answer, title } = render("", { now: "2026-12-31T00:20:00+08:00" });
  expect(title).toBe("台北 今晚的月亮");
  expect(answer).toMatch(/^接近下弦月，12月30日 23:5\d 升起後看得到。\|/);
  expect(answer).toContain("農曆十一月廿二。現在（00:20）");
  // 日出後換成今天晚上
  expect(render("", { now: "2026-12-31T07:00:00+08:00" }).answer).toContain("農曆十一月廿三。");
});

test("mid_autumn_shows_when_the_moon_is_fullest", () => {
  const { title, answer, facts } = render("date=2027-09-15");
  expect(title).toBe("台北 2027年9月15日 的月亮");
  expect(answer).toContain("農曆八月十五，中秋節。|");
  expect(answer).toContain("滿月是 2027年9月16日 07:03，也就是隔天。|");
  expect(answer).toContain("新月是 2027年9月30日 10:36，15 天後。|");
  // 看的是其他日期，不說現在
  expect(answer).not.toContain("現在");
  expect(facts).toMatch(
    /照亮比例 100% 月出 17:27 9月15日 升到最高 23:3\d 9月15日 仰角 \d\d° 月落 05:4\d 9月16日 與地球的距離 \d{3},\d{3} 公里/,
  );

  expect(render("date=2027-09-16").answer).toContain("滿月是 2027年9月16日 07:03，就在這一天。|");
  expect(render("date=2028-07-06").answer).toContain("農曆閏五月十四。|");
  // 無效的日期等於沒有指定
  expect(render("date=2027-02-30").title).toBe("台北 今晚的月亮");
});

test("calendar_links_every_day_with_its_lunar_date", () => {
  const { getSection, toText } = render("month=2027-02&city=tokyo");
  const calendar = getSection("2027-02的月相");
  expect(calendar.match(/href="\/moon\?city=tokyo&amp;date=2027-02-\d\d"/g)).toHaveLength(28);
  expect(toText(calendar)).toMatch(/5 除夕 .*6 春節 .*7 初二 .*20 元宵節 /);

  // 今晚不必帶日期；選的那一天有標示
  const current = render("date=2026-12-05").getSection("2026-12的月相");
  expect(current).toContain('href="/moon"');
  expect(current).not.toContain("date=2026-12-30");
  expect(current.match(/aria-current="date"/g)).toHaveLength(1);
  expect(toText(current)).toMatch(/ 9 十一月 /);

  // 英文不寫農曆
  const english = render("month=2027-02", { locale: "en" }).getSection("Moon phases in 2027-02");
  expect(toText(english)).not.toMatch(/New Year|month 1/);
});

test("month_lists_moonrise_and_moonset", () => {
  const { getSection, toText } = render("month=2027-01");
  const rows = getSection("2027-01的月出與月落")
    .split("<tr")
    .slice(2)
    .map((row) => toText(row.slice(row.indexOf(">") + 1)));
  expect(rows).toHaveLength(31);
  // 天文館年鑑：1 月 1 日 00:47、12:15
  expect(rows[0]).toMatch(/^1月1日 週五 00:4[678] 12:1[456] 3\d%$/);
  expect(rows[15]).toMatch(/^1月16日 週六 11:2[345] 沒有 5\d%$/);
  expect(rows[28]).toMatch(/^1月29日 週五 沒有 10:\d\d 4\d%$/);
});

test("page_links_to_yearly_full_moons", () => {
  const { html } = render("city=tokyo");
  expect(html).toContain('href="/moon/2026?city=tokyo"');
  expect(html).toContain('href="/moon/2027?city=tokyo"');
  expect(render("month=2050-12").html).toContain('href="/moon/2050"');
  expect(render("month=2050-12").html).not.toContain('href="/moon/2051"');
  // 只有 2026 到 2050 年有整年的頁面
  expect(render("month=1995-03").html).toContain('href="/moon/2026"');
});

test("moon_page_names_the_neighbor", () => {
  const getNeighbors = (search: string, options = {}) => {
    const { html, toText } = render(search, options);
    const start = html.indexOf('data-testid="moon-neighbors"');
    if (start < 0) return null;
    return toText(html.slice(html.indexOf(">", start) + 1, html.indexOf("</a>", start)));
  };
  expect(getNeighbors("date=2027-03-19")).toMatch(
    /^離月亮最近的是木星：18:2\d 最靠近，在月亮左上方 1.6 度。附近還有火星（2\d:\d\d 在.方 4.\d 度）和軒轅十四（隔天 03:\d\d 在.+ \d.\d 度）。伸直手臂，一個拳頭大約 10 度。\| 看那一刻的星圖$/,
  );
  // 清晨才最靠近
  expect(getNeighbors("date=2027-03-04")).toContain("離月亮最近的是金星：隔天 04:5");
  // 雪梨看到木星被遮住
  expect(getNeighbors("date=2027-03-19&city=sydney")).toMatch(
    /^木星會被月亮遮住一段時間，2\d:\d\d 在月亮後面。/,
  );
  expect(getNeighbors("date=2027-03-19", { locale: "en" })).toMatch(
    /^Nearest to the Moon is Jupiter: closest at 18:2\d, 1.6° to its upper left. Also nearby: Mars \(.+\) and Regulus \(.+\)\./,
  );
  // 附近沒有時照實說；看不到月亮時不寫
  expect(render("date=2027-03-14").html).toContain("沒有肉眼看得到的行星，也沒有一等星");
  expect(render("date=2027-09-01").html).not.toContain('data-testid="moon-neighbors"');
});

test("super_moon_is_named_on_its_night", () => {
  // 2027 年最大的滿月是 1 月 22 日，2 月 21 日也是超級月亮
  expect(render("date=2027-01-22").answer).toContain("這是 2027 年最大的滿月，也是超級月亮");
  expect(render("date=2027-02-21").answer).toContain("這次是超級月亮");
  for (const date of ["2027-01-21", "2027-07-18", "1999-12-22"]) {
    expect(render(`date=${date}`).answer, date).not.toContain("超級月亮");
  }
  expect(render("date=2027-02-05").answer).toContain("農曆十二月廿九，除夕。");
});

test("dark_patches_follow_the_night", () => {
  const getText = (date: string, options = {}) => {
    const { html, toText, getSection } = render(`date=${date}`, options);
    const isEnglish = (options as { locale?: string }).locale === "en";
    const title = isEnglish ? "patches on the Moon?</h2>" : "黑影是什麼？</h2>";
    expect(html).toContain('href="#moon-surface"');
    return toText(getSection(title));
  };
  // 眉月與上弦月；列出比較少的那一邊
  expect(getText("2027-01-12")).toContain(
    "這一晚照得到太陽的是危海、豐富海和酒海，其他的大半在暗處。",
  );
  const quarter = getText("2027-01-15");
  expect(quarter).toContain("這一晚，圖上的月海除了雨海、風暴洋、雲海和濕海，都照得到太陽。");
  expect(quarter).toContain("用雙筒望遠鏡沿著明暗交界線看");
  // 滿月、快要滿月、只有細細一道、整晚看不到月亮
  expect(getText("2027-09-15")).toContain("這一晚，圖上的月海全都照得到太陽。陽光從正面照過來");
  const gibbous = getText("2027-01-18");
  expect(gibbous).toMatch(/圖上的月海除了[^。]*風暴洋[^。]*，都照得到太陽。/);
  // 那一晚哥白尼坑與第谷坑的太陽已經有 20 度高，離交界線有一段距離
  expect(gibbous).toContain("都照得到太陽。克卜勒坑剛好在明暗交界線附近");
  // 滿月後兩天，東邊已經變暗，影子又長了
  const waning = getText("2027-01-24");
  expect(waning).toContain("圖上的月海全都照得到太陽。用雙筒望遠鏡沿著明暗交界線看");
  expect(waning).toContain("變暗的部分");
  expect(getText("2027-09-15")).not.toContain("變暗的部分");
  expect(getText("2027-01-09")).toContain("這一晚只照亮月面的邊緣，圖上的月海都在暗處。");
  const none = getText("2027-01-07");
  expect(none).toContain("黑影叫做月海");
  expect(none).not.toMatch(/這一晚|變暗/);

  const english = getText("2027-01-18", { locale: "en" });
  expect(english).toMatch(
    /lights every sea on the map except (the [A-Z][a-z]+ of [A-Z][a-z]+(, |, and | and )?)+\./,
  );
});

test("moon_map_turns_over_in_the_southern_hemisphere", () => {
  const getLabel = (city: string) => {
    const [, x, y] = /x="(\S+)" y="(\S+)"[^>]*>第谷坑</.exec(
      render(`date=2027-01-15&city=${city}`).html,
    )!;
    return { x: Number(x), y: Number(y) };
  };
  expect(getLabel("taipei").y).toBeGreaterThan(60);
  expect(getLabel("sydney").y).toBeLessThan(-60);

  // 影像、變暗的部分和名稱要一起轉
  const getMap = (city: string) => {
    const { html } = render(`date=2027-01-15&city=${city}`);
    return html.slice(html.indexOf("/moon-near-side.webp"), html.indexOf("第谷坑</text>"));
  };
  expect(getMap("taipei")).not.toMatch(/rotate-180|rotate\(180\)/);
  expect(getMap("sydney")).toContain("rotate-180");
  expect(getMap("sydney")).toContain("rotate(180)");
  expect(render("date=2027-01-15&city=sydney").html.split("這是南半球看到的方向")).toHaveLength(3);
});

test("moon_map_dims_the_unlit_side", () => {
  // 路徑畫的是右半邊，scale(-1 1) 時在左半邊：上弦月暗在西邊（左），下弦月暗在東邊（右）
  const getShade = (date: string) =>
    /blur-\[1\.5px\]"><g transform="scale\(100\)"><path ([^>]*)>/.exec(
      render(`date=${date}`).html,
    )![1];
  expect(getShade("2027-01-15")).toContain("scale(-1 1)");
  expect(getShade("2027-01-30")).not.toContain("scale(-1 1)");
});
