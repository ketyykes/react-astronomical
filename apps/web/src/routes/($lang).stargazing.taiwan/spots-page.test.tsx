import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getSpotNights } from "@/lib/stargazing-spots/spot-nights.server";
import { STARGAZING_SPOTS, type StargazingSpotId } from "@/lib/stargazing-spots/spots";
import resources from "@/locales/all.server";

import StargazingSpots from "./route";

const HOUR = 3_600_000;
// 新月前後，整晚沒有月亮
const NOW = "2027-01-07T15:00:00+08:00";

type Clouds = number[] | null;

/** 沒有列出的地點用 fallback；雲量從 now 起逐時排列 */
function render(
  clouds: Partial<Record<StargazingSpotId, Clouds>>,
  { fallback = Array(80).fill(95) as Clouds, now = NOW, locale = "zh-TW" as Locale } = {},
): string {
  // 來源是整點的資料
  const start = Math.floor(Date.parse(now) / HOUR) * HOUR;
  const forecasts = STARGAZING_SPOTS.map(({ id }) => {
    const values = id in clouds ? clouds[id]! : fallback;
    return (
      values && {
        updatedAt: new Date(start),
        clouds: new Map(values.map((cloud, index) => [start + index * HOUR, cloud])),
      }
    );
  });
  const props = { loaderData: getSpotNights(new Date(now), forecasts) } as ComponentProps<
    typeof StargazingSpots
  >;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/stargazing/taiwan" : "/stargazing/taiwan";
  const router = createMemoryRouter([{ path, element: <StargazingSpots {...props} /> }], {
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
  const answer = html.slice(html.indexOf('data-testid="spots-answer"'));
  return answer.slice(answer.indexOf(">") + 1, answer.indexOf("</div>")).replaceAll(/<[^>]+>/g, "");
}

const all = (cloud: number) => Array<number>(80).fill(cloud);

test("spots_page_answers_first", () => {
  expect(getAnswer({ ogasawara: all(10), longpan: all(20), dasyueshan: all(0) })).toMatch(
    /^今晚首選小笠原山（嘉義縣阿里山鄉）：1月7日 18:1\d 到隔天 05:4\d，平均雲量 10%。另外還有 1 個可以直接去的地點也適合。這段時間月亮不在天上，沒有月光干擾。去小笠原山之前：阿里山國家森林遊樂區/,
  );
  expect(getAnswer({ dapochi: all(50) })).toMatch(/^今晚要看運氣，機會最大的是大坡池/);

  // 今晚都不適合，明晚放晴
  const tomorrow = [...Array<number>(20).fill(95), ...Array<number>(60).fill(10)];
  expect(getAnswer({ tataka: tomorrow })).toMatch(
    /^今晚可以直接去的地點都不適合觀星，雲太多。可以等 1月8日 晚上的塔塔加：18:1\d 到隔天 05:[45]\d，平均雲量 10%。去塔塔加之前：/,
  );
  expect(getAnswer({ dasyueshan: all(0) })).toMatch(
    /^今晚可以直接去的地點都不適合觀星，雲太多。要住宿或先確認的地點裡，大雪山今晚適合。/,
  );
  expect(getAnswer({}, { fallback: all(95) })).toMatch(
    /雲太多。(後面的晚上還沒有完整的預報|目前的預報裡，後面的晚上也沒有適合的地點)。這裡只比較雲量/,
  );
  // 只有幾個地點有預報時，不說全部都不適合
  expect(getAnswer({ qingtiangang: all(95) }, { fallback: null })).toMatch(
    /^今晚有預報的地點都不適合觀星，雲太多；另外 7 個可以直接去的地點沒有預報。後面的晚上還沒有完整的預報。/,
  );

  // 預報沒有涵蓋今晚時，不說雲太多
  expect(getAnswer({}, { fallback: [95, 95] })).toMatch(/^現在沒有雲量預報，沒辦法比較哪裡適合。/);
  expect(getAnswer({}, { fallback: null })).toMatch(/^現在沒有雲量預報，沒辦法比較哪裡適合。/);
  expect(getAnswer({ longpan: all(5) }, { now: "2027-01-08T06:10:00+08:00" })).toMatch(
    /^今晚快天亮了，先看下一晚。下一晚首選龍磐公園（屏東縣恆春鎮）：1月8日/,
  );

  expect(getAnswer({ longpan: all(5), tataka: all(29) }, { locale: "en" })).toMatch(
    /^The best choice tonight is Longpan Park \(Hengchun, Pingtung\): January 7, 18:1\d to 05:4\d the next day, with 5% cloud cover on average\. 1 other spot you can go straight to is good as well\./,
  );
  for (const answer of [getAnswer({}), getAnswer({ longpan: all(5) }, { locale: "en" })]) {
    expect(answer).not.toMatch(/\{\{|undefined|NaN/);
  }
});

test("spots_page_lists_access", () => {
  const html = render({ lalashan: null });
  const open = html.slice(
    html.indexOf('data-testid="spots-open"'),
    html.indexOf('data-testid="spots-limited"'),
  );
  const limited = html.slice(html.indexOf('data-testid="spots-limited"'), html.indexOf("常見問題"));
  // 合歡山的兩處在雪季歸到要先確認的那一組
  expect(open.match(/<h3/g)).toHaveLength(8);
  expect(limited.match(/<h3/g)).toHaveLength(8);
  expect(open).toContain("每天 17:30 到隔天 07:00 封閉");
  expect(limited).toContain("17:00 以後不能入園");
  expect(limited.match(/路面結冰或積雪時/g)).toHaveLength(2);
  expect(html).toContain("2026年12月30日查證過");

  // 沒有預報的地點照常列出
  const [lalashan] = open.match(/<li(?:(?!<li).)*拉拉山.*?<\/li>/)!;
  expect(lalashan.match(/沒有預報/g)).toHaveLength(3);
  expect(open).toContain("雲量 95% 以上");
});
