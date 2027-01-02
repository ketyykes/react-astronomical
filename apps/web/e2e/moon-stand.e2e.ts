import { chromium, expect, type Page, test } from "@playwright/test";

const LIVE_TIMEOUT = 40_000;
const PATH = "/moon-landings";
const LIVE_FILES = /live-stand|stand-renderer|night[\w-]*\.webp/;

const getSection = (page: Page) => page.locator('section[aria-labelledby="stand-title"]');
// 預留高度用的那一份看不見
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true }).filter({ visible: true });
const getSlider = (page: Page) => getSection(page).getByRole("slider").filter({ visible: true });
const getText = (page: Page, text: RegExp) =>
  getSection(page).getByText(text).filter({ visible: true });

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

test("visitor_looks_at_the_earth_through_one_lunar_day", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  await expect(getSection(page).getByRole("heading")).toHaveText(
    "站在阿波羅 11 號的登陸地點看地球",
  );
  // 退後到看四周之後，地球標著名稱
  await expect(getSection(page).getByText("地球", { exact: true })).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  await expect(getButton(page, "看四周")).toHaveAttribute("aria-pressed", "true");

  // 阿波羅 11 號在地球正下方的東邊，地球一直在西方高處
  const altitudes: number[] = [];
  const suns = new Set<boolean>();
  for (const days of ["0", "5", "10", "15", "20", "25"]) {
    await getSlider(page).fill(days);
    const text = await getText(page, /^地球在/).textContent();
    const [, altitude] = /^地球在西(?:北|南)?方 (\d+)° 高，亮面 \d+%。$/.exec(text!)!;
    altitudes.push(Number(altitude));
    suns.add((await getText(page, /^太陽.+/).textContent()) === "太陽在地平線下，這裡是晚上。");
  }
  expect(Math.max(...altitudes) - Math.min(...altitudes)).toBeLessThan(20);
  expect(suns.size).toBe(2);

  await getButton(page, "看地球").click();
  await expect(getButton(page, "看地球")).toHaveAttribute("aria-pressed", "true");
  const before = Number(await getSlider(page).inputValue());
  await getButton(page, "播放").click();
  await expect.poll(async () => Number(await getSlider(page).inputValue())).toBeGreaterThan(before);
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();
  expect(errors).toEqual([]);
});

test("choosing_a_mission_changes_the_place", async ({ page }) => {
  await openLive(page);
  const mission = page
    .getByRole("region", { name: "月球登陸任務" })
    .getByRole("link", { name: "嫦娥四號", exact: true });
  await mission.click();
  await expect(getSection(page).getByRole("heading")).toHaveText("站在嫦娥四號的登陸地點抬頭看");
  // 背面看不到地球
  await expect(getText(page, /這一面永遠背對地球/)).toBeVisible();
  await expect(getText(page, /^太陽.+/)).toBeVisible();
  await expect(getText(page, /^地球(在|接近|這時|$)/)).toHaveCount(0);
  await expect(getButton(page, "看地球")).toHaveCount(0);
  await expect(getButton(page, "播放")).toBeVisible();
});

test("earth_cannot_be_zoomed_in_while_it_is_below_the_horizon", async ({ page }) => {
  await openLive(page, `${PATH}?site=athena`);
  // 雅典娜號在南極附近，一個月裡總有幾天地球在地平線下
  const isBelow = () => getText(page, /^地球這時剛好在地平線下。$/).isVisible();
  for (let days = 0; days < 29 && !(await isBelow()); days += 1) {
    await getSlider(page).fill(String(days));
  }
  await expect(getText(page, /^地球這時剛好在地平線下。$/)).toBeVisible();
  await expect(getButton(page, "看地球")).toBeDisabled();
});

test("visitor_can_look_around", async ({ page }) => {
  await openLive(page);
  const label = getSection(page).getByText("地球", { exact: true });
  await expect(label).toBeVisible({ timeout: LIVE_TIMEOUT });
  const view = getSection(page).getByRole("application");
  // 等退後結束，名稱不再移動
  let last = -1;
  await expect
    .poll(
      async () => {
        const { x, y } = (await label.boundingBox())!;
        const isStill = x + y === last;
        last = x + y;
        return isStill;
      },
      { timeout: LIVE_TIMEOUT, intervals: [1000] },
    )
    .toBe(true);
  const before = (await label.boundingBox())!;
  await view.press("ArrowRight");
  await expect.poll(async () => (await label.boundingBox())!.x).toBeLessThan(before.x - 5);
});

test("drawing_stays_without_a_gap_when_the_live_view_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/live-stand-|live-stand\.tsx/, (route) => route.abort());
  await page.goto(PATH);
  await expect(getSection(page).getByRole("img")).toBeVisible();
  // 預留的那一份本來就看不見，要看外層收起來了沒有
  await expect(getSection(page).locator("div:has(> [inert] input)")).toBeHidden();
  await expect(getText(page, /^地球在/)).toBeVisible();
});

test("live_view_waits_until_the_page_has_loaded_and_the_visitor_gets_near", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.setViewportSize({ width: 390, height: 300 });
  await chooseEffects(page, "on");
  await page.goto(PATH, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  expect(requests.filter((url) => /stand-renderer|night[\w-]*\.webp/.test(url))).toEqual([]);

  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-stand|stand-renderer/.test(name))
      .map(({ startTime }) => startTime),
  }));
  expect(starts.length).toBeGreaterThanOrEqual(2);
  expect(Math.min(...starts)).toBeGreaterThan(loaded);
});

test("controls_keep_the_layout_on_every_width_and_with_enlarged_text", async ({ baseURL }) => {
  test.setTimeout(300_000);
  for (const fontSize of [16, 24]) {
    const browser = await chromium.launch({
      args: [`--blink-settings=defaultFontSize=${fontSize}`],
    });
    const page = await browser.newPage({ baseURL });
    await chooseEffects(page, "on");
    const shown = new Map<string, number>();
    for (const path of ["", "/en"]) {
      for (const site of ["apollo-11", "athena", "change-4", "chandrayaan-3", "surveyor-6"]) {
        await page.goto(`${path}${PATH}?site=${site}`);
        await getSection(page).evaluate((node) => node.scrollIntoView());
        await expect(getSlider(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
        // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
        await page.addStyleTag({ content: "canvas { display: none; }" });
        for (const width of [320, 390, 768, 1440]) {
          await page.setViewportSize({ width, height: 600 });
          const heights = new Set<number>();
          for (const days of ["0", "8", "16", "24"]) {
            await getSlider(page).fill(days);
            heights.add(
              await getSection(page).evaluate((node) =>
                Math.round(node.getBoundingClientRect().height),
              ),
            );
          }
          expect([...heights], `${path} ${site} ${width} ${fontSize}`).toHaveLength(1);
          // 換任務時下方的清單也不動
          const key = `${path} ${width}`;
          const [height] = heights;
          expect(height, `${key} ${site} ${fontSize}`).toBe(shown.get(key) ?? height);
          shown.set(key, height);
          const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
          expect(scrollWidth, `${path} ${width} ${fontSize}`).toBeLessThanOrEqual(width);
        }
      }
    }
    await browser.close();
  }
});

test("view_is_a_drawing_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "off");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(PATH, { waitUntil: "load" });
    await getSection(current).scrollIntoViewIfNeeded();
    await expect(getSection(current).getByRole("img")).toHaveAccessibleName(
      /^示意圖：月面上方的地球/,
    );
    await expect(getText(current, /^地球在西(北|南)?方 \d+° 高，亮面 \d+%。$/)).toBeVisible();
    await expect(getText(current, /（世界時）$/)).toBeVisible();
    await expect(getSection(current).getByRole("button")).toHaveCount(0);
    await expect(getSection(current).getByRole("slider")).toHaveCount(0);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
  await context.close();
});
