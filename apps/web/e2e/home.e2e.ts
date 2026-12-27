import { expect, test, type APIRequestContext } from "@playwright/test";

/** 不執行 JavaScript，直接取得伺服器輸出的 HTML */
async function getHtml(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);
  return response.text();
}

function getCanonical(html: string) {
  return html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
}

test("home_head_ignores_city_in_canonical", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/?city=tokyo");

  expect(getCanonical(html)).toBe(`${baseURL}/`);
});

test("english_home_has_english_metadata", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/en");

  expect(getCanonical(html)).toBe(`${baseURL}/en`);
  expect(html).toMatch(/<title>Skywell \| [^<]+<\/title>/);
  expect(html).toContain(
    '<meta name="description" content="A live star chart for your city tonight,',
  );
});

test("home_has_website_json_ld", async ({ request, baseURL }) => {
  const html = await getHtml(request, "/en");
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1];

  expect(JSON.parse(json ?? "null")).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Skywell",
    alternateName: "觀天",
    url: `${baseURL}/en`,
    inLanguage: "en",
  });
});

test("home_html_contains_tonight_summary", async ({ request }) => {
  // 月相會隨日期改變，因此比對所有可能的名稱
  const zhTW = await getHtml(request, "/");
  expect(zhTW).toMatch(/<p[^>]*>[^<]*台北 \d{2}:\d{2} 日落，[^<]*<\/p>/);
  expect(zhTW).toMatch(
    /月相是(新月|眉月|上弦月|盈凸月|滿月|虧凸月|下弦月|殘月)，月面有 \d+% 被照亮。/,
  );
  expect(zhTW).toMatch(/今晚(看得到[^<]*星|沒有容易看到的行星)。/);

  const en = await getHtml(request, "/en");
  expect(en).toMatch(/<p[^>]*>[^<]*the Sun sets in Taipei at \d{2}:\d{2}[^<]*<\/p>/);
  expect(en).toMatch(/The Moon is in its [a-z ]+ phase, \d+% lit\./);
  expect(en).toMatch(/(You can see [^<]+ tonight|No planets are easy to see tonight)\./);
});

test("sky_chart_has_accessible_name", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("img", { name: /^台北.*\d{2}:\d{2} 的星圖$/ })).toBeVisible();
});
