import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-lineup|lineup-renderer|planet-painter|assets\/planets/;
const LIVE_TIMEOUT = 30_000;
const PATH = "/planets?city=taipei&date=2027-01-10";

const getSection = (page: Page) => page.getByRole("region", { name: "用同一支望遠鏡看" });
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true });
const getSlider = (page: Page) =>
  getSection(page).getByRole("slider", { name: "接下來一年的日期" });
const getMars = (page: Page) =>
  getSection(page).getByRole("listitem").filter({ hasText: "火星" }).locator("p").last();

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(PATH);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("lineup_plays_through_the_year_and_jumps_to_the_largest_day", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getSlider(page);
  await expect(slider).toHaveValue("0");
  await expect(getMars(page)).toHaveText("11.1 角秒");

  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(5);
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();

  await getButton(page, "火星最大").click();
  await expect(getMars(page)).toHaveText("13.8 角秒", { timeout: LIVE_TIMEOUT });
  await expect(getButton(page, "火星最大")).toHaveAttribute("aria-pressed", "true", {
    timeout: LIVE_TIMEOUT,
  });
  await slider.fill("360");
  await expect(slider).toHaveAttribute("aria-valuetext", /2028年1月5日/);
  await expect(getMars(page)).toHaveText("4.1 角秒");
  await getButton(page, "回到那一天").click();
  await expect(slider).toHaveValue("0", { timeout: LIVE_TIMEOUT });
  expect(errors).toEqual([]);
});

test("numbers_match_the_still_picture_after_turning_effects_off", async ({ page }) => {
  await openLive(page);
  await getSlider(page).fill("300");
  await expect(getMars(page)).not.toHaveText("11.1 角秒");
  await page.getByRole("button", { name: "切換主題與特效" }).click();
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await expect(getSection(page).locator("canvas")).toHaveCount(0);
  await expect(getMars(page)).toHaveText("11.1 角秒");
});

test("lineup_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-lineup\.tsx|lineup-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(2);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("lineup_keeps_the_layout_on_every_width_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of ["", "/en"]) {
      await page.goto(`${path}${PATH}`);
      const section = page.locator('section[aria-labelledby="lineup-title"]');
      await section.scrollIntoViewIfNeeded();
      await expect(section.getByRole("slider")).toBeVisible({ timeout: LIVE_TIMEOUT });
      for (const width of [320, 390, 430, 600, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        // 字最多的日期；看不見的那一份預留了高度
        await section.getByRole("slider").fill("350");
        const label = `${path} ${width} ${fontSize}`;
        const [reserved, needed] = await section
          .locator("div:has(> p + div input)")
          .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
        expect(needed, label).toBeLessThanOrEqual(reserved);
        // 第二列的文字不會碰到月球（圖的最上緣是弧頂）
        const [moonTop, textBottom] = await section.evaluate((node) => [
          node.querySelector("img")!.getBoundingClientRect().top,
          Math.max(
            ...[...node.querySelectorAll("li")].map((li) => li.getBoundingClientRect().bottom),
          ),
        ]);
        expect(textBottom, label).toBeLessThanOrEqual(moonTop + 4);
        // 名稱與大小都在畫面裡
        const boxes = await section.getByRole("listitem").evaluateAll((nodes) =>
          nodes.map((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            const { left, right } = range.getBoundingClientRect();
            return [left, right];
          }),
        );
        expect(boxes, label).toHaveLength(7);
        for (const [left, right] of boxes) {
          expect(left, label).toBeGreaterThanOrEqual(-1);
          expect(right, label).toBeLessThanOrEqual(width + 1);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, label).toBeLessThanOrEqual(width);
      }
    }
    await browser.close();
  }
});

test("lineup_is_still_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(PATH, { waitUntil: "load" });
    const section = getSection(current);
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(/最大的行星是木星，直徑 4\d\.\d 角秒/)).toBeVisible();
    await expect(section.locator("[data-planet] svg")).toHaveCount(7);
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section.getByRole("slider")).toHaveCount(0);
    await expect
      .poll(() => section.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(3000);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
  await context.close();
});
