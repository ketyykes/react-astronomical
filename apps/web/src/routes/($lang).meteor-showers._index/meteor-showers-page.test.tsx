import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";

import MeteorShowers, { loader } from "./route";

afterEach(() => {
  vi.useRealTimers();
});

function render(now: string, { search = "", locale = "zh-TW" as Locale } = {}) {
  vi.useFakeTimers({ now: new Date(now), toFake: ["Date"] });
  const path = `${locale === "en" ? "/en" : ""}/meteor-showers`;
  const url = new URL(`https://example.com${path}?${search}`);
  const loaderData = loader({ url } as Parameters<typeof loader>[0]);
  const props = { loaderData } as unknown as ComponentProps<typeof MeteorShowers>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const router = createMemoryRouter([{ path, element: <MeteorShowers {...props} /> }], {
    initialEntries: [`${path}?${search}`],
  });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  )
    .replaceAll(/<[^>]+>/g, "")
    .replaceAll("&#x27;", "'");
}

test("tonight_is_answered_first", () => {
  const early = render("2026-12-30T12:00:00+08:00");
  expect(early).toContain(
    "今晚沒有值得等的流星雨。象限儀座流星雨雖然在活動期間，預估每小時也看不到幾顆。下一場流星雨是象限儀座流星雨",
  );

  // 極大那一晚，過了午夜仍是同一晚
  for (const now of ["2027-01-03T20:00:00+08:00", "2027-01-04T03:00:00+08:00"]) {
    const peak = render(now);
    expect(peak).toMatch(
      /今晚是離象限儀座流星雨極大最近的一晚：1月4日 0\d:\d\d 到 0\d:\d\d 最好，高山暗空每小時約 \d+ 顆。/,
    );
    expect(peak).toMatch(
      /台北最佳觀賞時段是 1月4日 0\d:\d\d 到 0\d:\d\d，.+。每小時的顆數，高山暗空約 \d+ 顆，郊外約 \d+ 顆，市中心約 \d+ 顆。/,
    );
  }
  expect(render("2027-08-10T20:00:00+08:00")).toMatch(/今晚看得到英仙座流星雨，8月11日 0\d:/);
  expect(render("2027-02-20T20:00:00+08:00")).toContain("今晚沒有主要的流星雨。");
  expect(render("2027-01-03T20:00:00+08:00", { locale: "en" })).toContain(
    "Tonight is the night closest to the peak of the Quadrantids: best from",
  );
});
