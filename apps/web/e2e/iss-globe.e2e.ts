import { expect, test, type Page } from "@playwright/test";

// 只供立體地球使用的檔案
const LIVE_FILES = /earth\/(day|night)|(day|night)-[\w-]+\.webp|earth-renderer/;
const LIVE_TIMEOUT = 30_000;

const getSection = (page: Page) => page.getByRole("region", { name: "太空站現在在哪裡" });
const getCanvas = (page: Page) => page.locator("#now canvas");
const getGlobe = (page: Page) => page.getByRole("application", { name: /立體地球/ });
const getMap = (page: Page) => getSection(page).getByRole("img", { name: /世界地圖/ });
const getAnswer = (page: Page) => page.getByTestId("iss-live-answer");

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

function collectFiles(page: Page) {
  const files: string[] = [];
  page.on("request", (request) => {
    if (LIVE_FILES.test(request.url())) files.push(request.url());
  });
  return files;
}

async function openGlobe(page: Page, path = "/iss?city=taipei#now") {
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(path);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

/** 平面地圖上太空站的位置 */
async function getMapX(page: Page) {
  const transform = (await page.getByTestId("iss-marker").getAttribute("transform"))!;
  return Number(transform.match(/[\d.]+/)![0]);
}

/** 切換動態特效 */
async function toggleEffects(page: Page) {
  await page.getByRole("button", { name: "切換主題", includeHidden: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "動態特效" }).click();
  await page.keyboard.press("Escape");
}

/** 立體地球上城市與太空站的相對位置；時刻不同就會不同 */
function getOffset(page: Page) {
  return page.locator("#now").evaluate((section) => {
    const [city, station] = ["globe-city", "globe-station"].map((id) =>
      section
        .querySelector(`[data-testid=${id}]`)!
        .getAttribute("transform")!
        .match(/-?[\d.]+/g)!
        .map(Number),
    );
    return [station[0] - city[0], station[1] - city[1]];
  });
}

for (const path of ["/iss", "/iss/tiangong"]) {
  test(`globe_appears_without_layout_shift (${path})`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    test.slow();
    await chooseEffects(page, "on");
    await page.goto(path);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.locator("#now").scrollIntoViewIfNeeded();
    await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });

    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    await expect(getGlobe(page)).toBeVisible();
    // 平面地圖仍在，太空站的光點不是實際大小要說明
    await expect(getMap(page)).toBeVisible();
    await expect(page.getByText(/光點.*放大/)).toBeVisible();
    await expect(page.getByTestId("globe-station")).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("playing_moves_time_and_map_then_returns_to_now", async ({ page }) => {
  await openGlobe(page);
  const section = getSection(page);
  const now = (await getAnswer(page).textContent())!;
  const x = await getMapX(page);
  // 前一份只給螢幕報讀器，不會變動
  const coordinates = section.locator("dd", { hasText: "°" }).last();
  const position = (await coordinates.textContent())!;

  await section.getByRole("button", { name: "播放接下來一圈" }).click();
  await expect(getAnswer(page)).toContainText("播放中");
  await expect.poll(async () => Math.abs((await getMapX(page)) - x)).toBeGreaterThan(30);
  await expect(getAnswer(page)).not.toHaveText(now);
  await expect(coordinates).not.toHaveText(position);

  await section.getByRole("button", { name: "回到現在" }).click();
  await expect(getAnswer(page)).not.toContainText("播放中");
  await expect.poll(async () => Math.abs((await getMapX(page)) - x)).toBeLessThan(20);
  await expect(section.getByRole("button", { name: "播放接下來一圈" })).toBeFocused();
});

test("playing_ends_after_one_orbit", async ({ page }) => {
  // 時間加快 10 倍，不必等 30 秒
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => request((time) => callback(time * 10));
  });
  await openGlobe(page);
  await getSection(page).getByRole("button", { name: "播放接下來一圈" }).click();
  await expect(getAnswer(page)).toContainText("播放中");
  await expect(getAnswer(page)).not.toContainText("播放中", { timeout: 20_000 });
  await expect(getSection(page).getByRole("button", { name: "播放接下來一圈" })).toBeVisible();
});

test("globe_shows_now_after_effects_return", async ({ page }) => {
  await openGlobe(page);
  await page.waitForTimeout(3500);
  const before = await getOffset(page);
  await getSection(page).getByRole("button", { name: "播放接下來一圈" }).click();
  await page.waitForTimeout(6000);
  await toggleEffects(page);
  await expect(getCanvas(page)).toHaveCount(0);
  await toggleEffects(page);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  await expect
    .poll(async () => {
      const after = await getOffset(page);
      return Math.hypot(after[0] - before[0], after[1] - before[1]);
    })
    .toBeLessThan(25);
});

test("chosen_effects_stay_on_slow_devices", async ({ page }) => {
  // 每一格都比上限慢
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      request((time) => {
        const end = performance.now() + 90;
        while (performance.now() < end);
        callback(time);
      });
  });
  await openGlobe(page);
  await page.waitForTimeout(8000);
  await expect(getCanvas(page)).toBeVisible();
  await expect(getGlobe(page)).toBeVisible();
});

test("globe_follows_pointer", async ({ page }) => {
  await openGlobe(page);
  await page.waitForTimeout(4000);
  const station = page.getByTestId("globe-station");
  const before = (await station.boundingBox())!;
  const box = (await getGlobe(page).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 6 });
  await page.mouse.up();
  // 地面跟著指標走；太空站不在正中央，移動得少一點
  await expect.poll(async () => (await station.boundingBox())!.x - before.x).toBeGreaterThan(36);
});

test("turning_back_from_pole_responds_at_once", async ({ page }) => {
  await openGlobe(page);
  await page.waitForTimeout(4000);
  const getY = async () => (await getOffset(page))[1];
  await getGlobe(page).focus();
  for (const [toPole, back] of [
    ["ArrowUp", "ArrowDown"],
    ["ArrowDown", "ArrowUp"],
  ]) {
    for (let count = 0; count < 50; count += 1) await page.keyboard.press(toPole);
    await page.waitForTimeout(500);
    const previous = await getY();
    await page.keyboard.press(back);
    await expect.poll(async () => Math.abs((await getY()) - previous)).toBeGreaterThan(1);
  }
});

test("printing_uses_flat_map", async ({ page }) => {
  await openGlobe(page);
  await page.emulateMedia({ media: "print" });
  await expect(getCanvas(page)).toBeHidden();
  await expect(getGlobe(page)).toBeHidden();
  await expect(getSection(page).getByRole("button")).toHaveCount(0);
  await expect(page.getByText(/光點.*放大/)).toBeHidden();
  await expect(getMap(page)).toBeVisible();
});

test("globe_turns_and_returns_to_station", async ({ page }) => {
  await openGlobe(page);
  const station = page.getByTestId("globe-station");
  const reset = getSection(page).getByRole("button", { name: "回到太空站" });
  const getX = async () => (await station.boundingBox())!.x;
  // 等開場的轉動結束
  await page.waitForTimeout(4000);
  const before = await getX();
  await expect(reset).toBeHidden();

  await getGlobe(page).focus();
  for (let count = 0; count < 5; count += 1) await page.keyboard.press("ArrowRight");
  await expect.poll(async () => Math.abs((await getX()) - before)).toBeGreaterThan(20);
  await reset.click();
  await expect.poll(async () => Math.abs((await getX()) - before)).toBeLessThan(8);
  await expect(reset).toBeHidden();
  await expect(getGlobe(page)).toBeFocused();
});

test("turning_effects_off_leaves_flat_map", async ({ page }) => {
  await openGlobe(page);
  await getSection(page).getByRole("button", { name: "播放接下來一圈" }).click();
  await toggleEffects(page);
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(getGlobe(page)).toHaveCount(0);
  await expect(getAnswer(page)).not.toContainText("播放中");
  await expect(getSection(page).getByRole("button")).toHaveCount(0);
  await expect(getMap(page)).toBeVisible();
});

test("flat_map_without_effects_downloads_nothing", async ({ page }) => {
  const files = collectFiles(page);
  await chooseEffects(page, "off");
  await page.goto("/iss");
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getMap(page)).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(getSection(page).getByRole("button")).toHaveCount(0);
  await expect(page.getByText(/光點.*放大/)).toBeHidden();
  expect(files).toEqual([]);
});

test("globe_downloads_only_when_near", async ({ page }) => {
  test.slow();
  const files = collectFiles(page);
  await chooseEffects(page, "on");
  // 視窗很矮時，頁首下方的區塊還很遠
  await page.setViewportSize({ width: 390, height: 420 });
  await page.goto("/iss");
  await page.waitForTimeout(3000);
  expect(files).toEqual([]);
  await getSection(page).scrollIntoViewIfNeeded();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
  expect(files.length).toBeGreaterThan(0);
});

test("failed_textures_keep_flat_map", async ({ page }) => {
  test.slow();
  await chooseEffects(page, "on");
  await page.route(/(day|night)[\w-]*\.webp/, (route) => route.abort());
  await page.goto("/iss");
  await getSection(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(4000);
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(getMap(page)).toBeVisible();
  await expect(getSection(page).getByRole("button")).toHaveCount(0);
});

test.describe("without_javascript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows_map_and_facts", async ({ page }) => {
    await page.goto("/iss");
    await expect(getMap(page)).toBeVisible();
    await expect(getAnswer(page)).toBeVisible();
    await expect(getSection(page).getByRole("button")).toHaveCount(0);
  });
});

test("hero_links_to_pass_list", async ({ page }) => {
  await page.goto("/iss?city=taipei");
  await page.getByRole("link", { name: "看未來 7 天的過境" }).click();
  await expect(page.getByRole("region", { name: "未來 7 天的過境" })).toBeInViewport();
  await expect(page).toHaveURL("/iss?city=taipei#passes");
});
