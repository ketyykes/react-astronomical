import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { expect, test, type Page } from "@playwright/test";

import { getLayoutShift, TRACK_LAYOUT_SHIFT } from "./fixtures/layout-shift";
import { NO_SOURCES_WEB_URL, WEB_URL } from "./fixtures/servers";

// 名單來自 fixtures/asteroid-source.ts：共 11 顆，第一顆在隔天 12:23（UTC）掠過
const DAY = 86_400_000;
const PATHS = ["/asteroids", "/en/asteroids"];
const APOPHIS_PASS_NASA =
  "https://www.nasa.gov/solar-system/nasa-analysis-earth-is-safe-from-asteroid-apophis-for-100-plus-years/";

/** 收集主控台的錯誤，包含 hydration 不一致；登入狀態以未登入回應，不需要啟動後端 */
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
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, message).toBe(0);
}

/** 幾天後的日期，寫法與頁面相同 */
function formatDate(locale: string, timeZone: string, days: number) {
  const noon = Math.floor(Date.now() / DAY) * DAY + (days + 0.5) * DAY;
  return new Intl.DateTimeFormat(locale, { timeZone, month: "long", day: "numeric" }).format(noon);
}

const getChart = (page: Page) => page.getByRole("figure", { name: /^與地球的距離/ });
const getList = (page: Page) => page.getByRole("region", { name: "接下來會接近地球的小行星" });

test("asteroid_page_answers_directly", async ({ browser, page, request, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/asteroids");

  // 開頭的第一段就有日期、距離、大小，以及不會撞上
  await expect(plain.locator("main p").first()).toHaveText(
    `這份名單上的小行星都不會撞上地球。下一顆是 2026 YP2，${formatDate("zh-TW", "Asia/Taipei", 1)} 20:23（台灣時間）最接近，距離約 41.5 萬公里，是月球距離的 1.1 倍。估計寬 10 到 22 公尺，大約是一輛公車的大小。`,
  );
  await plain.goto("/en/asteroids");
  await expect(plain.locator("main p").first()).toHaveText(
    `None of the asteroids on this list will hit Earth. The next one, 2026 YP2, comes closest on ${formatDate("en", "UTC", 1)} at 12:23 UTC, about 415,000 km away. That is 1.1 times the distance to the Moon. It is an estimated 10 to 22 meters across, about the size of a bus.`,
  );

  // 沒有 JavaScript 也有圖：依距離由近到遠，位置隨距離增加，每一顆都對應到清單
  await plain.goto("/asteroids");
  const chart = getChart(plain);
  const marks = chart.getByRole("link");
  await expect(marks).toHaveCount(11);
  await expect(marks.first()).toHaveAccessibleName(/2026 YP2.*1\.1 倍 ?月球距離/);
  // 點有大有小，比較中心的位置
  const xs = await chart.locator("[data-mark]").evaluateAll((items) =>
    items.map((item) => {
      const { x, width } = item.getBoundingClientRect();
      return x + width / 2;
    }),
  );
  expect(xs).toEqual([...xs].sort((a, b) => a - b));
  const moon = (await chart.locator("[data-moon]").boundingBox())!;
  expect(xs[0]).toBeGreaterThan(moon.x);

  // 橫軸是平方根刻度，10 倍月球距離在最右邊；範圍線從最近的可能距離開始
  const getPlotX = async (name: string, selector: string, lunarDistance: number) => {
    const row = chart.getByRole("link", { name });
    const plot = (await row.locator("svg").first().boundingBox())!;
    const box = (await row.locator(selector).first().boundingBox())!;
    return { box, expected: plot.x + plot.width * Math.sqrt(lunarDistance / 10) };
  };
  const vo1 = await getPlotX("2016 VO1", "[data-mark]", 3.687);
  expect(Math.abs(vo1.box.x + vo1.box.width / 2 - vo1.expected)).toBeLessThan(1);
  const range = await getPlotX("2020 BY", "line", 2.668);
  expect(Math.abs(range.box.x - range.expected)).toBeLessThan(1.5);

  const rows = getList(plain).getByRole("listitem");
  await expect(rows).toHaveCount(11);
  for (const link of await marks.all()) {
    const target = plain.locator((await link.getAttribute("href"))!);
    const name = (await link.textContent())!.split("，")[0];
    await expect(target).toContainText(name);
  }
  // 誤差大的只寫日期與範圍
  const uncertain = rows.filter({ hasText: "2014 BP" });
  await expect(uncertain).toContainText("約 ");
  await expect(uncertain).toContainText("前後 8 天");
  await expect(uncertain).toContainText("8.6 到 97 倍");
  await expect(uncertain).not.toContainText(/\d\d:\d\d/);
  await expect(uncertain.getByRole("link", { name: /^2014 BP/ })).toHaveAttribute(
    "href",
    "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2014%20BP",
  );
  const faq = plain.getByRole("region", { name: "常見問題" });
  await expect(faq.getByRole("heading", { level: 3 })).toHaveCount(4);
  for (const answer of await faq.locator("h3 + p").all()) {
    await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
  }
  await context.close();

  // 圖與清單互相對應：指到或聚焦其中一邊，另一邊同時標示；點選後跳到清單
  const errors = await collectErrors(page);
  await page.addInitScript(TRACK_LAYOUT_SHIFT);
  await page.goto("/asteroids");
  const mark = getChart(page).getByRole("link", { name: /2020 OP3/ });
  const row = getList(page).getByRole("listitem").filter({ hasText: "2020 OP3" });
  await expect(async () => {
    await page.mouse.move(0, 0);
    await mark.hover();
    await expect(row).toHaveAttribute("data-active", "true", { timeout: 500 });
  }).toPass();
  await mark.click();
  await expect(page).toHaveURL(/\/asteroids#asteroid-2020-OP3$/);
  await expect(row).toBeInViewport();
  await row.getByRole("link", { name: "在圖上看 2020 OP3" }).focus();
  await expect(mark).toHaveAttribute("data-active", "true");
  await page.keyboard.press("Enter");
  await expect(mark).toBeInViewport();

  for (const path of PATHS) {
    for (const width of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expectNoOverflow(page, `${path} ${width}`);
      expect(await getLayoutShift(page), `${path} ${width}`).toBeLessThan(0.01);
    }
  }
  expect(errors).toEqual([]);

  const markdown = await (await request.get("/asteroids?format=md")).text();
  expect(markdown).toContain("這份名單上的小行星都不會撞上地球。");
  expect(markdown).toContain("2014 BP");
});

test("apophis_section_cites_sources", async ({ page }) => {
  await page.goto("/asteroids");
  const section = page.getByRole("region", { name: "阿波菲斯 2029 年會撞上地球嗎？" });
  await expect(section).toContainText("不會");
  await expect(section).toContainText("毀神星");
  // 時刻、距離、能不能看到
  await expect(section).toContainText("2029 年 4 月 14 日早上 5:45");
  await expect(section).toContainText("台灣時間 2029 年 4 月 14 日清晨（世界時 4 月 13 日）");
  await expect(section).toContainText("3.2 萬公里");
  await expect(section).toContainText("至少 100 年");
  await expect(section).toContainText(/台灣.*看得到/);
  await expect(section.locator(`a[href="${APOPHIS_PASS_NASA}"]`).first()).toBeVisible();

  // 時刻的來源看得到同一個數字，不是 API 說明
  await expect(section.getByRole("link", { name: "JPL 的掠過資料表" })).toHaveAttribute(
    "href",
    "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=99942&view=OPC",
  );

  // 比例圖：阿波菲斯在同步衛星軌道之內，離月球很遠
  const figure = section.getByRole("img", { name: /比例圖/ });
  const [earth, apophis, orbit, moon] = await Promise.all(
    ["earth", "apophis", "orbit", "moon"].map(
      async (id) => (await figure.locator(`[data-body=${id}]`).boundingBox())!,
    ),
  );
  const getCenter = (box: typeof earth) => ({
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  });
  const center = getCenter(earth);
  const getDistance = (box: typeof earth) => {
    const { x, y } = getCenter(box);
    return Math.hypot(x - center.x, y - center.y);
  };
  expect(getDistance(apophis) / getDistance(moon)).toBeCloseTo(38_011 / 384_400, 2);
  expect(orbit.width / 2).toBeGreaterThan(getDistance(apophis));

  // 每一項說明都附來源
  for (const item of await section.locator("dd").all()) {
    await expect(item.locator('a[href^="https://"]').first()).toBeVisible();
  }
  await page.goto("/en/asteroids");
  const english = page.getByRole("region", { name: "Will Apophis hit Earth in 2029?" });
  await expect(english).toContainText("April 13, 2029");
  await expect(english).toContainText("at least 100 years");
});

test("asteroid_page_survives_source_failure", async ({ page, request }) => {
  const errors = await collectErrors(page);
  const response = await page.goto(`${NO_SOURCES_WEB_URL}/asteroids`);
  expect(response!.status()).toBe(200);
  await expect(page.getByText(/現在暫時拿不到 JPL 的小行星名單/)).toBeVisible();
  await expect(page.getByText(/這份名單上的小行星都不會撞上地球/)).toHaveCount(0);
  await expect(getChart(page)).toHaveCount(0);
  await expect(getList(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: /阿波菲斯/ })).toContainText("至少 100 年");
  await expect(page.getByRole("region", { name: "常見問題" })).toBeVisible();
  await page.goto(`${NO_SOURCES_WEB_URL}/en/asteroids`);
  await expect(page.getByText(/list from JPL is not available right now/)).toBeVisible();
  expect(errors).toEqual([]);

  const api = await request.get(`${NO_SOURCES_WEB_URL}/api/v1/asteroids`);
  expect(api.status()).toBe(503);
  expect(Number(api.headers()["retry-after"])).toBeGreaterThan(0);
});

test("asteroid_resource_matches_page", async ({ page, request, baseURL }) => {
  const response = await request.get("/api/v1/asteroids?lang=en");
  expect(response.status()).toBe(200);
  const { data, meta } = await response.json();
  expect(meta.url).toBe(`${baseURL}/en/asteroids`);
  expect(meta.sources[0].url).toMatch(/^https:\/\/ssd-api\.jpl\.nasa\.gov\//);
  expect(data.noneCanHitEarth).toBe(true);
  expect(data.approaches).toHaveLength(11);

  await page.goto("/asteroids");
  const rows = getList(page).getByRole("listitem");
  await expect(rows).toHaveCount(data.approaches.length);
  for (const [index, approach] of data.approaches.entries()) {
    const text = (await rows.nth(index).textContent())!;
    expect(text).toContain(approach.name);
    // API 的時刻是台北時間，和中文頁相同；誤差大的在頁面上不寫時刻
    const time = approach.closestApproach.slice(11, 16);
    expect(text.includes(time), approach.name).toBe(approach.timeUncertaintyMinutes <= 180);
  }
  expect(data.approaches[0]).toMatchObject({
    designation: "2026 YP2",
    distance: { lunarDistances: { nominal: 1.079 }, km: { nominal: 414_815 } },
    estimatedDiameterMeters: { min: 9.8, max: 22 },
  });

  const client = new Client({ name: "e2e", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", WEB_URL)));
  const result = await client.callTool({ name: "get_asteroid_approaches", arguments: {} });
  await client.close();
  expect((result.structuredContent as { data: unknown }).data).toEqual(data);

  // 網站地圖、llms.txt、標題、分享圖與入口
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const [path, title, keyword, image] of [
    ["/asteroids", "小行星會撞地球嗎", "阿波菲斯", "asteroids.zh-TW"],
    ["/en/asteroids", "Asteroids passing Earth", "Apophis", "asteroids.en"],
  ]) {
    expect(sitemap, path).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms, path).toContain(`](${baseURL}${path}): `);
    const html = await (await request.get(path)).text();
    expect(html, path).toMatch(new RegExp(`<title>${title}[^<]*${keyword}`));
    expect(html, path).toMatch(new RegExp(`<meta name="description" content="[^"]*${keyword}`));
    expect(html, path).toContain(`${baseURL}/og/${image}.jpg`);
    expect((await request.get(`/og/${image}.jpg`)).headers()["content-type"]).toBe("image/jpeg");
  }
  await page.goto("/solar-system");
  await page.getByRole("link", { name: "看接下來會接近地球的小行星" }).click();
  await expect(page).toHaveURL("/asteroids");
  await expect(
    page.getByRole("navigation", { name: "主要導覽" }).getByRole("link", { name: "行星" }),
  ).toHaveAttribute("aria-current", "page");
});
