import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-day\/(live-day|use-live-day|day-renderer|scene-shader)|stars[\w-]*\.bin/;
const LIVE_TIMEOUT = 30_000;
// 日出 06:39、日落 17:16
const PATH = "/sun?date=2027-01-02";

const getSky = (page: Page) => page.getByRole("figure", { name: "這一天的天空" });
const getTime = (page: Page) => getSky(page).getByRole("slider", { name: "時刻" });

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
  await expect(getTime(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

/** 畫面上半部的平均亮度，0 至 255 */
async function getBrightness(page: Page) {
  const picture = await getSky(page).locator("canvas").screenshot();
  return page.evaluate(
    async (data) => {
      const image = await createImageBitmap(await (await fetch(data)).blob());
      const canvas = new OffscreenCanvas(image.width, image.height / 2);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data: pixels } = context.getImageData(0, 0, canvas.width, canvas.height);
      return (
        pixels.reduce((sum, value, index) => (index % 4 === 3 ? sum : sum + value), 0) /
        (pixels.length * 0.75)
      );
    },
    `data:image/png;base64,${picture.toString("base64")}`,
  );
}

test("sun_sky_plays_then_follows_the_slider", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page, PATH);
  const time = getTime(page);
  // 第一次看到時自動由日落前 10 分鐘播放
  const button = getSky(page).getByRole("button", { name: "暫停" });
  await expect.poll(async () => Number(await time.inputValue())).toBeGreaterThan(17 * 60 + 7);
  await button.click();
  await expect(getSky(page).getByRole("button", { name: "播放" })).toBeVisible();

  await time.fill("720");
  await expect(getSky(page).getByText("12:00", { exact: true }).first()).toBeVisible();
  await expect(time).toHaveAttribute("aria-valuetext", "12:00 白天，太陽在地平線上 42.0 度");
  const noon = await getBrightness(page);
  await time.fill("1170");
  await expect(getSky(page).getByText(/^天色全黑，太陽在地平線下/)).toBeVisible();
  expect(await getBrightness(page)).toBeLessThan(noon / 3);
  expect(errors).toEqual([]);
});

test("sun_sky_jumps_to_the_moments_on_the_page", async ({ page }) => {
  await openLive(page, PATH);
  for (const [name, minute] of [
    ["日出", "399"],
    ["日落", "1036"],
  ]) {
    await getSky(page).getByRole("button", { name, exact: true }).click();
    await expect(getTime(page)).toHaveValue(minute, { timeout: LIVE_TIMEOUT });
  }
  await expect(page.getByTestId("light-evening")).toContainText("17:16 日落");

  // 換日期後回到那一天日落前 10 分鐘
  await page.getByRole("button", { name: "後一天" }).click();
  await expect(getTime(page)).toHaveValue("1027");
});

test("sun_sky_waits_until_the_page_has_loaded_and_keeps_the_layout", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(PATH);
  const note = getSky(page).getByText(/^天空和晚霞的顏色/);
  const getTop = () => note.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  const before = await getTop();
  await getSky(page).scrollIntoViewIfNeeded();
  await expect(getTime(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  expect(await getTop()).toBe(before);

  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-day\/(live-day|use-live-day|day-renderer)/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("sun_sky_still_plays_after_changing_the_date_first", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  // 程式載入完，按鈕才有作用
  // 用還沒到的日期：後一天剛好是今天時，網址不會寫出日期
  await page.goto("/sun?date=2028-01-02", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "後一天" }).click();
  await expect(page).toHaveURL(/2028-01-03/);
  await getSky(page).scrollIntoViewIfNeeded();
  await expect(getTime(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect
    .poll(async () => Number(await getTime(page).inputValue()))
    .toBeGreaterThan(17 * 60 + 9);
});

test("sun_sky_controls_fit_on_narrow_screens_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 700 } });
    await chooseEffects(page, "on");
    for (const [path, name] of [
      [PATH, "時刻"],
      [`/en${PATH}`, "Time"],
    ]) {
      await page.goto(path);
      const figure = page.locator('figure[aria-labelledby="day-sky-title"]');
      await figure.scrollIntoViewIfNeeded();
      const slider = figure.getByRole("slider", { name, exact: true });
      await expect(slider).toBeVisible({ timeout: LIVE_TIMEOUT });
      // 航海曙暮光之後的說明最長
      await slider.fill("1100");
      // 文字不可超出按鈕，控制項不可超出畫面或預留的高度
      const overflows = await figure.evaluate((node) => {
        const controls = node.querySelector<HTMLElement>(".tabular-nums")!.parentElement!;
        const buttons = [...controls.querySelectorAll("button")].filter((button) => {
          const range = document.createRange();
          range.selectNodeContents(button);
          const box = button.getBoundingClientRect();
          return range.getBoundingClientRect().width > box.width || box.right > innerWidth;
        });
        return {
          buttons: buttons.map(({ textContent }) => textContent),
          height: controls.scrollHeight - controls.clientHeight,
        };
      });
      expect(overflows, `${path} ${fontSize}`).toEqual({ buttons: [], height: 0 });
    }
    await browser.close();
  }
});

test("sun_sky_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto(PATH, { waitUntil: "networkidle" });
  await getSky(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(getSky(page).getByText(/^台北日落前 10 分鐘/)).toBeVisible();
  await expect(getSky(page).getByRole("button")).toHaveCount(0);
  await expect(getTime(page)).toHaveCount(0);
  expect(files).toEqual([]);
});

test("sun_sky_without_script_has_picture_and_text", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PATH);
  await expect(getSky(page).getByText(/^台北日落前 10 分鐘/)).toBeVisible();
  await expect(page.getByText(/拖曳滑桿/)).toBeHidden();
  const source = await getSky(page).locator("img").getAttribute("src");
  expect((await context.request.get(source!)).ok()).toBe(true);
  await context.close();
});
