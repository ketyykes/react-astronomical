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
    /^今晚雲最少的是大雪山（台中市和平區）：1月7日 18:1\d 到隔天 05:4\d，平均雲量 0%。另外還有 2 個地點的雲也不多。這段時間月亮不在天上，沒有月光干擾。出發前請先看大雪山的官方公告。/,
  );
  expect(getAnswer({ dapochi: all(50) })).toMatch(/^今晚要看運氣，雲最少的是大坡池/);
  // 有地點沒有預報時要說明
  expect(getAnswer({ dapochi: all(50), longpan: null, tataka: null })).toContain(
    "另外 2 個地點沒有預報。",
  );
  expect(getAnswer({ dapochi: all(5) }, { fallback: null })).toContain("另外 15 個地點沒有預報。");

  // 今晚都不適合，明晚放晴
  const tomorrow = [...Array<number>(20).fill(95), ...Array<number>(60).fill(10)];
  expect(getAnswer({ tataka: tomorrow })).toMatch(
    /^今晚每個地點的雲都太多，不適合觀星。接下來雲比較少的是 1月8日 晚上的塔塔加：18:1\d 到隔天 05:[45]\d，平均雲量 10%。出發前請先看塔塔加的官方公告。/,
  );
  expect(getAnswer({}, { fallback: all(95) })).toMatch(
    /不適合觀星。(後面的晚上還沒有完整的預報|目前的預報裡，後面的晚上雲也都太多)。這裡只比較雲量/,
  );
  // 只有幾個地點有預報時，不說全部都不適合
  expect(getAnswer({ qingtiangang: all(95) }, { fallback: null })).toMatch(
    /^今晚有預報的地點雲都太多，不適合觀星；另外 15 個地點沒有預報。後面的晚上還沒有完整的預報。/,
  );

  // 預報沒有涵蓋今晚時，不說雲太多
  expect(getAnswer({}, { fallback: [95, 95] })).toMatch(/^現在沒有雲量預報，沒辦法比較。/);
  expect(getAnswer({}, { fallback: null })).toMatch(/^現在沒有雲量預報，沒辦法比較。/);
  expect(getAnswer({ longpan: all(5) }, { now: "2027-01-08T06:10:00+08:00" })).toMatch(
    /^今晚快天亮了，先看下一晚。下一晚雲最少的是龍磐公園（屏東縣恆春鎮）：1月8日/,
  );

  expect(getAnswer({ longpan: all(5), tataka: all(29) }, { locale: "en" })).toMatch(
    /^The least cloud tonight is at Longpan Park \(Hengchun, Pingtung\): January 7, 18:1\d to 05:4\d the next day, with 5% cloud cover on average\. 1 other spot has little cloud as well\./,
  );
  for (const answer of [getAnswer({}), getAnswer({ longpan: all(5) }, { locale: "en" })]) {
    expect(answer).not.toMatch(/\{\{|undefined|NaN|<\w/);
  }
});

test("spots_page_leaves_access_to_the_official_page", () => {
  const html = render({ lalashan: null });
  const list = html.slice(html.indexOf('data-testid="spots"'), html.indexOf("常見問題"));
  expect(list.match(/<h3/g)).toHaveLength(16);
  // 每個地點都有一句提醒與官方連結，不寫開放、封閉或推薦
  expect(list.match(/出發前請先看<a href="https:/g)).toHaveLength(16);
  expect(html).not.toMatch(/首選|可以直接去|全天開放|休園|封閉|查證過/);

  // 沒有預報的地點照常列出
  const [lalashan] = list.match(/<li(?:(?!<li).)*拉拉山.*?<\/li>/)!;
  expect(lalashan.match(/沒有預報/g)).toHaveLength(3);
  expect(list).toContain("雲量 95% 以上");
});
