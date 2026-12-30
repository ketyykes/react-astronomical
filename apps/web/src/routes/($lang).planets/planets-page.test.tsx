import i18next from "i18next";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import resources from "@/locales/all.server";

import Planets, { loader } from "./route";

const fetchWeather = vi.fn(async () => new Response(null, { status: 503 }));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T12:00:00+08:00"), toFake: ["Date"] });
  vi.stubGlobal("fetch", fetchWeather);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function render(search = "", locale: Locale = "zh-TW") {
  const path = `${locale === "en" ? "/en" : ""}/planets`;
  const url = new URL(`https://example.com${path}?${search}`);
  const loaderData = await loader({ url } as Parameters<typeof loader>[0]);
  const props = { loaderData } as unknown as ComponentProps<typeof Planets>;

  const i18n = i18next.createInstance();
  void i18n.use(initReactI18next).init({
    lng: locale,
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  const router = createMemoryRouter([{ path, element: <Planets {...props} /> }], {
    initialEntries: [`${path}?${search}`],
  });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  );
  // 常見問題與來源和日期無關
  const content = html.slice(html.indexOf("<h1"), html.indexOf("未來一年的行星大事"));
  return content
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll(/\s+/g, " ")
    .trim();
}

test("planets_of_another_night", async () => {
  fetchWeather.mockClear();
  // 2027 年 2 月 19 日火星衝
  const text = await render("date=2027-02-19");
  expect(text).toMatch(/^台北 2027年2月19日 看得到 哪些行星？/);
  expect(text).toMatch(/2月19日這一晚，台北的天空有 \d 顆肉眼可見的行星：.*整夜有[^，。]*火星/);
  expect(text).toContain("2月19日 17:50 日落");
  expect(text).toMatch(/火星 整夜 2月19日 18:\d\d 到 2月20日 0\d:\d\d 在天上/);
  // 不是今晚，不說今晚、現在與雲量，也不向氣象來源要資料；回到今晚的按鈕與太陽系的連結除外
  expect(text.replace(/ 今晚 |看行星現在在太陽系的哪裡/g, " ")).not.toMatch(/今晚|現在|雲量/);
  expect(fetchWeather).not.toHaveBeenCalled();
  expect(text).toContain("看這一晚的星圖");

  expect(await render("date=1977-08-20&city=london")).toMatch(
    /^倫敦 1977年8月20日 看得到 哪些行星？.*8月20日這一晚，倫敦的天空/,
  );
  expect(await render("date=2027-02-19", "en")).toMatch(
    /^Which planets can you see from Taipei on February 19, 2027\?/,
  );
});

test("tonight_is_the_default", async () => {
  const tonight = await render();
  expect(tonight).toMatch(/^台北今晚看得到 哪些行星？/);
  expect(tonight).toContain("雲量是這段時間預報的最低與最高值");
  // 選今晚的日期、無效的日期，都和沒有指定相同
  expect(await render("date=2026-12-30")).toBe(tonight);
  expect(await render("date=2027-02-30")).toBe(tonight);
});

test("planets_page_lists_approaches", async () => {
  const text = await render();
  const list = text.slice(text.indexOf("接下來月亮靠近哪顆行星"));
  // 從 2026 年 12 月 30 日起，依時間排列
  expect(list).toMatch(/2027年1月14日 2\d:\d\d 土星 在月亮.+ 6\.\d 度，月亮照亮 3\d%。/);
  expect(list).toMatch(/2027年1月24日 06:1\d 木星 在月亮上方 2\.[45] 度，月亮照亮 9\d%。/);
  expect(list.indexOf("1月14日")).toBeLessThan(list.indexOf("1月24日"));
  // 不受選擇的日期影響
  const other = await render("date=2027-02-19");
  expect(other.slice(other.indexOf("接下來月亮靠近哪顆行星"))).toBe(list);
});
