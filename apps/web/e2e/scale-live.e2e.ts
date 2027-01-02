import { expect, test, type Page } from "@playwright/test";

const LIVE_FILES =
  /(?:live-scale|scale-renderer|dark-cloud|orion-nebula|hercules-a)[^?]*\.(?:js|tsx?|webp)/;
const LIVE_TIMEOUT = 40_000;

const getChart = (page: Page) => page.getByRole("region", { name: "大小比較圖" });
const getName = (page: Page) => getChart(page).getByRole("heading", { level: 3 });

/** 訪客自己選擇；測試環境沒有顯示卡，沒有選擇時會自動改用靜態畫面 */
function chooseEffects(page: Page, choice: "on" | "off") {
  return page.addInitScript((value) => localStorage.setItem("effects", value), choice);
}

async function waitForLive(page: Page) {
  await expect(page.locator("main canvas")).toBeVisible({ timeout: LIVE_TIMEOUT });
}

async function openLive(page: Page, path: string) {
  test.slow();
  // 手機的畫布小得多，沒有顯示卡的測試環境才畫得夠快
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  await page.goto(path);
  await waitForLive(page);
}

/** 即時畫面在圓的右緣內外差多亮；沿著圓心的高度讀，左側有名稱與較小的天體 */
async function readEdgeContrast(page: Page, index: number) {
  const circle = (await getChart(page)
    .locator(`g[data-index="${index}"] > circle`)
    .first()
    .boundingBox())!;
  const shot = await page.screenshot();
  const levels = await page.evaluate(
    async ({ data, row, width }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const target = document.createElement("canvas");
      target.width = image.width;
      target.height = image.height;
      const context = target.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const ratio = image.width / width;
      const pixels = context.getImageData(0, Math.round(row * ratio), image.width, 1).data;
      return Array.from({ length: Math.floor(width) }, (_, x) => {
        const at = Math.round(x * ratio) * 4;
        return pixels[at] + pixels[at + 1] + pixels[at + 2];
      });
    },
    {
      data: shot.toString("base64"),
      row: circle.y + circle.height / 2,
      width: page.viewportSize()!.width,
    },
  );
  const edge = Math.round(circle.x + circle.width);
  return levels[edge - 6] - levels[edge + 10];
}

test("live_scale_lines_up_with_the_chart", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openLive(page, "/scale?at=sun");
  await getChart(page).getByRole("img").scrollIntoViewIfNeeded();
  // 索引 9 是太陽；淡入結束後再讀
  await expect
    .poll(() => readEdgeContrast(page, 9), { timeout: LIVE_TIMEOUT })
    .toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test("live_scale_keeps_controls_and_picking", async ({ page }) => {
  await openLive(page, "/scale?at=earth");
  // 左邊那顆較小的是月球
  const moon = (await getChart(page).locator('g[data-index="6"] > circle').first().boundingBox())!;
  await page.mouse.click(moon.x + moon.width / 2, moon.y + moon.height / 2);
  await expect(getName(page)).toHaveText("月球", { timeout: LIVE_TIMEOUT });
  await getChart(page).getByRole("button", { name: "更大" }).click();
  await expect(getName(page)).toHaveText("地球", { timeout: LIVE_TIMEOUT });

  await expect(getChart(page).getByText(/銀河系是依觀測資料畫的想像圖/)).toBeVisible();
  const credits = getChart(page).getByText(/^影像來源：/);
  for (const author of ["ESO/G. Beccari", "ESO/R. Fosbury", "NASA/JPL-Caltech/ESO/R. Hurt"]) {
    await expect(credits).toContainText(author);
  }
  await expect(credits.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
});

test("live_scale_stays_in_step_with_the_chart_while_zooming", async ({ page }) => {
  // 記下即時畫面每一格的縮放值，再和同一格比例圖上地球的大小比對
  await page.addInitScript(() => {
    const { getUniformLocation, uniform1f } = WebGL2RenderingContext.prototype;
    const zoomLocations = new WeakSet<WebGLUniformLocation>();
    const differences: number[] = [];
    let drawn = 0;
    Object.assign(window, { differences });
    WebGL2RenderingContext.prototype.getUniformLocation = function (program, name) {
      const location = getUniformLocation.call(this, program, name);
      if (location && name === "uZoom") zoomLocations.add(location);
      return location;
    };
    WebGL2RenderingContext.prototype.uniform1f = function (location, value) {
      uniform1f.call(this, location, value);
      if (!location || !zoomLocations.has(location)) return;
      // 機器忙碌時訊息可能等到下一格之後才到，所以和最後畫的縮放值比
      drawn = value;
      const { port1, port2 } = new MessageChannel();
      port1.addEventListener("message", () => {
        const earth = document.querySelector('g[data-index="7"]')!.getAttribute("transform")!;
        const size = Number(/scale\((.+)\)/.exec(earth)![1]);
        differences.push(Math.abs((size * 10 ** drawn) / 1000 / 12_742_000 - 1));
      });
      port1.start();
      port2.postMessage(null);
    };
  });
  await openLive(page, "/scale?at=earth");
  await getChart(page).getByRole("button", { name: "更小" }).click();
  await expect(getName(page)).toHaveText("月球", { timeout: LIVE_TIMEOUT });
  const differences = await page.evaluate(
    () => (window as unknown as { differences: number[] }).differences,
  );
  expect(differences.length).toBeGreaterThan(5);
  expect(Math.max(...differences)).toBeLessThan(0.002);
});

test("live_scale_prints_the_chart", async ({ page }) => {
  await openLive(page, "/scale?at=earth");
  await page.emulateMedia({ media: "print" });
  const earth = getChart(page).locator('g[data-index="7"]');
  await expect(earth).toHaveCSS("opacity", "1");
  await expect(page.locator("main canvas")).toBeHidden();
  await expect(page.getByText(/^影像來源：/)).toBeHidden();
});

test("live_scale_waits_until_the_page_has_loaded_and_keeps_the_layout", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  await chooseEffects(page, "on");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  // 擋住一張圖，頁面就還沒載入完
  let release = () => {};
  const blocked = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/blocked.png", async (route) => {
    await blocked;
    await route.abort();
  });
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const image = new Image();
      image.src = "/blocked.png";
      document.body.append(image);
    });
  });
  await page.goto("/scale", { waitUntil: "domcontentloaded" });
  await expect(getChart(page).locator("g[data-index]")).not.toHaveCount(0);
  await page.waitForTimeout(800);
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);

  const next = page.getByRole("heading", { name: "把地球縮小" });
  const getTop = () => next.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  const before = await getTop();
  release();
  await waitForLive(page);
  expect(requests.filter((url) => LIVE_FILES.test(url))).not.toEqual([]);
  expect(await getTop()).toBe(before);
});

test("live_scale_files_are_not_loaded_when_effects_are_off", async ({ page }) => {
  await chooseEffects(page, "off");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/scale", { waitUntil: "networkidle" });
  await expect(getChart(page).locator('g[data-index="7"]')).toBeVisible();
  await expect(page.locator("main canvas")).toHaveCount(0);
  await expect(page.getByText(/^影像來源：/)).toBeHidden();
  expect(requests.filter((url) => LIVE_FILES.test(url))).toEqual([]);
});
