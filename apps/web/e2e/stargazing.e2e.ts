import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { getLayoutShift, TRACK_LAYOUT_SHIFT } from "./fixtures/layout-shift";
import { getOutlook } from "./fixtures/outlook";
import { NO_SOURCES_WEB_URL } from "./fixtures/servers";

// 雲量來自 fixtures/source-server.ts：台北今晚 22 點起放晴、明晚多雲；東京每晚都是陰天。
// 測試可能在凌晨執行，今晚只剩一小段，因此等級與時段以公開 API 的結果比對

interface Night {
  date: string;
  darkStart: string;
  darkEnd: string;
  isOver: boolean;
  rating: "good" | "mixed" | "poor" | "unknown";
  bestWindow: { start: string; end: string; averageCloudPercent: number } | null;
  lowestCloudPercent: number | null;
  hours: { time: string; cloudPercent: number | null; isDark: boolean; isMoonUp: boolean }[];
}

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

/** 去除標籤與 React 的註解節點，方便比對含有標記的完整句子 */
function getText(html: string) {
  return html.replace(/<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs, "");
}

async function getNights(request: APIRequestContext, city: string) {
  const response = await request.get(`/api/v1/stargazing?city=${city}`);
  expect(response.status(), city).toBe(200);
  return ((await response.json()) as { data: { updatedAt: string; nights: Night[] } }).data;
}

/** 收集主控台的錯誤，包含 hydration 不一致；登入狀態的請求以未登入回應，不需要啟動後端 */
async function collectErrors(page: Page) {
  await page.route("**/api/auth/get-session", (route) => route.fulfill({ json: null }));
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test("stargazing_html_answers_directly", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/stargazing");
  const text = getText(html);
  // 城市、判斷、時段與雲量在同一句；天亮前改說下一晚
  expect(text).toMatch(
    /台北(今晚|下一晚)(適合觀星|觀星要看運氣|不適合觀星)：\d{1,2}月\d{1,2}日[^。]*\d{2}:\d{2} 到[^。]*\d{2}:\d{2}[^。]*雲量[^。]*\d+%[^。]*。/,
  );
  expect(html).toMatch(/<title>[^<]*今晚適合觀星嗎[^<]*觀星天氣[^<]*<\/title>/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/stargazing"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');

  // 來源、授權、有修改、更新時間與限制
  expect(html).toMatch(/<a href="https:\/\/api\.met\.no\/[^"]*"[^>]*>[^<]*MET Norway[^<]*<\/a>/);
  expect(html).toMatch(
    /<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/[^"]*"[^>]*>CC BY 4\.0<\/a>/,
  );
  expect(text).toContain("本站只取出雲量");
  expect(text).toMatch(/預報更新時間是 \d{1,2}月\d{1,2}日 \d{2}:\d{2}（台北時間）/);
  expect(text).toMatch(/沒有算進光害、霧霾和空氣透明度/);

  // 假預報的雲量是 87 到 99%；接近天亮時只剩幾個小時，最低值會跟著變
  const tokyo = getText(await getHtml(request, "/stargazing?city=tokyo"));
  expect(tokyo).toMatch(/東京(今晚|下一晚)不適合觀星：[^。]*雲量都在 (8[7-9]|9\d)% 以上。/);
  const english = await getHtml(request, "/en/stargazing?city=tokyo");
  expect(english).toMatch(/<title>[^<]*Is tonight good for stargazing[^<]*<\/title>/);
  expect(getText(english)).toMatch(
    /not good for stargazing in Tokyo[^.]*at or above (8[7-9]|9\d)%/,
  );
});

test("stargazing_hours_are_readable", async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/stargazing");
  const { nights } = await getNights(request, "taipei");

  // 沒有 JavaScript 也有每晚的圖與等效的表格
  const rows = page.getByTestId("stargazing-night");
  await expect(rows).toHaveCount(3);
  for (const [index, { hours, lowestCloudPercent }] of nights.entries()) {
    const row = rows.nth(index);
    await expect(row.getByRole("img", { name: /逐時雲量/ })).toBeVisible();
    await row.getByText("逐時數字").click();
    await expect(row.getByRole("columnheader")).toHaveText(["時刻", "雲量", "天色", "月亮"]);
    const cells = row.locator("tbody tr");
    await expect(cells).toHaveCount(hours.length);
    for (const [position, { time, cloudPercent, isDark, isMoonUp }] of hours.entries()) {
      await expect(cells.nth(position).locator("th, td")).toHaveText([
        time.slice(11, 16),
        cloudPercent === null ? "沒有資料" : `${cloudPercent}%`,
        // 還沒天黑時分傍晚與清晨
        isDark ? "天黑" : /^(還有餘光|天快亮了)$/,
        isMoonUp ? "在天上" : "不在天上",
      ]);
    }
    // 圖上直接標示雲量
    if (lowestCloudPercent !== null) {
      await expect(row.getByTestId("cloud-label").first()).toHaveText(/^\d+$/);
    }
  }
  await context.close();
});

test("stargazing_page_explains_missing_forecast", async ({ page, request }) => {
  const errors = await collectErrors(page);
  await page.goto(`${NO_SOURCES_WEB_URL}/stargazing`);

  await expect(page.getByText(/現在沒有台北(今晚|下一晚)的雲量預報/)).toBeVisible();
  const rows = page.getByTestId("stargazing-night");
  await expect(rows).toHaveCount(3);
  for (const row of await rows.all()) {
    await expect(row).toContainText(/\d{2}:\d{2} 到/);
    await expect(row).toContainText(/月亮/);
    await expect(row).toContainText("還沒有雲量預報");
  }
  await expect(page.getByText(/預報更新時間是/)).toHaveCount(0);
  expect(errors).toEqual([]);

  const response = await request.get(`${NO_SOURCES_WEB_URL}/api/v1/stargazing`);
  expect(response.status()).toBe(503);
});

test("slow_weather_does_not_delay_other_pages", async ({ request }) => {
  // 先編譯這些頁面，才不會算進回應時間
  for (const path of ["/", "/planets", "/constellations", "/iss"]) {
    await getHtml(request, path);
  }

  // 假來源在洛杉磯要 8 秒才回應
  for (const [path, contents] of [
    ["/?city=los-angeles", ["洛杉磯", "今晚時刻", "今晚在天上的行星"]],
    ["/planets?city=los-angeles", ["洛杉磯", "七顆行星怎麼找"]],
    ["/constellations?city=los-angeles", ["洛杉磯", "今晚在天上的星座"]],
    ["/iss?city=los-angeles", ["洛杉磯", "太空站現在在哪裡", "常見問題"]],
  ] as const) {
    const start = Date.now();
    const html = await getHtml(request, path);
    expect(Date.now() - start, path).toBeLessThan(2500);
    for (const content of contents) {
      expect(html, path).toContain(content);
    }
    expect(getOutlook(html).join(""), path).not.toMatch(/多半|運氣|適合觀星/);
  }
});

test("stargazing_faq_has_answers_and_sources", async ({ request }) => {
  const html = await getHtml(request, "/stargazing");
  for (const [question, answer] of [
    ["雲量多少適合觀星？", /^雲量低於 30%/],
    ["滿月的晚上適合觀星嗎？", /^適合看月亮和行星，不適合看銀河和暗星。/],
    ["光害影響有多大？", /^影響很大。/],
  ] as const) {
    const paragraph = html.match(
      new RegExp(`<h3[^>]*>${question}</h3><p[^>]*>(.*?)</p>`, "s"),
    )?.[1];
    expect(paragraph, question).toBeDefined();
    expect(getText(paragraph!), question).toMatch(answer);
    expect(paragraph, question).toMatch(/<a href="https:\/\//);
  }
});

test("stargazing_resource_matches_page", async ({ page, request }) => {
  const { nights, updatedAt } = await getNights(request, "taipei");
  await page.goto("/stargazing");
  const labels = { good: "適合", mixed: "看運氣", poor: "不適合", unknown: "還不能判斷" };

  const rows = page.getByTestId("stargazing-night");
  for (const [index, night] of nights.entries()) {
    const row = rows.nth(index);
    await expect(row.getByRole("time").first()).toHaveAttribute("datetime", night.date);
    await expect(row.getByTestId("rating")).toHaveText(
      night.isOver ? "已經過了" : labels[night.rating],
    );
    await expect(row).toContainText(night.darkStart.slice(11, 16));
    await expect(row).toContainText(night.darkEnd.slice(11, 16));
    if (night.bestWindow) {
      const { start, end, averageCloudPercent } = night.bestWindow;
      await expect(row).toContainText(start.slice(11, 16));
      await expect(row).toContainText(end.slice(11, 16));
      await expect(row).toContainText(`平均 ${averageCloudPercent}%`);
    }
  }
  await expect(page.getByText(/預報更新時間是/)).toContainText(updatedAt.slice(11, 16));
});

test("stargazing_chart_marks_best_window", async ({ page, request }) => {
  const errors = await collectErrors(page);
  await page.addInitScript(TRACK_LAYOUT_SHIFT);
  const { nights } = await getNights(request, "taipei");
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/stargazing?city=london");
    await expect(page.getByTestId("stargazing-night")).toHaveCount(3);
    await page.goto("/stargazing");
    const rows = page.getByTestId("stargazing-night");
    for (const [index, { bestWindow }] of nights.entries()) {
      await expect(rows.nth(index).getByTestId("best-window")).toHaveCount(bestWindow ? 1 : 0);
      // 雲量數字彼此不重疊
      const boxes = await rows
        .nth(index)
        .getByTestId("cloud-label")
        .evaluateAll((labels) =>
          labels
            .map((label) => label.getBoundingClientRect())
            .filter(({ width: size }) => size > 0)
            .map(({ left, right }) => ({ left, right })),
        );
      for (const [position, { left }] of boxes.slice(1).entries()) {
        expect(left, `${width}`).toBeGreaterThanOrEqual(boxes[position].right);
      }
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${width}`).toBe(0);
    expect(await getLayoutShift(page), `${width}`).toBeLessThan(0.01);
  }
  expect(errors).toEqual([]);
});

test("changing_city_updates_stargazing", async ({ page }) => {
  await page.goto("/stargazing");
  const select = page.getByRole("combobox", { name: "觀測城市" });
  await expect(async () => {
    await select.selectOption("taipei");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL("/stargazing?city=tokyo", { timeout: 1000 });
  }).toPass();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("東京今晚適合觀星嗎？");
  await expect(page.getByText(/東京(今晚|下一晚)不適合觀星/)).toBeVisible();
});

test("stargazing_is_indexed_and_linked", async ({ request, baseURL }) => {
  const sitemap = await getHtml(request, "/sitemap.xml");
  const llms = await getHtml(request, "/llms.txt");
  for (const path of ["/stargazing", "/en/stargazing"]) {
    expect(sitemap).toContain(`<loc>${baseURL}${path}</loc>`);
    expect(llms).toContain(`](${baseURL}${path}): `);
  }
  expect((await request.get("/og/stargazing.zh-TW.jpg")).headers()["content-type"]).toBe(
    "image/jpeg",
  );
  for (const path of ["/milky-way", "/meteor-showers"]) {
    expect(await getHtml(request, path), path).toContain('href="/stargazing"');
  }

  const markdown = await getHtml(request, "/stargazing?format=md");
  expect(markdown).toContain("MET Norway");
  expect(markdown).toMatch(/\| 時刻\s*\| 雲量\s*\| 天色\s*\| 月亮\s*\|/);
});
