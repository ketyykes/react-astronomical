import { expect, test, type APIRequestContext } from "@playwright/test";

import { SUPPORTED_LOCALES } from "../src/i18n/config";

const DETAIL_PAGES = [
  "/eclipses/total-solar-eclipse-2027-08-02",
  "/meteor-showers/geminids",
  "/constellations/ori",
  "/sun/taiwan/alishan",
];

/** 頁面 HTML 內 og 與 twitter 標籤的內容；沒有的標籤為 undefined */
async function getShareTags(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  const tags = [...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g)];
  return Object.fromEntries(tags.map(([, name, content]) => [name, content]));
}

test("every_public_page_has_share_image", async ({ request, baseURL }) => {
  // sitemap 由公開頁面清單產生，每種專頁各取一頁
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, url]) => new URL(url).pathname)
    .filter((path) => {
      const isDetail = /\/(eclipses|meteor-showers|constellations|sun\/taiwan)\//.test(path);
      return !isDetail || DETAIL_PAGES.some((detail) => path.endsWith(detail));
    });
  expect(paths.length).toBeGreaterThan(DETAIL_PAGES.length * SUPPORTED_LOCALES.length);

  for (const path of paths) {
    const tags = await getShareTags(request, path);

    expect(tags, path).toMatchObject({
      "og:image": expect.stringContaining(`${baseURL}/og/`),
      "og:image:type": "image/jpeg",
      "og:image:width": "1200",
      "og:image:height": "630",
      "og:image:alt": expect.stringMatching(/\S/),
      "twitter:card": "summary_large_image",
    });
    const image = await request.get(tags["og:image"]);
    expect(image.status(), path).toBe(200);
    expect(image.headers()["content-type"], path).toBe("image/jpeg");
  }
});

test("share_image_matches_page_language", async ({ request }) => {
  const zh = await getShareTags(request, "/mars");
  const en = await getShareTags(request, "/en/mars");

  expect(zh["og:image"]).toMatch(/\/og\/mars\.zh-TW\.jpg$/);
  expect(en["og:image"]).toMatch(/\/og\/mars\.en\.jpg$/);
  expect(zh["og:image:alt"]).toContain("火星");
  expect(en["og:image:alt"]).toContain("Mars");

  // 專頁沿用列表頁的圖，語系仍與頁面一致
  const detail = await getShareTags(request, `/en${DETAIL_PAGES[0]}`);
  expect(detail["og:image"]).toMatch(/\/og\/eclipses\.en\.jpg$/);
});
