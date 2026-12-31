import { expect, test, type Page } from "@playwright/test";

import { findCity } from "./fixtures/find-city";

// 只供特效使用的檔案
const EFFECT_FILES = /stars\.bin|milky-way\.webp|sky-renderer/;
const LIVE_TIMEOUT = 30_000;

const getWell = (page: Page) => page.locator("[data-well]");
const getMenuItem = (page: Page) => page.getByRole("menuitemcheckbox", { name: "動態特效" });
const getState = (page: Page) => page.evaluate(() => document.documentElement.dataset.effects);

/** 訪客自己選擇開啟；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => {
    if (!sessionStorage.getItem("test-chosen")) localStorage.setItem("effects", value);
    sessionStorage.setItem("test-chosen", "1");
  }, choice);
}

function collectEffectFiles(page: Page) {
  const files: string[] = [];
  page.on("request", (request) => {
    if (EFFECT_FILES.test(request.url())) files.push(request.url());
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

async function openLiveHome(page: Page, path = "/") {
  test.slow();
  await chooseEffects(page, "on");
  await page.goto(path);
  await expect(getWell(page)).toHaveAttribute("data-live", "true", { timeout: LIVE_TIMEOUT });
}

// hydration 完成前的點擊不會開啟選單，因此重試
async function openThemeMenu(page: Page) {
  await expect(async () => {
    const button = page.getByRole("button", { name: "切換主題", includeHidden: true });
    if ((await button.getAttribute("aria-expanded")) !== "true") {
      await button.click({ timeout: 1000 });
    }
    await expect(page.getByRole("menu")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
}

test("effects_switch_applies_at_once_and_is_remembered", async ({ page }) => {
  const errors = collectErrors(page);
  await openLiveHome(page);
  await expect(page.locator("[data-well] canvas")).toBeVisible();

  await openThemeMenu(page);
  await expect(getMenuItem(page)).toBeChecked();
  // 三個主題與特效之間用方向鍵移動，空白鍵切換
  await getMenuItem(page).focus();
  await page.keyboard.press("Space");
  await expect(getWell(page)).not.toHaveAttribute("data-live");
  await expect(page.locator("[data-well] canvas")).toHaveCount(0);
  expect(await getState(page)).toBe("off");

  const files = collectEffectFiles(page);
  await page.reload();
  await openThemeMenu(page);
  await expect(getMenuItem(page)).not.toBeChecked();
  await page.waitForLoadState("networkidle");
  expect(files).toEqual([]);

  // 再打開也不必重新整理
  await getMenuItem(page).click();
  await expect(getWell(page)).toHaveAttribute("data-live", "true", { timeout: LIVE_TIMEOUT });
  expect(errors).toEqual([]);
});

test("mobile_menu_has_effects_button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto("/moon");
  const open = page.getByRole("button", { name: "選單", exact: true });
  const button = page.getByRole("button", { name: "關閉特效" });
  await expect(async () => {
    await open.click({ timeout: 1000 });
    await expect(button).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await button.click();
  await expect(button).toBeHidden();
  expect(await getState(page)).toBe("off");
  await open.click();
  await expect(page.getByRole("button", { name: "開啟特效" })).toBeVisible();
});

test("other_tabs_follow_the_switch", async ({ page, context }) => {
  // 沒有選擇時，忙碌的機器會先自動關閉，按下開關反而變成開啟
  await chooseEffects(page, "on");
  await page.goto("/moon");
  const other = await context.newPage();
  await other.goto("/moon");
  await openThemeMenu(other);
  await expect(getMenuItem(other)).toBeChecked();
  await openThemeMenu(page);
  await getMenuItem(page).click();
  await expect(getMenuItem(other)).not.toBeChecked();
  expect(await getState(other)).toBe("off");
});

test("reduced_motion_turns_effects_off_with_reason", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const files = collectEffectFiles(page);
  await page.goto("/");
  await openThemeMenu(page);
  await expect(getMenuItem(page)).not.toBeChecked();
  await expect(page.getByRole("menu")).toContainText("系統設定了減少動態效果");
  await page.waitForLoadState("networkidle");
  expect(files).toEqual([]);

  // 自己選擇開啟後照常播放，重新整理也是
  await getMenuItem(page).click();
  await expect(getMenuItem(page)).toBeChecked();
  await page.reload();
  await expect(getWell(page)).toHaveAttribute("data-live", "true", { timeout: LIVE_TIMEOUT });
});

test("slow_device_falls_back_to_still_images", async ({ page }) => {
  test.slow();
  // 每一格都慢 0.15 秒，模擬跑不動的裝置
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      request(() => setTimeout(() => callback(performance.now()), 150));
  });
  await page.goto("/");
  await expect.poll(() => getState(page), { timeout: LIVE_TIMEOUT }).toBe("off");
  await expect(getWell(page)).not.toHaveAttribute("data-live");
  await openThemeMenu(page);
  await expect(page.getByRole("menu")).toContainText("自動關閉");

  // 這次瀏覽不再載入
  const files = collectEffectFiles(page);
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(files).toEqual([]);
});

test("home_is_complete_without_javascript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator(".well-wall:visible")).toHaveJSProperty("complete", true);
  await expect(page.getByRole("img", { name: /的星圖$/ })).toBeVisible();
  await expect(page.getByTestId("outlook")).toBeVisible();
  await expect(page.getByRole("button", { name: /特效|快轉|夜視/ })).toHaveCount(0);
  await expect(page.getByText("調得比肉眼看到的亮")).toHaveCount(1);
  await expect(page.getByText("調得比肉眼看到的亮")).toBeHidden();
  await context.close();
});

test("well_is_static_and_dark_in_every_theme", async ({ page }) => {
  await chooseEffects(page, "off");
  await page.goto("/");
  for (const theme of ["light", "dark", "night"]) {
    await page.evaluate((value) => localStorage.setItem("theme", value), theme);
    await page.reload();
    await expect(page.locator(".well-wall:visible")).toHaveAttribute(
      "src",
      theme === "light" ? /light/ : /dark/,
    );
    const [zenith] = await page
      .locator(".well-mouth")
      .evaluate((el) => getComputedStyle(el).backgroundImage.match(/rgb\([^)]+\)/)!);
    for (const channel of zenith.match(/\d+/g)!) expect(Number(channel)).toBeLessThan(110);
  }

  // 手機先看到結論，不必捲動就看得到井口的上緣，也不能左右捲動
  await page.setViewportSize({ width: 390, height: 844 });
  const outlook = (await page.getByTestId("outlook").boundingBox())!;
  const rim = (await page.locator(".well-rim:visible").boundingBox())!;
  expect(outlook.y + outlook.height).toBeLessThan(rim.y + 40);
  expect(rim.y).toBeLessThan(844 - 100);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("live_stars_match_the_chart", async ({ page, request }) => {
  // 雲會遮住星，把畫雲的雲量改成沒有雲
  await page.addInitScript(() => {
    const { getUniformLocation, uniform1f } = WebGL2RenderingContext.prototype;
    const clouds = new WeakSet<WebGLUniformLocation>();
    WebGL2RenderingContext.prototype.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location && name === "uCloud") clouds.add(location);
      return location;
    };
    WebGL2RenderingContext.prototype.uniform1f = function (location, value) {
      uniform1f.call(this, location, location && clouds.has(location) ? -1 : value);
    };
  });
  await openLiveHome(page, `/?city=${await findCity(request, "dark")}`);
  await page.waitForTimeout(4000);
  // 只留下即時畫面，在星圖標示的亮星附近找最亮的點
  await page.addStyleTag({ content: "[data-well] figure svg { visibility: hidden }" });
  const mouth = page.locator(".well-mouth");
  const image = (await mouth.screenshot()).toString("base64");
  const errors = await page.evaluate(async (data) => {
    const response = await fetch(`data:image/png;base64,${data}`);
    const bitmap = await createImageBitmap(await response.blob());
    const { width, height } = bitmap;
    const context = new OffscreenCanvas(width, height).getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, width, height);
    const group = document.querySelector("[data-well] .stroke-star path")!;
    return [...group.getAttribute("d")!.matchAll(/M(\S+) (\S+)h0/g)]
      .map(([, x, y]) => ({ x: Number(x), y: Number(y) }))
      .filter(({ x, y }) => Math.hypot(x, y) < 75)
      .map(({ x, y }) => {
        const centerX = ((x + 100) / 200) * width;
        const centerY = ((y + 100) / 200) * height;
        const reach = 7;
        let [sum, sumX, sumY] = [0, 0, 0];
        for (let row = -reach; row <= reach; row += 1) {
          for (let column = -reach; column <= reach; column += 1) {
            const px = Math.round(centerX) + column;
            const py = Math.round(centerY) + row;
            const index = (py * width + px) * 4;
            const value = pixels[index] + pixels[index + 1] + pixels[index + 2];
            const weight = Math.max(0, value - 420);
            sum += weight;
            sumX += weight * (px + 0.5);
            sumY += weight * (py + 0.5);
          }
        }
        // 圖的直徑是 1
        return Math.hypot(sumX / sum - centerX, sumY / sum - centerY) / width;
      });
  }, image);
  expect(errors.length).toBeGreaterThan(0);
  for (const error of errors) expect(error).toBeLessThan(0.005);
});

test("fast_forward_runs_to_dawn_and_returns", async ({ page }) => {
  const errors = collectErrors(page);
  // 雪梨在南半球；若當地天快亮了，沒有快轉的按鈕，改用台北
  await openLiveHome(page, "/?city=sydney");
  const play = page.getByRole("button", { name: "快轉到天亮" });
  if ((await play.count()) === 0) {
    await page.goto("/?city=taipei");
    await expect(getWell(page)).toHaveAttribute("data-live", "true", { timeout: LIVE_TIMEOUT });
  }
  await play.click();
  const clock = page.locator("[data-well] p[aria-hidden]");
  const start = await clock.textContent();
  await expect(clock).not.toHaveText(start!);
  await expect(page.getByText("快轉結束，天快亮了。")).toBeAttached({ timeout: 60_000 });

  const stop = page.getByRole("button", { name: "回到星圖" });
  await expect(stop).toBeFocused();
  await stop.click();
  await expect(clock).toHaveCount(0);
  await expect(getWell(page)).not.toHaveAttribute("data-playing");
  expect(errors).toEqual([]);
});

test("black_hole_is_still_until_played_when_effects_are_off", async ({ page }) => {
  await chooseEffects(page, "off");
  await page.goto("/black-hole");
  await expect(page.locator("canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
  const play = page.getByRole("button", { name: "播放旋轉" });
  await expect(play).toBeVisible();
  const canvas = page.locator("canvas");
  await page.waitForTimeout(1500);
  const still = await canvas.screenshot();
  await page.waitForTimeout(1000);
  expect(still.equals(await canvas.screenshot())).toBe(true);
  await play.click();
  await expect(play).toBeHidden();
  await expect.poll(async () => still.equals(await canvas.screenshot())).toBe(false);
});

test("printed_home_has_stars_instead_of_the_live_sky", async ({ page }) => {
  await openLiveHome(page);
  const stars = page.locator("[data-well] .stroke-star");
  await expect(stars).toHaveCSS("opacity", "0");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-well] canvas")).toBeHidden();
  await expect(stars).toHaveCSS("opacity", "1");
});

test("failed_download_keeps_the_still_chart_and_layout", async ({ page }) => {
  await page.route(/stars.*\.bin/, (route) => route.abort());
  await chooseEffects(page, "on");
  const failed = page.waitForEvent("requestfailed", (request) => /stars/.test(request.url()));
  await page.goto("/");
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await failed;
  // 收起說明與按鈕時保留位置，正在讀的內容才不會跳動
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  await expect(page.getByText("調得比肉眼看到的亮")).toBeHidden();
  await expect(page.getByRole("button", { name: "快轉到天亮" })).toHaveCount(0);
  await expect(page.locator("[data-well] .stroke-star")).toHaveCSS("opacity", "1");
});

test("menus_open_at_once_when_effects_are_off", async ({ page }) => {
  await chooseEffects(page, "off");
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "今晚觀星" });
  await expect(async () => {
    await trigger.click({ timeout: 1000 });
    await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
  }).toPass();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
