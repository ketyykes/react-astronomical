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
  // 第一句話回答今晚
  expect(text).toMatch(/今晚(就是|也看得到|的流星很少|沒有)[^。]*。/);
  expect(text).toMatch(
    /下一場流星雨是[^，。]+流星雨，極大時刻是 \d{4}年\d{1,2}月\d{1,2}日約 \d{1,2} 時（台北時間）。/,
  );
  expect(text).toMatch(
    /台北(最佳觀賞時段是 [^。]*\d{2}:\d{2}[^。]*月光[^。]*。每小時的顆數，高山暗空約 \d+ 顆[^。]*市中心[^。]*|預估每小時不到 1 顆[^。]*|看不到這一場[^。]*)。/,
  );
  expect(html).toMatch(/<a[^>]*href="\/meteor-showers\/[a-z-]+"[^>]*>[^<]*流星雨<\/a>/);
  expect(html).toMatch(/<a[^>]*href="\/milky-way"[^>]*>看哪一晚看得到銀河<\/a>/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/meteor-showers"/>`);

  const sydneyHtml = await getHtml(request, "/en/meteor-showers?city=sydney");
  expect(sydneyHtml).toMatch(
    /<a[^>]*href="\/en\/milky-way\?city=sydney"[^>]*>See which nights the Milky Way is visible<\/a>/,
  );
  const sydney = getText(sydneyHtml);
  expect(sydney).toMatch(
    /The next meteor shower is the [A-Za-z ]+, peaking around \d{2}:00 on [A-Z][a-z]+ \d{1,2}, \d{4} \(Sydney time\)\./,
  );
  // 下一場在雪梨看不到時，接著說明看得到的是哪一場
  expect(sydney).toMatch(
    /The best time to watch from Sydney is|The next shower you can see from Sydney is the [A-Za-z ]+, best watched [^.]*\d{2}:\d{2}/,
  );
});

test("meteor_list_rows_are_complete", async ({ page }) => {
  await page.goto("/meteor-showers?city=tokyo");
  const rows = page.getByRole("region", { name: "接下來一年的流星雨" }).getByRole("listitem");

  await expect(rows).toHaveCount(13);
  for (const row of await rows.all()) {
    await expect(row).toContainText(/流星雨/);
    await expect(row).toContainText(/\d{1,2}月\d{1,2}日/);
    await expect(row).not.toContainText("ZHR");
    await expect(row).toContainText(/月光|月面照亮/);
    await expect(row.getByRole("link")).toHaveAttribute(
      "href",
      /^\/meteor-showers\/[a-z-]+\?city=tokyo$/,
    );
  }

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("shower_page_answers_when_to_watch", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/meteor-showers/quadrantids");
  const text = getText(html);
  expect(text).toMatch(
    /台北(最佳觀賞時段是 [^。]*\d{2}:\d{2}[^。]*月光[^。]*。每小時的顆數，高山暗空約 \d+ 顆[^。]*市中心[^。]*|預估每小時不到 1 顆[^。]*|看不到這一場[^。]*)。/,
  );
  expect(text).toMatch(/極大時刻是 \d{4}年1月\d{1,2}日約 \d{1,2} 時（台北時間）。/);
  expect(text).toContain("2003 EH1");
  expect(html).toMatch(/<title>\d{4} 象限儀座流星雨：[^<]+<\/title>/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/meteor-showers/quadrantids"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');

  // 雙子座每年在台北都看得到，因此答案一定有時段、顆數與方位
  const geminids = getText(await getHtml(request, "/meteor-showers/geminids"));
  expect(geminids).toMatch(
    /台北最佳觀賞時段是 12月\d{1,2}日 \d{2}:\d{2} 到 [^。]*\d{2}:\d{2}，[^。]*月光[^。]*。每小時的顆數，高山暗空約 \d+ 顆，郊外約 \d+ 顆，市中心[^。]+。\d{2}:\d{2} 左右顆數最多，這時輻射點(在[東西南北]+方|接近頭頂)，仰角約 \d+ 度/,
  );

  // 英仙座的輻射點在雪梨整夜不升起，改列看得到的城市
  const sydney = await getHtml(request, "/en/meteor-showers/perseids?city=sydney");
  expect(getText(sydney)).toMatch(
    /This shower cannot be seen from Sydney: [^.]+\. You can see it from [A-Z][^.]+\./,
  );
  expect(sydney).toMatch(/<a[^>]*href="\/en\/meteor-showers\/perseids\?city=[a-z-]+"/);
});

test("radiant_chart_opens_the_same_moment", async ({ page }) => {
  await page.goto("/meteor-showers/geminids?city=tokyo");
  const chart = page.getByRole("img", {
    name: /^東京 \d{1,2}月\d{1,2}日 \d{2}:\d{2} 的星空，輻射點/,
  });
  await expect(chart).toBeVisible();
  const [, time] = / (\d{2}:\d{2}) 的星空/.exec((await chart.getAttribute("aria-label"))!)!;

  await page.getByRole("link", { name: "看這時候的整片星空" }).click();
  await expect(page).toHaveURL(/\/sky\?date=\d{4}-12-1\d&time=\d{2}%3A\d{2}&city=tokyo$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(time);
});

test("shower_meta_date_matches_page", async ({ request }) => {
  // 極大時刻在世界時與台北可能是不同日期；雙子座 2027 年即相差一天
  for (const id of ["quadrantids", "perseids", "geminids"]) {
    const html = await getHtml(request, `/meteor-showers/${id}`);
    const [, year, date] = /極大時刻是 (\d{4})年(\d{1,2}月\d{1,2}日)約/.exec(getText(html))!;

    expect(html, id).toMatch(new RegExp(`<title>${year} `));
    expect(html, id).toMatch(
      new RegExp(`<meta name="description" content="[^"]*流星雨在 ${date}前後達到極大`),
    );
  }
});

test("rate_chart_has_table_equivalent", async ({ page }) => {
  await page.goto("/meteor-showers/geminids");
  const chart = page.getByRole("img", { name: /^台北每小時預估流星數長條圖，最高是 / });
  await expect(chart).toBeVisible();

  await page.getByText("查看每個整點的數字").click();
  const rows = page.getByRole("table", { name: "每個整點的預估流星數" }).locator("tbody tr");
  const bars = chart.getByTestId("rate-bar");
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThan(8);
  await expect(bars).toHaveCount(await rows.count());

  const cells = await rows.evaluateAll((items) =>
    items.map((row) => [...row.children].map((cell) => cell.textContent ?? "")),
  );
  for (const [time, rate, radiant, moon] of cells) {
    expect(time).toMatch(/\d{2}:00/);
    expect(rate).toMatch(/^\d+$/);
    expect(radiant).toMatch(/^(\d+°|地平線下)$/);
    expect(moon).toMatch(/^(\d+°|地平線下)$/);
  }
  const highest = Math.max(...cells.map(([, rate]) => Number(rate)));
  await expect(chart).toHaveAccessibleName(new RegExp(` ${highest} 顆$`));

  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("unknown_shower_returns_404", async ({ request }) => {
  for (const path of ["/meteor-showers/unknown", "/en/meteor-showers/unknown"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  expect((await request.get("/en/meteor-showers/geminids")).status()).toBe(200);
});

test("prediction_shows_only_for_its_year", async ({ request }) => {
  // 預測只在極大是 2027 年時出現
  const quadrantids = await (await request.get("/meteor-showers/quadrantids")).text();
  const geminids = await (await request.get("/meteor-showers/geminids")).text();
  const year = quadrantids.match(/<main[\s\S]*?(\d{4})年1月/)?.[1];
  expect(quadrantids.includes("這是預測，不一定會發生")).toBe(year === "2027");
  expect(geminids).not.toContain("這是預測，不一定會發生");
});
