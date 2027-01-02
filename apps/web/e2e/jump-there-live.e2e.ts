import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-jump\/live-jump|use-live-jump|jump-renderer|stars[\w-]*\.bin/;
const LIVE_TIMEOUT = 30_000;

const getSection = (page: Page) => page.getByRole("region", { name: "站在那裡，跳一次" });
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

/** 只量版面時不必畫，沒有顯示卡的測試環境才跑得完 */
const hideCanvas = (page: Page) => page.addStyleTag({ content: "canvas { display: none; }" });

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/gravity");
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("jump_there_changes_the_world_and_jumps_again", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const section = getSection(page);
  const again = getButton(page, "再跳一次");
  await expect(section.getByRole("status")).toHaveText("月球：跳起 1.81 公尺2.98 秒後落地");
  await expect(getButton(page, "月球")).toHaveAttribute("aria-pressed", "true");
  // 第一次看到時自動跳，落地後才能再跳
  await expect(again).toBeEnabled({ timeout: LIVE_TIMEOUT });
  await expect(section.getByText("1.81 公尺", { exact: true })).toBeVisible();
  // 起跳時最高點的標示先收起來，跳到最高點才出現。畫得慢時一下子就過去，所以在頁面裡記錄
  const mark = await section.getByText("1.81 公尺", { exact: true }).elementHandle();
  const removed = page.waitForFunction((node) => !node!.isConnected, mark);
  await again.click();
  await expect(again).toBeDisabled();
  await removed;
  await expect(section.getByText("1.81 公尺", { exact: true })).toBeVisible();

  await getButton(page, "木星").click();
  await expect(section.getByRole("status")).toHaveText("木星：跳起 0.13 公尺0.21 秒後落地");
  await expect(getButton(page, "月球")).toHaveAttribute("aria-pressed", "false");
  await expect(section.getByText("木星的重力")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(section.getByText("地球的重力")).toBeVisible();
  await expect(again).toBeEnabled({ timeout: LIVE_TIMEOUT });
  await expect(section.getByText("0.13 公尺", { exact: true })).toBeVisible();
  await expect(section.getByText(/沒有地面，平台是假想的/)).toBeVisible();

  // 換到一半又換，最後停在後來選的星球
  await getButton(page, "土星").click();
  await getButton(page, "冥王星").click();
  await expect(section.getByRole("status")).toHaveText("冥王星：跳起 4.23 公尺6.97 秒後落地");
  await expect(section.getByText("冥王星的重力")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(again).toBeEnabled({ timeout: 60_000 });
  expect(errors).toEqual([]);
});

test("jump_there_recovers_when_the_graphics_context_is_lost_while_changing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openLive(page);
  const section = getSection(page);
  const again = getButton(page, "再跳一次");
  await expect(again).toBeEnabled({ timeout: LIVE_TIMEOUT });
  await getButton(page, "木星").click();
  await section.locator("canvas").evaluate(async (canvas: HTMLCanvasElement) => {
    const lost = canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    lost.loseContext();
    await new Promise((resolve) => setTimeout(resolve, 300));
    lost.restoreContext();
  });
  await expect(section.getByText("木星的重力")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(again).toBeEnabled({ timeout: LIVE_TIMEOUT });
  expect(errors).toEqual([]);
});

test("jump_there_height_label_stays_in_view", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await openLive(page);
    await hideCanvas(page);
    await getButton(page, "冥王星").click();
    // 畫面看得到時才會往前跳
    await getSection(page).locator("img").scrollIntoViewIfNeeded();
    const mark = getSection(page).getByText("4.23 公尺", { exact: true });
    await expect(mark).toBeVisible({ timeout: 60_000 });
    for (const width of [320, 360, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await expect
        .poll(() => mark.evaluate((node) => node.getBoundingClientRect().right), `${width}`)
        .toBeLessThanOrEqual(width);
    }
    await browser.close();
  }
});

test("jump_there_is_not_faster_than_real_time", async ({ page }) => {
  await openLive(page);
  const again = getButton(page, "再跳一次");
  await getButton(page, "冥王星").click();
  await expect(getSection(page).getByText("冥王星的重力")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(again).toBeEnabled({ timeout: LIVE_TIMEOUT });
  const start = Date.now();
  await again.click();
  await expect(again).toBeDisabled();
  // 蹲下 0.6 秒、在空中 6.97 秒、站直 0.6 秒；沒有顯示卡時一格可能超過一秒，只會更久
  await expect(again).toBeEnabled({ timeout: 60_000 });
  expect((Date.now() - start) / 1000).toBeGreaterThan(7.5);
});

test("jump_there_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-jump\.tsx|use-live-jump|jump-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("jump_there_controls_keep_the_layout_on_every_width_and_with_enlarged_text", async ({
  baseURL,
}) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of ["", "/en"]) {
      await page.goto(`${path}/gravity`);
      const section = page.locator('section[aria-labelledby="there-title"]');
      const buttons = section.getByRole("button");
      await section.scrollIntoViewIfNeeded();
      await expect(buttons).toHaveCount(11, { timeout: LIVE_TIMEOUT });
      await hideCanvas(page);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        const label = `${path} ${width} ${fontSize}`;
        // 看不見的那一份預留了高度，換過去時下方的文字才不會移動
        for (let index = 1; index <= 10; index++) {
          await buttons.nth(index).click();
          const [reserved, needed] = await section
            .locator(".tabular-nums:has(button)")
            .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
          expect(needed, `${label} ${index}`).toBeLessThanOrEqual(reserved);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, label).toBeLessThanOrEqual(width);
      }
    }
    await browser.close();
  }
});

test("jump_there_is_still_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto("/gravity", { waitUntil: "load" });
    const section = getSection(current);
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(/^在月球上跳到最高點時/)).toBeVisible();
    await expect(section.getByText(/在月球可以跳到 1\.81 公尺高，2\.98 秒後才落地/)).toBeVisible();
    await expect
      .poll(() => section.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(1920);
    await expect(section.getByRole("button")).toHaveCount(0);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
  await context.close();
});
