import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { ListAnswer } from "./components/list-answer";
import { getConstellationList } from "./constellation-list.server";

const taipei = resolveCity("taipei");

/** 結論之後的第一段 */
function render(
  now: string,
  outlook: Parameters<typeof getConstellationList>[3],
  locale: Locale = "zh-TW",
): string {
  const list = getConstellationList(new Date(now), taipei, locale, outlook);
  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider
        router={createMemoryRouter(
          [{ path: "*", element: <ListAnswer list={list} city={taipei} date={null} /> }],
          { initialEntries: [locale === "en" ? "/en" : "/"] },
        )}
      />
    </I18nextProvider>,
  );
  return /<p>(.*?)<\/p>/.exec(html)![1].replaceAll(/<[^>]+>/g, "");
}

test("highlight_text_matches_its_period", () => {
  const noon = "2026-12-29T12:00:00+08:00";
  const window = {
    start: new Date("2026-12-30T04:00:00+08:00"),
    end: new Date("2026-12-30T05:44:00+08:00"),
    cloud: 62,
  };

  // 沒有建議的時段：附上整晚位置最高的時刻，與下方清單相同
  expect(render(noon, { stage: "before", verdict: null, window: null })).toMatch(
    /^12月29日這一晚，在台北有 61 個星座升得夠高。最容易認的是獵戶座（23:0\d 位置最高）、仙后座（18:2\d）和天鵝座（18:0\d）。$/,
  );
  // 雲最少的時段可能很長，方向要連時刻一起寫
  expect(render(noon, { stage: "before", verdict: "mixed", window })).toMatch(
    /升得夠高。雲最少的時段，最容易認的是大熊座（04:\d\d 在北方）、獅子座（04:\d\d 在頭頂附近）和雙子座（04:00 在西方）。$/,
  );
  expect(render(noon, { stage: "before", verdict: "mixed", window }, "en")).toMatch(
    /The easiest to spot during the clearest time: Ursa Major \(north at 04:\d\d\), Leo \(overhead at 04:\d\d\), and Gemini \(west at 04:00\)\.$/,
  );
  // 現在的只需要方向
  expect(
    render("2026-12-30T00:30:00+08:00", { stage: "during", verdict: "clear", window: null }),
  ).toMatch(/升得夠高。現在最容易認的是獵戶座（西南方）、大熊座（東北方）和獅子座（東方）。$/);
});
