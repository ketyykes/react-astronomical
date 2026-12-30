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

function render(now: string, locale: Locale, param: string | null = null): string {
  const { today, date, events, previous, next } = getHistoryPage(
    new Date(now),
    resolveCity("taipei"),
    locale,
    param,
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
            element={
              <HistoryAnswer
                date={date}
                isToday={date === today}
                events={events}
                previous={previous}
                next={next}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    </I18nextProvider>,
  );
  return html.replaceAll(/<[^>]+>/g, "");
}

test("answer_starts_with_the_nearest_day", () => {
  // 12 月 28 日沒有大事，前一則在 3 天前，後一則在 4 天後，有兩則
  const text = render("2026-12-28T04:00:00Z", "zh-TW");
  expect(text).toMatch(
    /^離今天最近的太空大事在 3 天前，12月25日：.*往後最近的一則在 4 天後，1月1日：/,
  );
  expect(text).toContain("1801 年，");
  expect(text).toContain("2019 年，");

  // 元月初往回找，會是去年的最後一則
  expect(render("2027-01-05T04:00:00Z", "zh-TW")).toContain("2 天前，1月3日：");
  expect(render("2026-12-31T04:00:00Z", "zh-TW")).toMatch(
    /^離今天最近的太空大事在 1 天後，1月1日：/,
  );
  expect(render("2026-12-31T04:00:00Z", "en")).toMatch(
    /^The nearest event to today is 1 day later, on January 1:/,
  );
});

test("answer_follows_the_selected_date", () => {
  const now = "2026-12-28T04:00:00Z";
  const landing = render(now, "zh-TW", "1995-07-20");
  expect(landing).toContain("1969 年，");
  // 不是今天，也不寫距今幾年
  expect(landing).not.toMatch(/今天|距今/);
  expect(render(now, "zh-TW", "2026-12-27")).toMatch(/^離12月27日最近的太空大事在 2 天前/);
  // 無效的日期當作沒有選
  expect(render(now, "zh-TW", "07-20")).toBe(render(now, "zh-TW"));
});
