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

test("missing_page_markdown_is_404", async ({ request }) => {
  const headers = { Accept: "text/markdown" };

  expect(await getMarkdown(await request.get("/nope", { headers }), 404)).toMatch(/^# 404$/m);
  expect(await getMarkdown(await request.get("/en/eclipses/nope", { headers }), 404)).toMatch(
    /^# 404$/m,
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
