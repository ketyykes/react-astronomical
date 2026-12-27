import { expect, test, type APIRequestContext } from "@playwright/test";

import { NO_LAUNCHES_WEB_URL } from "./fixtures/servers";

// 軌道根數來自 fixtures/launch-server.ts，時間是今天；過境次數隨日期改變，可能一次都沒有

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

/** 去除標籤與 React 的註解節點，方便比對含有連結的完整句子 */
function getText(html: string) {
  return html.replace(/<script.*?<\/script>|<!--.*?-->|<[^>]+>/gs, "");
}

/** 以公開 API 取得同一座城市的過境，與頁面內容比對 */
async function getPasses(request: APIRequestContext, city: string) {
  const response = await request.get(`/api/v1/iss?city=${city}`);
  expect(response.status(), city).toBe(200);
  const { data } = (await response.json()) as { data: { passes: { start: { time: string } }[] } };
  return data.passes;
}

test("iss_page_answers_next_pass", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/iss?city=taipei");
  // 即將發生、正在進行、7 天內沒有
  expect(getText(html)).toMatch(
    /下一次在台北看得到國際太空站，是[^。]*\d{1,2}月\d{1,2}日[^。]*\d{2}:\d{2}，[^。]*分鐘。[^。]*[東西南北]方[^。]*仰角 \d+ 度[^。]*。|國際太空站正在飛過台北的天空[^。]*\d{2}:\d{2}[^。]*仰角 \d+ 度[^。]*。|未來 7 天在台北看不到國際太空站。/,
  );
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/iss"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toMatch(
    /<a href="https:\/\/wheretheiss\.at\/w\/developer"[^>]*>Where the ISS at\?<\/a>/,
  );

  const english = getText(await getHtml(request, "/en/iss?city=new-york"));
  expect(english).toMatch(
    /The next time you can see the International Space Station from New York is [^.]*[A-Z][a-z]+ \d{1,2}[^.]*\d{2}:\d{2}[^.]*\.[^.]*\d+° up[^.]*\.|The International Space Station is crossing the sky over New York right now[^.]*\.|The International Space Station cannot be seen from New York in the next 7 days\./,
  );
});

test("iss_passes_follow_selected_city", async ({ page, request }) => {
  const rows = page.getByRole("table", { name: "未來 7 天的過境" }).locator("tbody tr");
  const heading = page.getByRole("heading", { level: 1 });

  async function expectPasses(city: string, timeZone: string) {
    const passes = await getPasses(request, city);
    await expect(rows).toHaveCount(passes.length);
    for (const [index, { start }] of passes.entries()) {
      const time = new Date(start.time).toLocaleTimeString("zh-TW", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });
      await expect(rows.nth(index).getByRole("cell").first()).toContainText(time);
    }
    await expect(page.getByRole("img", { name: /星圖/ })).toHaveCount(passes.length > 0 ? 1 : 0);
  }

  await page.goto("/iss?city=taipei");
  await expect(heading).toContainText("台北");
  await expectPasses("taipei", "Asia/Taipei");

  // 時區與緯度都不同，過境也不同
  // 尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByRole("combobox", { name: "觀測城市" });
  await expect(async () => {
    await select.selectOption("taipei");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL("/iss?city=tokyo", { timeout: 1000 });
  }).toPass();
  await expect(heading).toContainText("東京");
  await expectPasses("tokyo", "Asia/Tokyo");

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("iss_page_explains_missing_orbit", async ({ request }) => {
  const html = await getHtml(request, `${NO_LAUNCHES_WEB_URL}/iss`);

  expect(getText(html)).toContain("現在暫時無法預報太空站過境");
  expect(html).toContain('href="https://www.nasa.gov/spot-the-station/"');
  // 不能讓人誤會成沒有過境
  expect(getText(html)).not.toMatch(/看不到國際太空站。|下一次在/);
  expect(html).not.toContain("<table");
});
