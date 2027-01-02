import { chromium, expect, test, type Page } from "@playwright/test";

const LIVE_TIMEOUT = 30_000;
const PATH = "/meteor-showers";

const getSection = (page: Page) => page.getByRole("region", { name: "流星雨從哪裡來" });
// 預留高度用的那一份看不見
const getSlider = (page: Page) =>
  getSection(page).getByRole("slider", { name: "日期" }).filter({ visible: true });
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true }).filter({ visible: true });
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

test("shower_buttons_move_earth_to_the_dust_trail", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  for (const [name, date, parent, speed] of [
    ["英仙座", /年8月1[2-4]日/, "斯威夫特-塔特爾彗星", "59"],
    ["寶瓶座 η", /年5月[5-7]日/, "哈雷彗星", "66"],
    ["獵戶座", /年10月2[0-3]日/, "哈雷彗星", "66"],
    ["雙子座", /年12月1[3-5]日/, "小行星法厄同", "35"],
  ] as const) {
    await getButton(page, name).click();
    await expect(getButton(page, name)).toHaveAttribute("aria-pressed", "true", {
      timeout: 60_000,
    });
    await expect(getText(page, date)).toBeVisible({ timeout: 60_000 });
    await expect(getText(page, `地球正穿過${parent}留下的塵埃`)).toContainText(`${speed} 公里`);
  }

  // 拖到最前面：還沒到第一場
  await getSlider(page).fill("0");
  await expect(getText(page, "20 天後流星最多")).toBeVisible();
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await getSlider(page).inputValue())).toBeGreaterThan(3);
  expect(errors).toEqual([]);
});

test("beside_earth_dust_can_be_paused_and_dragging_the_date_goes_back", async ({ page }) => {
  await openLive(page);
  await getButton(page, "到地球旁邊").click();
  await getButton(page, "獅子座").click();
  await expect(getText(page, "坦普爾-塔特爾彗星的塵埃從同一個方向飛來")).toContainText("71 公里");
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();
  await expect(getButton(page, "到地球旁邊")).toHaveAttribute("aria-pressed", "true");

  await getSlider(page).fill("60");
  await expect(getButton(page, "看整年")).toHaveAttribute("aria-pressed", "true");
  await expect(getSection(page).getByText("太陽", { exact: true })).toBeVisible();
});

test("picture_stays_without_a_gap_when_the_live_streams_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/live-streams-|live-streams\.tsx/, (route) => route.abort());
  await page.goto(PATH);
  await expect(getText(page, /^八月中的內太陽系/)).toBeVisible();
  // 預留給控制項的高度收起來，圖說下方就是七場的清單
  // 預留的那一份本來就看不見，要看外層收起來了沒有
  await expect(getSection(page).locator("div:has(> [inert])")).toBeHidden();
  await expect
    .poll(async () => {
      const still = await getText(page, /^八月中的內太陽系/).boundingBox();
      const showers = await getSection(page).getByRole("list").boundingBox();
      return showers!.y - still!.y - still!.height;
    })
    .toBeLessThan(80);
});

test("streams_wait_until_the_page_has_loaded", async ({ page }) => {
  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-streams\.tsx|stream-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts.length).toBeGreaterThanOrEqual(2);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("streams_keep_the_layout_on_every_width_and_with_enlarged_text", async ({ baseURL }) => {
  test.slow();
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    for (const path of ["", "/en"]) {
      await page.goto(`${path}${PATH}`);
      const section = page.locator('section[aria-labelledby="streams-title"]');
      await section.evaluate((node) => node.scrollIntoView());
      const slider = section.getByRole("slider").filter({ visible: true });
      await expect(slider).toBeVisible({ timeout: LIVE_TIMEOUT });
      // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
      await page.addStyleTag({ content: "canvas { display: none; }" });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 600 });
        for (const day of ["0", "20", "60", "131", "200", "9999"]) {
          await slider.fill(day === "9999" ? (await slider.getAttribute("max"))! : day);
          const label = `${path} ${width} ${fontSize} ${day}`;
          const [reserved, needed] = await section
            .locator("div:has(> div > input[type=range])")
            .evaluateAll((nodes) =>
              nodes.map((node) => {
                const controls = node.parentElement!.parentElement!;
                return controls.getBoundingClientRect().height;
              }),
            );
          expect(needed, label).toBeLessThanOrEqual(reserved);
        }
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(scrollWidth, `${path} ${width} ${fontSize}`).toBeLessThanOrEqual(width);
      }
    }
    await browser.close();
  }
});

test("streams_are_still_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(PATH, { waitUntil: "load" });
    const section = getSection(current);
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(/^八月中的內太陽系/)).toBeVisible();
    const showers = section.getByRole("listitem");
    await expect(showers).toHaveCount(7);
    await expect(showers.filter({ hasText: "英仙座流星雨" })).toContainText("斯威夫特-塔特爾彗星");
    await expect(showers.filter({ hasText: "雙子座流星雨" })).toContainText(/12月1[3-5]日/);
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section.getByRole("slider")).toHaveCount(0);
    await expect
      .poll(() => section.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(600);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => /stream-renderer|live-streams\.tsx/.test(url))).toEqual([]);
  await context.close();
});
