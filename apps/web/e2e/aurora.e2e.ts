import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { NO_SOURCES_WEB_URL } from "./fixtures/servers";

// 極光資料來自 fixtures/aurora-sources.ts：隔天 12 時（UTC）起是輕微磁暴，15 時起是強烈磁暴，其餘平靜

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

/** 去除標籤與 React 的註解節點，方便比對含有標記的完整句子 */
function getText(html: string) {
  return html.replace(/<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs, "");
}

/** 收集主控台的錯誤，包含 hydration 不一致；登入狀態的請求以未登入回應，不需要啟動後端 */
async function collectErrors(page: Page) {
  await page.route("**/api/auth/get-session", (route) => route.fulfill({ json: null }));
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function expectNoOverflow(page: Page, message: string) {
  const [scrollWidth, innerWidth] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(scrollWidth, message).toBeLessThanOrEqual(innerWidth);
}

interface Night {
  darkness: "night" | "allDay" | "none";
  darkStart: string | null;
  darkEnd: string | null;
}

test("kp_chart_separates_observed_and_forecast", async ({ page, request, baseURL }) => {
  const html = await getHtml(request, "/aurora");
  expect(getText(html)).toMatch(
    /目前地磁活動平靜，Kp [12]。接下來三天最高是 Kp 7，達到強烈磁暴（G3），在 \d{1,2}月\d{1,2}日 23:00 到隔天 02:00（台灣時間）。/,
  );
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/aurora"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');
  // 沒有 JavaScript 也有圖與文字替代
  expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-label="Kp 長條圖[^"]*已觀測[^"]*預報/);
  expect(html).toContain('data-status="observed"');

  expect(getText(await getHtml(request, "/en/aurora"))).toMatch(
    /Geomagnetic activity is quiet right now, at Kp [12]\. The forecast for the next three days peaks at Kp 7, rated G3 \(strong geomagnetic storm\), on [A-Z][a-z]+ \d{1,2} from 15:00 to 18:00 UTC\./,
  );

  await page.goto("/aurora");
  const section = page.getByRole("region", { name: "每 3 小時的 Kp 指數" });
  await expect(section).toContainText("台灣時間");
  const [observed, forecast, now] = await Promise.all(
    ["[data-status=observed]", "[data-status=forecast]", "[data-testid=kp-now]"].map((selector) =>
      section
        .locator(selector)
        .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().x)),
    ),
  );
  // 前一天已觀測，之後兩天多為預報；條數隨現在時刻改變
  expect(observed.length).toBeGreaterThanOrEqual(6);
  expect(forecast.length).toBeGreaterThanOrEqual(17);
  expect(now).toHaveLength(1);
  expect(Math.max(...observed)).toBeLessThan(now[0]);
  expect(Math.max(...observed)).toBeLessThan(Math.min(...forecast));
  await expect(section.getByTestId("kp-storm-label")).toHaveText(["G3"]);
});

test("aurora_map_switches_hemisphere", async ({ page, request }) => {
  const html = await getHtml(request, "/aurora");
  expect(html).toMatch(/<svg[^>]*role="img"[^>]*aria-label="以北極為中心的地圖/);
  expect(html).toContain('data-probability="5"');

  await page.goto("/aurora?city=tokyo");
  const north = page.getByRole("img", { name: /以北極為中心的地圖/ });
  const south = page.getByRole("img", { name: /以南極為中心的地圖/ });
  const links = page.getByRole("navigation", { name: "地圖的半球" }).getByRole("link");
  await expect(north).toContainText("特羅姆瑟");
  await expect(north).not.toContainText("荷巴特");
  await expect(links.filter({ hasText: "北半球" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByText(/\d{2}:\d{2}（台灣時間）的極光機率/)).toBeVisible();

  await links.filter({ hasText: "南半球" }).click();
  await expect(south).toContainText("荷巴特");
  await expect(north).toHaveCount(0);
  await expect(page).toHaveURL("/aurora?city=tokyo&hemisphere=south");
  await expect(links.filter({ hasText: "南半球" })).toHaveAttribute("aria-current", "true");

  await page.goBack();
  await expect(north).toBeVisible();
  await page.goForward();
  await expect(south).toBeVisible();
  await page.reload();
  await expect(south).toBeVisible();

  // 地點在南半球時預設顯示南半球，網址有指定時以網址為準
  await page.goto("/aurora?place=hobart");
  await expect(south).toBeVisible();
  await page.goto("/aurora?place=hobart&hemisphere=north");
  await expect(north).toBeVisible();
});

test("place_shows_next_nights_in_local_time", async ({ page, request }) => {
  await page.goto("/aurora?city=tokyo&hemisphere=south");
  await expect(page.getByRole("region", { name: "黃刀鎮接下來三晚" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "極光地點" })
    .getByRole("link", { name: "特羅姆瑟" })
    .click();
  const section = page.getByRole("region", { name: "特羅姆瑟接下來三晚" });
  await expect(section).toBeVisible();
  // 換地點後，地圖改為該地點所在的半球；其他參數保留
  await expect(page).toHaveURL("/aurora?city=tokyo&place=tromso");
  await expect(page.getByRole("img", { name: /以北極為中心的地圖/ })).toBeVisible();
  await expect(section).toContainText(/時刻是特羅姆瑟當地時間，比台灣慢 [67] 小時/);
  await expect(section).toContainText(/模型算出特羅姆瑟上空 \d{2}:\d{2} 的極光機率是 \d+%/);

  const now = Date.now();
  const response = await request.get("/api/v1/aurora?place=tromso");
  const { nights } = ((await response.json()) as { data: { nights: Night[] } }).data;
  // 永晝期間三晚都沒有時段
  if (nights.every(({ darkness }) => darkness === "none")) {
    await expect(section).toContainText("看不到極光");
    await expect(section.getByRole("listitem").getByRole("time")).toHaveCount(0);
  } else {
    const rows = section.getByTestId("aurora-night");
    await expect(rows).toHaveCount(3);
    for (const [index, { darkStart, darkEnd }] of nights.entries()) {
      if (!darkStart || !darkEnd) continue;
      await expect(rows.nth(index)).toContainText(darkEnd.slice(11, 16));
      if (Date.parse(darkStart) > now) {
        await expect(rows.nth(index)).toContainText(darkStart.slice(11, 16));
      }
    }
  }

  await page.goto("/aurora?place=nowhere");
  await expect(page.getByRole("region", { name: "黃刀鎮接下來三晚" })).toBeVisible();
});

test("aurora_page_works_without_sources", async ({ page }) => {
  const errors = await collectErrors(page);
  await page.goto(`${NO_SOURCES_WEB_URL}/aurora`);

  await expect(page.getByText("現在暫時取不到極光資料")).toBeVisible();
  await expect(page.getByRole("link", { name: "機率地圖" })).toHaveAttribute(
    "href",
    "https://www.spaceweather.gov/products/aurora-30-minute-forecast",
  );
  // 天黑時段由本站計算，不受影響
  await expect(page.getByRole("region", { name: "黃刀鎮接下來三晚" })).toBeVisible();
  await expect(page.getByRole("region", { name: "常見問題" })).toContainText("台灣看不到極光");
  await expect(page.getByRole("img", { name: /長條圖|為中心的地圖/ })).toHaveCount(0);
  await expect(page.getByRole("table")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("aurora_faq_answers_first", async ({ request }) => {
  const html = await getHtml(request, "/aurora");

  for (const [question, answer] of [
    ["台灣看得到極光嗎？", /^台灣看不到極光。/],
    ["Kp 指數是什麼？", /^Kp 是全球地磁活動的指標，從 0 到 9。/],
    ["幾月、幾點看極光最好？", /^9 月和 3 月前後、當地晚上 10 點到凌晨 2 點最好。/],
    ["肉眼看得到照片裡的顏色嗎？", /^極光夠亮時看得到[^。]*。/],
  ] as const) {
    // 答案是緊接在問題後的段落
    const paragraph = html.match(
      new RegExp(`<h3[^>]*>${question}</h3><p[^>]*>(.*?)</p>`, "s"),
    )?.[1];
    expect(paragraph, question).toBeDefined();
    expect(getText(paragraph!), question).toMatch(answer);
    expect(paragraph, question).toMatch(/<a href="https:\/\//);
  }
  expect(getText(html)).toContain("本站整理自 NOAA 太空天氣預報中心的公開資料，不是官方預報。");
});

test("aurora_is_in_navigation_and_index", async ({ page, request, baseURL }) => {
  const errors = await collectErrors(page);
  for (const [path, label, name, previous] of [
    ["/aurora", "主要導覽", "極光", "流星雨"],
    ["/en/aurora", "Main", "Aurora", "Meteors"],
  ] as const) {
    await page.goto(path);
    const nav = page.getByRole("navigation", { name: label });
    const link = nav.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("aria-current", "page");
    const names = await nav.getByRole("link").allTextContents();
    expect(names.indexOf(name), path).toBe(names.indexOf(previous) + 1);

    for (const width of [320, 390, 768, 1024, 1280, 1536]) {
      await page.setViewportSize({ width, height: 800 });
      await expectNoOverflow(page, `${path} ${width}`);
      // 導覽維持一列，目前的單元看得到
      const tops = await nav
        .getByRole("link")
        .evaluateAll((links) => links.map((item) => item.getBoundingClientRect().top));
      expect(new Set(tops).size, `${path} ${width}`).toBe(1);
    }
    await page.setViewportSize({ width: 320, height: 800 });
    await page.reload();
    await expect(link, path).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const path of ["/aurora", "/en/aurora"]) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms).toContain(`](${baseURL}${path}): `);
  }
  // 極光只接受 place
  expect(llms).toContain("aurora takes ?place= (default yellowknife) instead of ?city=");

  const html = await getHtml(request, "/aurora");
  expect(html).toContain("<title>極光預報：");
  expect(html).toMatch(/<meta name="description" content="[^"]*Kp 指數/);
  expect(html).toContain(`<meta property="og:image" content="${baseURL}/og/aurora.zh-TW.jpg"/>`);
  expect((await request.get("/og/aurora.zh-TW.jpg")).headers()["content-type"]).toBe("image/jpeg");
});
