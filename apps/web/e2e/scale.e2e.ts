import { expect as baseExpect, test, type Page } from "@playwright/test";

import { getStation, SCALE_OBJECTS } from "../src/lib/physics/cosmic-scale";
import { expectSection } from "./fixtures/navigation";

// 測試環境沒有顯示卡，每一格都慢，縮放停下來需要比較久
const expect = baseExpect.configure({ timeout: 30_000 });

const OBJECT_COUNT = SCALE_OBJECTS.length;

function getExplorer(page: Page) {
  const section = page.getByRole("region", { name: /大小比較圖|Size comparison/ });
  return {
    section,
    chart: section.getByRole("img"),
    slider: section.getByRole("slider"),
    smaller: section.getByRole("button", { name: "更小" }),
    larger: section.getByRole("button", { name: "更大" }),
    name: section.getByRole("heading", { level: 3 }),
    status: section.getByRole("status"),
  };
}

function readZoom(page: Page): Promise<number> {
  return getExplorer(page).slider.evaluate((input: HTMLInputElement) => input.valueAsNumber);
}

/** 等圖停下來，並確認已經 hydrate */
async function openScale(page: Page, path = "/scale") {
  await page.goto(path);
  // hydrate 之後才會補上看不到的物體
  await expect(getExplorer(page).chart.locator("g[data-index]")).toHaveCount(OBJECT_COUNT);
}

/** 物體在圖上的寬度，以像素為單位 */
function readWidth(page: Page, index: number): Promise<number> {
  return getExplorer(page)
    .chart.locator(`g[data-index="${index}"] > circle`)
    .first()
    .evaluate((circle) => circle.getBoundingClientRect().width);
}

test("zoom_controls_change_scale", async ({ page, browser, baseURL }) => {
  // 依序操作每一種控制方式，其中兩次橫跨整個範圍
  test.slow();
  await openScale(page);
  const { section, chart, slider, smaller, larger, name, status } = getExplorer(page);
  await expect(name).toHaveText("地球");
  // 地球與月球依真實比例
  expect((await readWidth(page, 7)) / (await readWidth(page, 6))).toBeCloseTo(12_756 / 3475, 1);

  // 按鈕：過程連續，停下來才改網址
  await page.evaluate(() => {
    const widths: number[] = [];
    Object.assign(window, { widths });
    const earth = document.querySelector('g[data-index="7"]')!;
    requestAnimationFrame(function record() {
      widths.push(earth.getBoundingClientRect().width);
      requestAnimationFrame(record);
    });
  });
  await larger.click();
  await expect(name).toHaveText("木星");
  await expect(page).toHaveURL("/scale?at=jupiter");
  await expect(status).toHaveText("木星，142,984 公里");
  const widths = await page.evaluate(() => (window as unknown as { widths: number[] }).widths);
  expect(new Set(widths).size).toBeGreaterThan(8);
  expect(widths).toEqual([...widths].sort((a, b) => b - a));

  // 鍵盤
  await slider.press("ArrowRight");
  await expect(name).toHaveText("太陽");
  await slider.press("End");
  await expect(name).toHaveText("可觀測宇宙", { timeout: 10_000 });
  await expect(larger).toHaveAttribute("aria-disabled", "true");
  await expect(section.getByText("930 億光年", { exact: true })).toBeVisible();
  await slider.press("Home");
  await expect(name).toHaveText("人", { timeout: 10_000 });
  await expect(smaller).toHaveAttribute("aria-disabled", "true");

  // 滑桿
  await slider.fill("9.45");
  await expect(name).toHaveText("太陽");
  await expect(page).toHaveURL("/scale?at=sun");

  // 按住 Ctrl 的滾輪
  await chart.hover();
  const beforeWheel = await readZoom(page);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, 300);
  await expect.poll(() => readZoom(page)).toBeGreaterThan(beforeWheel + 0.3);
  await page.mouse.wheel(0, -300);
  await page.mouse.wheel(0, -300);
  await expect.poll(() => readZoom(page)).toBeLessThan(beforeWheel - 0.3);
  await page.keyboard.up("Control");

  // 點圖上的物體
  await openScale(page, "/scale?at=earth");
  await chart.locator('g[data-index="6"]').click();
  await expect(name).toHaveText("月球");

  // 從清單選太陽，圖回到畫面內；網址可以分享
  await page
    .getByRole("region", { name: "由小到大" })
    .getByRole("link", { name: "太陽", exact: true })
    .click();
  await expect(name).toHaveText("太陽");
  await expect(chart).toBeInViewport({ ratio: 0.9 });
  await expect(page).toHaveURL("/scale?at=sun");
  for (const path of ["/scale?at=sun", "/scale?at=sun&city=tokyo"]) {
    await openScale(page, path);
    await expect(name).toHaveText("太陽");
    await expect(section.getByText("139 萬公里", { exact: true })).toBeVisible();
    await expect(section.getByText("9.7 倍", { exact: true })).toBeVisible();
    await expect(section.getByText(/地球的 109 倍/)).toBeVisible();
    await expect(page).toHaveURL(path);
  }
  await openScale(page, "/scale?at=nothing");
  await expect(name).toHaveText("地球");

  // 雙指張開是放大，也就是看更小的東西
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 800 },
  });
  const phone = await context.newPage();
  await openScale(phone);
  await getExplorer(phone).chart.scrollIntoViewIfNeeded();
  const box = (await getExplorer(phone).chart.boundingBox())!;
  const client = await context.newCDPSession(phone);
  const beforePinch = await readZoom(phone);
  const getTouches = (gap: number) =>
    [-gap, gap].map((offset, id) => ({
      x: box.x + box.width / 2 + offset,
      y: box.y + box.height / 2,
      id,
    }));
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: getTouches(20),
  });
  for (let gap = 30; gap <= 140; gap += 10) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: getTouches(gap),
    });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(getExplorer(phone).name).toHaveText("月球");
  // 兩指的距離變成 7 倍，畫面寬度代表的距離就是原來的七分之一；放開後會再滑行一小段
  const change = beforePinch - (await readZoom(phone));
  expect(change).toBeGreaterThan(Math.log10(7) - 0.05);
  expect(change).toBeLessThan(Math.log10(7) + 0.4);
  expect(await phone.evaluate(() => window.visualViewport!.scale)).toBe(1);
  await context.close();
});

test("zoom_reverses_midway", async ({ page }) => {
  // 還沒停下來就往反方向按，依即將到達的那一站計算
  await openScale(page, "/scale?at=human");
  const { smaller, larger, name } = getExplorer(page);
  for (let count = 0; count < 4; count++) {
    await larger.click();
  }
  await expect(smaller).not.toHaveAttribute("aria-disabled", "true", { timeout: 200 });
  await smaller.click();
  await expect(name).toHaveText("聖母峰");

  await openScale(page, "/scale?at=observable-universe");
  for (let count = 0; count < 4; count++) {
    await smaller.click();
  }
  await larger.click();
  await expect(name).toHaveText("本星系群");
  // 到了兩端才停用
  await expect(larger).not.toHaveAttribute("aria-disabled", "true");
});

test("zoom_follows_url", async ({ page }) => {
  await openScale(page, "/scale?at=sun");
  const { slider, name } = getExplorer(page);
  // 同一頁的兩筆瀏覽紀錄，回到前一筆時網址改變、頁面沒有重新載入
  await page.evaluate(() => {
    history.pushState(null, "", "/scale?at=moon");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(name).toHaveText("月球");
  const getZoomOf = (target: string) =>
    getStation(SCALE_OBJECTS.findIndex(({ id }) => id === target));
  await expect.poll(() => readZoom(page)).toBeCloseTo(getZoomOf("moon"), 2);

  await slider.press("ArrowRight");
  await expect(page).toHaveURL("/scale?at=earth");
  await page.goBack();
  await expect(name).toHaveText("太陽");
  await expect.poll(() => readZoom(page)).toBeCloseTo(getZoomOf("sun"), 2);
  await expect(page).toHaveURL("/scale?at=sun");
});

test("zoom_stops_when_leaving", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    Object.assign(window, { frameRequests: 0 });
    window.requestAnimationFrame = (callback) => {
      (window as unknown as { frameRequests: number }).frameRequests += 1;
      return request(callback);
    };
  });
  const countFrames = () =>
    page.evaluate(async () => {
      const counter = window as unknown as { frameRequests: number };
      const before = counter.frameRequests;
      await new Promise((resolve) => setTimeout(resolve, 500));
      return counter.frameRequests - before;
    });

  await openScale(page);
  await getExplorer(page).slider.press("End");
  expect(await countFrames()).toBeGreaterThan(3);
  await page.getByRole("navigation", { name: "麵包屑" }).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙實驗室");
  // 換頁本身可能還有一兩個畫面要更新
  await expect.poll(countFrames).toBe(0);
  expect(errors).toEqual([]);
});

test("shapes_match_declared_size", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await openScale(page, "/scale?at=human");
  const { chart, slider, name } = getExplorer(page);

  for (const [index, object] of SCALE_OBJECTS.entries()) {
    const width = "width" in object ? object.width : 1;
    const height = "height" in object ? object.height : 1;
    // 圖形的座標以物體大小為 1；沿著每條輪廓取點，旋轉過的圖形也量得準
    const box = await chart
      .locator(`g[data-index="${index}"]`)
      .evaluate((group: SVGGraphicsElement) => {
        const toGroup = group.getScreenCTM()!.inverse();
        const xs: number[] = [];
        const ys: number[] = [];
        for (const shape of group.querySelectorAll<SVGGeometryElement>("path, circle, ellipse")) {
          const matrix = toGroup.multiply(shape.getScreenCTM()!);
          const { stroke, strokeWidth, vectorEffect } = getComputedStyle(shape);
          const isScaled = stroke !== "none" && vectorEffect === "none";
          const margin = isScaled ? (Number.parseFloat(strokeWidth) / 2) * matrix.a : 0;
          const length = shape.getTotalLength();
          // 星點是長度為零的線段，直接讀座標
          const points =
            length > 0
              ? Array.from({ length: 161 }, (_, step) =>
                  shape.getPointAtLength((length * step) / 160),
                )
              : [...shape.getAttribute("d")!.matchAll(/M(\S+) (\S+)h0/g)].map(
                  ([, x, y]) => new DOMPoint(Number(x), Number(y)),
                );
          for (const point of points) {
            const { x, y } = new DOMPoint(point.x, point.y).matrixTransform(matrix);
            xs.push(x - margin, x + margin);
            ys.push(y - margin, y + margin);
          }
        }
        // 中軸附近的左緣；放大幾十倍、只露出邊緣時，看到的就是這裡
        const axisXs = xs.filter((_, index) => Math.abs(ys[index]) < 0.05);
        return {
          axisLeft: Math.min(...axisXs),
          width: Math.max(...xs) - Math.min(...xs),
          height: Math.max(...ys) - Math.min(...ys),
        };
      });
    expect
      .soft(Math.abs(Math.max(box.width, box.height) - Math.max(1, width)), object.id)
      .toBeLessThan(0.03);
    // 標示線與排列依宣告的寬高計算
    expect(Math.abs(box.width - width), `${object.id} 寬`).toBeLessThan(0.03);
    expect(Math.abs(box.height - height), `${object.id} 高`).toBeLessThan(0.03);

    if (!("isGrounded" in object)) {
      expect(Math.abs(box.axisLeft + width / 2), `${object.id} 左緣`).toBeLessThan(0.012);
    }

    if (index < SCALE_OBJECTS.length - 1) {
      // 右側真的畫出了下一個物體，不是只有名稱
      const hasNext = await chart.evaluate((svg, nextIndex) => {
        const { left, top, width: chartWidth, height: chartHeight } = svg.getBoundingClientRect();
        for (let x = 0.7; x < 1; x += 0.005) {
          for (let y = 0.02; y < 1; y += 0.02) {
            const hit = document.elementFromPoint(left + x * chartWidth, top + y * chartHeight);
            if (hit?.closest(`g[data-index="${nextIndex}"]`)) {
              return true;
            }
          }
        }
        return false;
      }, index + 1);
      expect(hasNext, `${object.id} 之後`).toBe(true);
      const current = (await name.textContent())!;
      await slider.press("ArrowRight");
      await expect(name).not.toHaveText(current);
    }
  }
});

test("page_scrolls_over_chart", async ({ page, browser, baseURL }) => {
  await openScale(page);
  const { chart } = getExplorer(page);
  await chart.hover();
  const zoom = await readZoom(page);
  const top = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(top + 200);
  expect(await readZoom(page)).toBe(zoom);

  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 800 },
  });
  const phone = await context.newPage();
  await openScale(phone);
  await getExplorer(phone).chart.scrollIntoViewIfNeeded();
  const box = (await getExplorer(phone).chart.boundingBox())!;
  const phoneTop = await phone.evaluate(() => window.scrollY);
  const phoneZoom = await readZoom(phone);
  const client = await context.newCDPSession(phone);
  const getTouch = (offset: number) => [
    { x: box.x + box.width / 2, y: box.y + box.height / 2 + offset },
  ];
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: getTouch(0) });
  for (let offset = -10; offset >= -250; offset -= 10) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: getTouch(offset),
    });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => phone.evaluate(() => window.scrollY)).toBeGreaterThan(phoneTop + 150);
  expect(await readZoom(phone)).toBe(phoneZoom);
  await context.close();
});

test("scale_list_is_complete_without_javascript", async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  expect((await page.goto("/scale"))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙有多大？");
  await expect(page.getByText(/930 億光年.*大約要放大 27 次/)).toBeVisible();

  const { section, chart, name } = getExplorer(page);
  await expect(chart).toBeVisible();
  await expect(name).toHaveText("地球");
  await expect(section.getByText(/靜態圖/)).toBeVisible();
  await expect(section.locator("input, button").filter({ visible: true })).toHaveCount(0);

  const list = page.getByRole("region", { name: "由小到大" });
  const items = list.getByRole("listitem");
  await expect(items).toHaveCount(OBJECT_COUNT);
  for (const [title, ...facts] of [
    ["台北 101", "508 公尺", "藍鯨的 17 倍", "光走同樣的距離要 1.7 微秒"],
    ["台灣", "394 公里", "中子星的 20 倍", "光走同樣的距離要 1.3 毫秒"],
    ["太陽", "139 萬公里", "木星的 9.7 倍", "光走同樣的距離要 4.6 秒"],
    ["銀河系", "10 萬光年", "大麥哲倫星系的 3.1 倍", "光走同樣的距離要 10 萬年"],
    ["可觀測宇宙", "930 億光年", "史隆長城的 68 倍", "光走同樣的距離要 930 億年"],
  ]) {
    const item = items.filter({ has: page.getByRole("link", { name: title, exact: true }) });
    for (const fact of facts) {
      await expect(item, title).toContainText(fact);
    }
    await expect(item.getByRole("link", { name: "來源" })).toHaveAttribute("href", /^https:\/\//);
  }

  // 彈珠的結果
  const shrunk = page.getByRole("region", { name: "把地球縮小" });
  await expect(shrunk.getByText(/直徑 1\.6 公分的彈珠/)).toBeVisible();
  await expect(shrunk.locator("dl > div").first()).toContainText("月球4.4 公釐 離地球 48.2 公分");
  await expect(shrunk.locator("dl > div").nth(1)).toContainText("太陽1.7 公尺 離地球 188 公尺");

  // 清單的連結換到那一站的靜態圖
  await items.getByRole("link", { name: "太陽", exact: true }).click();
  await expect(name).toHaveText("太陽");
  await expect(page).toHaveURL("/scale?at=sun#chart");
  await context.close();

  const markdown = await (await request.get("/scale?format=md")).text();
  for (const text of [
    "太陽",
    "139 萬公里",
    "木星的 9.7 倍",
    "光走同樣的距離要 4.6 秒",
    "可觀測宇宙",
  ]) {
    expect(markdown).toContain(text);
  }
  expect(markdown.match(/光走同樣的距離要/g)).toHaveLength(OBJECT_COUNT);
  // 圖與滑桿整段略過，不留下空的標題
  expect(markdown).not.toContain("大小比較圖");
});

test("scale_respects_reduced_motion", async ({ page }) => {
  const recordFrames = () =>
    page.evaluate(() => {
      const transforms = new Set<string>();
      const announcements: string[] = [];
      Object.assign(window, { transforms, announcements });
      const earth = document.querySelector('g[data-index="7"]')!;
      new MutationObserver(() => transforms.add(earth.getAttribute("transform")!)).observe(earth, {
        attributeFilter: ["transform"],
      });
      const status = document.querySelector('#chart [role="status"]')!;
      new MutationObserver(() => announcements.push(status.textContent!)).observe(status, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
  const readFrames = () =>
    page.evaluate(() => {
      const { transforms, announcements } = window as unknown as {
        transforms: Set<string>;
        announcements: string[];
      };
      return { transforms: transforms.size, announcements };
    });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScale(page);
  const { larger, name, status } = getExplorer(page);
  // 剛開啟頁面時不播報
  await expect(status).toBeEmpty();
  await recordFrames();
  await larger.click();
  await expect(name).toHaveText("木星");
  expect(await readFrames()).toEqual({ transforms: 1, announcements: ["木星，142,984 公里"] });

  // 有動態時，連按三次也只在停下來後播報一次
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openScale(page);
  await recordFrames();
  await larger.click({ clickCount: 3, delay: 20 });
  await expect(name).toHaveText("大角星");
  const { transforms, announcements } = await readFrames();
  expect(transforms).toBeGreaterThan(8);
  expect(announcements).toEqual(["大角星，3530 萬公里"]);
});

test("scale_layout_stays_still", async ({ page }) => {
  // 逐一檢查兩種語系、四種寬度的每一站
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/scale", "/en/scale"]) {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await openScale(page, path);
      const { slider, name } = getExplorer(page);
      const readLayout = () =>
        page.evaluate(() => {
          const main = document.querySelector("main")!;
          const [first] = document.querySelectorAll("#chart dl dd");
          return [main.scrollHeight, first.getBoundingClientRect().top + window.scrollY];
        });
      await slider.press("Home");
      await expect(name).toHaveText(/^(人|Person)$/);
      const layout = await readLayout();
      for (let index = 1; index < OBJECT_COUNT; index++) {
        const previous = (await name.textContent())!;
        await slider.press("ArrowRight");
        await expect(name).not.toHaveText(previous);
        expect(await readLayout(), `${path} ${width} ${await name.textContent()}`).toEqual(layout);
      }
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} ${width}`).toBeLessThanOrEqual(width);
    }
  }
});

test("scale_page_is_linked_and_indexed", async ({ page, request, baseURL }) => {
  for (const [path, name, href] of [
    ["/lab", "宇宙的大小", "/scale"],
    ["/", "宇宙的大小", "/scale"],
    ["/en/lab", "Size of the universe", "/en/scale"],
    ["/en", "Size of the universe", "/en/scale"],
  ]) {
    await page.goto(path);
    const item = page.getByRole("main").getByRole("listitem").filter({ hasText: name });
    await expect(item.getByRole("link", { name }), path).toHaveAttribute("href", href);
    await expect(item.locator("svg"), path).toBeVisible();
  }
  await page.goto("/lab");
  await page.getByRole("main").getByRole("link", { name: "宇宙的大小" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙有多大？");
  await expectSection(page, "宇宙實驗室", "宇宙的大小");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const [path, title, description, crumb, faq] of [
    ["/scale", /宇宙有多大.*星球大小比較/, /930 億光年/, "宇宙的大小", "常見問題"],
    [
      "/en/scale",
      /How big is the universe.*size comparison/i,
      /93 billion light-years/,
      "Size of the universe",
      "FAQ",
    ],
  ] as const) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms).toContain(`${baseURL}${path}`);

    await page.goto(path);
    await expect(page).toHaveTitle(title);
    const getMeta = (selector: string) => page.locator(selector).getAttribute("content");
    expect(await getMeta('meta[name="description"]')).toMatch(description);
    expect(await getMeta('meta[property="og:image"]')).toMatch(/\/og\/scale\.(zh-TW|en)\.jpg$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${baseURL}${path}`,
    );
    const jsonLd = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent())!,
    );
    expect(jsonLd.itemListElement[2]).toMatchObject({ name: crumb, item: `${baseURL}${path}` });

    const questions = page.getByRole("region", { name: faq }).getByRole("heading", { level: 3 });
    await expect(questions).toHaveCount(4);
    for (const question of await questions.all()) {
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
  }
});
