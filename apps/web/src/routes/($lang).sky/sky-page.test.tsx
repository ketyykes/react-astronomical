import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";

import Sky, { shouldRevalidate } from "./route";
import { getSkyPage } from "./sky-page.server";

function render(
  search = "",
  { now = "2026-12-30T12:00:00+08:00", locale = "zh-TW" as Locale } = {},
) {
  const loaderData = getSkyPage(new Date(now), new URLSearchParams(search));
  const props = { loaderData } as unknown as ComponentProps<typeof Sky>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = `${locale === "en" ? "/en" : ""}/sky`;
  const router = createMemoryRouter([{ path, element: <Sky {...props} /> }], {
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
  const answer = html.slice(html.indexOf('data-testid="sky-answer"'));
  return {
    html,
    title: toText(html.slice(html.indexOf("<h1"), html.indexOf("</h1>"))),
    answer: toText(answer.slice(answer.indexOf(">") + 1, answer.indexOf("</div>"))),
    sides: [...html.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)].map(
      ([, side, items]) => `${side}：${toText(items)}`,
    ),
    brightest: [
      ...(html.match(/data-testid="brightest".*?<\/ol>/)?.[0] ?? "").matchAll(
        /<li[^>]*>(.*?)<\/li>/g,
      ),
    ].map(([, item]) => toText(item)),
    label: html.match(/role="img" aria-label="([^"]*的星圖|Star chart[^"]*)"/)?.[1],
    data: loaderData,
  };
}

test("sky_answers_first", () => {
  const evening = render("date=2027-01-01&time=21:00");
  expect(evening.title).toBe("台北 2027年1月1日 21:00 的星空");
  expect(evening.answer).toBe(
    "土星在天上，沒有月光。| 天色全黑，最適合看星星。最亮的星是天狼星，在東南方，仰角 30 度。木星貼近地平線，不容易看到。|",
  );
  expect(evening.label).toBe("台北 2027年1月1日 21:00 的星圖");
  expect(evening.sides[1]).toMatch(/^東方：參宿四 5\d° .*天狼星 30° 獵戶座 6\d° /);
  expect(evening.sides[4]).toContain("北極星 2");
  expect(evening.html).toContain('href="/constellations/ori"');

  // 夏天的高緯度地區，只有日期時看天色夠暗的時候
  expect(render("date=2027-06-21&city=london").title).toBe("倫敦 2027年6月21日 22:10 的星空");
  expect(render("date=2027-06-21").title).toBe("台北 2027年6月21日 21:00 的星空");
  // 沒有行星時，不說看得到行星
  expect(render("date=2060-03-26&time=04:43&city=london").answer).toMatch(
    /^天上沒有肉眼看得到的行星.*天色夠暗了，看得到最亮的星星。/,
  );
  // 月亮很亮時不說最適合看星星
  expect(render("date=2027-01-22&time=20:00").answer).toBe(
    "土星和木星在天上，月亮照亮 100%。| 天色全黑，但月光會蓋過比較暗的星星。最亮的星是木星，在東方，仰角 11 度。|",
  );

  // 天色還不夠暗，或已經天亮
  expect(render("date=2027-01-01&time=12:00").answer).toMatch(
    /^太陽還在天上，看不到星星。\| 要到 17:4\d 天色才夠暗，可以把時間往後拉。\|$/,
  );
  expect(render("date=2027-01-01&time=17:25").answer).toMatch(
    /^天色還太亮，看不到星星。\| 要到 17:4\d /,
  );
  expect(render("date=2027-01-02&time=07:00").answer).toBe(
    "太陽還在天上，看不到星星。| 這一晚已經過了，可以把時間往前拉。|",
  );
  expect(render("date=2027-01-02&time=07:00").html).toContain("天色夠暗之後才列得出來。");
  // 滿月的晚上有月光
  expect(render("date=2027-01-22&time=21:00").answer).toContain("，月亮照亮 100%。|");

  const english = render("date=2027-01-01&time=21:00", { locale: "en" });
  expect(english.title).toBe("The sky over Taipei on January 1, 2027 at 21:00");
  expect(english.answer).toBe(
    "Saturn is up, with no moonlight.| The sky is fully dark, the best time for stars. The brightest one is Sirius, in the southeast, 30° up. Jupiter is close to the horizon and hard to see.|",
  );
});

test("brightest_ones_are_listed", () => {
  const evening = render("date=2027-01-01&time=21:00");
  expect(evening.brightest).toHaveLength(5);
  expect(evening.brightest[0]).toMatch(/^天狼星 東南方，仰角 30 度 −1.4 等$/);
  expect(evening.html).toContain("最亮的是哪幾顆？");
  expect(evening.html).toContain('href="/iss"');

  // 在頭頂附近時不寫方位
  const summer = render("date=2027-08-15&time=21:00");
  expect(summer.brightest[0]).toBe("織女星 頭頂附近，仰角 76 度 0.0 等");
  expect(summer.answer).toContain("最亮的星是織女星，在頭頂附近，仰角 76 度。");

  // 剛落到 10 度以下的金星
  expect(render("date=2026-09-12&time=19:00").answer).toMatch(
    /^沒有行星高到容易看見，沒有月光。.*最亮的星是織女星，.*金星更亮，但貼近地平線，容易被擋住。\|$/,
  );

  const day = render("date=2027-01-01&time=12:00");
  expect(day.brightest).toEqual([]);
  expect(day.answer).not.toContain("最亮的星是");

  const english = render("date=2027-01-01&time=21:00&city=sydney", { locale: "en" });
  expect(english.brightest[0]).toMatch(/^Sirius .*magnitude −1.4$/);
});

test("sky_defaults_to_now_or_tonight", () => {
  // 白天看今晚天剛黑的時候，天色夠暗後看現在
  const day = render();
  expect(day.title).toMatch(/^台北 12月30日 18:0\d 的星空$/);
  const night = render("", { now: "2026-12-30T22:17:00+08:00" });
  expect(night.title).toBe("台北 此刻的星空");
  expect(night.data.time).toBe(Date.parse("2026-12-30T22:17:00+08:00"));
  // 無效的參數和沒有指定時相同；只有日期時看晚上 9 點
  expect(render("date=2027-02-30&time=21:00").title).toBe(day.title);
  expect(render("date=2027-02-19").title).toBe("台北 2027年2月19日 21:00 的星空");
});

test("changing_time_within_a_day_keeps_the_data", () => {
  const revalidates = (from: string, to: string) =>
    shouldRevalidate({
      currentUrl: new URL(`https://example.com/sky?${from}`),
      nextUrl: new URL(`https://example.com/sky?${to}`),
      defaultShouldRevalidate: true,
    } as Parameters<typeof shouldRevalidate>[0]);
  const evening = "date=2027-01-01&time=21:00";
  expect(revalidates(evening, "date=2027-01-02&time=02:00")).toBe(false);
  expect(revalidates(evening, "date=2027-01-02&time=13:00")).toBe(true);
  expect(revalidates(evening, `${evening}&city=tokyo`)).toBe(true);
  expect(revalidates("", evening)).toBe(true);
  expect(revalidates(evening, "")).toBe(true);
});
