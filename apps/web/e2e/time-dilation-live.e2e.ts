import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-window\/|window-renderer|constellation-lines|stars[\w-]*\.bin/;
const LIVE_TIMEOUT = 30_000;

const getWindow = (page: Page) => page.getByRole("region", { name: "接近光速時，窗外看到什麼？" });
const getSpeed = (page: Page, name: string) =>
  getWindow(page).getByRole("group", { name: "速度" }).getByRole("button", { name, exact: true });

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
  await getWindow(page).scrollIntoViewIfNeeded();
  await expect(getWindow(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("light_speed_window_accelerates_and_follows_the_calculator", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page, "/time-dilation");
  // 先停在原地，再加速到計算機的速度
  await expect(getSpeed(page, "90%")).toHaveAttribute("aria-pressed", "true");
  const caption = getWindow(page).getByText(/按住拖曳可以轉頭/);
  await expect(caption).toContainText("以光速的 90% 飛往比鄰星。", { timeout: LIVE_TIMEOUT });
  await expect(caption).toContainText("26 度以內；正前方的光，頻率變成 4.36 倍");

  await getSpeed(page, "99%").click();
  await expect(caption).toContainText("8 度以內", { timeout: LIVE_TIMEOUT });
  await expect(caption).toContainText("14.1 倍");

  // 計算機換目的地與速度
  await page.getByRole("link", { name: /^TRAPPIST-1/ }).click();
  const half = page.getByRole("link", { name: "50%", exact: true });
  // 網址比畫面早一點更新，等連結帶著新的目的地才點
  await expect(half).toHaveAttribute("href", /trip=trappist-1/);
  await half.click();
  await expect(caption).toContainText("以光速的 50% 飛往 TRAPPIST-1。", { timeout: LIVE_TIMEOUT });
  await expect(getWindow(page).getByText("TRAPPIST-1", { exact: true })).toBeVisible();

  await getSpeed(page, "停著").click();
  await expect(caption).toContainText("還沒出發", { timeout: LIVE_TIMEOUT });
  expect(errors).toEqual([]);
});

test("light_speed_window_can_look_around", async ({ page }) => {
  await openLive(page, "/time-dilation");
  const target = getWindow(page).getByText("比鄰星", { exact: true });
  await expect(target).toBeVisible();
  const before = await target.boundingBox();
  await page.getByRole("application", { name: /^從船上看到的星空/ }).press("ArrowRight");
  await expect.poll(async () => (await target.boundingBox())!.x).toBeLessThan(before!.x - 10);

  await getWindow(page).getByRole("button", { name: "往後看" }).click();
  await expect(getWindow(page).getByText(/後方的星變得又紅又暗/)).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  await expect(target).toHaveCount(0);
});

test("light_speed_window_waits_until_the_page_has_loaded_and_keeps_the_layout", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/time-dilation");
  const note = getWindow(page).getByText(/^恆星和銀河的位置/);
  const getTop = () => note.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  const before = await getTop();
  await getWindow(page).scrollIntoViewIfNeeded();
  await expect(getWindow(page).getByRole("button", { name: "往後看" })).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  expect(await getTop()).toBe(before);

  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-window\.tsx|use-live-window|window-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("light_speed_window_can_turn_with_the_mouse_while_accelerating", async ({ page }) => {
  await openLive(page, "/time-dilation?beta=0.999");
  const target = getWindow(page).getByText("比鄰星", { exact: true });
  const before = (await target.boundingBox())!;
  const sky = (await page.getByRole("application", { name: /^從船上看到的星空/ }).boundingBox())!;
  const y = sky.y + 60;
  await page.mouse.move(120, y);
  await page.mouse.down();
  await page.mouse.move(220, y, { steps: 12 });
  await page.mouse.up();
  // 還在加速
  await expect(getWindow(page).getByText(/以光速的 99.9% 飛往/)).toHaveCount(0);
  await expect.poll(async () => (await target.boundingBox())!.x).toBeGreaterThan(before.x + 60);
});

test("light_speed_window_controls_fit_on_every_width_and_with_enlarged_text", async ({
  baseURL,
}) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 600 });
      for (const path of ["", "/en"]) {
        // 最長的目的地與最快的速度
        await page.goto(`${path}/time-dilation?trip=galactic-center&beta=0.999999`);
        const section = page.locator('section[aria-labelledby="window-title"]');
        const note = section.locator("p").last();
        const getTop = () => note.evaluate((node) => node.getBoundingClientRect().top + scrollY);
        const before = await getTop();
        await section.scrollIntoViewIfNeeded();
        const buttons = section.getByRole("button");
        await expect(buttons).toHaveCount(7, { timeout: LIVE_TIMEOUT });
        await buttons.nth(4).click();
        const label = `${path} ${width} ${fontSize}`;
        expect(await getTop(), label).toBe(before);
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

test("light_speed_window_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/time-dilation", { waitUntil: "networkidle" });
  await getWindow(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(getWindow(page).getByText(/^以光速的 90% 飛往比鄰星，往前看/)).toBeVisible();
  await expect(getWindow(page).getByRole("button")).toHaveCount(0);
  expect(files).toEqual([]);
});

test("light_speed_window_without_script_has_picture_and_text", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/time-dilation");
  await expect(getWindow(page).getByText(/^星星會擠到正前方/)).toBeVisible();
  await expect(getWindow(page).getByText(/^以光速的 90% 飛往比鄰星，往前看/)).toBeVisible();
  const source = await getWindow(page).locator("img").getAttribute("src");
  expect((await context.request.get(source!)).ok()).toBe(true);
  await context.close();
});
