import { chromium, expect, test, type Page } from "@playwright/test";

const RESULT = "/birthday?date=1995-08-17&city=taipei";
const LIVE_FILES = /live-night|night-renderer|stars[\w-]*\.bin|milky-way-large|star-data/;
const LIVE_TIMEOUT = 30_000;

const getSection = (page: Page) => page.getByRole("region", { name: "站在那晚的星空下" });
const getSlider = (page: Page) => getSection(page).getByRole("slider", { name: "那晚的時刻" });
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(RESULT);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect(getSlider(page)).toBeVisible();
}

test("birth_night_starts_at_sunset_and_plays_on", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page);
  const slider = getSlider(page);
  const getMinutes = async () => Number(await slider.inputValue());
  await slider.scrollIntoViewIfNeeded();
  // 第一次看到時由日落播到星圖的時刻
  await expect(slider).toHaveAttribute("aria-valuetext", "21:00", { timeout: LIVE_TIMEOUT });
  await expect(getButton(page, "播放")).toBeVisible();

  const chart = await getMinutes();
  await getButton(page, "播放").click();
  await expect.poll(getMinutes).toBeGreaterThan(chart);
  await getButton(page, "暫停").click();
  await expect(getButton(page, "播放")).toBeVisible();

  await slider.fill("0");
  await expect(slider).toHaveAttribute("aria-valuetext", /^18:2\d$/);
  expect(errors).toEqual([]);
});

test("birth_night_turns_to_what_the_visitor_picks", async ({ page }) => {
  await openLive(page);
  const section = getSection(page);
  // 文字列出的時刻與方向，和按下後看到的相同
  const jupiter = section.locator("dl > div").filter({ hasText: "木星" });
  const [, time, direction] = (await jupiter.innerText()).match(/(\d\d:\d\d) 最高，在(.+?)方/)!;
  await getButton(page, "木星").click();
  await expect(getSlider(page)).toHaveAttribute("aria-valuetext", time, { timeout: LIVE_TIMEOUT });
  // 預留高度用的那一份看不見
  const facing = section.getByText(/^\d\d:\d\d往.+看$/).filter({ visible: true });
  await expect(facing).toHaveText(`${time}往${direction}看`);

  const before = await facing.innerText();
  await section.getByRole("application").focus();
  for (let press = 0; press < 15; press += 1) await page.keyboard.press("ArrowRight");
  await expect(facing).not.toHaveText(before);

  // 橫向拖曳也能轉頭
  const turned = await facing.innerText();
  const box = (await section.getByRole("application").boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 40, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 340, y, { steps: 5 });
  await page.mouse.up();
  await expect(facing).not.toHaveText(turned);
});

test("birth_night_keeps_the_layout_still", async ({ page }) => {
  for (const [path, size] of [
    [RESULT, { width: 320, height: 700 }],
    [`/en${RESULT}`, { width: 390, height: 844 }],
  ] as const) {
    test.slow();
    await page.setViewportSize(size);
    await chooseEffects(page, "on");
    await page.goto(path);
    const section = page.locator("section[aria-labelledby=night-title]");
    const getHeight = () => section.evaluate((element) => element.getBoundingClientRect().height);
    const before = await getHeight();
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByRole("slider")).toBeVisible({ timeout: LIVE_TIMEOUT });
    expect(await getHeight()).toBe(before);
    await section.getByRole("button").nth(1).click();
    await page.waitForTimeout(1000);
    expect(await getHeight()).toBe(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
  }
});

test("birth_night_waits_until_the_page_has_loaded", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await chooseEffects(page, "on");
  await page.goto("/birthday");
  await page.waitForLoadState("networkidle");
  // 還沒輸入生日時沒有這一段
  await expect(getSection(page)).toHaveCount(0);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
});

test("still_birth_night_without_effects_or_javascript", async ({ page, browser, baseURL }) => {
  const requests: string[] = [];
  await chooseEffects(page, "off");
  page.on("request", (request) => requests.push(request.url()));
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  for (const current of [page, await context.newPage()]) {
    await current.goto(RESULT);
    const section = getSection(current);
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(/^這是 21:00 往.+看的樣子。$/)).toBeVisible();
    await expect(section.getByText(/最高，在.+方，仰角 \d+ 度。/).first()).toBeVisible();
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section.getByRole("slider")).toHaveCount(0);
  }
  await page.waitForLoadState("networkidle");
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
  await context.close();
});

test("birth_night_stays_still_without_webgl", async ({ baseURL }) => {
  const browser = await chromium.launch({
    args: ["--disable-gpu", "--disable-3d-apis"],
  });
  const page = await browser.newPage({ baseURL });
  await chooseEffects(page, "on");
  await page.goto(RESULT);
  const section = getSection(page);
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator("[data-unavailable]")).toHaveCount(1, { timeout: LIVE_TIMEOUT });
  await expect(section.getByText(/^這是 21:00 往.+看的樣子。$/)).toBeVisible();
  await expect(section.getByRole("slider")).toHaveCount(0);
  await browser.close();
});
