import { expect, test, type Page } from "@playwright/test";

test("wormhole_html_has_definition_and_image", async ({ request, baseURL }) => {
  for (const [path, definition] of [
    ["/wormhole", "蟲洞是連接兩個不同地方的時空通道"],
    ["/en/wormhole", "A wormhole is a tunnel through spacetime"],
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html).toContain(definition);
    expect(html).toMatch(/<img[^>]*src="\/wormhole\.webp"/);
    expect(html).toContain(`<link rel="canonical" href="${baseURL}${path}"/>`);
  }

  const image = await request.get("/wormhole.webp");
  expect(image.headers()["content-type"]).toBe("image/webp");
  expect((await image.body()).length).toBeLessThan(80_000);
});

test("wormhole_faq_states_no_evidence", async ({ page }) => {
  for (const [path, section, question, statement] of [
    ["/wormhole", "常見問題", "蟲洞真的存在嗎？", /^[^。]*沒有任何觀測證據/],
    ["/en/wormhole", "Common questions", "Do wormholes exist?", /^[^.]*no observational evidence/],
  ] as const) {
    await page.goto(path);
    const faq = page.getByRole("region", { name: section });
    const answer = faq
      .getByRole("heading", { name: question })
      .locator("xpath=following-sibling::p[1]");
    await expect(answer).toHaveText(statement);
    await expect(answer.getByRole("link").first()).toBeVisible();
  }
});

/** 等到即時畫面出現；測試環境沒有顯示卡，以 CPU 繪製很慢，因此縮小畫面並放寬時限 */
async function openLiveView(page: Page) {
  test.slow();
  await page.setViewportSize({ width: 640, height: 640 });
  await page.goto("/wormhole");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  // 等淡入結束，之後才能比對截圖
  await canvas.evaluate((el) => Promise.all(el.getAnimations().map(({ finished }) => finished)));
  return canvas;
}

test("distance_slider_updates_view_and_text", async ({ page }) => {
  const canvas = await openLiveView(page);
  const slider = page.getByRole("slider", { name: "與蟲洞的距離" });
  const distance = page.getByRole("definition").filter({ hasText: "倍喉部半徑" });
  await expect(slider).toHaveAttribute("aria-valuetext", "在這一側，距離喉部 3.6 倍喉部半徑");
  await expect(distance).toHaveText("3.6 倍喉部半徑");
  const before = await canvas.screenshot();

  await slider.press("PageUp");
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    /^在這一側，距離喉部 [12]\.\d 倍喉部半徑$/,
  );
  await expect(distance).not.toHaveText("3.6 倍喉部半徑");
  await expect.poll(async () => before.equals(await canvas.screenshot())).toBe(false);

  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "在另一側，距離喉部 8.0 倍喉部半徑");
  await expect(page.getByText("你已經在另一側")).toBeVisible();
});

test("view_turns_with_keyboard_and_pointer", async ({ page }) => {
  const canvas = await openLiveView(page);
  const stage = page.getByRole("application", { name: "蟲洞的即時畫面", exact: true });
  // 保留捲動與雙指縮放
  await expect(stage).toHaveCSS("touch-action", "pan-y pinch-zoom");
  const front = await canvas.screenshot();

  await stage.press("ArrowRight");
  await expect.poll(async () => front.equals(await canvas.screenshot())).toBe(false);
  // 轉回原來的方向，畫面完全相同
  await stage.press("ArrowLeft");
  await expect.poll(async () => front.equals(await canvas.screenshot())).toBe(true);

  await canvas.hover();
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => front.equals(await canvas.screenshot())).toBe(false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "面向蟲洞" }).click();
  await expect.poll(async () => front.equals(await canvas.screenshot())).toBe(true);
});

test("travel_button_moves_to_other_side", async ({ page }) => {
  await openLiveView(page);
  const slider = page.getByRole("slider", { name: "與蟲洞的距離" });

  // 一般情況連續移動，途中可以暫停
  const start = await slider.inputValue();
  await page.getByRole("button", { name: "穿越蟲洞" }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(Number(start));
  await page.getByRole("button", { name: "暫停" }).click();
  await expect(page.getByRole("button", { name: "繼續" })).toBeVisible();
  const paused = await slider.inputValue();
  expect(Number(paused)).toBeLessThan(-Number(start));
  await page.waitForTimeout(300);
  expect(await slider.inputValue()).toBe(paused);

  // 偏好減少動態時直接跳到另一端
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "繼續" }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", "在另一側，距離喉部 3.6 倍喉部半徑");
  await expect(page.getByRole("status")).toHaveText(/你已經在另一側/);

  await page.getByRole("button", { name: "穿越回來" }).click();
  await expect(slider).toHaveAttribute("aria-valuetext", "在這一側，距離喉部 3.6 倍喉部半徑");
  await expect(page.getByRole("button", { name: "穿越蟲洞" })).toBeVisible();
});

test("slow_device_reduces_drawing_once", async ({ page }) => {
  const canvas = page.locator("canvas");
  const getScale = () => canvas.evaluate((el: HTMLCanvasElement) => el.width / el.clientWidth);
  await page.setViewportSize({ width: 640, height: 640 });
  // 不實際繪製，讓每一幀都很快；星點數記錄在全域變數
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    prototype.drawArrays = () => {};
    prototype.drawArraysInstanced = (_mode, _first, _vertices, count) => {
      document.documentElement.dataset.stars = String(count);
    };
  });
  const stars = page.locator("html");
  await page.goto("/wormhole");
  await expect(canvas).toBeVisible();
  expect(await getScale()).toBe(1);
  await expect(stars).toHaveAttribute("data-stars", "5000");

  // 模擬每一幀都要等很久的裝置
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.readPixels = () => {
      const end = performance.now() + 200;
      while (performance.now() < end);
    };
  });
  await page.reload();
  await expect(canvas).toBeVisible();
  expect(await getScale()).toBeCloseTo(0.5, 2);
  await expect(stars).toHaveAttribute("data-stars", "625");

  // 之後不再量測，也不會改變
  await page.getByRole("slider").press("End");
  await expect(page.getByText("你已經在另一側")).toBeVisible();
  expect(await getScale()).toBeCloseTo(0.5, 2);
  await expect(stars).toHaveAttribute("data-stars", "625");
});

test("wormhole_controls_fit_narrow_screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [path, name] of [
    ["/wormhole", "穿越蟲洞"],
    ["/en/wormhole", "Travel through"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("button", { name })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("turning_at_throat_keeps_scene_text", async ({ page }) => {
  await openLiveView(page);
  const status = page.getByRole("status");
  await page.getByRole("slider").fill("0");
  await expect(status).toHaveText(/^你就在喉部/);

  const texts = await status.evaluate(async (el) => {
    const seen: (string | null)[] = [];
    const observer = new MutationObserver(() => seen.push(el.textContent));
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    const slider = document.querySelector<HTMLInputElement>("input[type=range]")!;
    const waitForStep = async (step: string) => {
      while (slider.step !== step) {
        await new Promise(requestAnimationFrame);
      }
    };
    [...document.querySelectorAll("button")].find((b) => b.textContent === "面向蟲洞")!.click();
    // 自動移動期間滑桿不限刻度
    await waitForStep("any");
    await waitForStep("1");
    observer.disconnect();
    return seen;
  });
  expect(texts).toEqual([]);
});

test("travel_waits_while_context_is_lost", async ({ page }) => {
  const canvas = await openLiveView(page);
  const slider = page.getByRole("slider");
  const start = Number(await slider.inputValue());
  await page.getByRole("button", { name: "穿越蟲洞" }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(start);

  const moved = await canvas.evaluate(async (el: HTMLCanvasElement) => {
    const getSlider = () => document.querySelector<HTMLInputElement>("input[type=range]");
    const waitForSlider = async (isShown: boolean) => {
      while ((getSlider() !== null) !== isShown) {
        await new Promise(requestAnimationFrame);
      }
    };
    const extension = el.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    const before = getSlider()!.valueAsNumber;
    extension.loseContext();
    await waitForSlider(false);
    await new Promise((resolve) => setTimeout(resolve, 2500));
    extension.restoreContext();
    await waitForSlider(true);
    return getSlider()!.valueAsNumber - before;
  });
  expect(moved).toBeLessThan(10);
});

test("wormhole_falls_back_without_webgl", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/wormhole");

  await expect(page.getByText(/瀏覽器無法顯示即時畫面/)).toBeVisible();
  await expect(page.getByRole("img", { name: /^蟲洞的模擬畫面/ })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("slider")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "穿越蟲洞" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "蟲洞真的存在嗎？" })).toBeVisible();
  expect(errors).toEqual([]);
});
