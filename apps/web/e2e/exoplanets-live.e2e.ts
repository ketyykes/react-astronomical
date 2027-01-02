import { expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-surface|surface-renderer/;
const LIVE_TIMEOUT = 30_000;

const getStanding = (page: Page) => page.getByRole("region", { name: "如果站在那裡" });
const getSun = (page: Page) =>
  getStanding(page).locator("span").getByText("從地球看太陽", { exact: true });
const getView = (page: Page) => page.getByRole("application", { name: /^站在行星上看到的景色/ });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path = "/exoplanets") {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  await getStanding(page).scrollIntoViewIfNeeded();
  await expect(getStanding(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("planet_view_follows_the_selected_planet", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  await expect(getSun(page)).toBeVisible();
  const picks = getStanding(page).getByRole("navigation", { name: "換一顆行星" });
  await expect(picks.getByRole("link", { name: "比鄰星 b" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  const before = await page.evaluate(() => scrollY);
  await picks.getByRole("link", { name: "巨蟹座 55 e" }).click();
  await expect(page).toHaveURL("/exoplanets?planet=55-cnc-e");
  await expect(getStanding(page).getByText("巨蟹座 55 e", { exact: true }).first()).toBeVisible();
  await expect(getStanding(page).getByText("寬度約是太陽的 62 倍", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await expect(getStanding(page).locator("canvas")).toBeVisible();
  expect(errors).toEqual([]);
});

test("planet_view_can_be_turned", async ({ page }) => {
  await openLive(page);
  const before = (await getSun(page).boundingBox())!;
  await getView(page).press("ArrowRight");
  await expect.poll(async () => (await getSun(page).boundingBox())!.x).toBeLessThan(before.x - 20);
});

test("planet_view_has_no_star_without_data", async ({ page }) => {
  await openLive(page, "/exoplanets?planet=psr-b1257-12-c");
  await expect(getView(page)).toBeVisible();
  await expect(getSun(page)).toHaveCount(0);
  await expect(getStanding(page).getByText(/^還沒有恆星大小的資料/)).toBeVisible();
});

test("planet_view_shows_only_the_sky_when_the_size_is_unknown", async ({ page }) => {
  await openLive(page, "/exoplanets?planet=hd-160691-b");
  await expect(getStanding(page).getByText(/^還不知道這顆行星多大，所以只畫天空/)).toBeVisible();
});

test("planet_view_is_replaced_by_the_size_comparison_in_print", async ({ page }) => {
  await openLive(page);
  await expect(getSun(page)).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(getStanding(page).getByText("從這顆行星看它的恆星")).toBeVisible();
  await expect(getStanding(page).locator("canvas")).toBeHidden();
  await expect(getView(page)).toBeHidden();
});

test("planet_view_recovers_on_another_planet_after_losing_the_context", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openLive(page);
  const canvas = (await getStanding(page).locator("canvas").elementHandle())!;
  const extension = await canvas.evaluateHandle((node) =>
    (node as HTMLCanvasElement).getContext("webgl2")!.getExtension("WEBGL_lose_context"),
  );
  await extension.evaluate((value) => value!.loseContext());
  await expect(getStanding(page).locator("canvas")).toHaveCount(0);
  await getStanding(page).getByRole("link", { name: "飛馬座 51 b" }).click();
  await expect(page).toHaveURL("/exoplanets?planet=51-peg-b");
  await extension.evaluate((value) => value!.restoreContext());
  await expect(getStanding(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(getSun(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  expect(errors).toEqual([]);
});

test("planet_view_waits_until_the_page_has_loaded_and_keeps_the_layout", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/exoplanets");
  const facts = getStanding(page).locator("dl").first();
  const getTop = () => facts.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  const before = await getTop();
  await getStanding(page).scrollIntoViewIfNeeded();
  await expect(getStanding(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
  expect(await getTop()).toBe(before);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-surface\.tsx|use-live-surface|surface-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("planet_view_falls_back_to_the_size_comparison", async ({ page, browser, baseURL }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/exoplanets", { waitUntil: "networkidle" });
  await getStanding(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const caption = (target: Page) => getStanding(target).getByText("從這顆行星看它的恆星");
  await expect(caption(page)).toBeVisible();
  await expect(getView(page)).toHaveCount(0);
  expect(files).toEqual([]);

  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/exoplanets?planet=55-cnc-e");
  await expect(caption(plain)).toBeVisible();
  await expect(getStanding(plain).getByText("寬度約是太陽的 62 倍", { exact: true })).toBeVisible();
  await context.close();
});
