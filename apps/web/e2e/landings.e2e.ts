import { expect, test, type Locator, type Page } from "@playwright/test";

import { getSubsolarPoint } from "../src/lib/landings/subsolar.server";
import { getDirection, unproject } from "../src/lib/webgl/globe-view";

const APOLLO = [11, 12, 14, 15, 16, 17].map((number) => `阿波羅 ${number} 號`);

function getStage(page: Page, name = "可以轉動的月球") {
  return page.getByRole("application", { name });
}

/** 開啟頁面並等到球體畫好；測試環境沒有顯示卡，放寬時限 */
async function openGlobe(page: Page, path = "/moon-landings") {
  await page.goto(path);
  const stage = page.getByRole("application");
  await expect(stage.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await stage
    .locator("canvas")
    .evaluate((el) => Promise.all(el.getAnimations().map(({ finished }) => finished)));
  return stage;
}

/** 標記相對於球體中心的位置（px） */
async function getOffset(stage: Locator, name: string) {
  const marker = stage.getByRole("link", { name, exact: true });
  const [stageBox, box] = await Promise.all([stage.boundingBox(), marker.boundingBox()]);
  return {
    x: box!.x + box!.width / 2 - stageBox!.x - stageBox!.width / 2,
    y: box!.y + box!.height / 2 - stageBox!.y - stageBox!.height / 2,
  };
}

async function expectCentered(stage: Locator, name: string) {
  await expect
    .poll(async () => {
      const { x, y } = await getOffset(stage, name);
      return Math.hypot(x, y);
    })
    .toBeLessThan(2);
}

test("landings_are_listed_without_javascript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/moon-landings");
  await expect(
    page.getByText(/截至 2026年12月28日，共有 28 次任務在月球上軟著陸，其中 6 次載人/),
  ).toBeVisible();
  await expect(page.getByText(/最近一次是 2025年3月6日的雅典娜號（IM-2）/)).toBeVisible();
  const map = page.getByRole("img", { name: /^月球的平面地圖/ });
  await expect(map).toBeVisible();
  expect(await map.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1024);
  const list = page.getByRole("table", { name: "月球登陸任務" });
  const rows = list.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(28);
  for (const name of APOLLO) {
    await expect(rows.filter({ hasText: name })).toContainText("載人");
  }
  for (const name of ["月球 23 號", "SLIM", "奧德修斯號", "雅典娜號"]) {
    await expect(rows.filter({ hasText: name })).toContainText("傾倒");
  }

  // 沒有 JavaScript 時，地圖與清單的連結都能選取任務
  await page
    .getByRole("list", { name: "地圖上的登陸地點" })
    .getByRole("link", { name: "嫦娥四號" })
    .click();
  await expect(page).toHaveURL("/moon-landings?site=change-4");
  await expect(page.getByRole("heading", { level: 2, name: "嫦娥四號" })).toBeVisible();

  await page.goto("/en/mars-landings");
  await expect(
    page.getByText(
      /^As of December 28, 2026, 12 missions have made soft landings on Mars.*Curiosity and Perseverance are still working/,
    ),
  ).toBeVisible();
  const marsRows = page
    .getByRole("table", { name: "Mars landings" })
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(marsRows).toHaveCount(12);
  await expect(marsRows.filter({ hasText: "Still working" })).toHaveCount(2);
  for (const name of ["Mars 3", "Beagle 2"]) {
    await expect(marsRows.filter({ hasText: name })).toContainText("Went silent");
  }
  await context.close();
});

test("selecting_mission_updates_page_and_url", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const stage = await openGlobe(page, "/moon-landings?city=tokyo");
  const title = page.getByRole("region", { name: "登陸地點" }).getByRole("heading", { level: 2 });
  await expect(title).toHaveText("阿波羅 11 號");

  const list = page.getByRole("table", { name: "月球登陸任務" });
  const link = list.getByRole("link", { name: "嫦娥六號" });
  await link.click();
  await expect(title).toHaveText("嫦娥六號");
  await expect(page.getByText(/第一次從月球背面帶回樣本/)).toBeVisible();
  await expect(page).toHaveURL("/moon-landings?city=tokyo&site=change-6");
  await expect(link).toHaveAttribute("aria-current", "true");
  // 清單離球體很遠，選取後要看得到結果
  await expect(stage).toBeInViewport();
  await expectCentered(stage, "嫦娥六號");

  // 直接開啟相同的網址，伺服器輸出的內容就是該任務
  const html = await (await page.request.get("/moon-landings?site=change-6")).text();
  expect(html).toMatch(/<h2[^>]*>嫦娥六號/);
  await page.reload();
  await expect(title).toHaveText("嫦娥六號");

  // 無效的任務使用預設
  await page.goto("/mars-landings?site=apollo-11");
  await expect(title).toHaveText("毅力號");
});

test("globe_turns_by_pointer_touch_and_keyboard", async ({ page, browser, baseURL }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const stage = await openGlobe(page);
  const canvas = stage.locator("canvas");
  const surveyor = stage.getByRole("link", { name: "測量員 7 號", exact: true });
  await expect(getStage(page)).toBeVisible();
  await expectCentered(stage, "阿波羅 11 號");

  // 滑鼠拖曳：標記跟著地形移動
  const before = await getOffset(stage, "測量員 7 號");
  const image = await canvas.screenshot();
  const box = (await stage.boundingBox())!;
  const [x, y] = [box.x + box.width * 0.5, box.y + box.height * 0.65];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y - 30, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(async () => (await getOffset(stage, "測量員 7 號")).x)
    .toBeGreaterThan(before.x + 25);
  expect((await getOffset(stage, "測量員 7 號")).y).toBeLessThan(before.y - 15);
  expect(image.equals(await canvas.screenshot())).toBe(false);
  await expect(page).toHaveURL("/moon-landings");

  // 方向鍵：往西轉一整圈的四分之一以上，正面的標記轉到背面後看不見也無法聚焦
  await stage.focus();
  await expect(stage.getByRole("link", { name: "嫦娥四號", exact: true })).toHaveCount(0);
  await expect(async () => {
    await page.keyboard.press("ArrowRight");
    await expect(stage.getByRole("link", { name: "嫦娥四號", exact: true })).toBeVisible({
      timeout: 50,
    });
    await expect(surveyor).toHaveCount(0, { timeout: 50 });
  }).toPass({ timeout: 20_000, intervals: [0] });

  // 從標記起按後拖曳是轉動，不是選取
  const far = stage.getByRole("link", { name: "嫦娥四號", exact: true });
  const farBox = (await far.boundingBox())!;
  await page.mouse.move(farBox.x + farBox.width / 2, farBox.y + farBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(farBox.x + farBox.width / 2 - 40, farBox.y + farBox.height / 2, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(page).toHaveURL("/moon-landings");

  // 點選標記與從清單選取相同
  await far.click();
  await expect(page).toHaveURL("/moon-landings?site=change-4");
  await expect(page.getByRole("heading", { level: 2, name: "嫦娥四號" })).toBeVisible();
  await expectCentered(stage, "嫦娥四號");

  // 觸控：直向滑動捲動頁面，橫向滑動才轉動
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 640 },
  });
  const phone = await context.newPage();
  const phoneStage = await openGlobe(phone);
  const session = await context.newCDPSession(phone);
  const swipe = async (dx: number, dy: number) => {
    await phoneStage.scrollIntoViewIfNeeded();
    const area = (await phoneStage.boundingBox())!;
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", ratio: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [
                {
                  x: area.x + area.width / 2 + dx * ratio,
                  y: area.y + area.height * 0.7 + dy * ratio,
                },
              ],
      });
    await touch("touchStart", 0);
    for (let step = 1; step <= 40; step++) {
      await touch("touchMove", step / 40);
    }
    await touch("touchEnd", 1);
  };
  await expectCentered(phoneStage, "阿波羅 11 號");
  const scrolled = await phone.evaluate(() => window.scrollY);
  await swipe(4, -160);
  await expect.poll(() => phone.evaluate(() => window.scrollY)).toBeGreaterThan(scrolled);
  await expectCentered(phoneStage, "阿波羅 11 號");
  await swipe(100, 4);
  await expect
    .poll(async () => (await getOffset(phoneStage, "阿波羅 11 號")).x)
    .toBeGreaterThan(40);
  await context.close();
});

test("globe_falls_back_to_flat_map", async ({ browser, baseURL }) => {
  const check = async (page: Page) => {
    await expect(page.getByRole("img", { name: /^火星的平面地圖/ })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText(/瀏覽器無法顯示可以轉動的球體/)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("canvas")).toHaveCount(0);
    // 球體的標記不可浮在平面地圖上
    for (const marker of await page.locator("[role=application] a").all()) {
      await expect(marker).toBeHidden();
    }
    const markers = page.getByRole("list", { name: "地圖上的登陸地點" });
    await expect(markers.getByRole("link")).toHaveCount(12);
    await markers.getByRole("link", { name: "維京 2 號", exact: true }).click();
    await expect(page.getByRole("heading", { level: 2, name: "維京 2 號" })).toBeVisible();
  };

  // 不支援 WebGL
  const plain = await browser.newPage({ baseURL });
  await plain.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await plain.goto("/mars-landings");
  await check(plain);
  await plain.close();

  // 貼圖載入失敗
  const missing = await browser.newPage({ baseURL });
  await missing.route("**/globe/mars.webp", (route) => route.fulfill({ status: 404 }));
  await missing.goto("/mars-landings");
  await check(missing);
  await missing.close();

  // 環境遺失後換成地圖，恢復後換回球體
  const lost = await browser.newPage({ baseURL });
  await openGlobe(lost, "/mars-landings");
  const extension = await lost
    .locator("canvas")
    .evaluateHandle((el: HTMLCanvasElement) =>
      el.getContext("webgl2")!.getExtension("WEBGL_lose_context")!,
    );
  await extension.evaluate((el) => el.loseContext());
  await check(lost);
  await extension.evaluate((el) => el.restoreContext());
  await expect(lost.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await expectCentered(lost.getByRole("application"), "維京 2 號");
  await lost.close();
});

/** 兩組數值的相關係數 */
function getCorrelation(a: number[], b: number[]) {
  const getMean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const [meanA, meanB] = [getMean(a), getMean(b)];
  const getCovariance = (x: number[], meanX: number, y: number[], meanY: number) =>
    x.reduce((sum, value, i) => sum + (value - meanX) * (y[i] - meanY), 0);
  return (
    getCovariance(a, meanA, b, meanB) /
    Math.sqrt(getCovariance(a, meanA, a, meanA) * getCovariance(b, meanB, b, meanB))
  );
}

/** 圖片上各點的亮度；座標為寬高的比例 */
function readBrightness(page: Page, source: string, points: { x: number; y: number }[]) {
  return page.evaluate(
    async ([url, points]) => {
      const bitmap = await createImageBitmap(await (await fetch(url)).blob());
      const { width, height } = bitmap;
      const context = new OffscreenCanvas(width, height).getContext("2d")!;
      context.drawImage(bitmap, 0, 0);
      const { data } = context.getImageData(0, 0, width, height);
      return points.map(({ x, y }) => {
        // 取周圍的平均，避開單一像素的雜訊
        let sum = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const column = Math.min(width - 1, Math.max(0, Math.round(x * width) + dx));
            const row = Math.min(height - 1, Math.max(0, Math.round(y * height) + dy));
            const offset = (row * width + column) * 4;
            sum += data[offset] + data[offset + 1] + data[offset + 2];
          }
        }
        return sum / 75;
      });
    },
    [source, points] as const,
  );
}

function toMapPoint({ latitude, longitude }: { latitude: number; longitude: number }) {
  return { x: (longitude + 180) / 360, y: (90 - latitude) / 180 };
}

test("globe_surface_and_daylight_face_the_right_way", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const { body, center, darker, brighter } of [
    {
      body: "moon",
      center: { latitude: 0.67416, longitude: 23.47314 },
      // 危海比東側與北側的高地暗；如果貼圖左右相反，這裡會是風暴洋與它的周圍
      darker: { latitude: 17, longitude: 59 },
      brighter: [
        { latitude: 32, longitude: 60 },
        { latitude: 14, longitude: 76 },
      ],
    },
    {
      body: "mars",
      center: { latitude: 18.44, longitude: 77.45 },
      // 大瑟提斯高原比希臘盆地與阿拉伯高地暗
      darker: { latitude: 8, longitude: 69 },
      brighter: [
        { latitude: -43, longitude: 70 },
        { latitude: 20, longitude: 30 },
      ],
    },
  ] as const) {
    const stage = await openGlobe(page, `/${body}-landings`);
    const map = `/globe/${body}.webp`;
    const [dark, ...bright] = await readBrightness(
      page,
      map,
      [darker, ...brighter].map(toMapPoint),
    );
    for (const value of bright) {
      expect(value, body).toBeGreaterThan(dark * 1.4);
    }

    // 畫布上各點的亮度，應等於該地點的貼圖乘上日照
    await page.addStyleTag({ content: "[role=application] ul { display: none }" });
    const image = (await stage.locator("canvas").screenshot()).toString("base64");
    const { width } = (await stage.boundingBox())!;
    const radius = 0.5 - 6 / width;
    const steps = Array.from({ length: 25 }, (_, i) => (i - 12) / 15);
    const samples = steps
      .flatMap((x) => steps.map((y) => ({ x, y, point: unproject(x, y, center) })))
      .filter(({ x, y }) => Math.hypot(x, y) < 0.8);
    const drawn = await readBrightness(
      page,
      `data:image/png;base64,${image}`,
      samples.map(({ x, y }) => ({ x: 0.5 + x * radius, y: 0.5 - y * radius })),
    );
    const ground = await readBrightness(
      page,
      map,
      samples.map(({ point }) => toMapPoint(point!)),
    );
    const sun = getDirection(getSubsolarPoint(body, new Date()));
    // 只看離晨昏線夠遠的點：白天維持原本的亮度，黑夜約三成五
    const lit = samples.flatMap(({ point }, i) => {
      const height = getDirection(point!).reduce((sum, value, axis) => sum + value * sun[axis], 0);
      if (Math.abs(height) < 0.25) return [];
      const daylight = height > 0 ? 1 : 0.35;
      return [{ ground: ground[i], drawn: drawn[i] / daylight }];
    });
    expect(lit.length, body).toBeGreaterThan(50);
    expect(
      getCorrelation(
        lit.map(({ drawn }) => drawn),
        lit.map(({ ground }) => ground),
      ),
      body,
    ).toBeGreaterThan(0.9);
    for (const { drawn, ground } of lit) {
      expect(drawn / ground, body).toBeGreaterThan(0.6);
      expect(drawn / ground, body).toBeLessThan(1.4);
    }
  }
});

test("selecting_mission_keeps_content_below_in_place", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  // 兩欄與單欄各取最窄的寬度，折行最多
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/moon-landings", "/en/moon-landings", "/en/mars-landings"]) {
      await openGlobe(page, path);
      // 逐一選取，記錄清單在頁面上的位置
      const tops = await page.evaluate(async () => {
        const list = document.querySelector("main table")!;
        const title = document.querySelector("main section h2")!;
        const found: Record<string, number> = {};
        for (const link of list.querySelectorAll("a")) {
          link.click();
          while (title.textContent !== link.textContent) {
            await new Promise(requestAnimationFrame);
          }
          found[link.textContent] = Math.round(list.getBoundingClientRect().top + window.scrollY);
        }
        return found;
      });
      expect([...new Set(Object.values(tops))], `${path} ${width}`).toHaveLength(1);
    }
  }
});

test("globe_respects_reduced_motion", async ({ page }) => {
  // 選取後逐格記錄標記的位置，計算共停在幾個不同的地方
  const countSteps = async () => {
    const stage = await openGlobe(page);
    const marker = stage.getByRole("link", { name: "阿波羅 17 號", exact: true });
    await expect(marker).toBeVisible();
    const steps = await marker.evaluate(async (el: HTMLElement) => {
      const positions: string[] = [];
      el.click();
      const end = performance.now() + 1200;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        const { x, y } = el.getBoundingClientRect();
        positions.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      return new Set(positions).size;
    });
    await expect(page).toHaveURL(/site=apollo-17/);
    await expectCentered(stage, "阿波羅 17 號");
    return steps;
  };

  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await countSteps()).toBeGreaterThan(4);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // 原本的位置與選取後的位置
  expect(await countSteps()).toBeLessThanOrEqual(2);
});

test("leaving_page_stops_globe", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const pending = new Map<number, FrameRequestCallback>();
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      const id = request(() => {
        pending.delete(id);
        // 時間不前進，球體會一直停在轉動途中，離開時必定有還沒執行的影格
        callback(0);
      });
      pending.set(id, callback);
      return id;
    };
    const cancel = window.cancelAnimationFrame.bind(window);
    window.cancelAnimationFrame = (id) => {
      pending.delete(id);
      cancel(id);
    };
    // 球體一從畫面移除就輪到下一個影格，偶爾才會遇到的時間差變成每次都會發生
    new MutationObserver((records) => {
      const isGlobeRemoved = records.some(({ removedNodes }) =>
        [...removedNodes].some(
          (node) => node instanceof Element && node.querySelector("[role=application]"),
        ),
      );
      if (isGlobeRemoved) {
        document.documentElement.dataset.pendingFrames = String(pending.size);
        for (const callback of pending.values()) callback(0);
      }
    }).observe(document, { childList: true, subtree: true });
  });

  const stage = await openGlobe(page);
  // 剛選取時還在轉動
  await stage.getByRole("link", { name: "測量員 7 號", exact: true }).click();
  await page.getByRole("link", { name: "宇宙實驗室", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙實驗室");
  await expect(stage).toHaveCount(0);

  await expect(page.locator("html")).toHaveAttribute("data-pending-frames", /^\d+$/);
  expect(errors).toEqual([]);
});

test("landing_faq_answers_with_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title, sourcesTitle, image, answers] of [
    [
      "/moon-landings",
      "常見問題",
      "資料來源",
      ["NASA 科學視覺化工作室", "https://svs.gsfc.nasa.gov/4720"],
      [
        ["登陸地點為什麼多在月球正面？", /^因為在正面可以直接和地球通訊。/],
        ["阿波羅任務的旗子還在嗎？", /^大多還立著。/],
        ["用望遠鏡看得到登月小艇嗎？", /^看不到。.*約 80 公尺/],
        ["下一次載人登月是什麼時候？", /^NASA 的目標是 2028 年初.*2026 年 12 月 28 日/],
      ],
    ],
    [
      "/en/moon-landings",
      "Common questions",
      "Sources",
      ["NASA's Scientific Visualization Studio", "https://svs.gsfc.nasa.gov/4720"],
      [
        ["Why are most landing sites on the near side?", /^Because a lander on the near side/],
        ["Are the Apollo flags still there?", /^Most of them are still standing\./],
        ["Can you see the lunar landers with a telescope?", /^No\. .*about 80 meters/],
        ["When will people next land on the Moon?", /early 2028.*December 28, 2026/],
      ],
    ],
    [
      "/mars-landings",
      "常見問題",
      "資料來源",
      [
        "美國地質調查局（USGS）的火星全圖",
        "https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m",
      ],
      [
        ["登陸火星成功過幾次？", /^截至 2026 年底有 12 次軟著陸/],
        ["火星為什麼很難登陸？", /^因為火星的大氣太薄.*恐怖七分鐘/],
        ["目前還有哪些在火星上運作？", /^截至 2026 年 12 月，還在運作的是好奇號和毅力號。/],
        ["有人去過火星嗎？", /^沒有。/],
      ],
    ],
    [
      "/en/mars-landings",
      "Common questions",
      "Sources",
      [
        "global mosaic from the US Geological Survey (USGS)",
        "https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m",
      ],
      [
        ["How many Mars landings have succeeded?", /^As of the end of 2026 .*12 soft landings/],
        ["Why is it so hard to land on Mars?", /^Because the Martian atmosphere is too thin/],
        [
          "Which Mars missions are still working on the ground?",
          /^As of December 2026, Curiosity and Perseverance/,
        ],
        ["Has anyone been to Mars?", /^No\. /],
      ],
    ],
  ] as const) {
    await page.goto(path);
    const section = page.getByRole("region", { name: title });
    await expect(section.getByRole("heading", { level: 3 }), path).toHaveCount(answers.length);
    for (const [question, answer] of answers) {
      const heading = section.getByRole("heading", { level: 3, name: question, exact: true });
      const paragraph = heading.locator("xpath=following-sibling::p");
      await expect(paragraph, question).toHaveText(answer);
      await expect(paragraph.locator('a[href^="https://"]').first(), question).toBeVisible();
    }
    const sources = page.getByRole("region", { name: sourcesTitle });
    await expect(sources.getByRole("link", { name: image[0] })).toHaveAttribute("href", image[1]);
  }
  await context.close();
});

test("landing_pages_are_linked_and_indexed", async ({ page, request, baseURL }) => {
  // 月相、火星與探測器頁都有連結，語系與城市保留
  for (const [from, name, to] of [
    ["/moon?city=tokyo", "看每一次登陸月球的地點", "/moon-landings?city=tokyo"],
    ["/en/moon", "See where every Moon landing came down", "/en/moon-landings"],
    ["/mars", "看每一次登陸火星的地點", "/mars-landings"],
    ["/en/mars", "See where every Mars landing came down", "/en/mars-landings"],
    ["/probes", "月球登陸地點", "/moon-landings"],
    ["/en/probes", "Mars landing sites", "/en/mars-landings"],
  ]) {
    await page.goto(from);
    await expect(
      page.getByRole("main").getByRole("link", { name, exact: true }),
      from,
    ).toHaveAttribute("href", to);
  }

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const [path, title, image, parent] of [
    ["/moon-landings", "月球登陸地點", "moon-landings.zh-TW", "/moon"],
    ["/en/moon-landings", "Moon landing sites", "moon-landings.en", "/en/moon"],
    ["/mars-landings", "火星登陸地點", "mars-landings.zh-TW", "/mars"],
    ["/en/mars-landings", "Mars landing sites", "mars-landings.en", "/en/mars"],
  ]) {
    expect(sitemap, path).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms, path).toContain(`](${baseURL}${path}): `);
    const html = await (await request.get(`${path}?site=apollo-12`)).text();
    expect(html, path).toMatch(new RegExp(`<title>${title}[：:]`));
    expect(html, path).toMatch(/<meta name="description" content="[^"]{60,}"/);
    // 選取任務的網址都指向同一頁
    expect(html, path).toContain(`<link rel="canonical" href="${baseURL}${path}"/>`);
    expect(html, path).toContain(`"item":"${baseURL}${parent}"`);
    expect(html, path).toContain(`${baseURL}/og/${image}.jpg`);
    expect((await request.get(`/og/${image}.jpg`)).headers()["content-type"]).toBe("image/jpeg");
  }

  // Markdown 含完整清單與座標，不重複列出地圖上的標記
  const markdown = await (await request.get("/moon-landings?format=md")).text();
  expect(markdown.match(/^\|.*\[阿波羅 11 號\].*北緯 0\.67°、東經 23\.47°.*\|$/gm)).toHaveLength(1);
  expect(markdown.match(/\[嫦娥四號\]/g)).toHaveLength(1);
  expect(markdown.match(/\]\([^)]*site=/g)).toHaveLength(28);
  const enMarkdown = await (await request.get("/en/mars-landings?format=md")).text();
  expect(enMarkdown).toMatch(/\[Perseverance\].*18\.44° N, 77\.45° E/);

  // 登陸頁屬於導覽列的月相與火星
  const nav = page.getByRole("navigation", { name: "主要導覽" });
  await page.goto("/mars-landings");
  await expect(nav.getByRole("link", { name: "火星" })).toHaveAttribute("aria-current", "page");
  await page.goto("/moon-landings");
  await expect(nav.getByRole("link", { name: "月相" })).toHaveAttribute("aria-current", "page");
});
