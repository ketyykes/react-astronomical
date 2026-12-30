import i18next from "i18next";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import resources from "@/locales/all.server";

import { getHistoryPage } from "../history-page.server";
import { HistoryAnswer } from "./history-answer";

function render(now: string, locale: Locale): string {
  const { date, events, previous, next } = getHistoryPage(
    new Date(now),
    resolveCity("taipei"),
    locale,
  );
  const i18n = i18next.createInstance();
  void i18n
    .use(initReactI18next)
    .init({ resources, lng: locale, interpolation: { escapeValue: false }, initAsync: false });
  const path = locale === "en" ? "/en/history" : "/history";
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/:lang?/history"
            element={<HistoryAnswer date={date} events={events} previous={previous} next={next} />}
          />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
  return html.replaceAll(/<[^>]+>/g, "");
}

test("answer_lists_every_event_on_next_day", () => {
  // 12 月 28 日沒有大事，下一個有大事的 1 月 1 日有兩則
  const text = render("2026-12-28T04:00:00Z", "zh-TW");
  expect(text).toContain("12月28日沒有收錄的大事，下一則在 4 天後，1月1日：");
  expect(text).toContain("1801 年，");
  expect(text).toContain("2019 年，");

  expect(text).toContain("上一則在 3 天前，12月25日：");
  // 元月初往回找，會是去年的最後一則
  expect(render("2027-01-05T04:00:00Z", "zh-TW")).toContain("上一則在 2 天前，1月3日：");
  expect(render("2026-12-26T04:00:00Z", "zh-TW")).toContain("上一則就在昨天，12月25日：");

  expect(render("2026-12-31T04:00:00Z", "zh-TW")).toContain("下一則就在明天，1月1日：");
  expect(render("2026-12-31T04:00:00Z", "en")).toContain("The next entry is tomorrow, January 1:");
});
