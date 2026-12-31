import { expect, test } from "vite-plus/test";

import resources from "./all.server";

// 這些內容變動快，要靠人工更新，所以只連到官方頁面，不寫在網站上。
// 太空史是過去的事；登陸地點與大型小行星名單每年查證一次，畫面上寫明截至哪一天
const EXCLUDED = new Set(["moon-landings", "mars-landings", "landings"]);
const PATTERNS = [
  /首選|可以直接去|查證過|全天開放|休園|封閉，預計/,
  /第 ?\d+ 遠征隊|Expedition \d/,
  /阿提米絲[三四]號|Artemis (III|IV)\b/,
  /\bMMX\b|福衛八號|FS-8B|Transporter-\d/,
  // 只適用某一年的預測與時刻
  /20\d\d 年元旦|New Year's Day 20\d\d|sunrise of 20\d\d|一到兩成|10 to 20 percent/,
  // 規定與認證名單
  /500 流明|3000K|500 lumens|國際暗空公園|Dark Sky Park/,
  /高峰過了|now that solar maximum|已知最近的是|The closest one known/,
  /checked on (January|December) \d|you can go straight to|best choice|crew of|closed (from|for|until)/,
];

test("fast_changing_content_is_left_to_official_pages", () => {
  for (const [locale, namespaces] of Object.entries(resources)) {
    for (const [name, texts] of Object.entries(namespaces)) {
      if (EXCLUDED.has(name)) continue;
      const content = JSON.stringify(texts);
      for (const pattern of PATTERNS) {
        expect(content.match(pattern)?.[0], `${locale}/${name}`).toBeUndefined();
      }
    }
  }
});
