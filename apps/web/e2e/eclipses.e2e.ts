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

test("eclipse_list_answers_next_visible_eclipse", async ({ request, baseURL }) => {
  // 答案隨日期改變，因此只比對句型
  const html = await getHtml(request, "/eclipses");
  const text = getText(html);
  expect(text).toMatch(
    /台北下一次看得到的日食是 \d{4}年\d{1,2}月\d{1,2}日的日[偏環全]食，[^。]*(\d+%|完全被遮住)[^。]*。/,
  );
  expect(text).toMatch(
    /台北下一次看得到的月食是 \d{4}年\d{1,2}月\d{1,2}日的月[偏全]食，[^。]*\d{2}:\d{2}[^。]*。/,
  );
  expect(text).toMatch(
    /全球下一次日全食是 \d{4}年\d{1,2}月\d{1,2}日，在[^，。]+最久，約 \d+ 分 \d+ 秒。[^。]*地圖[^。]*。半影月食/,
  );
  expect(html).toMatch(
    /<a[^>]*href="\/eclipses\/total-solar-eclipse-[\d-]{10}"[^>]*>\d{4}年\d{1,2}月\d{1,2}日<\/a>/,
  );
  expect(text).toMatch(/半影月食[^。]*肉眼幾乎看不出來/);
  expect(html).toMatch(
    /<a[^>]*href="\/eclipses\/[a-z]+-solar-eclipse-[\d-]{10}"[^>]*>\d{4}年[^<]*日[偏環全]食<\/a>/,
  );
  expect(html).toContain(`<link rel="canonical" href="${baseURL}/eclipses"/>`);

  const london = getText(await getHtml(request, "/en/eclipses?city=london"));
  expect(london).toMatch(
    /The next solar eclipse visible from London is the [a-z]+ solar eclipse on [A-Z][a-z]+ \d{1,2}, \d{4}: [^.]*(\d+%|completely covered)[^.]*\./,
  );
  expect(london).toMatch(
    /The next total solar eclipse anywhere on Earth is on [A-Z][a-z]+ \d{1,2}, \d{4}\. It lasts longest [^.]+, for about \d+ min \d+ s\./,
  );
});

test("eclipse_list_shows_visibility_as_text", async ({ page }) => {
  await page.goto("/eclipses?city=london&visible=all");
  const rows = page.getByRole("region", { name: "未來 10 年的日食與月食" }).getByRole("listitem");

  // 每年至少有 4 次日月食
  expect(await rows.count()).toBeGreaterThanOrEqual(40);
  for (const row of await rows.all()) {
    await expect(row).toHaveText(
      /^\d{1,2}月\d{1,2}日\s*(日全食|日環食|全環食|日偏食|月全食|月偏食|半影月食)\s*(看得到(全食|環食|偏食，遮住 \d+%|全程|一部分)|肉眼難以察覺|看不到)$/,
    );
    await expect(row.getByRole("link")).toHaveAttribute(
      "href",
      /^\/eclipses\/[a-z]+-(solar|lunar)-eclipse-\d{4}-\d{2}-\d{2}\?city=london$/,
    );
  }
  await expect(rows.filter({ hasText: "看不到" })).not.toHaveCount(0);
});

test("list_filter_is_shareable", async ({ page }) => {
  // 預設只列看得到的
  await page.goto("/eclipses?city=london");
  const rows = page.getByRole("region", { name: "未來 10 年的日食與月食" }).getByRole("listitem");
  const showVisible = page.getByRole("link", { name: "只顯示看得到的" });
  const showAll = page.getByRole("link", { name: "全部顯示" });
  await expect(showVisible).toHaveAttribute("aria-current", "true");
  await expect(rows.filter({ hasNotText: "看得到" })).toHaveCount(0);
  const visible = await rows.count();
  expect(visible).toBeGreaterThan(0);

  await showAll.click();
  await expect(page).toHaveURL("/eclipses?city=london&visible=all");
  await expect(showAll).toHaveAttribute("aria-current", "true");
  await expect(rows).not.toHaveCount(visible);
  const total = await rows.count();
  expect(total).toBeGreaterThan(visible);
  await page.reload();
  await expect(rows).toHaveCount(total);

  // 換城市時保留篩選；尚未 hydrate 時的選擇不會送出，因此重試到網址改變為止
  const select = page.getByRole("combobox", { name: "觀測城市" });
  await expect(async () => {
    await select.selectOption("london");
    await select.selectOption("tokyo");
    await expect(page).toHaveURL(/city=tokyo/, { timeout: 1000 });
  }).toPass();
  expect(new URL(page.url()).searchParams.get("visible")).toBe("all");

  // 等換城市後的畫面更新完，否則會點到帶著舊城市的連結
  await expect(showVisible).toHaveAttribute("href", "/eclipses?city=tokyo");
  await showVisible.click();
  await expect(page).toHaveURL("/eclipses?city=tokyo");
  await expect(rows.filter({ hasNotText: "看得到" })).toHaveCount(0);
});

test("eclipse_faq_is_in_server_html", async ({ request }) => {
  const html = await getHtml(request, "/eclipses");

  for (const [question, answer] of [
    ["日食可以直接用眼睛看嗎？", /^日食不可以直接用眼睛看，[^。]*日全食[^。]*。.*ISO 12312-2/s],
    ["日全食、日環食、日偏食差在哪？", /^三者的差別在[^。]*。/],
    ["為什麼不是每個月都有日食？", /^不是每個月都有日食，因為[^。]*約 5 度[^。]*。/],
  ] as const) {
    const [, rest] = html.split(new RegExp(`<h3[^>]*>${question}</h3>`));
    expect(rest, question).toBeDefined();
    expect(getText(rest), question).toMatch(answer);
  }
  expect(html).toContain('href="https://science.nasa.gov/eclipses/safety/"');
});
