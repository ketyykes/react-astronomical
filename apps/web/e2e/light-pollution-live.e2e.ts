import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_FILES = /live-city-sky|city-sky-renderer|stars[\w-]*\.bin|milky-way-large/;
const LIVE_TIMEOUT = 30_000;

const getSection = (page: Page) => page.getByRole("region", { name: "離開市區，星星多多少" });
const getButton = (page: Page, name: string) => getSection(page).getByRole("button", { name });
const getSlider = (page: Page) => getSection(page).getByRole("slider", { name: "光害由多到少" });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/stargazing");
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("city_sky_gets_darker_while_playing_and_jumps_to_a_place", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getSlider(page);
  await slider.scrollIntoViewIfNeeded();
  // 第一次看到時由市區自動播放
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(4);

  await slider.fill("4");
  await expect(slider).toHaveAttribute("aria-valuetext", "市區 大約 180 顆星");
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(4);
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();

  await getButton(page, "深山").click();
  await expect(slider).toHaveValue("7", { timeout: LIVE_TIMEOUT });
  await expect(getButton(page, "深山")).toHaveAttribute("aria-pressed", "true");
  await expect(slider).toHaveAttribute("aria-valuetext", "深山 大約 5,200 顆星");
  await getButton(page, "市郊").click();
  await expect(slider).toHaveValue("5", { timeout: LIVE_TIMEOUT });
  await expect(slider).toHaveAttribute("aria-valuetext", "市郊 大約 550 顆星");
  expect(errors).toEqual([]);
});

test("city_sky_picture_changes_with_the_slider", async ({ page }) => {
  await openLive(page);
  const canvas = getSection(page).locator("canvas");
  const slider = getSlider(page);
  /** 畫面上方的平均亮度；光害愈多愈亮 */
  const getBrightness = async () => {
    const image = (await canvas.screenshot()).toString("base64");
    return page.evaluate(async (data) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const { width } = bitmap;
      const height = Math.round(bitmap.height * 0.5);
      const context = new OffscreenCanvas(width, height).getContext("2d")!;
      context.drawImage(bitmap, 0, 0);
      const { data: pixels } = context.getImageData(0, Math.round(height * 0.5), width, 20);
      return pixels.reduce((sum, value) => sum + value, 0) / pixels.length;
    }, image);
  };
  await slider.fill("5");
  await page.waitForTimeout(1500);
  const suburb = await getBrightness();
  await slider.fill("4");
  await expect.poll(getBrightness).toBeGreaterThan(suburb + 10);
});

test("city_sky_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-city-sky\.tsx|use-live-city-sky|city-sky-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(3);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("city_sky_controls_keep_the_layout_on_every_width_and_with_enlarged_text", async ({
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
      await page.goto(`${path}/stargazing`);
      const section = page.locator('section[aria-labelledby="light-title"]');
      const buttons = section.getByRole("button");
      await section.scrollIntoViewIfNeeded();
      await expect(buttons).toHaveCount(5, { timeout: LIVE_TIMEOUT });
      for (const width of [320, 360, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        // 文字最長的兩種情況
        for (const value of ["6.6", "7"]) {
          await section.getByRole("slider").fill(value);
          // 控制項放得進預留的高度，換過去時下方的文字才不會移動
          const [needed, reserved] = await section.locator(".tabular-nums").evaluate((node) => {
            const { minHeight } = getComputedStyle(node.parentElement!);
            return [node.getBoundingClientRect().height, Number.parseFloat(minHeight)];
          });
          expect(needed, `${path} ${width} ${fontSize} ${value}`).toBeLessThanOrEqual(reserved);
        }
        const label = `${path} ${width} ${fontSize}`;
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

test("city_sky_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  await chooseEffects(page, "off");
  await page.goto("/stargazing", { waitUntil: "networkidle" });
  await getSection(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await expect(getSection(page).getByText(/^同一片天空，由左到右/)).toBeVisible();
  await expect(getSection(page).getByRole("button")).toHaveCount(0);
  expect(files).toEqual([]);
});

test("city_sky_without_script_has_pictures_and_text", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/stargazing");
  const section = getSection(page);
  for (const text of ["大約 180 顆星", "大約 550 顆星", "大約 1,700 顆星", "大約 5,200 顆星"]) {
    await expect(section.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(section.locator("img")).toHaveCount(4);
  for (const image of await section.locator("img").all()) {
    const source = await image.getAttribute("src");
    expect((await context.request.get(source!)).ok(), source!).toBe(true);
  }
  await context.close();
});
