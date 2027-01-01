import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { getOutlook } from "./fixtures/outlook";

// 篩選框下方的 88 個星座，每一列是附連線小圖的連結；不含大三角與值得看的天體
const CONSTELLATION_ROWS = "main li:has(> a > svg)";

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

async function expectNoOverflow(page: Page) {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
}

test("constellation_page_answers_when_and_where", async ({ page, request, baseURL }) => {
  const html = await getHtml(request, "/constellations/ori");
  const text = getText(html);
  expect(text).toMatch(
    /獵戶座在 1月到 2月晚上 9 點左右位置最高，在台北往南方看，仰角約 7[12] 度。/,
  );
  // 今晚的答案隨日期改變：最高的時刻、方向與仰角，或是看不到與下一個適合的月份
  expect(text).toMatch(
    /今晚（\d{1,2}月\d{1,2}日）[^。]*(\d{2}:\d{2}|看不到獵戶座，[^。]*\d{1,2}月)/,
  );
  expect(html).toMatch(/<title>獵戶座什麼時候看得到？[^<]+<\/title>/);
  expect(html).toMatch(/<meta name="description" content="獵戶座在 1月到 2月晚上 9 點/);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/constellations/ori"/>`);
  expect(html).toContain('"@type":"BreadcrumbList"');

  // 雪梨實施日光節約時間，3 月晚上 9 點仍在最高點附近
  const english = getText(await getHtml(request, "/en/constellations/ori?city=sydney"));
  expect(english).toMatch(
    /Orion is highest around 9 p\.m\. from January to March\. From Sydney, look north, about \d+° up\./,
  );

  await page.goto("/constellations/ori");
  await expect(page.getByRole("img", { name: /^獵戶座星圖/ })).toBeVisible();
  const table = page.getByRole("table", { name: "獵戶座的亮星" });
  await expect(table.getByRole("row", { name: /參宿七.*β.*0\.\d.*約 \d+ 光年/ })).toBeVisible();
  // 清單與星圖上的相鄰星座都連到各自的頁面
  const taurus = page.getByRole("link", { name: "金牛座" });
  await expect(taurus).toHaveCount(2);
  for (const link of await taurus.all()) {
    await expect(link).toHaveAttribute("href", "/constellations/tau");
  }
  await expectNoOverflow(page);

  // 整個升不高與只看得到一部分的星座
  const crux = await getHtml(request, "/constellations/cru");
  expect(getText(crux)).toMatch(/在台北很難看到南十字座：[^。]*約 5 度，幾乎貼著地平線。/);
  expect(getText(crux)).toMatch(/要到北緯約 20 度以南才看得清楚/);
  expect(crux).toMatch(/<a[^>]*href="\/constellations\/cru\?city=sydney"/);
  expect(getText(await getHtml(request, "/constellations/cru?city=london"))).toMatch(
    /在倫敦看不到南十字座：[^。]*地平線下。/,
  );
  expect(getText(await getHtml(request, "/constellations/car"))).toMatch(
    /在台北看不到完整的船底座：[^。]*約 8 度[^。]*。不過看得到其中的老人星，/,
  );
});

test("unknown_constellation_returns_404", async ({ page, request }) => {
  for (const path of ["/constellations/xyz", "/en/constellations/xyz", "/constellations/ORI"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  await page.goto("/constellations/xyz?city=london");
  await page.getByRole("main").getByRole("link", { name: "星座", exact: true }).click();
  await expect(page).toHaveURL("/constellations?city=london");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("倫敦今晚看得到");
});

test("constellation_list_groups_by_visibility", async ({ page, request, baseURL }) => {
  const html = await getHtml(request, "/constellations");
  const links = new Set(
    [...html.matchAll(/<a[^>]*href="\/constellations\/([a-z]{3})"/g)].map(([, id]) => id),
  );
  expect(links.size).toBe(88);
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/constellations"/>`);
  // 先說結論，再說數量與容易認的；不提行星
  expect(getOutlook(html)[0]).toMatch(/^(今晚|現在|天快亮了).+/);
  expect(getOutlook(html).join("")).not.toContain("行星");
  const [, count] =
    /\d{1,2}月\d{1,2}日這一晚，在台北有 (\d+) 個星座升得夠高。(?:現在|雲最少的時段，)?最容易認的是[^。]+座[^。]*。/.exec(
      getText(html),
    )!;

  await page.goto("/constellations?city=taipei");
  const tonight = page.getByRole("region", { name: "今晚在天上的星座" });
  const rows = tonight.getByRole("listitem");
  await expect(rows).toHaveCount(Number(count));

  // 依最適合的時刻排列；中午以前的時刻屬於隔天
  const texts = await rows.allTextContents();
  const minutes = texts.map((text) => {
    const [, hour, minute] = /(\d{2}):(\d{2}).*[東西南北頭]/.exec(text)!;
    return ((Number(hour) + 12) % 24) * 60 + Number(minute);
  });
  expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
  await expect(rows.first().getByRole("link")).toHaveAttribute(
    "href",
    /^\/constellations\/[a-z]{3}\?city=taipei$/,
  );

  const hidden = page.getByRole("region", { name: "在台北很低或看不到的星座" });
  await expect(hidden.getByRole("link", { name: /南極座/ })).toBeVisible();
  await expect(hidden.getByRole("listitem").filter({ hasText: "船底座" })).toContainText(
    "看得到老人星",
  );
  await expectNoOverflow(page);
});

test("constellation_filter_matches_names", async ({ page, browser, baseURL }) => {
  await page.goto("/constellations");
  const search = page.getByRole("searchbox", { name: "找星座" });
  const items = page.locator(CONSTELLATION_ROWS);
  const status = page.getByRole("status");

  // 尚未 hydrate 時輸入的文字在 hydrate 後也要生效，因此不重試
  for (const [query, name] of [
    ["獵戶", "獵戶座"],
    ["orion", "獵戶座"],
    ["ORI", "獵戶座"],
    ["射手", "人馬座"],
    ["ursa maj", "大熊座"],
    ["bootes", "牧夫座"],
  ]) {
    await search.fill(query);
    await expect(items, query).toHaveCount(1);
    await expect(items, query).toContainText(name);
    await expect(status).toHaveText("找到 1 個星座");
  }

  await search.fill("沒有這個");
  await expect(items).toHaveCount(0);
  await expect(status).toContainText("找不到符合「沒有這個」的星座");

  await search.fill("");
  await expect(items).toHaveCount(88);

  // 沒有 JavaScript 時全部列出，也不顯示無法使用的篩選框
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const plainPage = await context.newPage();
  await plainPage.goto("/en/constellations");
  await expect(plainPage.locator(CONSTELLATION_ROWS)).toHaveCount(88);
  await expect(plainPage.getByRole("searchbox")).toBeHidden();
  await context.close();
});

test("constellation_filter_waits_for_ime_composition", async ({ page }) => {
  await page.goto("/constellations");
  const search = page.getByRole("searchbox", { name: "找星座" });
  const items = page.locator(CONSTELLATION_ROWS);
  const status = page.getByRole("status");
  // 篩選有反應代表已 hydrate
  await search.fill("獵戶");
  await expect(items).toHaveCount(1);
  await search.fill("");
  await expect(items).toHaveCount(88);

  // 注音輸入法還在組字時，欄位裡是注音，清單維持不變
  const client = await page.context().newCDPSession(page);
  for (const text of ["ㄊ", "ㄊㄧ", "ㄊㄧㄢ", "天"]) {
    await client.send("Input.imeSetComposition", {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
    await expect(search).toHaveValue(text);
    await expect(items).toHaveCount(88);
    await expect(status).toBeEmpty();
  }

  // 選好字之後才篩選
  await client.send("Input.insertText", { text: "天鵝" });
  await expect(search).toHaveValue("天鵝");
  await expect(items).toHaveCount(1);
  await expect(items).toContainText("天鵝座");
});

test("chart_links_do_not_cover_neighboring_names", async ({ page }) => {
  for (const [path, width] of [
    ["/constellations/hya", 320],
    ["/constellations/hya", 1280],
    ["/en/constellations/car", 320],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const label = `${path} ${width}`;

    // 名稱的文字畫在圖裡，連結是疊在上面的另一層；在文字範圍內取點，看點到的是哪個連結
    const misses = await page
      .locator("figure")
      .first()
      .evaluate((figure) => {
        const isShown = (element: Element) => element.getClientRects().length > 0;
        const texts = [...figure.querySelectorAll("svg text")].filter(isShown);
        const links = [
          ...figure.querySelectorAll<HTMLAnchorElement>("nav a[href*='/constellations/']"),
        ];
        const shownLinks = links.filter(isShown);
        const wrong = shownLinks.flatMap((link) => {
          const text = texts.find(({ textContent }) => textContent === link.textContent)!;
          text.scrollIntoView({ block: "center" });
          const { left, top, width: textWidth, height } = text.getBoundingClientRect();
          const points = [0.05, 0.25, 0.5, 0.75, 0.95].flatMap((x) =>
            [0.25, 0.5, 0.75].map((y) => [left + x * textWidth, top + y * height]),
          );
          return points
            .map(([x, y]) => document.elementFromPoint(x, y)?.closest("a"))
            .filter((hit) => hit !== link)
            .map((hit) => `${link.textContent} -> ${hit?.textContent}`);
        });
        return { count: shownLinks.length, wrong };
      });
    expect(misses.count, label).toBeGreaterThan(8);
    expect(misses.wrong, label).toEqual([]);
  }
});

test("constellations_start_with_big_triangles", async ({ page }) => {
  await page.goto("/constellations");
  const patterns = page.getByRole("region", { name: "先從大三角開始認" });
  const summer = patterns
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "夏季大三角" }) });
  await expect(summer).toContainText(/\d{2}:\d{2} 最適合看|下一個適合的月份是/);
  await expect(summer.getByRole("link", { name: "天琴座" })).toHaveAttribute(
    "href",
    "/constellations/lyr",
  );

  await page.getByRole("link", { name: "今晚的星雲與星團" }).click();
  const tonight = page.getByRole("region", { name: "今晚有哪些星雲與星團可以看？" });
  await expect(tonight.getByRole("heading")).toBeInViewport();
  await tonight.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/constellations\/[a-z]{3}#notable-objects$/);
  await expect(page.getByRole("heading", { name: /裡值得看的天體$/ })).toBeInViewport();

  await page.goto("/en/constellations/ori");
  const objects = page.getByRole("region", { name: "What to see in Orion" });
  await expect(objects).toContainText("Visible to the eye from a dark place.");
  await expect(objects).toContainText("About 1,500 light-years away.");
  await expect(objects.getByRole("link")).toHaveAttribute("href", /messier-42/);

  await page.goto("/constellations/ant");
  await expect(page.getByRole("heading", { name: "基本資料" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /值得看的天體/ })).toHaveCount(0);
});

test("constellation_list_changes_date", async ({ page, browser, baseURL }) => {
  await page.goto("/constellations", { waitUntil: "networkidle" });
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toContainText("台北今晚看得到");

  const date = page.getByLabel(/^哪一天晚上/);
  await date.fill("2027-08-15");
  await expect(page).toHaveURL("/constellations?date=2027-08-15");
  await expect(heading).toContainText(/台北(2027年)?8月15日看得到/);
  await expect(page.getByRole("region", { name: "那一晚在天上的星座" })).toContainText("天蠍座");
  await expect(page.getByTestId("outlook")).toHaveCount(0);

  // 換城市保留日期，星圖也是同一晚
  await page.getByRole("combobox", { name: "觀測城市" }).selectOption("sydney");
  await expect(page).toHaveURL(/date=2027-08-15/);
  await expect(heading).toContainText(/雪梨(2027年)?8月15日看得到/);
  await expect(page.getByRole("link", { name: "那一晚的星圖" })).toHaveAttribute(
    "href",
    "/sky?date=2027-08-15&city=sydney",
  );

  await page.getByRole("button", { name: "今晚", exact: true }).click();
  await expect(page).toHaveURL("/constellations?city=sydney");
  await expect(heading).toContainText("雪梨今晚看得到");
  await expectNoOverflow(page);

  // 沒有 JavaScript 時以表單送出
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const plainPage = await context.newPage();
  await plainPage.goto("/en/constellations?city=london");
  await plainPage.getByLabel(/^Night of/).fill("2027-01-10");
  await plainPage.getByRole("button", { name: "Show" }).click();
  await expect(plainPage).toHaveURL(/city=london&date=2027-01-10/);
  await expect(plainPage.getByRole("heading", { level: 1 })).toContainText("on January 10");
  await context.close();
});
