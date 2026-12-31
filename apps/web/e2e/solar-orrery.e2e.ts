import { expect, test, type Page } from "@playwright/test";

const PLANETS = ["水星", "金星", "地球", "火星", "木星", "土星", "天王星", "海王星"];
// 只供立體畫面使用的檔案
const ORRERY_FILES = /planets\/|mars-map|stars\.bin|milky-way\.webp|orrery-renderer/;
const LIVE_TIMEOUT = 30_000;
// 鏡頭從正上方放低、飛到行星旁都在這段時間內完成
const FLIGHT_TIMEOUT = 20_000;
const PATH = "/solar-system?date=2027-02-19";

const getMap = (page: Page) => page.getByRole("img", { name: /^太陽系俯瞰圖/ });
const getStage = (page: Page) => page.getByRole("application", { name: /^立體太陽系/ });
const getLabel = (page: Page, name: string) =>
  getMap(page).getByText(name, { exact: true }).filter({ visible: true });
/** 立體畫面上的名稱 */
const getLiveLabel = (page: Page, name: string) =>
  page.getByTestId("live-labels").getByText(name, { exact: true }).filter({ visible: true });
const getTime = (page: Page) => page.getByRole("region", { name: "選擇日期" }).getByRole("time");

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

function collectFiles(page: Page) {
  const files: string[] = [];
  page.on("request", (request) => {
    if (ORRERY_FILES.test(request.url())) files.push(request.url());
  });
  return files;
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function getLabelBox(page: Page, name: string) {
  const box = await getLiveLabel(page, name).boundingBox();
  return { x: Math.round(box!.x), y: Math.round(box!.y) };
}

/** 等鏡頭停下來：名稱連續兩次都在同一個位置 */
async function waitForStillLabels(page: Page) {
  let last = "";
  await expect
    .poll(
      async () => {
        const now = JSON.stringify(await getLabelBox(page, "海王星"));
        const isStill = now === last;
        last = now;
        return isStill;
      },
      { timeout: FLIGHT_TIMEOUT, intervals: [1000] },
    )
    .toBe(true);
}

async function openOrrery(page: Page, path = PATH) {
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(path);
  await expect(getStage(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

test("orrery_replaces_map_without_layout_shift", async ({ page }) => {
  const errors = collectErrors(page);
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(PATH);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await expect(getStage(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  await waitForStillLabels(page);

  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  for (const name of PLANETS) await expect(getLiveLabel(page, name)).toBeVisible();
  // 俯瞰圖還在，只是看不見
  await expect(page.getByTestId("planet-mars")).toHaveCount(1);
  await expect(page.getByText(/大小放大過，自轉的速度/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Solar System Scope" })).toHaveAttribute(
    "href",
    "https://www.solarsystemscope.com/textures/",
  );
  expect(errors).toEqual([]);
});

test("orrery_turns_with_drag_and_arrow_keys", async ({ page }) => {
  await openOrrery(page);
  await waitForStillLabels(page);
  const start = await getLabelBox(page, "海王星");

  await getStage(page).focus();
  for (let press = 0; press < 5; press++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => getLabelBox(page, "海王星")).not.toEqual(start);
  await waitForStillLabels(page);
  const turned = await getLabelBox(page, "海王星");

  const box = (await getStage(page).boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, box.y + 60, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => getLabelBox(page, "海王星")).not.toEqual(turned);
  // 拖曳不算點行星
  await expect(page.getByRole("button", { name: "全景" })).toHaveAttribute("aria-pressed", "true");
});

test("close_up_matches_distance_table", async ({ page }) => {
  await openOrrery(page);
  const saturn = page.getByRole("button", { name: "土星", exact: true });
  await saturn.click();
  await expect(saturn).toHaveAttribute("aria-pressed", "true");

  const cells = page.getByRole("row", { name: /^土星/ }).getByRole("cell");
  const [distance, light] = await cells.allTextContents();
  await expect(page.getByText(`離地球 ${distance} 億公里，光要走 ${light}`)).toBeVisible();
  await expect(getLiveLabel(page, "海王星")).toHaveCount(0);

  await page.getByRole("button", { name: "地球", exact: true }).click();
  await expect(page.getByText(/^離太陽 1\.4\d 億公里，陽光要走 8 分 \d+ 秒$/)).toBeVisible();

  await page.getByRole("button", { name: "全景" }).click();
  // 鏡頭還在黃道圈裡面時不畫名稱與外圈，否則鏡頭後面的點會連成橫過畫面的線
  for (const name of PLANETS) await expect(getLiveLabel(page, name)).toBeVisible();
  const outline = await page.getByTestId("live-labels").locator("path").first().getAttribute("d");
  expect(outline).not.toMatch(/[ML]0 0[LZ]/);
});

test("tapping_planet_gets_closer", async ({ page }) => {
  await openOrrery(page);
  await waitForStillLabels(page);
  // 這一天海王星在它名稱的右上方
  const name = (await getLiveLabel(page, "海王星").boundingBox())!;
  await page.mouse.click(name.x + name.width + 14, name.y);
  await expect(page.getByRole("button", { name: "海王星" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("orrery_plays_and_survives_turning_effects_off", async ({ page }) => {
  await openOrrery(page);
  await waitForStillLabels(page);
  const start = await getLabelBox(page, "水星");
  await page.getByRole("button", { name: "播放" }).click();
  await expect.poll(() => getLabelBox(page, "水星")).not.toEqual(start);

  await page.getByRole("button", { name: "切換主題", includeHidden: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await expect(getStage(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "土星", exact: true })).toBeHidden();
  await expect(page.locator("canvas")).toHaveCount(0);
  for (const name of PLANETS) await expect(getLabel(page, name)).toHaveCount(1);
  // 播放不受影響
  const day = await getTime(page).getAttribute("datetime");
  await expect(getTime(page)).not.toHaveAttribute("datetime", day!);
});

test("static_map_needs_no_orrery_files", async ({ page }) => {
  await chooseEffects(page, "off");
  const files = collectFiles(page);
  await page.goto(PATH);
  await page.waitForLoadState("networkidle");
  for (const name of PLANETS) await expect(getLabel(page, name)).toHaveCount(1);
  await expect(getStage(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "全景" })).toBeHidden();
  await expect(page.getByText(/拖曳畫面或按方向鍵/)).toBeHidden();
  expect(files).toEqual([]);
});

test("map_stays_when_orrery_cannot_load", async ({ page }) => {
  await page.route(/saturn-ring/, (route) => route.abort());
  await chooseEffects(page, "on");
  const failed = page.waitForEvent("requestfailed", (request) => /saturn-ring/.test(request.url()));
  await page.goto(PATH);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await failed;
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  await expect(page.getByRole("button", { name: "全景" })).toBeHidden();
  await expect(getStage(page)).toHaveCount(0);
  await expect(page.getByTestId("planet-mars")).toBeVisible();
});

test("printing_uses_flat_map", async ({ page }) => {
  await openOrrery(page);
  await page.emulateMedia({ media: "print" });
  await expect(getStage(page)).toBeHidden();
  await expect(page.locator("canvas")).toBeHidden();
  for (const name of PLANETS) await expect(getLabel(page, name)).toHaveCount(1);
  // 紙是白的，文字要用深色
  for (const text of [
    page.getByRole("heading", { level: 1 }),
    getTime(page),
    page.getByRole("button", { name: "真實距離" }),
  ]) {
    await expect(text).toHaveCSS("color", "rgb(0, 0, 0)");
  }
});

test("orrery_controls_are_hidden_without_script", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PATH);
  await expect(page.getByTestId("planet-mars")).toBeVisible();
  await expect(page.getByRole("button", { name: "全景" })).toBeHidden();
  await expect(page.getByText(/拖曳畫面或按方向鍵/)).toBeHidden();
  await context.close();
});

test("swiping_up_on_the_orrery_scrolls_the_page", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  const page = await context.newPage();
  await openOrrery(page);
  await getStage(page).scrollIntoViewIfNeeded();
  const box = (await getStage(page).boundingBox())!;
  const before = await page.evaluate(() => scrollY);
  const client = await context.newCDPSession(page);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let move = 1; move <= 6; move++) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y - move * 25 }],
    });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 50);
  await expect(page.getByRole("button", { name: "全景" })).toHaveAttribute("aria-pressed", "true");
  await context.close();
});
