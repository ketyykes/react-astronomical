import { chromium, expect, type Page, test } from "@playwright/test";

// 台北 2027/1/1 21:00，最亮的是天狼星
const EVENING = "/sky?date=2027-01-01&time=21%3A00";
const LIVE_FILES = /dome-renderer|stars[\w-]*\.bin|milky-way-large/;
const LIVE_TIMEOUT = 40_000;

const getSection = (page: Page) => page.getByRole("region", { name: "站在這裡抬頭看" });
// 後面還有一份給螢幕閱讀器的
const getFacing = (page: Page) =>
  getSection(page)
    .getByText(/往.+看$/)
    .first();
const getButton = (page: Page, name: string) =>
  getSection(page).getByRole("button", { name, exact: true });
const getTime = (page: Page) => getSection(page).getByText(/^\d+月\d+日 \d\d:\d\d$/);

function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path = EVENING) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getSection(page).locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

/** 拖曳滑桿：往後移動幾分鐘 */
function dragBy(page: Page, name: string, minutes: number) {
  return page.getByRole("slider", { name, exact: true }).evaluate((element, step) => {
    const input = element as HTMLInputElement;
    const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
    set!.call(input, String(input.valueAsNumber + step * 60_000));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, minutes);
}

test("visitor_looks_around_the_sky", async ({ page }) => {
  const errors = collectErrors(page);
  await openLive(page);
  await expect(getFacing(page)).toContainText("往東南看");
  await getButton(page, "西").click();
  await expect(getFacing(page)).toContainText("往西看", { timeout: LIVE_TIMEOUT });
  await getButton(page, "頭頂").click();
  await expect(getFacing(page)).toContainText("往頭頂看", { timeout: LIVE_TIMEOUT });
  await getButton(page, "南").click();
  await expect(getFacing(page)).toContainText("往南看", { timeout: LIVE_TIMEOUT });

  const sky = getSection(page).getByRole("application");
  await sky.focus();
  for (let press = 0; press < 12; press += 1) await page.keyboard.press("ArrowRight");
  await expect(getFacing(page)).toContainText("往西南看");
  // 橫向拖曳也能轉頭
  const box = (await sky.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 330, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 30, y, { steps: 5 });
  await page.mouse.up();
  await expect(getFacing(page)).not.toContainText("往西南看");
  expect(errors).toEqual([]);
});

test("time_is_shared_with_the_top_of_the_page", async ({ page }) => {
  await openLive(page);
  const title = page.getByRole("heading", { level: 1 });
  await expect(getTime(page)).toHaveText("1月1日 21:00");
  await dragBy(page, "這片天空的時刻", 120);
  await expect(getTime(page)).toHaveText("1月1日 23:00");
  await expect(title).toContainText("23:00");
  await expect(page).toHaveURL(/time=23%3A00/);
  // 由上方拖曳也一樣
  await dragBy(page, "拖曳時間", -60);
  await expect(getTime(page)).toHaveText("1月1日 22:00");
  await dragBy(page, "拖曳時間", 60);

  await getButton(page, "讓天空轉動").click();
  await expect(getTime(page)).not.toHaveText("1月1日 23:00");
  await getButton(page, "停在這一刻").click();
  await expect(page.getByRole("button", { name: "播放" })).toBeVisible();
});

test("daytime_sky_is_blue_without_stars", async ({ page }) => {
  await openLive(page, "/sky?date=2027-01-01&time=12%3A00");
  const section = getSection(page);
  await expect(getFacing(page)).toContainText("往南看");
  await expect(section.locator("[data-kind=star], [data-kind=constellation]")).toHaveCount(0);
  await expect(section.getByText("金星", { exact: true })).toHaveCount(0);
  await expect(section.getByText("南", { exact: true }).first()).toBeVisible();
  // 抬頭之後，離太陽遠的那一角是藍的
  const sky = section.getByRole("application");
  await expect
    .poll(
      async () => {
        const image = (await sky.screenshot()).toString("base64");
        return page.evaluate(async (source) => {
          const blob = await (await fetch(`data:image/png;base64,${source}`)).blob();
          const bitmap = await createImageBitmap(blob);
          const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!;
          context.drawImage(bitmap, 0, 0);
          const [red, , blue] = context.getImageData(20, bitmap.height * 0.3, 1, 1).data;
          return blue - red;
        }, image);
      },
      { timeout: LIVE_TIMEOUT },
    )
    .toBeGreaterThan(40);
});

test("another_city_or_day_starts_from_its_own_direction", async ({ page }) => {
  await chooseEffects(page, "off");
  await page.goto(EVENING, { waitUntil: "networkidle" });
  const slider = getSection(page).getByRole("slider");
  await page.getByLabel("觀測城市").selectOption("sydney");
  await expect(page).toHaveURL(/city=sydney/);
  await expect(getFacing(page)).toContainText("往東看");
  // 下載恆星資料後，方向不會自己改變
  await slider.hover();
  await page.waitForLoadState("networkidle");
  await expect(getFacing(page)).toContainText("往東看");

  await page.getByLabel("日期", { exact: true }).fill("2027-01-05");
  await page.getByLabel("時刻", { exact: true }).fill("15:00");
  await expect(page).toHaveURL(/2027-01-05&time=15%3A00/);
  await expect(getTime(page)).toHaveText("1月5日 15:00");
  // 南半球的夏天下午，太陽在西北西
  await expect(getFacing(page)).toContainText("往西看");

  // 自己轉過頭之後，換城市維持同一個方向
  await getButton(page, "北").click();
  await page.getByLabel("觀測城市").selectOption("taipei");
  await expect(page).not.toHaveURL(/city=sydney/);
  await expect(getFacing(page)).toContainText("往北看");
});

test("failed_star_data_is_explained", async ({ page }) => {
  await chooseEffects(page, "off");
  await page.route(/\/star-data[-.]/, (route) => route.abort());
  await page.goto(EVENING, { waitUntil: "networkidle" });
  await expect(getSection(page).getByRole("alert")).toHaveCount(0);
  await getButton(page, "西").click();
  await expect(getSection(page).getByRole("alert")).toContainText("沒有下載到恆星資料");
  await expect(getFacing(page)).toContainText("往東南看");
});

test("without_effects_the_still_sky_follows_the_visitor", async ({ page }) => {
  const errors = collectErrors(page);
  await chooseEffects(page, "off");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(EVENING, { waitUntil: "networkidle" });
  const section = getSection(page);
  await section.scrollIntoViewIfNeeded();
  // 標在天空上的名稱，不是清單裡的
  const getName = (name: string) => section.locator("[data-kind]").getByText(name, { exact: true });
  await expect(getName("天狼星")).toBeVisible();
  await getButton(page, "西").click();
  await expect(getFacing(page)).toContainText("往西看");
  await expect(getName("天狼星")).toHaveCount(0);
  await expect(getName("土星")).toBeVisible();
  await getButton(page, "頭頂").click();
  await expect(getFacing(page)).toContainText("往頭頂看");
  expect(errors).toEqual([]);
  await expect(section.locator("canvas")).toHaveCount(0);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
});

test("live_sky_waits_until_it_is_near", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(EVENING, { waitUntil: "networkidle" });
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
});

test("still_sky_stays_when_the_live_one_cannot_load", async ({ page }) => {
  await chooseEffects(page, "on");
  await page.route(/milky-way-large/, (route) => route.abort());
  await page.goto(EVENING, { waitUntil: "load" });
  await getSection(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await getButton(page, "西").click();
  await expect(getFacing(page)).toContainText("往西看");
  await expect(getSection(page).locator("canvas")).toHaveCount(0);
});

test("layout_stays_put_in_every_direction_and_with_enlarged_text", async ({ baseURL }) => {
  const browser = await chromium.launch({ args: ["--blink-settings=defaultFontSize=24"] });
  for (const path of [EVENING, `/en${EVENING}`]) {
    for (const width of [320, 390, 600, 1440]) {
      const page = await browser.newPage({ baseURL, viewport: { width, height: 900 } });
      await chooseEffects(page, "off");
      await page.goto(path, { waitUntil: "networkidle" });
      const section = page.locator('section[aria-labelledby="look-up-title"]');
      const before = await section.evaluate((element) => element.clientHeight);
      const buttons = section.getByRole("button");
      for (let index = 0; index < 5; index += 1) {
        await buttons.nth(index).click();
        expect(await section.evaluate((element) => element.clientHeight), `${path} ${width}`).toBe(
          before,
        );
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${path} ${width}`).toBeLessThanOrEqual(0);
      await page.close();
    }
  }
  await browser.close();
});

test.describe("without_javascript", () => {
  test.use({ javaScriptEnabled: false });

  test("still_sky_and_text_are_readable", async ({ page }) => {
    await page.goto(EVENING);
    const section = getSection(page);
    await expect(getFacing(page)).toContainText("往東南看");
    await expect(section.locator("[data-kind]").getByText("天狼星")).toBeVisible();
    await expect(section.getByText(/月亮放大 5 倍/)).toBeVisible();
    await expect(section.getByRole("button")).toHaveCount(0);
  });
});
