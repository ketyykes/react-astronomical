import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-flyby|flyby-renderer|stars[\w-]*\.bin/;
const LIVE_TIMEOUT = 30_000;

const getFlyby = (page: Page) =>
  page.getByRole("region", { name: "2029 年 4 月，阿波菲斯飛過地球" });
const getButton = (page: Page, name: string) => getFlyby(page).getByRole("button", { name });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/asteroids");
  await getFlyby(page).scrollIntoViewIfNeeded();
  await expect(getFlyby(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("apophis_flyby_plays_and_jumps_to_the_closest_moment", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getFlyby(page).getByRole("slider", { name: "時刻" });
  // 第一次看到時自動播放
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(-45);
  // 自動播放只有十秒，改從最前面播放，才有足夠的時間按暫停
  await slider.fill("-360");
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(-360);
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();

  await getButton(page, "最接近").click();
  await expect(getFlyby(page).getByText("05:45", { exact: true })).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  await expect(getFlyby(page).getByText(/^離地面/)).toHaveText(
    "離地面 3.16 萬公里，每秒飛 7.4 公里。現在比同步衛星還近。",
  );
  await expect(slider).toHaveAttribute("aria-valuetext", /4月14日 05:45 離地面 3.16 萬公里/);

  await getButton(page, "後 3 小時").click();
  await expect(getFlyby(page).getByText("08:45", { exact: true })).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  await expect(getFlyby(page).getByText(/^離地面/)).not.toContainText("同步衛星");
  expect(errors).toEqual([]);
});

test("apophis_flyby_can_be_seen_from_afar_and_turned", async ({ page }) => {
  await openLive(page);
  await getButton(page, "從遠處看").click();
  await expect(getButton(page, "從遠處看")).toHaveAttribute("aria-pressed", "true");
  await expect(getFlyby(page).getByText("同步衛星的高度", { exact: true })).toBeVisible();
  const slider = getFlyby(page).getByRole("slider", { name: "時刻" });
  await slider.fill("0");
  const rock = getFlyby(page).getByText("阿波菲斯", { exact: true });
  await expect(rock).toBeVisible();
  const before = (await rock.boundingBox())!;
  await page.getByRole("application", { name: /^阿波菲斯掠過地球/ }).press("ArrowRight");
  await expect.poll(async () => (await rock.boundingBox())!.x).not.toBe(before.x);
  // 換回來時回到原本的方向
  await getButton(page, "跟著它飛").click();
  await getButton(page, "從遠處看").click();
  await expect.poll(async () => (await rock.boundingBox())!.x).toBeCloseTo(before.x, 0);
});

test("apophis_flyby_jumps_while_the_picture_is_out_of_view", async ({ page }) => {
  await openLive(page);
  const slider = getFlyby(page).getByRole("slider", { name: "時刻" });
  await slider.fill("0");
  await page.setViewportSize({ width: 390, height: 300 });
  await slider.evaluate((node) => node.scrollIntoView({ block: "center" }));
  await expect(getFlyby(page).locator("canvas")).not.toBeInViewport();
  await getButton(page, "後 3 小時").click();
  await expect(slider).toHaveValue("180", { timeout: LIVE_TIMEOUT });
});

test("apophis_flyby_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-flyby\.tsx|use-live-flyby|flyby-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("apophis_flyby_controls_keep_the_layout_on_every_width_and_with_enlarged_text", async ({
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
      await page.goto(`${path}/asteroids`);
      const section = page.locator('section[aria-labelledby="flyby-title"]');
      const buttons = section.getByRole("button");
      await section.scrollIntoViewIfNeeded();
      await expect(buttons).toHaveCount(6, { timeout: LIVE_TIMEOUT });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        // 文字最長的時刻
        await section.getByRole("slider").fill("0");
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

test("apophis_flyby_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/asteroids", { waitUntil: "networkidle" });
  await getFlyby(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(getFlyby(page).getByText(/^圖是最接近前 45 分鐘/)).toBeVisible();
  await expect(getFlyby(page).getByRole("button")).toHaveCount(0);
  expect(files).toEqual([]);
});

test("apophis_flyby_without_script_has_picture_and_text", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/asteroids");
  await expect(getFlyby(page).getByText(/^這顆約 340 公尺寬的小行星/)).toBeVisible();
  await expect(getFlyby(page).getByText(/^圖是最接近前 45 分鐘/)).toBeVisible();
  const source = await getFlyby(page).locator("img").getAttribute("src");
  expect((await context.request.get(source!)).ok()).toBe(true);
  await context.close();
});
