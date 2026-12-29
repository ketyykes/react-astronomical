import { expect, test } from "@playwright/test";

import { findCity } from "./fixtures/find-city";
import { getOutlook, getOutlookHtml } from "./fixtures/outlook";
import { NO_SOURCES_WEB_URL } from "./fixtures/servers";

const PAGES = ["/", "/planets", "/constellations"];

test("three_pages_share_one_conclusion", async ({ request }) => {
  // 東京在假來源裡整晚陰天，其餘依時刻而定
  const cities = [await findCity(request, "dark"), await findCity(request, "bright"), "tokyo"];
  for (const city of cities) {
    for (const lang of ["", "/en"]) {
      const outlooks = await Promise.all(
        PAGES.map(async (path) => {
          const html = await (await request.get(`${lang}${path}?city=${city}`)).text();
          expect(getOutlookHtml(html), `${lang}${path} ${city}`).toContain(
            `href="${lang}/stargazing?city=${city}"`,
          );
          return getOutlook(html);
        }),
      );
      const [headline, ...details] = outlooks[2];
      for (const [index, outlook] of outlooks.entries()) {
        const label = `${lang}${PAGES[index]} ${city}`;
        expect(outlook[0], label).toBe(headline);
        // 星座頁不提行星，其餘的每一句在另外兩頁都要出現
        for (const sentence of details.join("\n").split(/(?<=。|\.) ?|\n/)) {
          expect(outlook.join("\n"), label).toContain(sentence);
        }
      }
    }
  }
});

test("pages_make_no_claim_without_weather", async ({ request }) => {
  for (const sky of ["dark", "bright"] as const) {
    const city = await findCity(request, sky);
    for (const path of PAGES) {
      const response = await request.get(`${NO_SOURCES_WEB_URL}${path}?city=${city}`);
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      const text = getOutlook(html).join("");
      expect(text, `${path} ${city}`).not.toMatch(/多半|運氣|適合觀星|(?<!肉眼)看得到/);
      // 天快亮時只說時段已經結束
      expect(text, `${path} ${city}`).toMatch(/暫時沒有雲量預報。|日出，之後/);
    }
  }
});
