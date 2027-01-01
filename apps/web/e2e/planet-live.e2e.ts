import { expect, test, type Page } from "@playwright/test";

// 只供立體行星使用的檔案
const LIVE_FILES = /assets\/(planets\/)?(mercury|venus|jupiter|saturn)[\w-]*\.webp|planet-renderer/;
const LIVE_TIMEOUT = 30_000;
const SATURN = "/planets/saturn?date=2027-10-18";

const getCanvas = (page: Page) => page.locator("figure canvas");

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function openLive(page: Page, path: string) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  await page.getByRole("figure").scrollIntoViewIfNeeded();
  await expect(getCanvas(page)).toBeVisible({ timeout: LIVE_TIMEOUT });
}

/** 畫布裡一個位置的亮度，0 至 255；x 與 y 是寬與高的比例 */
async function getBrightness(page: Page, x: number, y: number) {
  const image = (await getCanvas(page).screenshot()).toString("base64");
  return page.evaluate(
    async ([source, left, top]) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${source}`;
      await picture.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d")!;
      const { width, height } = picture;
      const size = width * 0.02;
      context.drawImage(picture, width * left, height * top, size, size, 0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return (red + green + blue) / 3;
    },
    [image, x, y] as const,
  );
}

test("live_planet_replaces_drawing_without_layout_shift", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page, SATURN);

  await expect(page.getByRole("application", { name: /^立體的土星/ })).toBeVisible();
  await expect(page.getByRole("figure")).toContainText("自轉加快了");
  const shift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          resolve(
            list
              .getEntries()
              .reduce((sum, entry) => sum + (entry as unknown as { value: number }).value, 0),
          );
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(0), 500);
      }),
  );
  expect(shift).toBeLessThan(0.01);
  expect(errors).toEqual([]);
});

test("live_planet_turns_and_returns", async ({ page }) => {
  await openLive(page, SATURN);
  const reset = page.getByRole("button", { name: "回到從地球看的角度" });
  await expect(reset).toHaveAttribute("aria-disabled", "true");
  // 目鏡下方原本是空的天空；轉到環的正上方時，那裡是環
  const getSky = () => getBrightness(page, 0.49, 0.82);
  await expect.poll(getSky, { timeout: LIVE_TIMEOUT }).toBeLessThan(25);

  const planet = page.getByRole("application", { name: /^立體的土星/ });
  for (let press = 0; press < 20; press += 1) await planet.press("ArrowUp");
  await expect(reset).toHaveAttribute("aria-disabled", "false");
  await expect.poll(getSky, { timeout: LIVE_TIMEOUT }).toBeGreaterThan(40);

  await reset.click();
  await expect(reset).toHaveAttribute("aria-disabled", "true");
  await expect.poll(getSky, { timeout: LIVE_TIMEOUT }).toBeLessThan(25);
});

test("live_jupiter_zooms_in_and_planets_change", async ({ page }) => {
  await openLive(page, "/planets/jupiter?date=2027-02-11");
  const getSide = () => getBrightness(page, 0.68, 0.5);
  await expect.poll(getSide, { timeout: LIVE_TIMEOUT }).toBeLessThan(40);
  await page.getByRole("button", { name: "靠近看木星" }).click();
  await expect.poll(getSide, { timeout: LIVE_TIMEOUT }).toBeGreaterThan(70);
  await page.getByRole("button", { name: "回到四顆衛星" }).click();
  await expect.poll(getSide, { timeout: LIVE_TIMEOUT }).toBeLessThan(40);

  await page.getByRole("navigation", { name: "其他行星" }).getByRole("link").last().click();
  await expect(page).toHaveURL(/planets\/saturn/);
  await expect(page.getByRole("img", { name: /^望遠鏡裡的土星/ })).toBeVisible();
  await page.getByRole("figure").scrollIntoViewIfNeeded();
  await expect(page.getByRole("application", { name: /^立體的土星/ })).toBeVisible({
    timeout: LIVE_TIMEOUT,
  });
  await expect(page.getByRole("button", { name: "靠近看木星" })).toHaveCount(0);
});

test("effects_off_keeps_drawing_and_downloads_nothing", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "fetch" || request.url().includes("planet-renderer")) {
      if (LIVE_FILES.test(request.url())) files.push(request.url());
    }
  });
  await chooseEffects(page, "off");
  await page.goto(SATURN, { waitUntil: "networkidle" });
  await expect(page.getByRole("img", { name: /^望遠鏡裡的土星/ })).toBeVisible();
  await expect(getCanvas(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "回到從地球看的角度" })).toBeHidden();
  expect(files).toEqual([]);
});

test("planet_without_javascript_has_no_live_controls", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/planets/venus?date=2027-01-10");
  await expect(page.getByRole("img", { name: /^望遠鏡裡的金星/ })).toBeVisible();
  await expect(page.getByRole("figure")).toContainText(/照亮 \d+%/);
  await expect(page.getByText("拖曳可以繞到背面看")).toBeHidden();
  await context.close();
});
