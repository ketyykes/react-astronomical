import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-flight|flight-renderer|stars[\w-]*\.bin/;
const LIVE_TIMEOUT = 30_000;

const getFlight = (page: Page) => page.getByRole("region", { name: "航海家一號飛了這麼遠" });
const getButton = (page: Page, name: string) => getFlight(page).getByRole("button", { name });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/probes");
  await getFlight(page).scrollIntoViewIfNeeded();
  await expect(getFlight(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("voyager_flight_plays_and_jumps_to_events", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getFlight(page).getByRole("slider", { name: "時間" });
  const month = (text: string) => getFlight(page).getByText(text, { exact: true });
  const facts = getFlight(page).getByText(/^離太陽/);
  // 第一次看到時自動播放，由 1990 年 2 月開始
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(4545);
  await getButton(page, "淡藍小點").click();
  await expect(month("1990年2月")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(facts).toHaveText(
    "離太陽 60.4 億公里（40.4 天文單位），光要走 5 小時 36 分，每秒飛 17.9 公里。",
  );
  await expect(getFlight(page).getByText(/^1990 年 2 月 14 日回頭拍下地球/)).toBeVisible();
  for (const name of ["太陽", "地球"]) {
    await expect(getFlight(page).getByText(name, { exact: true })).toBeVisible();
  }
  await expect(slider).toHaveAttribute("aria-valuetext", /^1990年2月 離太陽 60.4 億公里/);

  await getButton(page, "木星").click();
  await expect(month("1979年3月")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(facts).toContainText("光要走 44 分，每秒飛 20.3 公里。");
  // 飛過行星要從遠處看，並寫出那顆行星
  await expect(getButton(page, "從遠處看")).toHaveAttribute("aria-pressed", "true");
  await expect(getFlight(page).getByText("木星", { exact: true })).toHaveCount(2);
  // 從這裡播放到現在要十幾秒，來得及暫停
  await getButton(page, "播放").click();
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();

  // 已經到此刻時，再按播放就從頭開始
  await slider.press("End");
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(4000);
  expect(errors).toEqual([]);
});

test("voyager_flight_can_be_seen_from_afar_and_turned", async ({ page }) => {
  await openLive(page);
  await getButton(page, "現在").click();
  await getButton(page, "從遠處看").click();
  await expect(getButton(page, "從遠處看")).toHaveAttribute("aria-pressed", "true");
  const slider = getFlight(page).getByRole("slider", { name: "時間" });
  await slider.press("End");
  for (const name of ["航海家一號", "航海家二號", "先鋒十號", "先鋒十一號", "新視野號"]) {
    await expect(getFlight(page).getByText(name, { exact: true })).toBeVisible();
  }
  const probe = getFlight(page).getByText("航海家二號", { exact: true });
  const before = (await probe.boundingBox())!;
  await page.getByRole("application", { name: /^探測器飛離太陽系/ }).press("ArrowRight");
  await expect.poll(async () => (await probe.boundingBox())!.x).not.toBe(before.x);
  // 換回來時回到原本的方向
  await getButton(page, "在它旁邊看").click();
  await getButton(page, "從遠處看").click();
  await expect.poll(async () => (await probe.boundingBox())!.x).toBeCloseTo(before.x, 0);
});

test("voyager_flight_jumps_while_the_picture_is_out_of_view", async ({ page }) => {
  await openLive(page);
  const slider = getFlight(page).getByRole("slider", { name: "時間" });
  await slider.fill("0");
  await page.setViewportSize({ width: 390, height: 300 });
  await slider.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await expect(getFlight(page).locator("canvas")).not.toBeInViewport();
  await getButton(page, "淡藍小點").click();
  await expect(getFlight(page).getByText("1990年2月", { exact: true })).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
});

test("voyager_flight_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-flight\.tsx|use-live-flight|flight-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("voyager_flight_controls_keep_the_layout_on_every_width_and_with_enlarged_text", async ({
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
      await page.goto(`${path}/probes`);
      const section = page.locator('section[aria-labelledby="flight-title"]');
      const buttons = section.getByRole("button");
      await section.scrollIntoViewIfNeeded();
      await expect(buttons).toHaveCount(8, { timeout: LIVE_TIMEOUT });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        // 文字最長的時刻
        await section.getByRole("slider").fill("1164");
        const label = `${path} ${width} ${fontSize}`;
        // 控制項放得進預留的高度，換過去時下方的文字才不會移動
        const [needed, reserved] = await section.locator(".tabular-nums").evaluate((node) => {
          const { minHeight } = getComputedStyle(node.parentElement!);
          return [node.getBoundingClientRect().height, Number.parseFloat(minHeight)];
        });
        expect(needed, label).toBeLessThanOrEqual(reserved);
        const overflows = await buttons.evaluateAll((nodes) =>
          nodes
            .filter((node) => {
              const range = document.createRange();
              range.selectNodeContents(node);
              const box = node.getBoundingClientRect();
              return range.getBoundingClientRect().width > box.width || box.right > innerWidth;
            })
            .map((node) => node.textContent),
        );
        expect(overflows, label).toEqual([]);
      }
    }
    await browser.close();
  }
});

test("voyager_flight_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/probes", { waitUntil: "networkidle" });
  await getFlight(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(getFlight(page).getByText(/^圖是 1990 年 2 月 14 日/)).toBeVisible();
  await expect(getFlight(page).getByRole("button")).toHaveCount(0);
  expect(files).toEqual([]);
});

test("voyager_flight_without_script_has_picture_and_text", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/probes");
  await expect(getFlight(page).getByText(/^航海家一號在 1977 年出發/)).toBeVisible();
  await expect(getFlight(page).getByText(/^圖是 1990 年 2 月 14 日/)).toBeVisible();
  const source = await getFlight(page).locator("img").getAttribute("src");
  expect((await context.request.get(source!)).ok()).toBe(true);
  await context.close();
});
