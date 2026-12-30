import { expect, test } from "@playwright/test";

test("planet_page_works_without_javascript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto("/planets/jupiter?date=2027-02-11&city=tokyo");
  expect(response?.status()).toBe(200);
  // 網址的查詢參數不影響收錄的網址
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${baseURL}/planets/jupiter`,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^(2027年)?2月11日在東京\s*看得到木星嗎？$/,
  );
  await expect(page.getByRole("main")).toContainText(/看得到。\d{2}:\d{2} 到隔天 \d{2}:\d{2}/);
  await expect(page.getByRole("img", { name: /^木星和四顆大衛星的示意圖/ })).toBeVisible();
  await expect(page.getByRole("figure")).toContainText(/由(左到右|上到下)是.*木星/);
  await context.close();
});

test("planet_page_changes_date_and_city", async ({ page }) => {
  await page.goto("/planets/saturn?date=2027-10-18", { waitUntil: "networkidle" });
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText(/^(2027年)?10月18日在台北/);
  await expect(async () => {
    await page.getByRole("button", { name: "後一天" }).click();
    await expect(page).toHaveURL(/date=2027-10-19/, { timeout: 2_000 });
  }).toPass();
  await expect(title).toHaveText(/^(2027年)?10月19日在台北/);

  // 換城市時留在同一晚
  await page.getByLabel("觀測城市").selectOption("london");
  await expect(title).toHaveText(/在倫敦/);
  await expect(page).toHaveURL(/date=2027-10-19/);

  // 表格的日期連到那一晚
  const link = page.getByRole("table").getByRole("link").first();
  const name = (await link.textContent())!;
  await link.click();
  // 表格寫出年份，標題在同一年省略
  await expect(title).toContainText(name.replace(/^\d{4}年/, ""));
  await expect(page).toHaveURL(/city=london/);
});

test("planets_link_to_each_other", async ({ page }) => {
  await page.goto("/planets?city=tokyo", { waitUntil: "networkidle" });
  const list = page.getByRole("region", { name: "七顆行星怎麼找" });
  await expect(list.getByRole("link", { name: "火星", exact: true })).toHaveAttribute(
    "href",
    "/mars?city=tokyo",
  );
  await list.getByRole("link", { name: "水星", exact: true }).click();
  await expect(page).toHaveURL("/planets/mercury?city=tokyo");

  // 由內到外走一遍，火星在中間
  const neighbors = page.getByRole("navigation", { name: "其他行星" });
  for (const [name, path] of [
    ["金星", "/planets/venus"],
    ["火星", "/mars"],
    ["木星", "/planets/jupiter"],
    ["土星", "/planets/saturn"],
    ["天王星", "/planets/uranus"],
    ["海王星", "/planets/neptune"],
  ]) {
    await neighbors.getByRole("link", { name: `外側一顆 ${name}` }).click();
    await expect(page).toHaveURL(`${path}?city=tokyo`);
  }
  await expect(neighbors.getByRole("link")).toHaveCount(1);
});

test("mars_and_unknown_planets", async ({ page, request }) => {
  await page.goto("/en/planets/mars?city=tokyo");
  await expect(page).toHaveURL("/en/mars?city=tokyo");
  expect((await request.get("/planets/pluto")).status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/en/planets/neptune</loc>");
});
