import { expect, test, type APIResponse } from "@playwright/test";

const MARKDOWN_TYPE = "text/markdown; charset=utf-8";
const HTML_TAG = /<\/?[a-z!]/i;

/** 確認回應是 Markdown 並取得內容 */
async function getMarkdown(response: APIResponse, status = 200) {
  expect(response.status()).toBe(status);
  expect(response.headers()["content-type"]).toBe(MARKDOWN_TYPE);
  expect(response.headers()["vary"]).toContain("Accept");
  // 內容與網頁相同，不讓搜尋引擎重複收錄
  expect(response.headers()["x-robots-tag"]).toBe("noindex");

  const markdown = await response.text();
  expect(markdown).not.toMatch(HTML_TAG);
  return markdown;
}

test("eclipse_page_is_available_as_markdown", async ({ request, baseURL }) => {
  const markdown = await getMarkdown(
    await request.get("/eclipses", { headers: { Accept: "text/markdown" } }),
  );

  expect(markdown).toMatch(/^# \S+/m);
  expect(markdown).toContain(`url: "${baseURL}/eclipses"`);
  // 內容含有隨時間改變的數值，要標示取得時間
  expect(markdown).toMatch(/^retrieved: "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z"$/m);
  // 答案隨日期改變，因此只比對句型；日期是連到專頁的絕對網址
  expect(markdown).toMatch(/台北下一次看得到的日食是.*\d{4}年\d{1,2}月\d{1,2}日的日[偏環全]食/);
  expect(markdown).toMatch(/\]\(http:\/\/[^)\s]+\/eclipses\/[a-z]+-solar-eclipse-[\d-]{10}\)/);
  expect(markdown).not.toContain("](/");
});

test("format_param_returns_markdown", async ({ request, baseURL }) => {
  const markdown = await getMarkdown(await request.get("/en/moon?format=md"));

  expect(markdown).toMatch(/The next full moon is on /i);
  expect(markdown).toContain(`url: "${baseURL}/en/moon"`);
  // 一列標題、一列分隔線、至少一列資料，欄數一致
  expect(markdown).toMatch(/^\|.+\|\n\|(?: -+ \|)+\n\|.+\|$/m);
  expect(markdown).not.toContain("format=md");
});

test("markdown_url_keeps_city_and_month", async ({ request, baseURL }) => {
  const query = "city=tokyo&month=2027-08";
  const markdown = await getMarkdown(await request.get(`/en/moon?${query}&format=md`));
  const { meta } = await (await request.get(`/api/v1/moon?${query}&lang=en`)).json();

  expect(meta.url).toBe(`${baseURL}/en/moon?${query}`);
  expect(markdown).toContain(`url: "${meta.url}"`);
});

test("browsers_still_get_html", async ({ page }) => {
  for (const path of ["/", "/eclipses", "/en/moon"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    expect(response?.headers()["content-type"], path).toContain("text/html");
    expect(response?.headers()["vary"], path).toContain("Accept");
    expect(response?.headers()["x-robots-tag"], path).toBeUndefined();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("head_response_varies_by_accept", async ({ request }) => {
  for (const accept of ["text/html", "text/markdown"]) {
    const response = await request.head("/moon", { headers: { Accept: accept } });
    expect(response.status(), accept).toBe(200);
    expect(response.headers()["vary"], accept).toContain("Accept");
  }
});

test("pages_are_not_stored_but_resources_keep_caching", async ({ request }) => {
  // 頁面含有「現在」的數值，瀏覽器按上一頁時不可直接使用舊的 HTML
  for (const path of ["/", "/en/mars", "/iss?format=md", "/nope"]) {
    const response = await request.get(path);
    expect(response.headers()["cache-control"], path).toBe("no-store");
  }
  expect((await request.head("/iss")).headers()["cache-control"]).toBe("no-store");

  for (const [path, cacheControl] of [
    ["/api/v1/moon", "public, max-age=300"],
    ["/openapi.json", "public, max-age=300"],
    ["/calendar.ics", "public, max-age=21600"],
  ]) {
    const response = await request.get(path);
    expect(response.headers()["cache-control"], path).toBe(cacheControl);
  }
  expect((await request.get("/sitemap.xml")).headers()["cache-control"]).not.toBe("no-store");
});

test("markdown_skips_decorative_labels", async ({ request }) => {
  // 只在圖形或跳動數字旁才有意義的文字；kept 是同一區塊仍要保留的內容
  for (const { path, skipped, kept } of [
    { path: "/probes", skipped: /^公里，而且每秒/m, kept: "## 航海家一號" },
    {
      path: "/meteor-showers/geminids",
      skipped: /^(?:\* )?(?:最佳時段|其他時段|月亮在地平線上)$/m,
      kept: "| 時刻",
    },
    {
      path: "/eclipses/total-solar-eclipse-2027-08-02",
      skipped: /^天頂方向$/m,
      kept: "上方是天頂",
    },
    { path: "/mars", skipped: /^協調火星時（MTC）$/m, kept: "載入頁面時，協調火星時是" },
  ]) {
    const markdown = await getMarkdown(await request.get(`${path}?format=md`));
    expect(markdown, path).not.toMatch(skipped);
    expect(markdown, path).toContain(kept);
  }
});

test("missing_page_markdown_is_404", async ({ request }) => {
  const headers = { Accept: "text/markdown" };

  expect(await getMarkdown(await request.get("/nope", { headers }), 404)).toMatch(
    /^# 找不到這一頁$/m,
  );
  expect(await getMarkdown(await request.get("/en/eclipses/nope", { headers }), 404)).toMatch(
    /^# Page not found$/m,
  );
});

test("pages_link_to_markdown_version", async ({ request, baseURL }) => {
  // 與正式網址一致：不帶觀測城市等查詢參數
  for (const [path, href] of [
    ["/", "/?format=md"],
    ["/moon", "/moon?format=md"],
    ["/en/moon?city=tokyo", "/en/moon?format=md"],
  ]) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain(
      `<link rel="alternate" type="text/markdown" href="${baseURL}${href}"/>`,
    );
  }
});
