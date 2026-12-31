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
  const reason = page.getByText(/都卜勒效應會讓朝你轉來的左側變亮/);
  await expect(reason).toBeVisible();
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
    await expect(
      target
        .getByRole("figure")
        .first()
        .getByText(/不自轉/),
    ).toBeVisible();
    await expect(
      target
        .getByRole("figure")
        .first()
        .getByText(/顏色與亮度經過調整/),
    ).toBeVisible();
    await expect(target.getByText(/都卜勒效應會讓朝你轉來的左側變亮/)).toBeVisible();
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

test("fall_result_is_in_html", async ({ page, request, browser, baseURL }) => {
  // 每個黑洞的大小、頭腳的重力差與抵達中心的時間都在 HTML 裡
  for (const [path, answer, ...facts] of [
    [
      "/black-hole?hole=ten-solar-masses",
      /你會在抵達視界前就被扯開/,
      "59 公里",
      "地球重力的 1800 萬倍",
      "最多 0.15 毫秒",
    ],
    [
      "/black-hole?hole=gw150914",
      /你會在抵達視界前就被扯開/,
      "370 公里",
      "地球重力的 45 萬倍",
      "最多 0.98 毫秒",
    ],
    [
      "/black-hole?hole=m87",
      /你會完整通過視界，而且感覺不到異狀/,
      "380 億公里",
      "地球重力的 240 億分之 1",
      "最多 28 小時",
    ],
    [
      "/en/black-hole?hole=holmberg-15a",
      /cross the horizon in one piece without feeling anything/,
      "240 billion km",
      "900 billion times weaker than Earth",
      "At most 7.2 days",
    ],
    // 沒有選擇或選擇無效時使用人馬座 A*
    ...["", "?hole=x", "?hole=", "?hole=m87x"].map(
      (query) =>
        [
          `/black-hole${query}`,
          /掉進人馬座 A\*/,
          "2500 萬公里",
          "地球重力的 1 萬分之 1",
          "最多 66 秒",
        ] as const,
    ),
  ] as const) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, path).toMatch(answer);
    for (const fact of facts) {
      expect(html, path).toContain(fact);
    }
    expect(html, path).toMatch(/<link rel="canonical" href="[^"?]*\/black-hole"\/>/);
  }

  // 切換後更新網址，頁面不捲動，上方畫面的設定與其他參數都保留
  await page.goto("/black-hole?city=tokyo");
  const section = page.getByRole("region", { name: "如果掉進黑洞會怎樣？" });
  const holes = section.getByRole("list", { name: "選一個黑洞" });
  await expect(holes.locator("[aria-current]")).toHaveText(/^人馬座 A\*/);
  const distance = page.getByRole("slider", { name: "與黑洞的距離" });
  await distance.press("End");
  await expect(distance).toHaveValue("60");
  const m87 = holes.getByRole("link", { name: /^M87\*/ });
  await m87.scrollIntoViewIfNeeded();
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(scrollY).toBeGreaterThan(0);
  await m87.click();
  await expect(section.getByText(/^掉進 M87\*/)).toBeVisible();
  await expect(section.getByText("最多 28 小時", { exact: true })).toBeVisible();
  await expect(section.getByRole("link", { name: "事件視界望遠鏡的觀測" })).toBeVisible();
  await expect(page).toHaveURL("/black-hole?city=tokyo&hole=m87");
  await expect(holes.locator("[aria-current]")).toHaveText(/^M87\*/);
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  await expect(distance).toHaveValue("60");

  // 沒有 JavaScript 時一樣能切換
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const plainPage = await context.newPage();
  await plainPage.goto("/black-hole");
  await plainPage.getByRole("link", { name: /^M87\*/ }).click();
  await expect(plainPage).toHaveURL("/black-hole?hole=m87");
  await expect(plainPage.getByText(/^掉進 M87\*/)).toBeVisible();
  await context.close();
});

test("black_hole_faq_answers_directly", async ({ page }) => {
  for (const [path, title, answers] of [
    [
      "/black-hole",
      "常見問題",
      [
        ["黑洞真的存在嗎？", /^存在，[^。]*重力波[^。]*影像/],
        ["掉進黑洞真的會被拉成麵條嗎？", /^會，/],
        ["從外面看，掉進黑洞的人會怎樣？", /^會愈來愈慢/],
        [
          "離地球最近的黑洞在哪裡？",
          /^歐洲太空總署在 2026 年 12 月公布的 Gaia BH21，離我們約 650 光年/,
        ],
        ["太陽會變成黑洞嗎？", /^不會，/],
        ["黑洞會把所有東西都吸進去嗎？", /^不會，/],
        ["這個畫面有哪些簡化？", /^[^。]*不自轉[^。]*顏色與亮度[^。]*光子環/],
      ],
    ],
    [
      "/en/black-hole",
      "Common questions",
      [
        ["Do black holes really exist?", /^Yes\. [^.]*gravitational waves[^.]*images/],
        ["Would a black hole really stretch you like a noodle?", /^Yes, /],
        ["What would someone watching from outside see?", /^They would see you slow down/],
        [
          "Where is the closest black hole to Earth?",
          /^In December 2026, .* Gaia BH21, about 650 light-years away/,
        ],
        ["Will the Sun become a black hole?", /^No\. /],
        ["Do black holes suck in everything?", /^No\. /],
        [
          "What has been simplified in this view?",
          /^[^.]*does not spin[^.]*colors and brightness[^.]*photon ring/,
        ],
      ],
    ],
  ] as const) {
    await page.goto(path);
    const section = page.getByRole("region", { name: title });
    await expect(section.getByRole("heading", { level: 3 })).toHaveCount(answers.length);
    for (const [question, answer] of answers) {
      const item = section.locator("div").filter({
        has: page.getByRole("heading", { level: 3, name: question, exact: true }),
      });
      await expect(item.last().getByRole("paragraph"), question).toHaveText(answer);
      await expect(item.last().locator('a[href^="https://"]').first(), question).toBeVisible();
    }
  }
});

test("time_dilation_and_black_hole_link_to_each_other", async ({ page }) => {
  // 只驗證連結；測試環境沒有顯示卡，繪製黑洞會占滿主執行緒，拖慢換頁
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/time-dilation");
  await page.getByRole("main").getByRole("link", { name: "黑洞", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^黑洞/);
  await page.getByRole("main").getByRole("link", { name: "時間過得愈慢" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("時間會變慢");
  await expect(page).toHaveURL("/time-dilation?mode=gravity");
});

test("vertical_swipe_scrolls_without_turning", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  const canvas = await openLiveView(page);
  const session = await context.newCDPSession(page);
  const swipe = async (dx: number, dy: number) => {
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", ratio: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [
                {
                  x: box.x + box.width / 2 + dx * ratio,
                  y: box.y + box.height / 2 + dy * ratio,
                },
              ],
      });
    await touch("touchStart", 0);
    for (let step = 1; step <= 40; step++) {
      await touch("touchMove", step / 40);
    }
    await touch("touchEnd", 1);
  };
  const angle = page.getByRole("slider", { name: "觀看角度" });
  const start = await angle.inputValue();
  const front = await canvas.screenshot();
  const scrolled = await page.evaluate(() => window.scrollY);

  await swipe(4, -160);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrolled);
  await expect(angle).toHaveValue(start);
  expect(front.equals(await canvas.screenshot())).toBe(true);

  await swipe(160, 4);
  await expect.poll(async () => front.equals(await canvas.screenshot())).toBe(false);
  await context.close();
});

test("black_hole_reduces_drawing_on_slower_device", async ({ page }) => {
  const canvas = page.locator("canvas");
  const getScale = () => canvas.evaluate((el: HTMLCanvasElement) => el.width / el.clientWidth);
  // 不實際繪製，只模擬每一幀的耗時；盤面會持續旋轉，因此比蟲洞頁更早減量
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    prototype.drawArrays = () => {};
    prototype.drawArraysInstanced = () => {};
    prototype.readPixels = () => {
      const end = performance.now() + Number(sessionStorage.getItem("frame") ?? 0);
      while (performance.now() < end);
    };
  });
  for (const [path, frame, scale] of [
    ["/black-hole", 0, 1],
    ["/black-hole", 80, 0.5],
    ["/wormhole", 80, 1],
  ] as const) {
    await page.goto(path);
    await page.evaluate((value) => sessionStorage.setItem("frame", String(value)), frame);
    await page.reload();
    await expect(canvas).toBeVisible();
    expect(await getScale(), `${path} ${frame}`).toBeCloseTo(scale, 2);
  }
});

test("black_hole_falls_back_when_disk_texture_fails", async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    const { shaderSource } = prototype;
    prototype.shaderSource = function (shader, source) {
      // 只有產生盤面紋路的著色器有這個 uniform
      shaderSource.call(this, shader, source.includes("uniform vec2 uSize;") ? "" : source);
    };
  });
  await page.goto("/black-hole");
  await expect(page.getByText(/瀏覽器無法顯示即時畫面/)).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("scene_text_keeps_controls_in_place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 640 });
    for (const path of ["/black-hole", "/en/black-hole"]) {
      await page.goto(path);
      await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
      const status = page.getByRole("status");
      const slider = page.getByRole("slider").first();
      const texts = new Set<string>();
      const tops = new Set<number>();
      for (const elevation of ["10", "50", "90"]) {
        await slider.fill(elevation);
        await expect(slider).toHaveValue(elevation);
        await expect.poll(async () => texts.has(await status.innerText())).toBe(false);
        texts.add(await status.innerText());
        tops.add(
          await page
            .getByRole("checkbox")
            .evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY)),
        );
      }
      expect([...tops], `${path} ${width}`).toHaveLength(1);
    }
  }
});
