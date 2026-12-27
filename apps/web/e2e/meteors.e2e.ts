import { expect, test, type APIRequestContext } from "@playwright/test";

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

test("meteor_list_answers_next_shower", async ({ request, baseURL }) => {
  // 答案隨日期改變，因此只比對句型
  const html = await getHtml(request, "/meteor-showers");
  const text = getText(html);
  expect(text).toMatch(
    /下一場流星雨是[^，。]+流星雨，極大時刻是 \d{4}年\d{1,2}月\d{1,2}日約 \d{1,2} 時（台北時間）。/,
  );
  expect(text).toMatch(
    /台北(最佳觀賞時段是 [^。]*\d{2}:\d{2}[^。]*每小時約 \d+ 顆[^。]*月光[^。]*|預估每小時不到 1 顆[^。]*|看不到這一場[^。]*)。/,
  );
  expect(html).toMatch(/<a[^>]*href="\/meteor-showers\/[a-z-]+"[^>]*>[^<]*流星雨<\/a>/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/meteor-showers"/>`);

  const sydney = getText(await getHtml(request, "/en/meteor-showers?city=sydney"));
  expect(sydney).toMatch(
    /The next meteor shower is the [A-Za-z ]+, peaking around \d{2}:00 on [A-Z][a-z]+ \d{1,2}, \d{4} \(Sydney time\)\./,
  );
});

test("meteor_list_rows_are_complete", async ({ page }) => {
  await page.goto("/meteor-showers?city=tokyo");
  const rows = page.getByRole("region", { name: "接下來一年的流星雨" }).getByRole("listitem");

  await expect(rows).toHaveCount(13);
  for (const row of await rows.all()) {
    await expect(row).toContainText(/流星雨/);
    await expect(row).toContainText(/\d{1,2}月\d{1,2}日/);
    await expect(row).toContainText(/ZHR \d+(–\d+)?/);
    await expect(row).toContainText(/月光|月面照亮/);
    await expect(row.getByRole("link")).toHaveAttribute(
      "href",
      /^\/meteor-showers\/[a-z-]+\?city=tokyo$/,
    );
  }

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
