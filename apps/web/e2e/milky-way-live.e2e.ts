import { expect, test, type Page } from "@playwright/test";

const LIVE_FILES =
  /live-sky\.tsx|use-turn-drag|milky-way-renderer|stars[\w-]*\.bin|milky-way-large[\w-]*\.webp/;
const LIVE_TIMEOUT = 30_000;

const getSky = (page: Page) => page.getByRole("figure", { name: "抬頭看，銀河在哪裡" });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path: string) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  await getSky(page).scrollIntoViewIfNeeded();
  await expect(getSky(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("milky_way_sky_turns_and_follows_the_night", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page, "/milky-way");
  // 靜態圖的說明開頭沒有日期
  const caption = getSky(page).getByText(/\d，從台北往.*看/);
  await expect(caption).toContainText("拖曳可以轉頭");
  const core = getSky(page).getByText("銀河中心", { exact: true });
  await expect(core).toBeVisible();

  const before = await core.boundingBox();
  const sky = page.getByRole("application", { name: /^從所選城市看到的銀河/ });
  for (let count = 0; count < 3; count++) await sky.press("ArrowRight");
  await expect.poll(async () => (await core.boundingBox())!.x).toBeLessThan(before!.x - 20);

  // 換一晚後，說明改成那一晚的時刻
  const text = await caption.textContent();
  await page.getByRole("slider", { name: "選擇日期" }).press("End");
  await expect(caption).not.toHaveText(text!);
  expect(errors).toEqual([]);
});

test("milky_way_sky_says_the_core_stays_low_at_high_latitudes", async ({ page }) => {
  await openLive(page, "/milky-way?city=london");
  await expect(
    getSky(page).getByText(/\d，從倫敦往南方看。銀河中心在這裡整年都很低/),
  ).toBeVisible();
  await expect(getSky(page).getByText("銀河中心", { exact: true })).toHaveCount(0);
});

test("milky_way_sky_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page, "/milky-way");
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-sky\.tsx|use-turn-drag|milky-way-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("milky_way_sky_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/milky-way", { waitUntil: "networkidle" });
  await getSky(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(getSky(page).getByText(/^從台北往南方看/)).toBeVisible();
  expect(files).toEqual([]);
});

test("milky_way_sky_leaves_no_gap_on_slow_devices", async ({ page }) => {
  // 先前的頁面已經判定這台裝置跑不動
  await page.addInitScript(() => sessionStorage.setItem("effects-slow", "1"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/milky-way", { waitUntil: "networkidle" });
  const still = (await getSky(page)
    .getByText(/^從台北往南方看/)
    .boundingBox())!;
  const note = (await getSky(page)
    .getByText(/^星星、銀河與地平線的位置/)
    .boundingBox())!;
  expect(note.y - still.y - still.height).toBeLessThan(12);
});

test("milky_way_sky_without_script_has_picture_and_text", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/milky-way");
  await expect(getSky(page).getByText(/^從台北往南方看/)).toBeVisible();
  await expect(page.getByText(/拖曳可以轉頭/)).toBeHidden();
  const source = await getSky(page).locator("img").getAttribute("src");
  expect((await context.request.get(source!)).ok()).toBe(true);
  await context.close();
});
