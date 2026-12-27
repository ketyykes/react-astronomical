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
