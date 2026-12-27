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
  const stage = page.getByRole("application", { name: /^蟲洞的即時畫面/ });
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
