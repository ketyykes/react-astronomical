import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { getTonightDate } from "@/lib/astronomy/milky-way";
import { type CityId, resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import MilkyWay from "./route";

/** 某個時刻開啟頁面時，開頭的答案 */
function getAnswer(now: string, cityId: CityId, locale: Locale = "zh-TW"): string {
  const city = resolveCity(cityId);
  const time = new Date(now);
  const loaderData = { city, now: time, first: getTonightDate(time, city) };
  const props = { loaderData } as ComponentProps<typeof MilkyWay>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const path = locale === "en" ? "/en/milky-way" : "/milky-way";
  const router = createMemoryRouter([{ path, element: <MilkyWay {...props} /> }], {
    initialEntries: [path],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  const answer = html.slice(html.indexOf('data-testid="milky-way-answer"'));
  return answer.slice(answer.indexOf(">") + 1, answer.indexOf("</div>")).replaceAll(/<[^>]+>/g, "");
}

test("milky_way_answer_assumes_clear_sky", () => {
  // 時段沒有算進雲量，因此以雲少為前提，並連到雲量預報
  const july = "2027-07-04T18:00:00+08:00";
  expect(getAnswer(july, "taipei")).toMatch(
    /^雲少的話，今晚看得到。.*看今晚的雲量預報 ?今晚台灣哪個觀星地點的雲最少$/,
  );
  expect(getAnswer(july, "taipei", "en")).toMatch(
    /^Yes, if the sky is clear tonight\. .*See tonight’s cloud forecast Which stargazing spot in Taiwan has the least cloud tonight$/,
  );
  // 看不到時不受影響
  expect(getAnswer("2026-12-28T18:00:00+08:00", "taipei")).toMatch(/^今晚在台北看不到/);
});

test("answer_covers_every_situation", () => {
  // 無月的七月
  expect(getAnswer("2027-07-04T18:00:00+08:00", "taipei")).toMatch(
    /可以看銀河最亮的部分（銀河中心）的時段是 7月4日 20:1\d 到隔天 02:5\d；它 22:5\d 最高，在南方約 36 度高。月亮很細，不影響。/,
  );
  // 凌晨還是同一晚
  expect(getAnswer("2027-07-05T01:00:00+08:00", "taipei")).toContain("7月4日 20:1");
  expect(getAnswer("2027-07-05T04:00:00+08:00", "taipei")).toMatch(
    /^今晚可以看.*已經過了：7月4日.*下一次是 7月5日 20:1/,
  );
  // 月亮較晚升起，只算到升起之前
  expect(getAnswer("2027-06-25T18:00:00+08:00", "taipei")).toMatch(
    /月亮 \d\d:\d\d 升起後會蓋過銀河。/,
  );
  expect(getAnswer("2027-07-10T18:00:00+08:00", "taipei")).toMatch(/月亮 \d\d:\d\d 落下後才夠暗。/);
  expect(getAnswer("2027-06-18T18:00:00+08:00", "taipei")).toMatch(
    /^今晚在台北看不到.*月光太亮，蓋過了銀河。下一次是 6月2\d日/,
  );
  expect(getAnswer("2026-12-28T18:00:00+08:00", "taipei")).toMatch(
    /太陽的方向太接近.*下一次是 2月3日凌晨 04:4\d 到 05:1\d，最高時在東南方低空，約 16 度。/,
  );
  expect(getAnswer("2027-07-04T18:00:00+01:00", "london")).toMatch(
    /^倫敦緯度太高.*最高只到 9\.5 度，不到本站 10 度的標準，很難看到。.*天鵝座/,
  );
  expect(getAnswer("2027-07-04T18:00:00+10:00", "sydney", "en")).toMatch(
    /^Yes, .* July 4, 18:2\d to .* the next day\. It is highest at .*, about 85° up in the north\./,
  );
});
