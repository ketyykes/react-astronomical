import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";
import { loader as loadApi } from "@/routes/api.v1.$";

import Constellations, { loader, meta } from "./route";

const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 503 }));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-31T12:00:00+08:00"), toFake: ["Date"] });
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function render(search = "", locale: Locale = "zh-TW") {
  const path = `${locale === "en" ? "/en" : ""}/constellations${search}`;
  const loaderData = await loader({
    url: new URL(path, "https://example.com"),
    params: { lang: locale === "en" ? "en" : undefined },
  } as unknown as Parameters<typeof loader>[0]);
  const props = { loaderData } as ComponentProps<typeof Constellations>;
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
        router={createMemoryRouter([{ path: "*", element: <Constellations {...props} /> }], {
          initialEntries: [path],
        })}
      />
    </I18nextProvider>,
  );
  return { html, text: html.replaceAll(/<[^>]+>/g, "") };
}

test("constellations_can_be_checked_for_any_night", async () => {
  const august = await render("?date=2027-08-15");
  expect(august.text).toMatch(/台北2027年8月15日看得到哪些星座？/);
  expect(august.text).toMatch(/2027年8月15日這一晚，在台北有 \d+ 個星座升得夠高。/);
  // 夏季大三角半夜前最高，冬季大三角要到天亮前
  expect(august.text).toMatch(/夏季大三角2\d:\d\d 最適合看/);
  expect(august.text).toMatch(/冬季大三角04:\d\d 最適合看/);
  // 天鵝座的時刻以歲差與恆星時的公式另外算過，相差不到半分鐘
  expect(august.text).toContain("天鵝座（22:34）");
  // 除了日期旁邊的按鈕，內容不說今晚
  expect(august.html.replaceAll(/<form.*?<\/form>/gs, "")).not.toContain("今晚");
  expect(august.html).toContain('href="/sky?date=2027-08-15"');
  // 其他日期沒有雲量，不必請求
  expect(fetchMock).not.toHaveBeenCalled();

  const english = await render("?date=1969-07-20&city=london", "en");
  expect(english.text).toContain("Which constellations can you see from London on July 20, 1969?");
  expect(english.text).toContain("Up that night");
  expect(english.text).not.toMatch(/\{\{|undefined/);
});

test("invalid_or_tonights_date_shows_tonight", async () => {
  for (const search of ["", "?date=2026-12-31", "?date=2027-02-30", "?date=abc"]) {
    const { text, html } = await render(search);
    expect(text, search).toContain("台北今晚看得到哪些星座？");
    expect(text, search).toContain("今晚在天上的星座");
    expect(html, search).toContain('href="/sky"');
  }
});

test("other_nights_have_their_own_title_and_citation", async () => {
  const getTitle = async (search: string) => {
    const loaderData = await loader({
      url: new URL(`/constellations${search}`, "https://example.com"),
      params: {},
    } as unknown as Parameters<typeof loader>[0]);
    const tags = meta({ params: {}, matches: [], loaderData } as unknown as Parameters<
      typeof meta
    >[0]) as { title?: string }[];
    return tags.find(({ title }) => title)?.title;
  };
  expect(await getTitle("?date=2027-08-15")).toContain("台北2027年8月15日看得到哪些星座？");
  expect(await getTitle("")).toContain("今晚看得到哪些星座？");

  // 單一星座頁只寫今晚，指定日期時要引用同一晚的列表
  const getUrl = async (search: string) => {
    const request = new Request(`https://example.com/api/v1/constellations${search}`);
    const response = await loadApi({ request, params: { "*": "constellations" } });
    return (await response.json()).meta.url;
  };
  expect(await getUrl("?id=ori")).toBe("https://example.com/constellations/ori");
  expect(await getUrl("?id=ori&date=2027-08-15")).toBe(
    "https://example.com/constellations?date=2027-08-15",
  );
});
