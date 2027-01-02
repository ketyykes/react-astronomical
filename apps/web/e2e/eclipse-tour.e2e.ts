import { chromium, expect, type Page, test } from "@playwright/test";

const LIVE_TIMEOUT = 40_000;
const PATH = "/eclipses";
const LIVE_FILES = /live-tour|tour-renderer|night[\w-]*\.webp/;

const getSection = (page: Page) =>
  page.getByRole("region", { name: "接下來的日全食，影子走過哪裡" });
// 預留高度用的那一份看不見
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true }).filter({ visible: true });
const getSlider = (page: Page) =>
  getSection(page).getByRole("slider", { name: "月影的位置" }).filter({ visible: true });
const getSelect = (page: Page) => getSection(page).getByRole("combobox").filter({ visible: true });
const getLink = (page: Page) =>
  getSection(page)
    .getByRole("link", { name: /的地圖與時刻$/ })
    .filter({ visible: true });
const getStill = (page: Page) => getSection(page).getByText(/^每條橘線是一次日全食/);

function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path = PATH) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  await getSection(page).evaluate((node) => node.scrollIntoView());
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("visitor_follows_the_shadow_of_a_chosen_eclipse", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  // 第一次看到時自己播
  await expect.poll(async () => Number(await getSlider(page).inputValue())).toBeGreaterThan(2);

  const option = getSelect(page).getByRole("option").nth(2);
  const date = (await option.textContent())!;
  await getSelect(page).selectOption({ label: date });
  await expect(getLink(page)).toHaveAccessibleName(`看 ${date}這次日全食的地圖與時刻`);
  await expect(getLink(page)).toHaveAttribute("href", /^\/eclipses\/total-solar-eclipse-/);

  await getSlider(page).fill("100");
  await expect(getButton(page, "播放")).toBeVisible();
  const status = getSection(page)
    .getByText(/^台北時間 \d+月\d+日 \d\d:\d\d，月影在地面的時速約 [\d,]+ 公里。$/)
    .filter({ visible: true });
  await expect(status).toBeVisible();
  const before = await status.textContent();
  await getSlider(page).fill("120");
  await expect(status).not.toHaveText(before!);

  // 前後換一次
  await getButton(page, "上一次").click();
  await expect(getSelect(page)).toHaveValue("1");
  await getButton(page, "下一次").click();
  await expect(getSelect(page)).toHaveValue("2");
  expect(errors).toEqual([]);
});

test("playing_goes_on_to_the_next_eclipse", async ({ page }) => {
  await openLive(page);
  await getSlider(page).fill("198");
  await getButton(page, "播放").click();
  await expect(getSelect(page)).toHaveValue("1", { timeout: LIVE_TIMEOUT });
  await expect(getButton(page, "暫停")).toBeVisible();
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();
});

test("playing_stops_after_the_last_eclipse_and_starts_over", async ({ page }) => {
  await openLive(page);
  await getSelect(page).selectOption("9");
  // 只播選到的這一次，播完就停
  await expect(getButton(page, "暫停")).toBeVisible();
  await expect(getSlider(page)).toHaveValue("200", { timeout: 120_000 });
  await expect(getButton(page, "播放")).toBeVisible();
  await expect(getSelect(page)).toHaveValue("9");
  await getButton(page, "播放").click();
  await expect(getSelect(page)).toHaveValue("0");
});

test("a_chosen_eclipse_is_announced_but_continuous_playing_is_not", async ({ page }) => {
  await openLive(page);
  const live = getSection(page).locator("[aria-live]").filter({ visible: true });
  await getButton(page, "下一次").click();
  await expect(live).toHaveAttribute("aria-live", "polite");
  await expect(live).toContainText(/\d{4}年\d+月\d+日.*的全食最久，約 \d+ 分 \d+ 秒。/);
  await getSlider(page).fill("20");
  await getButton(page, "播放").click();
  await expect(live).toHaveAttribute("aria-live", "off");
});

test("arrow_keys_turn_the_view", async ({ page }) => {
  await openLive(page);
  await getSlider(page).fill("130");
  const mark = getSection(page).getByText("全食最久", { exact: true });
  const getX = async () => (await mark.boundingBox())!.x;
  await expect(mark).toBeVisible();
  const before = await getX();
  await getSection(page).getByRole("application").focus();
  for (let count = 0; count < 3; count += 1) await page.keyboard.press("ArrowRight");
  await expect.poll(async () => Math.abs((await getX()) - before)).toBeGreaterThan(5);
});

test("map_stays_without_a_gap_when_the_live_tour_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/live-tour-|live-tour\.tsx/, (route) => route.abort());
  await page.goto(PATH);
  await expect(getStill(page)).toBeVisible();
  // 預留的那一份本來就看不見，要看外層收起來了沒有
  await expect(getSection(page).locator("div:has(> [inert])")).toBeHidden();
  await expect(getSection(page).getByTestId("tour-track")).toHaveCount(10);
  await expect
    .poll(async () => {
      const still = await getStill(page).boundingBox();
      const list = await getSection(page).getByRole("list").boundingBox();
      return list!.y - still!.y - still!.height;
    })
    .toBeLessThan(80);
});

test("tour_waits_until_the_page_has_loaded_and_the_visitor_gets_near", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.setViewportSize({ width: 390, height: 300 });
  await chooseEffects(page, "on");
  await page.goto(PATH, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  expect(requests.filter((url) => /tour-renderer|night[\w-]*\.webp/.test(url))).toEqual([]);

  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-tour|tour-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts.length).toBeGreaterThanOrEqual(2);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("tour_keeps_the_layout_on_every_width_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of ["", "/en"]) {
      await page.goto(`${path}${PATH}`);
      const section = page.locator('section[aria-labelledby="tour-title"]');
      await section.evaluate((node) => node.scrollIntoView());
      const slider = section.getByRole("slider").filter({ visible: true });
      await expect(slider).toBeVisible({ timeout: LIVE_TIMEOUT });
      // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
      await page.addStyleTag({ content: "canvas { display: none; }" });
      const select = section.getByRole("combobox").filter({ visible: true });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        for (const index of ["0", "3", "7", "9"]) {
          await select.selectOption(index);
          await slider.fill("100");
          const label = `${path} ${width} ${fontSize} ${index}`;
          const [reserved, needed] = await section
            .locator("div:has(> div > div > input[type=range])")
            .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
          expect(needed, label).toBeLessThanOrEqual(reserved);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, `${path} ${width} ${fontSize}`).toBeLessThanOrEqual(width);
      }
    }
    await browser.close();
  }
});

test("tour_is_a_map_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(PATH, { waitUntil: "load" });
    const section = getSection(current);
    await section.scrollIntoViewIfNeeded();
    await expect(getStill(current)).toBeVisible();
    await expect(section.getByRole("img")).toHaveAccessibleName(/ 10 次日全食的全食帶/);
    await expect(section.getByTestId("tour-track")).toHaveCount(10);
    const items = section.getByRole("listitem");
    await expect(items).toHaveCount(10);
    for (const item of await items.all()) {
      await expect(item).toHaveText(/^\d{4}年\d{1,2}月\d{1,2}日.{6,}/);
      await expect(item.getByRole("link")).toHaveAttribute(
        "href",
        /^\/eclipses\/total-solar-eclipse-[\d-]{10}$/,
      );
    }
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section.getByRole("slider")).toHaveCount(0);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
  await context.close();
});
