import { describe, expect, test } from "vite-plus/test";

import { convertToMarkdown } from "@/lib/markdown.server";
import { prefersMarkdown } from "@/lib/prefers-markdown";

function createRequest(accept?: string, path = "/moon") {
  return new Request(`https://example.com${path}`, { headers: accept ? { Accept: accept } : {} });
}

describe("prefersMarkdown", () => {
  test("accept_header_prefers_markdown", () => {
    const accepted = [
      "text/markdown",
      "Text/Markdown; charset=utf-8",
      "text/markdown, */*",
      "text/markdown, text/html;q=0.9, */*;q=0.8",
      "text/html;q=0.5, text/markdown;q=0.5",
      "text/markdown;q=0.5, */*;q=0.1",
    ];
    for (const accept of accepted) {
      expect(prefersMarkdown(createRequest(accept)), accept).toBe(true);
    }

    const rejected = [
      undefined,
      "*/*",
      "text/*",
      "text/plain",
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "text/html, text/markdown;q=0.9",
      "text/markdown;q=0.5, */*",
      "text/markdown;q=0",
      "text/markdown;q=0, text/html;q=0",
    ];
    for (const accept of rejected) {
      expect(prefersMarkdown(createRequest(accept)), accept).toBe(false);
    }

    // 網址參數不受標頭影響，只接受 md
    expect(prefersMarkdown(createRequest("text/html", "/moon?city=tokyo&format=md"))).toBe(true);
    expect(prefersMarkdown(createRequest("text/html", "/moon?format=html"))).toBe(false);
  });
});

describe("convertToMarkdown", () => {
  test("markdown_keeps_readable_content_only", () => {
    const html = `<!DOCTYPE html><html><head><title>A &amp; B</title>
      <meta name="description" content="說明"/><link rel="canonical" href="https://example.com/moon"/>
      </head><body><header>頁首</header><main><nav>導覽</nav><h1>標題</h1><p>About 687. Saving</p>
      <p><span class="sr-only">約 1 公里</span><span aria-hidden="true">1.234</span></p>
      <p><a href="?city=tokyo&amp;format=md">東京</a><a href="https://nasa.gov/a">NASA</a> 小於 &lt;b&gt;</p>
      <dl><div><dt>亮度</dt><dd>0.0<span class="mt-1 block">愈小愈亮</span></dd></div></dl>
      <table><thead><tr><th>城市</th><th>時刻</th></tr></thead>
      <tbody><tr><td><a href="/en">台北</a></td><td><svg><title>圖</title></svg>17:12</td></tr></tbody></table>
      <figure><img src="/wormhole.webp" alt="蟲洞"/></figure>
      <ul><li><img src="/thumbnail.webp" alt=""/><h2><a href="/lab">實驗</a></h2><p>說明文字</p></li></ul>
      <form><select><option>台北</option></select></form><button>播放</button>
      </main><footer>頁尾</footer></body></html>`;

    const now = new Date("2026-08-12T10:30:45.678Z");
    expect(convertToMarkdown(html, "https://example.com/moon?city=tokyo&format=md", now)).toBe(`---
title: "A & B"
description: "說明"
url: "https://example.com/moon?city=tokyo"
retrieved: "2026-08-12T10:30:45Z"
---

# 標題

About 687. Saving

約 1 公里

[東京](https://example.com/moon?city=tokyo) [NASA](https://nasa.gov/a) 小於 \\<b>

* **亮度**: 0.0 愈小愈亮

| 城市                           | 時刻    |
| ---------------------------- | ----- |
| [台北](https://example.com/en) | 17:12 |

![蟲洞](https://example.com/wormhole.webp)

## [實驗](https://example.com/lab)

說明文字
`);
  });

  test("error_page_has_no_front_matter", () => {
    const html = "<html><head></head><body><main><h1>404</h1></main></body></html>";
    expect(convertToMarkdown(html, "https://example.com/nope", new Date())).toBe("# 404\n");
  });
});
