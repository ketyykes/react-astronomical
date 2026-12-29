import { expect, test, type APIRequestContext } from "@playwright/test";

import { resolveCity } from "../src/lib/cities";
import { getTodaysHistory } from "../src/lib/history/history.server";
import { findCity } from "./fixtures/find-city";
import { getOutlook } from "./fixtures/outlook";
import { NO_SOURCES_WEB_URL } from "./fixtures/servers";

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

function getCanonical(html: string) {
  return html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
}

test("home_head_ignores_city_in_canonical", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/?city=tokyo");

  expect(getCanonical(html)).toBe(`${baseURL}/`);
});

test("english_home_has_english_metadata", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/en");

  expect(getCanonical(html)).toBe(`${baseURL}/en`);
  expect(html).toMatch(/<title>Skywell \| [^<]+<\/title>/);
  expect(html).toContain(
    '<meta name="description" content="A live star chart for your city tonight,',
  );
});

test("home_has_website_json_ld", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/en");
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1];

  expect(JSON.parse(json ?? "null")).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Skywell",
    alternateName: "觀天",
    url: `${baseURL}/en`,
    inLanguage: "en",
  });
});

test("home_html_contains_tonight_summary", async ({ request }) => {
  // 月相會隨日期改變，因此比對所有可能的名稱
  const zhTW = await getHtml(request, "/");
  expect(zhTW).toMatch(/<p[^>]*>[^<]*台北 \d{2}:\d{2} 日落，[^<]*<\/p>/);
  expect(zhTW).toMatch(
    /月相是(新月|眉月|上弦月|盈凸月|滿月|虧凸月|下弦月|殘月)，月面有 \d+% 被照亮。/,
  );
  // 先說結論，再說有哪些行星；天快亮時改說時段已經結束
  expect(getOutlook(zhTW)[0]).toMatch(/^(今晚|現在).+$|^天快亮了/);
  expect(getOutlook(zhTW).join("")).toMatch(
    /行星有.*星|看得到.*星|沒有肉眼看得到的行星|日出，之後/,
  );

  const en = await getHtml(request, "/en");
  expect(en).toMatch(/<p[^>]*>[^<]*the Sun sets in Taipei at \d{2}:\d{2}[^<]*<\/p>/);
  expect(en).toMatch(/The Moon is in its [a-z ]+ phase, \d+% lit\./);
  expect(getOutlook(en).join(" ")).toMatch(
    /You can see|will be up| (is|are) up|No naked-eye planets|After that, this page moves on/,
  );
});

test("home_shows_cloud_forecast", async ({ request }) => {
  const html = await getHtml(request, "/?city=tokyo");
  const [headline, ...details] = getOutlook(html);

  // 假來源讓東京整晚陰天
  if (headline.startsWith("天快亮了")) {
    expect(details).toEqual([expect.stringMatching(/^\d{2}:\d{2} 日出/)]);
  } else {
    expect(headline).toMatch(/^(今晚|現在雲多，)多半看不到$/);
    expect(details.join("")).toMatch(/(天黑後的雲量都在|現在雲量) [89]\d%/);
    expect(details.join("")).not.toMatch(/(?<!肉眼)看得到/);
    expect(html).toContain('href="/stargazing?city=tokyo"');
  }

  // 沒有天氣資料時不下結論，其他內容照常
  const withoutWeather = await getHtml(request, `${NO_SOURCES_WEB_URL}/`);
  expect(getOutlook(withoutWeather).join("")).toMatch(/暫時沒有雲量預報。|日出，之後/);
  expect(getOutlook(withoutWeather).join("")).not.toMatch(/多半|運氣|適合觀星/);
  expect(withoutWeather).toMatch(/<p[^>]*>[^<]*台北 \d{2}:\d{2} 日落，[^<]*<\/p>/);
});

test("planet_table_shows_window_or_state", async ({ page, request }) => {
  for (const [sky, status] of [
    ["dark", /現在在天上|已經太低|已經落下|\d{2}:\d{2} 起/],
    ["bright", /\d{2}:\d{2}–\d{2}:\d{2}/],
  ] as const) {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`/?city=${await findCity(request, sky)}`);
    // 沒有算進雲量，因此不說看得到
    const section = page.getByRole("region", { name: "今晚在天上的行星" });
    await expect(section).toContainText("沒有算進雲量");
    const names = section.getByRole("rowheader");
    for (const name of await names.all()) {
      await expect(name).toHaveText(status);
    }
    if ((await names.count()) === 0) {
      await expect(section).toContainText("沒有行星在仰角 10 度以上停留滿 5 分鐘");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test("sky_chart_has_accessible_name", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("img", { name: /^台北.*\d{2}:\d{2} 的星圖$/ })).toBeVisible();
});

test("night_band_is_decorative", async ({ page }) => {
  await page.goto("/");
  const times = page.getByRole("region", { name: "今晚時刻" });

  // 時間帶對報讀器隱藏，同樣的資訊由六個時刻的文字提供
  const band = times.locator('[aria-hidden="true"]');
  await expect(band).toBeVisible();
  await expect(band).toContainText(/\d{2}:\d{2}/);
  await expect(times.getByRole("term")).toHaveText([
    "日落",
    "天色全黑",
    "曙光開始",
    "日出",
    "月出",
    "月落",
  ]);
  await expect(times.getByRole("definition")).toHaveText(
    Array.from({ length: 6 }, () => /\d{2}:\d{2}|今晚沒有/),
  );
});

test("selecting_city_updates_url_and_content", async ({ page }) => {
  await page.goto("/");
  const select = page.getByRole("combobox", { name: "觀測城市" });
  const heading = page.getByRole("heading", { level: 1 });

  // 尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  await expect(async () => {
    await select.selectOption("taipei");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL("/?city=tokyo", { timeout: 1000 });
  }).toPass();
  await expect(heading).toContainText("東京");

  // 上一頁時選單要跟著網址
  await page.goBack();
  await expect(heading).toContainText("台北");
  await expect(select).toHaveValue("taipei");
});

test("city_form_works_without_javascript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");

  await page.getByRole("combobox", { name: "觀測城市" }).selectOption("tokyo");
  await page.getByRole("button", { name: "更新" }).click();

  await expect(page).toHaveURL("/?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("東京");
  await context.close();
});

test("home_links_to_birthday_page", async ({ page }) => {
  await page.goto("/?city=tokyo");

  await page.getByRole("main").getByRole("link", { name: "你出生那晚的星空" }).click();
  await expect(page).toHaveURL("/birthday?city=tokyo");
  await expect(page.getByLabel("出生城市")).toHaveValue("tokyo");
});

test("home_lists_same_experiments_as_lab", async ({ page }) => {
  await page.goto("/lab");
  const expected = await page
    .getByRole("main")
    .getByRole("listitem")
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => [link.textContent, link.getAttribute("href")]));
  expect(expected.length).toBeGreaterThan(3);

  await page.goto("/");
  const section = page.getByRole("region", { name: "宇宙實驗室" });
  const links = section.getByRole("listitem").getByRole("link");
  expect(
    await links.evaluateAll((items) =>
      items.map((link) => [link.textContent, link.getAttribute("href")]),
    ),
  ).toEqual(expected);
  // 每一項都有圖
  await expect(section.getByRole("listitem").filter({ has: page.locator("img, svg") })).toHaveCount(
    expected.length,
  );
  // 首次畫面用不到，延後載入並預留空間
  await expect(section.locator("img")).toHaveCount(2);
  for (const image of await section.locator("img").all()) {
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("width", /\d+/);
    await expect(image).toHaveAttribute("height", /\d+/);
  }

  await page.goto("/?city=tokyo");
  await links.filter({ hasText: "黑洞" }).click();
  await expect(page).toHaveURL("/black-hole?city=tokyo");
});

test("home_links_to_space_maps", async ({ page, request }) => {
  await page.goto("/en?city=tokyo");
  const section = page.getByRole("region", { name: "Maps of space" });
  const items = section.getByRole("listitem");
  await expect(items).toHaveCount(4);

  const paths = await items
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  expect(paths).toEqual(
    ["moon-landings", "mars-landings", "solar-system", "exoplanets"].map(
      (name) => `/en/${name}?city=tokyo`,
    ),
  );
  for (const path of paths) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  await expect(section.locator("img[loading=lazy]")).toHaveCount(2);

  for (const width of [320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const tops = await items.evaluateAll((elements) =>
      elements.map((element) => Math.round(element.getBoundingClientRect().top)),
    );
    // 每一列的數量相同
    const rows = [...new Set(tops)].map((top) => tops.filter((item) => item === top).length);
    expect(new Set(rows).size, `${width}`).toBe(1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${width}`).toBe(0);
  }
});

test("language_switch_keeps_city", async ({ page }) => {
  await page.goto("/?city=tokyo");

  await page.getByRole("link", { name: "English" }).click();

  await expect(page).toHaveURL("/en?city=tokyo");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tokyo");
  await expect(page.getByRole("combobox", { name: "Observing city" })).toHaveValue("tokyo");
});

test("sky_chart_labels_link_to_constellations", async ({ page }) => {
  await page.goto("/?city=tokyo");
  const region = page.getByRole("navigation", { name: "星圖上的星座" });
  const links = region.getByRole("link").filter({ hasNotText: "跳過" });
  const chart = page.getByRole("img", { name: /的星圖$/ });

  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(links.first()).toBeVisible();
    // 每個連結都疊在圖上，中心沒有被其他連結蓋住；大小由 link-boxes.test.ts 檢查
    const chartBox = (await chart.boundingBox())!;
    for (const link of await links.all()) {
      const name = (await link.textContent())!;
      await expect(link, name).toHaveAttribute("href", /^\/constellations\/[a-z]{3}\?city=tokyo$/);
      await link.scrollIntoViewIfNeeded();
      const box = (await link.boundingBox())!;
      expect(box.x, name).toBeGreaterThanOrEqual(chartBox.x);
      expect(box.x + box.width, name).toBeLessThanOrEqual(chartBox.x + chartBox.width);
      const isOnTop = await link.evaluate((element) => {
        const { left, top, width: w, height: h } = element.getBoundingClientRect();
        return document.elementFromPoint(left + w / 2, top + h / 2)?.closest("a") === element;
      });
      expect(isOnTop, name).toBe(true);
    }
  }

  // 鍵盤使用者可以一次略過整組連結
  await region.getByRole("link", { name: "跳過星圖上的星座" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  expect(await region.evaluate((element) => element.contains(document.activeElement))).toBe(false);

  const name = (await links.first().textContent())!;
  await links.first().click();
  await expect(page).toHaveURL(/\/constellations\/[a-z]{3}\?city=tokyo$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

  // 沒有 JavaScript 也有通往全部星座的入口
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "今晚看得到哪些星座" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("哪些星座");
});

test("home_shows_history_event", async ({ page }) => {
  const { events, next } = getTodaysHistory(new Date(), resolveCity("tokyo"));
  const [event] = events.length > 0 ? events : next.events;
  await page.goto("/?city=tokyo");

  const line = page.getByTestId("history-line");
  await expect(line).toContainText(events.length > 0 ? "太空史上的今天" : "太空史上的下一則");
  await expect(line.getByRole("link", { name: "看整年的太空史" })).toHaveAttribute(
    "href",
    "/history?city=tokyo",
  );
  await line.getByRole("link", { name: event.text["zh-TW"].title }).click();
  await expect(page).toHaveURL(`/history?city=tokyo#${event.id}`);
  await expect(page.locator(`[id="${event.id}"]`)).toBeInViewport();
});
