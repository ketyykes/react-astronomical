import { expect, test, type APIRequestContext } from "@playwright/test";

import { getLayoutShift, TRACK_LAYOUT_SHIFT } from "./fixtures/layout-shift";
import { LAUNCH_SOURCE_URL, NO_SOURCES_WEB_URL } from "./fixtures/servers";

// 發射資料來自 fixtures/source-server.ts：日期相對於今天，時刻固定

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

// 伺服器沒有資料時，瀏覽器直接請求的正式來源
const SOURCE_PATTERN = "https://ll.thespacedevs.com/**";

/** 去除標籤與 React 的註解節點，方便比對含有標記的完整句子 */
function getText(html: string) {
  return html.replace(/<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs, "");
}

test("launch_page_answers_next_launch", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/launches");
  // 剛發射完的項目不算下一次，只列在最近的結果
  expect(getText(html)).toMatch(
    /下一次發射是 \d{1,2}月\d{1,2}日 17:44（台北時間），Vega-C 火箭從法屬圭亞那太空中心發射，執行 IRIDE 1 任務。/,
  );
  expect(html).toContain('<span lang="en">IRIDE 1</span>');
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/launches"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');

  const newYork = getText(await getHtml(request, "/en/launches?city=new-york"));
  expect(newYork).toMatch(
    /The next launch is Vega-C on [A-Z][a-z]+ \d{1,2} at 0[45]:44 \(New York time\), lifting off from Guiana Space Centre, French Guiana, with the IRIDE 1 mission\./,
  );
});

test("launch_list_items_are_complete", async ({ page }) => {
  await page.goto("/launches");
  const items = page.getByRole("region", { name: "後續發射" }).getByRole("listitem");

  // 時間、任務、火箭、營運單位、發射場、軌道、狀態
  const expected = [
    [
      /\d{1,2}月\d{1,2}日\s*01:38/,
      "Starlink Group 15-19",
      "Falcon 9",
      "SpaceX",
      "美國范登堡太空軍基地",
      "近地軌道",
      "確認發射",
    ],
    [
      /\d{1,2}月\d{1,2}日\s*約 22 時/,
      "SatNet LEO Group（編號尚未公布）",
      "Long March 12",
      "China Aerospace Science and Technology Corporation",
      "中國文昌發射場",
      "太陽同步軌道",
      "待確認",
    ],
    [
      /\d{1,2}月\d{1,2}日\s*時間未定/,
      "QZS-7 & others",
      "H3-22",
      "Mitsubishi Heavy Industries",
      "日本種子島太空中心",
      "地球同步轉移軌道",
      "未定",
    ],
    [
      /\d{4}年\d{1,2}月\s*時間未定/,
      "Metop-SG B1",
      "Ariane 62",
      "Arianespace",
      "法屬圭亞那太空中心",
      "太陽同步軌道",
      "未定",
    ],
    [
      /\d{4}年第\d季\s*時間未定/,
      "Aspera",
      "Electron",
      "Rocket Lab",
      "紐西蘭瑪希亞半島發射場",
      "近地軌道",
      "未定",
    ],
    // 清單以外的狀態與發射場顯示原文
    [
      /\d{4}年\s*時間未定/,
      "任務未公布",
      "Terran R",
      "Relativity Space",
      "Unlisted Launch Site, Somewhere",
      "Scrubbed",
    ],
  ];
  await expect(items).toHaveCount(expected.length);
  for (const [index, texts] of expected.entries()) {
    for (const text of texts) {
      await expect(items.nth(index)).toContainText(text);
    }
  }

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("countdown_follows_the_answer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/launches");
  await expect(page.getByRole("link", { name: /^這次發射的最新消息/ })).toHaveAttribute(
    "href",
    "https://spacelaunchnow.app/launch/next",
  );
  // 倒數在手機的第一個畫面，英文的任務說明收合在後面
  await expect(page.getByTestId("countdown-seconds")).toBeInViewport();
  expect((await page.getByRole("heading", { level: 2 }).allTextContents()).slice(0, 6)).toEqual([
    "發射倒數",
    "這次發射的細節",
    "最近 3 天的發射結果",
    "後續發射",
    "跟著福衛五號上太空",
    "常見問題",
  ]);
});

test("recent_results_are_listed", async ({ page }) => {
  await page.goto("/launches");
  const items = page.getByRole("region", { name: "最近 3 天的發射結果" }).getByRole("listitem");
  await expect(items).toHaveCount(1);
  for (const text of ["Already Launched", "Electron", "紐西蘭瑪希亞半島發射場", "成功"]) {
    await expect(items).toContainText(text);
  }
});

test("launch_facts_wrap_long_text", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/launches");
  await page.getByText("任務說明（英文原文）").click();

  // 來源的任務說明可能含有沒有斷點的長網址
  await expect(page.getByText(/https:\/\/example\.com\/a+/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("launch_page_credits_source", async ({ page }) => {
  await page.goto("/launches");
  const section = page.getByRole("region", { name: "資料來源" });

  await expect(section.getByRole("link", { name: /The Space Devs/ })).toHaveAttribute(
    "href",
    "https://thespacedevs.com/llapi",
  );
  await expect(section).toContainText(/更新於 \d{1,2}月\d{1,2}日 \d{2}:\d{2}（台北時間）/);
});

test("launch_page_explains_missing_data", async ({ request }) => {
  const html = await getHtml(request, `${NO_SOURCES_WEB_URL}/launches`);

  expect(getText(html)).toContain("現在暫時無法取得發射資料");
  expect(html).toContain('href="https://thespacedevs.com/"');
  expect(html).toContain('href="https://spacelaunchnow.app/"');
  expect(html).not.toContain("後續發射");
});

test("browser_loads_launches_when_server_cannot", async ({ page, request }) => {
  const body = await (await request.get(LAUNCH_SOURCE_URL)).text();
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(SOURCE_PATTERN, async (route) => {
    await released;
    await route.fulfill({
      body,
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  const sourceRequest = page.waitForRequest(SOURCE_PATTERN);

  await page.goto(`${NO_SOURCES_WEB_URL}/launches`);
  const status = page.getByRole("main").getByRole("status");
  await expect(status).toHaveText("正在從你的瀏覽器直接取得發射資料");
  // 只能有瀏覽器自己加的標頭；自訂標頭會觸發 CORS 預檢，來源不一定允許
  const customHeaders = Object.keys((await sourceRequest).headers()).filter(
    (name) => !/^(user-agent|referer|origin|accept.*|sec-.*)$/.test(name),
  );
  expect(customHeaders).toEqual([]);

  release();
  await expect(page.getByText(/^下一次發射是 .*Vega-C 火箭從法屬圭亞那太空中心發射/)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "後續發射" }).getByRole("listitem"),
  ).not.toHaveCount(0);
  await expect(page.getByRole("region", { name: "發射倒數" })).toBeVisible();
  await expect(page.getByRole("region", { name: "資料來源" })).toContainText("更新於");
  await expect(page.getByText("現在暫時無法取得發射資料")).toHaveCount(0);
  await expect(status).toBeEmpty();
});

test("browser_loaded_countdown_ignores_device_clock", async ({ page, request }) => {
  const body = await (await request.get(LAUNCH_SOURCE_URL)).text();
  await page.route(SOURCE_PATTERN, (route) =>
    route.fulfill({
      body,
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  const getSpoken = (html: string) =>
    getText(html).match(/距離發射還有 \d 天( \d{1,2} 小時)?/)?.[0];
  const expected = getSpoken(await getHtml(request, "/launches"));
  expect(expected).toBeDefined();

  // 裝置時鐘快 4 天，倒數與下一次發射仍和伺服器一致
  await page.clock.install({ time: Date.now() + 4 * 86_400_000 });
  await page.goto(`${NO_SOURCES_WEB_URL}/launches`);
  await expect(page.getByRole("region", { name: "發射倒數" })).toContainText(expected!);
  await expect(page.getByText(/^下一次發射是 .*Vega-C/)).toBeVisible();
});

test("browser_reuses_pending_launch_request", async ({ page, request }) => {
  const body = await (await request.get(LAUNCH_SOURCE_URL)).text();
  let requestCount = 0;
  await page.route(SOURCE_PATTERN, (route) => {
    requestCount += 1;
    return route.fulfill({
      body,
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.goto(`${NO_SOURCES_WEB_URL}/moon`);
  // 主題選單打得開代表已完成 hydration，之後的連結才是站內換頁
  await expect(async () => {
    await page.getByRole("button", { name: "切換主題" }).click();
    await expect(page.getByRole("menu")).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.keyboard.press("Escape");

  // 開發模式在站內換頁時會執行兩次 effect，仍只請求一次
  await page.getByRole("link", { name: "火箭發射", exact: true }).click();
  await expect(page.getByRole("region", { name: "發射倒數" })).toBeVisible();
  expect(requestCount).toBe(1);
});

test("browser_loaded_launches_do_not_shift_layout", async ({ page, request, browser }) => {
  const body = await (await request.get(LAUNCH_SOURCE_URL)).text();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(TRACK_LAYOUT_SHIFT);
  await page.route(SOURCE_PATTERN, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.fulfill({
      body,
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await page.goto(`${NO_SOURCES_WEB_URL}/launches`);
  await expect(page.getByRole("region", { name: "發射倒數" })).toBeVisible();
  expect(await getLayoutShift(page)).toBeLessThan(0.1);

  // 沒有 JavaScript 時不會補上資料，不可留下空白
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const staticPage = await context.newPage();
  await staticPage.goto(`${NO_SOURCES_WEB_URL}/launches`);
  await expect(staticPage.getByRole("heading", { name: "跟著福衛五號上太空" })).toBeInViewport();
  await context.close();
});

test("missing_launches_stay_explained_when_browser_fails", async ({ page }) => {
  await page.route(SOURCE_PATTERN, (route) => route.fulfill({ status: 429 }));
  const sourceResponse = page.waitForResponse(SOURCE_PATTERN);

  await page.goto(`${NO_SOURCES_WEB_URL}/launches`);
  await sourceResponse;
  await expect(page.getByRole("main").getByRole("status")).toBeEmpty();
  const explanation = page.getByText("現在暫時無法取得發射資料");
  await expect(explanation.getByRole("link", { name: "Space Launch Now" })).toBeVisible();
  // 確定拿不到後不再預留空間
  await expect(page.getByRole("heading", { name: "跟著福衛五號上太空" })).toBeInViewport();
});

test("browser_does_not_request_source_when_server_has_data", async ({ page }) => {
  const requests: string[] = [];
  await page.route(SOURCE_PATTERN, (route) => {
    requests.push(route.request().url());
    return route.abort();
  });

  await page.goto("/launches");
  const seconds = page.getByTestId("countdown-seconds");
  // 倒數開始跳動代表已完成 hydration，effect 都執行過了
  await expect(seconds).not.toHaveText((await seconds.textContent())!);
  expect(requests).toEqual([]);
});

test("countdown_updates_every_second", async ({ request, page }) => {
  const html = await getHtml(request, "/launches");
  expect(getText(html)).toMatch(/距離發射還有 \d 天( \d{1,2} 小時)?( \d{1,2} 分)?/);
  expect(html).toMatch(/data-testid="countdown-seconds"[^>]*>\d{2}</);

  await page.clock.install();
  await page.goto("/launches");
  const section = page.getByRole("region", { name: "發射倒數" });
  const seconds = section.getByTestId("countdown-seconds");
  // 變動的數字不給螢幕報讀器
  await expect(
    section.locator("[aria-hidden=true]").getByTestId("countdown-seconds"),
  ).toBeVisible();
  // 第一次跳動代表已完成 hydration，之後才計時
  await expect(seconds).not.toHaveText((await seconds.textContent())!);
  await expect(seconds).not.toHaveText((await seconds.textContent())!, { timeout: 2000 });

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  // 模擬分頁隱藏很久後恢復，時間超過預定時刻
  await page.clock.fastForward(3 * 86_400_000);
  await expect(section).toContainText("已到預定發射時間");
  await expect(section).toContainText("狀態可能稍後才更新");
  await expect(seconds).toHaveCount(0);
});

test("imprecise_launch_shows_no_countdown", async ({ page }) => {
  await page.goto("/launches");
  // 只有下一次發射有倒數
  await expect(page.getByRole("region", { name: "發射倒數" })).toHaveCount(1);
  await expect(page.getByTestId("countdown-seconds")).toHaveCount(1);

  const month = page
    .getByRole("region", { name: "後續發射" })
    .getByRole("listitem")
    .filter({ hasText: "Metop-SG B1" });
  await expect(month).toContainText(/\d{4}年\d{1,2}月\s*時間未定/);
  await expect(month).not.toContainText(/\d{1,2}日|\d{2}:\d{2}/);
  await expect(month.getByTestId("countdown-seconds")).toHaveCount(0);
});

test("launch_faq_has_answers_and_sources", async ({ request }) => {
  const html = await getHtml(request, "/launches");

  for (const [question, answer] of [
    ["發射時間為什麼一直改？", /^發射時間常改，是因為[^。]*。/],
    ["哪裡可以看火箭發射直播？", /^火箭發射直播通常由[^。]*播出。/],
    ["台灣看得到火箭發射嗎？", /^台灣有時看得到別國的火箭飛過夜空[^。]*。/],
  ] as const) {
    // 答案是緊接在問題後的段落
    const paragraph = html.match(
      new RegExp(`<h3[^>]*>${question}</h3><p[^>]*>(.*?)</p>`, "s"),
    )?.[1];
    expect(paragraph, question).toBeDefined();
    expect(getText(paragraph!), question).toMatch(answer);
    expect(paragraph, question).toMatch(/<a href="https:\/\//);
  }
});
