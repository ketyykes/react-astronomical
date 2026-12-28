import { expect, test, type Locator, type Page } from "@playwright/test";

/** 等到即時畫面出現；測試環境沒有顯示卡，以 CPU 繪製很慢，因此縮小畫面並放寬時限 */
async function openLiveView(page: Page) {
  test.slow();
  await page.setViewportSize({ width: 640, height: 640 });
  await page.goto("/black-hole");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  // 等淡入結束，之後才能比對截圖
  await canvas.evaluate((el) => Promise.all(el.getAnimations().map(({ finished }) => finished)));
  return canvas;
}

/** 盤面內側左右兩邊的平均亮度比 */
async function getSideRatio(canvas: Locator) {
  const image = (await canvas.screenshot()).toString("base64");
  return canvas.evaluate(async (_, data) => {
    const response = await fetch(`data:image/png;base64,${data}`);
    const bitmap = await createImageBitmap(await response.blob());
    const { width, height } = bitmap;
    const context = new OffscreenCanvas(width, height).getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    const getBrightness = (left: number) => {
      const { data: pixels } = context.getImageData(
        width * left,
        height * 0.45,
        width * 0.15,
        height * 0.1,
      );
      return pixels.reduce((sum, value, i) => (i % 4 === 3 ? sum : sum + value), 0);
    };
    return getBrightness(0.2) / getBrightness(0.65);
  }, image);
}

test("black_hole_view_responds_to_controls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await openLiveView(page);
  const stage = page.getByRole("application", { name: "黑洞的即時畫面", exact: true });
  const angle = page.getByRole("slider", { name: "觀看角度" });
  const distance = page.getByRole("slider", { name: "與黑洞的距離" });
  const scene = page.getByRole("status");
  await expect(angle).toHaveAttribute("aria-valuetext", /^高於盤面 \d+ 度$/);
  await expect(distance).toHaveAttribute("aria-valuetext", /^\d+ 倍史瓦西半徑$/);
  const before = await canvas.screenshot();

  // 方向鍵轉動後再轉回來，畫面完全相同
  const start = await angle.inputValue();
  await stage.press("ArrowUp");
  await expect(angle).not.toHaveValue(start);
  await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(false);
  await stage.press("ArrowDown");
  await expect(angle).toHaveValue(start);
  await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(true);

  await canvas.hover();
  await page.mouse.down();
  await page.mouse.move(300, 400, { steps: 4 });
  await page.mouse.up();
  await expect(angle).not.toHaveValue(start);
  await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(false);

  await angle.press("End");
  await expect(angle).toHaveAttribute("aria-valuetext", "在盤面正上方");
  await expect(scene).toHaveText(/正上方/);
  const above = await canvas.screenshot();
  await distance.press("Home");
  await expect(distance).toHaveAttribute("aria-valuetext", "15 倍史瓦西半徑");
  await expect.poll(async () => above.equals(await canvas.screenshot())).toBe(false);
});

test("doppler_toggle_brightens_one_side", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await openLiveView(page);
  const doppler = page.getByRole("checkbox", { name: "都卜勒效應" });
  await expect(doppler).toBeChecked();
  await expect(page.getByText(/朝你轉來的左側比較亮/)).toBeVisible();
  const withDoppler = await getSideRatio(canvas);

  await doppler.press("Space");
  await expect(doppler).not.toBeChecked();
  // 沒有都卜勒效應時兩側差不多亮
  await expect.poll(() => getSideRatio(canvas)).toBeLessThan(1.2);
  expect(withDoppler).toBeGreaterThan(1.6);
});

test("disk_stops_for_reduced_motion", async ({ page }) => {
  const canvas = await openLiveView(page);
  // 忙碌時每個畫面都要等很久，放寬時限
  const patient = { timeout: 20_000 };
  const isStill = async () => {
    const before = await canvas.screenshot();
    await page.waitForTimeout(500);
    return before.equals(await canvas.screenshot());
  };

  // 一般情況會旋轉，可以暫停
  await expect.poll(isStill, patient).toBe(false);
  await page.getByRole("button", { name: "暫停旋轉" }).click();
  await expect(page.getByRole("button", { name: "播放旋轉" })).toBeVisible();
  await expect.poll(isStill, patient).toBe(true);

  // 偏好減少動態時一開始就不旋轉，仍可自行播放
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openLiveView(page);
  expect(await isStill()).toBe(true);
  await page.getByRole("button", { name: "播放旋轉" }).click();
  await expect.poll(isStill, patient).toBe(false);
});

test("black_hole_page_works_without_webgl", async ({ page, browser, request, baseURL }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/black-hole");
  await expect(page.getByText(/瀏覽器無法顯示即時畫面/)).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("slider")).toHaveCount(0);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "暫停旋轉" })).toHaveCount(0);
  const checkContent = async (target: Page) => {
    await expect(target.getByRole("img", { name: /^黑洞的模擬畫面/ })).toBeVisible();
    await expect(target.getByText(/^黑洞是重力強到連光都逃不出來的天體/)).toBeVisible();
    await expect(target.getByText(/不是實際拍攝的影像/)).toBeVisible();
    await expect(target.getByText(/不自轉/)).toBeVisible();
    await expect(target.getByText(/顏色與亮度經過調整/)).toBeVisible();
    await expect(target.getByText(/朝你轉來的左側比較亮/)).toBeVisible();
  };
  await checkContent(page);
  expect(errors).toEqual([]);

  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const plainPage = await context.newPage();
  await plainPage.goto("/black-hole");
  await checkContent(plainPage);
  await expect(plainPage.getByRole("slider")).toHaveCount(0);
  await expect(plainPage.getByRole("checkbox")).toHaveCount(0);
  await context.close();

  const image = await request.get("/black-hole.webp");
  expect(image.headers()["content-type"]).toBe("image/webp");
  expect((await image.body()).length).toBeLessThan(80_000);
});

test("black_hole_controls_fit_narrow_screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [path, name] of [
    ["/black-hole", "都卜勒效應"],
    ["/en/black-hole", "Doppler effect"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("checkbox", { name })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
