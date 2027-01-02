import { chromium, expect, type Page, test } from "@playwright/test";

const LIVE_TIMEOUT = 40_000;
const PATH = "/mars-landings";
const LIVE_FILES = /live-sunset|sol-renderer/;

const getSection = (page: Page) => page.locator('section[aria-labelledby="sunset-title"]');
// 預留高度用的那一份看不見
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true }).filter({ visible: true });
const getSlider = (page: Page) => getSection(page).getByRole("slider").filter({ visible: true });
const getText = (page: Page, text: RegExp) =>
  getSection(page).getByText(text).filter({ visible: true });
const getHour = async (page: Page) => Number(await getSlider(page).inputValue());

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

test("visitor_watches_one_martian_day", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  await expect(getSection(page).getByRole("heading")).toHaveText("站在毅力號的登陸地點看日落");

  await getSlider(page).fill("12");
  await expect(getText(page, /^當地太陽時 12:00$/)).toBeVisible();
  await expect(getText(page, /^太陽(接近頭頂，|在.+方 )\d+° 高。$/)).toBeVisible();
  await getSlider(page).fill("0");
  await expect(getText(page, /^太陽在.+方的地平線下 \d+°。$/)).toBeVisible();

  // 跳到日落，停在地平線上
  await getButton(page, "日落").click();
  await expect(getText(page, /^太陽在(西|西北|西南)方的地平線上。$/)).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  const before = await getHour(page);
  await getButton(page, "播放").click();
  await expect.poll(() => getHour(page), { timeout: LIVE_TIMEOUT }).toBeGreaterThan(before);
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();
  expect(errors).toEqual([]);
});

test("choosing_a_mission_changes_the_place", async ({ page }) => {
  await openLive(page);
  await getSlider(page).fill("12");
  const noon = getText(page, /^太陽.+\d+°( 高)?。$/);
  const before = await noon.textContent();
  await page
    .getByRole("region", { name: "火星登陸任務" })
    .getByRole("link", { name: "鳳凰號", exact: true })
    .click();
  // 鳳凰號靠近北極，有些季節沒有日落
  await expect(getSection(page).getByRole("heading")).toHaveText(
    /^站在鳳凰號的登陸地點看(日落|天空)$/,
  );
  // 換過去後先播那裡的日落，再停在中午比較太陽的高度
  await getSlider(page).fill("12");
  await expect(getText(page, /^當地太陽時 12:00$/)).toBeVisible();
  await expect(noon).not.toHaveText(before!);
});

test("visitor_can_look_around_with_the_keyboard", async ({ page }) => {
  await openLive(page);
  await getSlider(page).fill("12");
  const stage = getSection(page).locator("canvas");
  const view = getSection(page).getByRole("application");
  // 截圖會拍到焦點框與淡入，先取得焦點，等畫面不再變化
  await view.focus();
  let before = await stage.screenshot();
  await expect
    .poll(
      async () => {
        const previous = before;
        before = await stage.screenshot();
        return before.equals(previous);
      },
      { timeout: LIVE_TIMEOUT },
    )
    .toBe(true);
  await view.press("ArrowRight");
  await view.press("ArrowRight");
  await expect.poll(async () => (await stage.screenshot()).equals(before)).toBe(false);
});

test("drawing_stays_without_a_gap_when_the_live_view_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/live-sunset-|live-sunset\.tsx/, (route) => route.abort());
  await page.goto(PATH);
  await expect(getSection(page).getByRole("img")).toBeVisible();
  // 預留的那一份本來就看不見，要看外層收起來了沒有
  await expect(getSection(page).locator("div:has(> [inert] input)")).toBeHidden();
  await expect(getText(page, /^當地太陽時 \d\d:\d\d$/)).toBeVisible();
});

test("live_view_waits_until_the_page_has_loaded_and_the_visitor_gets_near", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.setViewportSize({ width: 390, height: 300 });
  await chooseEffects(page, "on");
  await page.goto(PATH, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  expect(requests.filter((url) => /sol-renderer/.test(url))).toEqual([]);

  await openLive(page);
  const { loaded, starts } = await page.evaluate(() => ({
    loaded: performance
      .getEntriesByType("navigation")
      .map((entry) => (entry as PerformanceNavigationTiming).loadEventStart)[0],
    starts: performance
      .getEntriesByType("resource")
      .filter(({ name }) => /live-sunset|sol-renderer/.test(name))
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
      for (const site of ["perseverance", "phoenix", "opportunity"]) {
        await page.goto(`${path}${PATH}?site=${site}`);
        await getSection(page).evaluate((node) => node.scrollIntoView());
        await expect(getSlider(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
        // 只量版面，不必畫；沒有顯示卡的測試環境才跑得完
        await page.addStyleTag({ content: "canvas { display: none; }" });
        for (const width of [320, 390, 768, 1440]) {
          await page.setViewportSize({ width, height: 600 });
          const heights = new Set<number>();
          for (const hour of ["0", "6", "12", "20"]) {
            await getSlider(page).fill(hour);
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
    await expect(getSection(current).getByRole("img")).toHaveAccessibleName(/^示意圖：火星的日落/);
    // 靜態的文字是日落那一刻
    await expect(getText(current, /^太陽在西(北|南)?方的地平線上。$/)).toBeVisible();
    await expect(getText(current, /（世界時）$/)).toBeVisible();
    await expect(getText(current, /^這個火星日 \d\d:\d\d 日出、\d\d:\d\d 日落。/)).toBeVisible();
    await expect(getSection(current).getByRole("button")).toHaveCount(0);
    await expect(getSection(current).getByRole("slider")).toHaveCount(0);
  }
  await page.waitForTimeout(800);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
  await context.close();
});
