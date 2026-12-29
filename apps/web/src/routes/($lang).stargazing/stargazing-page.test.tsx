import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import {
  CLEAR_CLOUD_COVER,
  CLOUDY_CLOUD_COVER,
  getStargazing,
  MIN_BREAK_MINUTES,
  STARGAZING_SUN_ALTITUDE,
} from "@/lib/astronomy/stargazing.server";
import { type City, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import Stargazing from "./route";

const HOUR = 3_600_000;
const taipei = resolveCity("taipei");

/** 某個時刻開啟頁面，雲量從 from 起逐時排列；clouds 為 null 代表取不到預報 */
function render(
  now: string,
  clouds: number[] | null,
  { from = now, city = taipei, locale = "zh-TW" as Locale } = {},
): string {
  const start = Date.parse(from);
  const forecast = clouds && {
    updatedAt: new Date(start),
    clouds: new Map(clouds.map((cloud, index) => [start + index * HOUR, cloud])),
  };
  const time = new Date(now);
  const loaderData = { city: city as City, ...getStargazing(time, city, forecast) };
  const props = { loaderData } as ComponentProps<typeof Stargazing>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/stargazing" : "/stargazing";
  const router = createMemoryRouter([{ path, element: <Stargazing {...props} /> }], {
    initialEntries: [path],
  });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
}

function getAnswer(...args: Parameters<typeof render>): string {
  const html = render(...args);
  const answer = html.slice(html.indexOf('data-testid="stargazing-answer"'));
  return answer.slice(answer.indexOf(">") + 1, answer.indexOf("</div>")).replaceAll(/<[^>]+>/g, "");
}

function getNights(html: string): string[] {
  return html
    .slice(html.indexOf('data-testid="stargazing-night"'), html.indexOf("怎麼判斷"))
    .split('data-testid="stargazing-night"')
    .slice(1);
}

test("answer_covers_every_situation", () => {
  // 1/7 是新月，整晚沒有月亮
  const afternoon = "2027-01-07T15:00:00+08:00";
  expect(getAnswer(afternoon, Array(60).fill(20))).toMatch(
    /^台北今晚適合觀星：1月7日 18:1\d 到隔天 05:4\d 雲最少，平均雲量 20%。這段時間月亮不在天上，沒有月光干擾。/,
  );
  expect(getAnswer(afternoon, Array(60).fill(50))).toMatch(
    /^台北今晚觀星要看運氣：1月7日 18:1\d 到隔天 05:4\d 雲最少，平均雲量 50%。/,
  );
  const cloudy = getAnswer(afternoon, Array(60).fill(82.9));
  expect(cloudy).toMatch(
    /^台北今晚不適合觀星：1月7日 18:1\d 到隔天 05:4\d 天黑，預報雲量都在 82% 以上。/,
  );
  expect(cloudy).not.toContain("月亮");
  expect(cloudy).toContain("沒有算進光害、霧霾和空氣透明度");
  expect(cloudy).toContain("預報更新時間是 1月7日 15:00（台北時間）。");

  const overcast = Array(60).fill(100);
  expect(getAnswer(afternoon, overcast)).toMatch(
    /^台北今晚不適合觀星：1月7日 18:1\d 到隔天 05:4\d 天黑，預報整段時間都是陰天，雲量 100%。/,
  );
  expect(getAnswer(afternoon, overcast, { locale: "en" })).toMatch(
    /^Tonight is not good for stargazing in Taipei: the sky is forecast to stay fully overcast while it is dark \(January 7, 18:1\d to 05:4\d the next day\)\./,
  );
  expect(getNights(render(afternoon, overcast))[0]).toContain("都是 100%");

  // 天亮前雲很少，但時間不夠
  expect(
    getAnswer("2027-01-08T04:10:00+08:00", Array(60).fill(10), {
      from: "2027-01-08T04:00:00+08:00",
    }),
  ).toMatch(/^台北今晚觀星要看運氣：.*離天亮不到 2 小時，所以不列為適合。/);

  // 12/28 的月亮約 21:40 升起，亮面約七成
  const december = "2026-12-28T15:00:00+08:00";
  const evening = [90, 90, 90, 90, 5, 5, ...Array(54).fill(90)];
  expect(getAnswer(december, evening)).toContain("12月28日 19:00 到 21:00");
  expect(getAnswer(december, evening)).toContain("沒有月光干擾");
  const late = [...Array(9).fill(90), 5, 5, 5, ...Array(48).fill(90)];
  expect(getAnswer(december, late)).toMatch(
    /12月29日凌晨 00:00 到 03:00 雲最少.*這段時間月亮在天上，亮面 [67]\d%，月光會蓋過銀河/,
  );
  expect(getAnswer(december, Array(60).fill(5))).toMatch(/月亮有一部分時間在天上，亮面 [67]\d%/);
  // 1/12 是眉月，傍晚還在天上
  expect(getAnswer("2027-01-12T15:00:00+08:00", evening)).toMatch(/但亮面只有 \d\d%，影響不大/);

  // 天色已亮、還沒日出，改說下一晚
  expect(getAnswer("2027-01-08T06:00:00+08:00", Array(60).fill(20))).toMatch(
    /^今晚天黑的時段已經過了，先看下一晚。台北下一晚適合觀星：1月8日 18:1\d 到/,
  );

  const missing = getAnswer(afternoon, null);
  expect(missing).toMatch(/^現在沒有台北今晚的雲量預報/);
  expect(missing).not.toContain("預報更新時間");

  expect(getAnswer(afternoon, Array(60).fill(20), { locale: "en" })).toMatch(
    /^Tonight is good for stargazing in Taipei\. The clearest time is January 7, 18:1\d to 05:4\d the next day, with 20% cloud cover on average\. The Moon is down/,
  );
});

test("brief_break_is_explained", () => {
  // 紐約 2026-12-28 的實際預報：只有天亮前 14 分鐘不到 70%
  const clouds = [100, 100, 100, 100, 99, 99, 85.2, 95, 94, 34, ...Array(50).fill(90)];
  const options = { from: "2026-12-28T21:00:00-05:00", city: resolveCity("new-york") as City };
  const now = "2026-12-28T21:48:00-05:00";

  expect(getAnswer(now, clouds, options)).toMatch(
    /^紐約今晚不適合觀星：.* 天黑，預報雲量都在 85% 以上。不到 30 分鐘的放晴沒有算進去。/,
  );
  expect(getAnswer(now, clouds, { ...options, locale: "en" })).toMatch(
    /at or above 85% while it is dark \(.*\)\. Breaks shorter than 30 minutes /,
  );
  const [tonight, next] = getNights(render(now, clouds, options));
  expect(tonight).toContain("都在 85% 以上");
  expect(tonight).toContain("不到 30 分鐘的放晴沒有算進去。");
  expect(next).not.toContain("不到 30 分鐘");
});

test("chart_highlights_hours_in_the_window", () => {
  // 18:12 天黑、05:47 天亮，整晚放晴：18 點到 5 點的 12 條都算在時段裡
  const [tonight] = getNights(render("2027-01-07T15:00:00+08:00", Array(60).fill(20)));
  expect(tonight.match(/class="fill-primary"/g)).toHaveLength(12);
});

test("night_without_darkness_is_explained", () => {
  // 北緯 58 度的夏至；城市的天色依代碼快取，改用另一個代碼
  const city = { ...resolveCity("london"), id: "sydney" as const, latitude: 58 };
  const html = render("2027-06-21T18:00:00+01:00", Array(60).fill(10), { city: city as City });
  expect(html).toContain("這一晚天色不會全暗");
  expect(getNights(html)[0]).toContain("不會全暗，太陽最低是");
  expect(getNights(html)[0]).not.toContain('data-testid="dark"');
});

test("rows_show_what_is_known", () => {
  const afternoon = "2027-01-07T15:00:00+08:00";
  // 第三晚只有前幾個小時有預報：不下判斷；沒有預報的整點不標數字
  const [good, poor, partial] = getNights(
    render(afternoon, [...Array(24).fill(10), ...Array(24).fill(95), ...Array(8).fill(95)]),
  );
  expect(good).toMatch(/data-testid="rating"[^>]*>適合</);
  expect(good).toContain('data-testid="best-window"');
  expect(poor).toMatch(/data-testid="rating"[^>]*>不適合</);
  expect(poor).toContain("都在 95% 以上");
  expect(poor).not.toContain('data-testid="best-window"');
  expect(partial).toMatch(/data-testid="rating"[^>]*>還不能判斷</);
  expect(partial).toContain("預報還沒涵蓋一半的天黑時段。");
  expect(partial.split('data-testid="cloud-label"').length - 1).toBe(5);
  expect(partial).toContain("沒有資料");

  const [first] = getNights(render("2027-01-08T06:00:00+08:00", Array(60).fill(20)));
  expect(first).toMatch(/data-testid="rating"[^>]*>已經過了</);
});

// 頁面寫出的標準與實際使用的相同
test("rules_match_thresholds", () => {
  for (const locale of ["zh-TW", "en"] as const) {
    const { rules, faq } = resources[locale].stargazing;
    expect(rules.good).toContain(`${CLEAR_CLOUD_COVER}%`);
    for (const rule of [rules.mixed, rules.poor]) {
      expect(rule).toContain(`${CLOUDY_CLOUD_COVER}%`);
      expect(rule).toContain(String(MIN_BREAK_MINUTES));
    }
    expect(rules.cloud).toContain(String(-STARGAZING_SUN_ALTITUDE));
    expect(faq.cloud.answer).toContain(`${CLEAR_CLOUD_COVER}%`);
  }
});
