import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_TIMEOUT = 30_000;
const PATH = "/launches";

const getSection = (page: Page) => page.getByRole("region", { name: "跟著福衛五號上太空" });
// 預留高度用的那一份看不見
const getSlider = (page: Page) =>
  getSection(page).getByRole("slider", { name: "起飛後的時刻" }).filter({ visible: true });
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name }).filter({ visible: true });
const getText = (page: Page, text: string | RegExp) =>
  getSection(page).getByRole("paragraph").filter({ hasText: text }).filter({ visible: true });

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
  await getSection(page).evaluate((node) => node.scrollIntoView());
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("rocket_lifts_off_and_follows_the_slider", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getSlider(page);
  // 自動播到離開發射台
  await expect(slider).toHaveValue("30", { timeout: 90_000 });
  await expect(getText(page, "起飛後 30 秒")).toBeVisible();
  await expect(getText(page, "第一節推進")).toBeVisible();

  for (const [time, phase, altitude] of [
    ["-5", "等待起飛", "0.0 公里"],
    ["155", "第一節分離", "94 公里"],
    ["300", "第二節推進", "325 公里"],
    ["558", "關掉引擎滑行", "725 公里"],
    ["700", "衛星分離", "725 公里"],
  ]) {
    await slider.fill(time);
    await expect(getText(page, phase)).toBeVisible();
    const altitudes = getSection(page).getByRole("definition").filter({ visible: true });
    await expect(altitudes.first()).toHaveText(altitude);
  }
  // 播到最後再按播放，由頭開始
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(600);
  expect(errors).toEqual([]);
});

test("stage_buttons_play_through_the_separation", async ({ page }) => {
  await openLive(page);
  await getButton(page, "第一節分離").click();
  // 跳到分離前再播過去，看得到兩節分開
  await expect(getSlider(page)).toHaveValue("166", { timeout: 90_000 });
  await expect(getText(page, "起飛後 2 分 46 秒")).toBeVisible();
});

test("picture_stays_without_a_gap_when_the_live_ride_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/live-ride-|live-ride\.tsx/, (route) => route.abort());
  await page.goto(PATH);
  await expect(getText(page, "圖中是起飛 2 分多鐘後")).toBeVisible();
  // 預留給控制項的高度收起來，圖說下方就是五個階段
  // 預留的那一份本來就看不見，要看外層收起來了沒有
  await expect(getSection(page).locator("div:has(> [inert])")).toBeHidden();
  await expect
    .poll(async () => {
      const still = await getText(page, "圖中是起飛 2 分多鐘後").boundingBox();
      const stages = await getSection(page).getByRole("list").boundingBox();
      return stages!.y - still!.y - still!.height;
    })
    .toBeLessThan(80);
});

test("ride_waits_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-ride\.tsx|ride-renderer|ground-\w+\.webp/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts.length).toBeGreaterThanOrEqual(6);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("ride_keeps_the_layout_on_every_width_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of ["", "/en"]) {
      await page.goto(`${path}${PATH}`);
      const section = page.locator('section[aria-labelledby="ride-title"]');
      await section.evaluate((node) => node.scrollIntoView());
      const slider = section.getByRole("slider").filter({ visible: true });
      await expect(slider).toBeVisible({ timeout: LIVE_TIMEOUT });
      // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
      await page.addStyleTag({ content: "canvas { display: none; }" });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        for (const time of ["-8", "59", "157", "358", "658", "699"]) {
          await slider.fill(time);
          const label = `${path} ${width} ${fontSize} ${time}`;
          const [reserved, needed] = await section
            .locator("div:has(> p + p + dl)")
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

test("ride_is_still_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(PATH, { waitUntil: "load" });
    const section = getSection(current);
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(/^圖中是起飛 2 分多鐘後/)).toBeVisible();
    const stages = section.getByRole("listitem");
    await expect(stages).toHaveCount(5);
    await expect(stages.nth(1)).toContainText("起飛後 2 分 35 秒");
    await expect(stages.nth(1)).toContainText("高度 94 公里");
    await expect(stages.nth(3)).toContainText("速度 每秒 7.58 公里");
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section.getByRole("slider")).toHaveCount(0);
    await expect
      .poll(() => section.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(600);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => /ride-renderer|live-ride\.tsx|ground-/.test(url))).toEqual([]);
  await context.close();
});
