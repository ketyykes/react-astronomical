import { expect, test, type Page } from "@playwright/test";

import { expectSection } from "./fixtures/navigation";

const RATIO_TABLE = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html";

function getWeights(page: Page) {
  const section = page.getByRole("region", { name: "你的體重" });
  return {
    section,
    input: section.getByRole("textbox", { name: "地球上的體重" }),
    // 名稱與讀數在同一列
    getRow: (name: string) =>
      section.locator("dl > div").filter({ has: page.getByText(name, { exact: true }) }),
  };
}

function getJump(page: Page) {
  const section = page.getByRole("region", { name: "同時起跳" });
  return { section, play: section.getByRole("button", { name: "一起跳" }) };
}

/** 每個人的腳離地面多少像素 */
function readHeights(page: Page) {
  return page.evaluate(() => {
    const ground = document.querySelector('[data-testid="ground"]')!.getBoundingClientRect().top;
    const jumpers = [...document.querySelectorAll<HTMLElement>('[data-testid^="jumper-"]')];
    return Object.fromEntries(
      jumpers.map((jumper) => [
        jumper.dataset.testid!.replace("jumper-", ""),
        // 頁面上方的高度不同時，瀏覽器回報的位置會差極小的一點
        Math.round((ground - jumper.getBoundingClientRect().bottom) * 100) / 100,
      ]),
    );
  });
}

/** hydrate 之前按鈕沒有作用，因此重試到開始播放 */
async function startJump(page: Page) {
  const { play } = getJump(page);
  await expect(async () => {
    await play.click({ timeout: 1000 });
    await expect(play).toBeDisabled({ timeout: 500 });
  }).toPass();
}

test("weights_are_shown_before_input", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  expect((await page.goto("/gravity"))?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("你在其他星球有多重");
  await expect(
    page.getByText(/^地球上 60 公斤的人.*約 10 公斤.*22\.6 公斤.*141\.6 公斤/),
  ).toBeVisible();

  const { section, input, getRow } = getWeights(page);
  await expect(section.locator("dl > div")).toHaveCount(9);
  for (const [name, weight, ratio] of [
    ["水星", "22.7", "0.378"],
    ["金星", "54.4", "0.907"],
    ["月球", "10.0", "0.166"],
    ["火星", "22.6", "0.377"],
    ["木星", "141.6", "2.36"],
    ["土星", "55.0", "0.916"],
    ["天王星", "53.3", "0.889"],
    ["海王星", "67.2", "1.12"],
    ["冥王星", "4.3", "0.071"],
  ]) {
    await expect(getRow(name)).toContainText(`${weight} 公斤`);
    await expect(getRow(name)).toContainText(`地球的 ${ratio} 倍`);
  }
  await expect(input).toBeHidden();
  await expect(section.getByText(/JavaScript/)).toBeVisible();
  await context.close();
});

test("weight_input_updates_every_world", async ({ page }) => {
  // 通知元件在頁面載入後才下載，等它下載完再開始記錄請求
  await page.goto("/gravity", { waitUntil: "networkidle" });
  const { section, input, getRow } = getWeights(page);
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue("60");

  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url() + (request.postData() ?? "")));

  // 中文輸入法打出的全形數字也能用
  await input.fill("７０");
  await expect(getRow("月球")).toContainText("11.6 公斤");
  await expect(section.getByText("地球上 70.0 公斤的人")).toBeVisible();

  const status = section.getByRole("status");
  await expect(status).toContainText("月球 11.6 公斤");
  await status.evaluate((element) => {
    Object.assign(window, { announcements: 0 });
    new MutationObserver(() => {
      (window as unknown as { announcements: number }).announcements += 1;
    }).observe(element, { childList: true, characterData: true, subtree: true });
  });
  // 連續輸入時，停下來才播報一次
  await input.fill("");
  await input.pressSequentially("123.4", { delay: 100 });
  await expect(status).toContainText("月球 20.5 公斤");
  expect(
    await page.evaluate(() => (window as unknown as { announcements: number }).announcements),
  ).toBe(1);

  await input.fill("70");
  for (const [name, weight] of [
    ["水星", "26.5"],
    ["月球", "11.6"],
    ["木星", "165.2"],
    ["冥王星", "5.0"],
  ]) {
    await expect(getRow(name)).toContainText(`${weight} 公斤`);
  }
  await expect(section.getByRole("status")).toContainText("月球 11.6 公斤");

  await section.getByRole("button", { name: "磅" }).click();
  await expect(input).toHaveValue("154.3");
  await expect(getRow("月球")).toContainText("25.6 磅");
  await expect(getRow("木星")).toContainText("364.2 磅");
  // 來回切換不會因為四捨五入而改變
  await section.getByRole("button", { name: "公斤" }).click();
  await expect(input).toHaveValue("70");
  await expect(getRow("木星")).toContainText("165.2 公斤");

  for (const value of ["", "0", "-5", "501", "abc"]) {
    await input.fill(value);
    await input.blur();
    await expect(input, value).toHaveAttribute("aria-invalid", "true");
    await expect(input, value).toHaveAccessibleDescription(/大於 0.*500/);
    await expect(getRow("月球"), value).toContainText("11.6 公斤");
  }
  await input.fill("500");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await expect(getRow("月球")).toContainText("83.0 公斤");

  // 按 Enter 也不送出
  await input.press("Enter");
  await expect(page).toHaveURL("/gravity");
  expect(requests).toEqual([]);
  // 也沒有存在瀏覽器裡
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
});

test("jumpers_land_in_gravity_order", async ({ page }) => {
  await page.goto("/gravity");
  const { play } = getJump(page);
  const peaks = await readHeights(page);

  // 每次繪製都記錄位置，不受測試程式讀取的快慢影響
  await page.evaluate(() => {
    const frames: { time: number; heights: Record<string, number> }[] = [];
    Object.assign(window, { frames });
    requestAnimationFrame(function record(time) {
      const ground = document.querySelector('[data-testid="ground"]')!.getBoundingClientRect().top;
      const heights: Record<string, number> = {};
      for (const jumper of document.querySelectorAll<HTMLElement>('[data-testid^="jumper-"]')) {
        heights[jumper.dataset.testid!.replace("jumper-", "")] =
          ground - jumper.getBoundingClientRect().bottom;
      }
      frames.push({ time, heights });
      requestAnimationFrame(record);
    });
  });
  await startJump(page);
  await expect(play).toBeEnabled({ timeout: 15_000 });

  const frames = await page.evaluate(
    () =>
      (window as unknown as { frames: { time: number; heights: Record<string, number> }[] }).frames,
  );
  // 從大家都在地面開始看
  const start = frames.findIndex(({ heights }) => Object.values(heights).every((y) => y < 0.5));
  const jump = frames.slice(start);
  const getLanding = (id: string) => {
    const takeoff = jump.findIndex(({ heights }) => heights[id] > 1);
    expect(takeoff, id).toBeGreaterThan(0);
    return jump.findIndex(({ heights }, index) => index > takeoff && heights[id] < 0.5);
  };

  const order = ["jupiter", "neptune", "earth", "saturn", "venus", "uranus", "mercury", "moon"];
  const landings = [...order, "pluto"].map(getLanding);
  expect(landings).toEqual([...landings].sort((a, b) => a - b));
  // 木星落地時，月球上的人還在往上
  expect(jump[landings[0]].heights.moon).toBeGreaterThan(5);
  // 真實時間：冥王星約 7 秒才落地，另含起跳前的準備
  const duration = jump[landings.at(-1)!].time - jump[0].time;
  expect(duration).toBeGreaterThan(6500);
  expect(duration).toBeLessThan(9000);

  // 結束後回到最高點的靜態圖，可以再跳一次
  expect(await readHeights(page)).toEqual(peaks);
  await play.click();
  await expect(play).toBeDisabled();
});

test("jump_keeps_real_time_on_slow_devices", async ({ page }) => {
  await page.goto("/gravity");
  await startJump(page);
  // 每格多占用主執行緒 0.2 秒，約每秒 4 格；在頁面裡計時，不受測試程式讀取的快慢影響
  const seconds = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const start = performance.now();
        requestAnimationFrame(function slow() {
          if (!document.querySelector('[aria-disabled="true"]')) {
            resolve((performance.now() - start) / 1000);
            return;
          }
          const end = performance.now() + 200;
          while (performance.now() < end);
          setTimeout(() => requestAnimationFrame(slow), 20);
        });
      }),
  );
  // 冥王星約 7 秒落地，加上前後各停半秒
  expect(seconds).toBeGreaterThan(5);
  expect(seconds).toBeLessThan(10);
});

test("jump_is_static_with_reduced_motion", async ({ page, browser, baseURL }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });

  for (const current of [page, await context.newPage()]) {
    for (const [path, title, moon, pluto] of [
      ["/gravity", "同時起跳", /月球.*1\.81 公尺.*2\.98 秒/, /冥王星.*4\.23 公尺.*6\.97 秒/],
      [
        "/en/gravity",
        "Everyone jumps at once",
        /Moon.*1\.81 m.*2\.98 s/,
        /Pluto.*4\.23 m.*6\.97 s/,
      ],
    ] as const) {
      for (const width of [320, 390, 768, 1280]) {
        await current.setViewportSize({ width, height: 800 });
        await current.goto(path);
        const section = current.getByRole("region", { name: title });
        await expect(section.getByRole("button")).toHaveCount(0);
        await expect(section.locator("dl > div")).toHaveCount(10);
        await expect(section.locator("dl > div").filter({ hasText: moon })).toBeVisible();
        await expect(section.locator("dl > div").filter({ hasText: pluto })).toBeVisible();

        // 圖停在最高點：高度與重力成反比
        const heights = await readHeights(current);
        expect(heights.pluto / heights.earth).toBeCloseTo(1 / 0.071, 0);
        expect(heights.jupiter).toBeGreaterThan(3);
      }
    }
  }
  await context.close();

  for (const path of ["/gravity", "/en/gravity"]) {
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} ${width}`).toBeLessThanOrEqual(width);
    }
  }
});

test("jump_stops_when_leaving", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // 未啟動的後端以外，主控台不可有錯誤
  page.on("console", (message) => {
    if (message.type() === "error" && !message.location().url.includes("/api/auth/")) {
      errors.push(message.text());
    }
  });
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

  await page.goto("/gravity");
  await startJump(page);
  expect(await countFrames()).toBeGreaterThan(3);

  await page.getByRole("navigation", { name: "麵包屑" }).getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("宇宙實驗室");
  await expect(page.getByTestId("jumper-moon")).toHaveCount(0);
  // 換頁本身可能還有一兩個畫面要更新
  await expect.poll(countFrames).toBe(0);
  expect(errors).toEqual([]);
});

test("gravity_faq_answers_with_sources", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();

  for (const [path, title] of [
    ["/gravity", "常見問題"],
    ["/en/gravity", "FAQ"],
  ]) {
    await page.goto(path);
    const questions = page.getByRole("region", { name: title }).getByRole("heading", { level: 3 });
    await expect(questions, path).toHaveCount(5);
    for (const question of await questions.all()) {
      await expect(question).toHaveText(/[？?]$/);
      const answer = question.locator("xpath=following-sibling::p");
      await expect(answer).toHaveText(/.{40,}/);
      await expect(answer.locator('a[href^="https://"]').first()).toBeVisible();
    }
    const main = page.getByRole("main");
    await expect(main.locator(`a[href="${RATIO_TABLE}"]`).first()).toBeVisible();
    // 氣態行星的數字以 1 bar 的高度計算
    await expect(main.getByText(/1 bar/).first()).toBeVisible();
  }
  await context.close();
});

test("gravity_page_is_linked_and_indexed", async ({ page, request, baseURL }) => {
  for (const [path, name, href] of [
    ["/lab", "星球重力", "/gravity"],
    ["/", "星球重力", "/gravity"],
    ["/en/lab", "Planet gravity", "/en/gravity"],
    ["/en", "Planet gravity", "/en/gravity"],
  ]) {
    await page.goto(path);
    const item = page.getByRole("main").getByRole("listitem").filter({ hasText: name });
    await expect(item.getByRole("link", { name }), path).toHaveAttribute("href", href);
    await expect(item.locator("svg"), path).toBeVisible();
  }
  await page.goto("/lab");
  await page.getByRole("main").getByRole("link", { name: "星球重力" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("你在其他星球有多重");
  await expectSection(page, "宇宙實驗室", "星球重力");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const llms = await (await request.get("/llms.txt")).text();
  for (const [path, title, description, crumb] of [
    ["/gravity", /其他星球有多重/, /月球/, "星球重力"],
    ["/en/gravity", /your weight on other planets/i, /Moon/, "Planet gravity"],
  ] as const) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms).toContain(`${baseURL}${path}`);

    await page.goto(path);
    await expect(page).toHaveTitle(title);
    const getMeta = (selector: string) => page.locator(selector).getAttribute("content");
    expect(await getMeta('meta[name="description"]')).toMatch(description);
    expect(await getMeta('meta[property="og:image"]')).toMatch(/\/og\/gravity\.(zh-TW|en)\.jpg$/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${baseURL}${path}`,
    );
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(3);
    const jsonLd = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent())!,
    );
    expect(jsonLd["@type"]).toBe("BreadcrumbList");
    expect(jsonLd.itemListElement).toHaveLength(3);
    expect(jsonLd.itemListElement[2]).toMatchObject({ name: crumb, item: `${baseURL}${path}` });
  }
});
