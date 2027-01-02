import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_TIMEOUT = 30_000;
const PATH = "/sun/street-sunsets";

const getFigure = (page: Page) => page.getByRole("figure", { name: "站在街上看" });
// 預留高度用的那一份看不見
const getSlider = (page: Page) =>
  getFigure(page).getByRole("slider", { name: "傍晚的時刻" }).filter({ visible: true });
const getButton = (page: Page, name: string | RegExp) =>
  getFigure(page).getByRole("button", { name }).filter({ visible: true });
const getText = (page: Page, text: string | RegExp) =>
  getFigure(page).getByText(text).filter({ visible: true });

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
  await getFigure(page).evaluate((node) => node.scrollIntoView());
  await expect(getFigure(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("sun_sets_to_the_middle_of_the_street_and_days_can_be_compared", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getSlider(page);
  // 自動播到太陽在街道中間
  await expect(slider).toHaveValue("0", { timeout: 60_000 });
  await expect(getText(page, /太陽在街道中間，離地平線/)).toBeVisible();

  for (const [name, state] of [
    ["10 天前", /街道中間的(左|右)邊 \d\.\d 度/],
    ["10 天後", /街道中間的(左|右)邊 \d\.\d 度/],
  ] as const) {
    await getButton(page, name).click();
    await expect(getButton(page, name)).toHaveAttribute("aria-pressed", "true");
    await expect(getText(page, state)).toBeVisible();
  }
  await slider.fill("35");
  await expect(getText(page, "太陽已經落到地平線下。")).toBeVisible();
  // 播到最後再按播放，由頭開始
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(0);
  expect(errors).toEqual([]);
});

test("another_street_shows_its_own_next_sunset", async ({ page }) => {
  await openLive(page);
  const select = getFigure(page).getByRole("combobox", { name: "街道" }).filter({ visible: true });
  await expect(select.locator("option")).toHaveCount(8);
  await select.selectOption("gongyi");
  await expect(getSlider(page)).toHaveValue("0", { timeout: LIVE_TIMEOUT });
  // 公益路往正西，接近春分或秋分；閏年的春分在 18 點整
  await expect(getText(page, /^\d{4}年(3|9)月\d+日 1[78]:\d\d$/)).toBeVisible();
  await expect(getText(page, /太陽在街道中間，離地平線/)).toBeVisible();
});

test("street_view_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-street\/live-street\.tsx|street-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts).toHaveLength(2);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("street_view_keeps_the_layout_on_every_width_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of ["", "/en"]) {
      await page.goto(`${path}${PATH}`);
      const figure = page.locator('figure[aria-labelledby="street-view-title"]');
      await figure.evaluate((node) => node.scrollIntoView());
      await expect(figure.getByRole("slider").filter({ visible: true })).toBeVisible({
        timeout: LIVE_TIMEOUT,
      });
      // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
      await page.addStyleTag({ content: "canvas { display: none; }" });
      const names = path ? [/before$/, /after$/] : ["10 天前", "10 天後"];
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        const label = `${path} ${width} ${fontSize}`;
        for (const [index, name] of names.entries()) {
          const select = figure.getByRole("combobox").filter({ visible: true });
          await select.selectOption({ index: index * 3 });
          await figure.getByRole("button", { name }).filter({ visible: true }).click();
          // 離街道中間最遠、數字最長的時候
          await figure.getByRole("slider").filter({ visible: true }).fill("-20");
          const [reserved, needed] = await figure
            .locator("div:has(> p + p + div input)")
            .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
          expect(needed, label).toBeLessThanOrEqual(reserved);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, label).toBeLessThanOrEqual(width);
      }
    }
    await browser.close();
  }
});

test("street_view_is_still_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(PATH, { waitUntil: "load" });
    const figure = getFigure(current);
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.getByText(/夕陽一天比一天偏/)).toBeVisible();
    await expect(figure.getByText(/圖是 2027 年 5 月 1 日/)).toBeVisible();
    await expect(figure.getByText(/10 天後是和三天裡/)).toBeHidden();
    await expect(figure.getByRole("button")).toHaveCount(0);
    await expect(figure.getByRole("slider")).toHaveCount(0);
    await expect(figure.getByRole("combobox")).toHaveCount(0);
    await expect
      .poll(() => figure.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(600);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => /street-renderer|live-street\.tsx/.test(url))).toEqual([]);
  await context.close();
});
