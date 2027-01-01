import { readFileSync } from "node:fs";

import { describe, expect, test } from "vite-plus/test";

import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import resources from "@/locales/all.server";
import { loader as llmsLoader } from "@/routes/llms[.]txt";
import { loader as robotsLoader } from "@/routes/robots[.]txt";
import { loader as sitemapLoader } from "@/routes/sitemap[.]xml";

const ORIGIN = "https://example.com";

// 帶查詢參數，確認輸出的網址只取請求的來源
function createArgs(path: string) {
  return { request: new Request(`${ORIGIN}${path}?city=tokyo`) };
}

test("hashed_assets_are_cached_for_a_year", () => {
  const headers = readFileSync(new URL("../../public/_headers", import.meta.url), "utf8");
  const rules = headers.replaceAll(/^#.*\n/gm, "").trim();
  // 只有 /assets 的檔名帶雜湊，其他檔案不可長期快取
  expect(rules).toBe("/assets/*\n  Cache-Control: public, max-age=31536000, immutable");
});

describe("探索檔案", () => {
  test("sitemap_lists_public_pages_in_each_locale", async () => {
    const response = sitemapLoader(createArgs("/sitemap.xml"));
    const body = await response.text();

    expect(response.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");
    expect(body).toContain(`<loc>${ORIGIN}/</loc>`);
    expect(body).toContain(`<loc>${ORIGIN}/en</loc>`);
    for (const [hreflang, path] of [
      ["zh-TW", "/"],
      ["en", "/en"],
      ["x-default", "/"],
    ]) {
      const link = `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${ORIGIN}${path}"/>`;
      // 中英兩個 <url> 都要列出完整的語系對應
      expect(body.split(link)).toHaveLength(3);
    }
    expect(body).toContain(`<loc>${ORIGIN}/developers</loc>`);
    expect(body).toContain(`<loc>${ORIGIN}/en/developers</loc>`);
    expect(body).not.toMatch(/login|dashboard|city|openapi|\/mcp|\/api\//);
  });

  test("sitemap_includes_eclipse_pages", async () => {
    const body = await sitemapLoader(createArgs("/sitemap.xml")).text();
    const path = "/eclipses/total-solar-eclipse-2027-08-02";

    expect(body).toContain(`<loc>${ORIGIN}${path}</loc>`);
    expect(body).toContain(`<loc>${ORIGIN}/en${path}</loc>`);
    // 資料範圍內共 113 次，中英文各一頁
    expect(body.match(/<loc>[^<]*\/eclipses\/[^<]+<\/loc>/g)).toHaveLength(226);
  });

  test("sitemap_includes_meteor_shower_pages", async () => {
    const body = await sitemapLoader(createArgs("/sitemap.xml")).text();
    const path = "/meteor-showers/quadrantids";

    expect(body).toContain(`<loc>${ORIGIN}${path}</loc>`);
    expect(body).toContain(`<loc>${ORIGIN}/en${path}</loc>`);
    // 13 場，中英文各一頁
    expect(body.match(/<loc>[^<]*\/meteor-showers\/[^<]+<\/loc>/g)).toHaveLength(26);
  });

  test("sitemap_lists_constellations", async () => {
    const body = await sitemapLoader(createArgs("/sitemap.xml")).text();

    for (const path of ["/constellations", "/constellations/ori"]) {
      expect(body).toContain(`<loc>${ORIGIN}${path}</loc>`);
      expect(body).toContain(`<loc>${ORIGIN}/en${path}</loc>`);
    }
    // 88 個星座與太陽所在的星座，中英文各一頁
    expect(body.match(/<loc>[^<]*\/constellations\/[^<]+<\/loc>/g)).toHaveLength(178);

    // llms.txt 不列單一星座的專頁
    const llms = await llmsLoader(createArgs("/llms.txt")).text();
    expect(llms).toContain(`](${ORIGIN}/en/constellations): `);
    expect(llms).toContain(`](${ORIGIN}/en/constellations/zodiac): `);
    expect(llms).not.toContain("/constellations/ori");
  });

  test("robots_disallows_private_pages_and_links_sitemap", async () => {
    const response = robotsLoader(createArgs("/robots.txt"));
    const lines = (await response.text()).split("\n");

    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(lines).toEqual(
      expect.arrayContaining([
        "User-agent: *",
        "Allow: /",
        "Disallow: /login",
        "Disallow: /dashboard",
        "Disallow: /en/login",
        "Disallow: /en/dashboard",
        `Sitemap: ${ORIGIN}/sitemap.xml`,
      ]),
    );
  });

  test("llms_text_describes_public_pages", async () => {
    const response = llmsLoader(createArgs("/llms.txt"));
    const body = await response.text();

    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(body.split("\n")[0]).toBe("# 觀天 Skywell");
    expect(body).toContain(`\n> ${resources["zh-TW"].common.site.tagline}\n`);
    for (const [locale, path] of [
      ["zh-TW", "/"],
      ["en", "/en"],
    ] as const) {
      const { title, description } = resources[locale].home.meta;
      expect(body).toContain(`## ${locale}\n\n- [${title}](${ORIGIN}${path}): ${description}`);
    }
  });

  test("llms_text_lists_agent_entry_points", async () => {
    const body = await llmsLoader(createArgs("/llms.txt")).text();

    expect(body).toContain(`](${ORIGIN}/openapi.json): `);
    expect(body).toContain(`](${ORIGIN}/mcp): `);
    expect(body).toMatch(/`\?format=md`.+`Accept: text\/markdown`/);
    // 比對整段清單：只找單一代稱會被網頁清單裡的網址蒙混過去
    const slugs = AGENT_RESOURCES.map(({ slug }) => slug).join(", ");
    expect(body).toContain(
      `where name is one of ${slugs}. Optional ?city= (default taipei) and ?lang=en; see the OpenAPI document for accepted values`,
    );
    expect(body).toContain("birthday also requires ?date=1995-08-17");
  });
});
