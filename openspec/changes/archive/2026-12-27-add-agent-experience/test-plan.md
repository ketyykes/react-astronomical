# Test Plan: add-agent-experience

## public-api

### Requirement: 唯讀資料端點

| Test name                            | Scenario       | Assertion                                                | Why first      | Tier |
| ------------------------------------ | -------------- | -------------------------------------------------------- | -------------- | ---- |
| `tonight_endpoint_returns_city_sky`  | 取得今晚天空   | `city=tokyo` → 時區 Asia/Tokyo、ISO UTC 時刻、月相與行星 | 主要路徑       | unit |
| `every_documented_endpoint_responds` | 每個端點都可用 | 走訪 OpenAPI 的路徑 → 200 且通過輸出結構驗證             | 文件與實作一致 | e2e  |
| `api_allows_cross_origin_reads`      | 允許跨網域     | GET 與 OPTIONS 含 CORS 標頭                              | 瀏覽器端使用   | unit |

### Requirement: 統一的回應格式

| Test name                   | Scenario         | Assertion                                                  | Why first        | Tier |
| --------------------------- | ---------------- | ---------------------------------------------------------- | ---------------- | ---- |
| `api_meta_url_opens_a_page` | 附上可引用的網頁 | 每個端點的 `meta.url` 請求後為 200                         | 引用連結不可失效 | e2e  |
| `api_meta_links_to_page`    | 附上可引用的網頁 | `lang=zh-TW` → `meta.url` 為中文頁絕對網址，`sources` 非空 | 引用是流量來源   | unit |

### Requirement: 明確的錯誤

| Test name                               | Scenario         | Assertion                                     | Why first                | Tier |
| --------------------------------------- | ---------------- | --------------------------------------------- | ------------------------ | ---- |
| `invalid_city_returns_400_with_options` | 無效的城市       | 400，訊息含 `taipei`                          | 代理程式可自行修正       | unit |
| `unknown_parameter_returns_400`         | 不認得的參數     | `location=tokyo` → 400，訊息含 `city`         | 防止誤用預設城市         | unit |
| `calculation_failure_returns_json_500`  | 計算失敗         | `load` 拋例外 → 500 JSON、有 CORS、`no-store` | 錯誤路徑                 | unit |
| `missing_source_returns_503`            | 外部來源沒有資料 | 來源失效 → 503 且為 JSON                      | 空清單會被誤解為沒有事件 | unit |
| `unknown_endpoint_returns_json_404`     | 不存在的端點     | 404 且為 JSON                                 | 錯誤路徑                 | unit |

### Requirement: 文件

| Test name                      | Scenario                 | Assertion                                  | Why first    | Tier |
| ------------------------------ | ------------------------ | ------------------------------------------ | ------------ | ---- |
| `openapi_lists_all_resources`  | OpenAPI 文件涵蓋所有端點 | `openapi: 3.1.x`，九個路徑，皆有說明與參數 | 單一來源驗證 | unit |
| `developers_page_has_examples` | 說明頁提供可複製的範例   | 頁面含 API、Markdown、MCP、行事曆四種範例  | 人類入口     | e2e  |

## markdown-pages

### Requirement: 以 Markdown 取得頁面

| Test name                               | Scenario                       | Assertion                                                        | Why first                    | Tier |
| --------------------------------------- | ------------------------------ | ---------------------------------------------------------------- | ---------------------------- | ---- |
| `accept_header_prefers_markdown`        | 以標頭取得、一般瀏覽器不受影響 | 各種 `Accept` 組合判定正確                                       | 判斷錯誤會讓瀏覽器看到純文字 | unit |
| `eclipse_page_is_available_as_markdown` | 以標頭取得                     | 類型正確、含一級標題與答案句、不含 `<` 標籤                      | 主要路徑                     | e2e  |
| `format_param_returns_markdown`         | 以網址參數取得                 | `/en/moon?format=md` 為英文 Markdown                             | 沒有標頭控制權的代理程式     | e2e  |
| `markdown_url_keeps_city_and_month`     | 保留城市與月份                 | 網址含 `city`、`month`，不含 `format`，與 API 的 `meta.url` 相同 | 引用連結要打開同一份內容     | e2e  |
| `browsers_still_get_html`               | 一般瀏覽器不受影響             | 預設標頭 → HTML 且 `Vary` 含 Accept                              | 回歸防護                     | e2e  |
| `missing_page_markdown_is_404`          | 不存在的頁面                   | 404 且為 Markdown                                                | 錯誤路徑                     | e2e  |

### Requirement: 可被發現

| Test name                        | Scenario               | Assertion         | Why first | Tier |
| -------------------------------- | ---------------------- | ----------------- | --------- | ---- |
| `pages_link_to_markdown_version` | 頁面標示 Markdown 版本 | 有 alternate 連結 | 探索      | e2e  |

## mcp-server

### Requirement: MCP 伺服器

| Test name                       | Scenario | Assertion                                   | Why first  | Tier |
| ------------------------------- | -------- | ------------------------------------------- | ---------- | ---- |
| `mcp_lists_read_only_tools`     | 列出工具 | 以官方用戶端連線 → 九個工具，皆唯讀且有說明 | 協定相容性 | e2e  |
| `mcp_tool_returns_citation`     | 呼叫工具 | 今晚天空 → `structuredContent` 與網頁網址   | 主要路徑   | e2e  |
| `mcp_tool_reports_invalid_city` | 無效參數 | `isError` 且訊息列出城市                    | 可自行修正 | e2e  |

### Requirement: 瀏覽器端工具

| Test name                               | Scenario             | Assertion                                             | Why first                | Tier |
| --------------------------------------- | -------------------- | ----------------------------------------------------- | ------------------------ | ---- |
| `webmcp_registers_tools_when_supported` | 支援的瀏覽器         | 注入假的 `toolManager` → 註冊九個工具，執行取得結果   | 規格相容                 | e2e  |
| `webmcp_supports_earlier_interface`     | 只有舊版介面的瀏覽器 | 只注入 `document.modelContext` → 註冊九個工具並可執行 | 目前瀏覽器實際提供的介面 | e2e  |
| `webmcp_is_silent_when_unsupported`     | 不支援的瀏覽器       | 沒有主控台錯誤，也沒有請求 `/openapi.json`            | 零成本保證               | e2e  |

## search-discovery

### Requirement: 探索檔案

| Test name                                          | Scenario                       | Assertion                                              | Why first    | Tier |
| -------------------------------------------------- | ------------------------------ | ------------------------------------------------------ | ------------ | ---- |
| `sitemap_lists_public_pages_in_each_locale`        | Sitemap 列出每個語系的公開頁面 | 既有測試維持通過，並含 `/developers`                   | 回歸         | unit |
| `robots_disallows_private_pages_and_links_sitemap` | Robots 允許公開頁面            | 既有測試維持通過                                       | 回歸         | unit |
| `llms_text_describes_public_pages`                 | llms.txt 說明網站內容          | 既有測試維持通過                                       | 回歸         | unit |
| `llms_text_lists_agent_entry_points`               | llms.txt 列出代理程式入口      | 含 `/openapi.json`、`/mcp` 絕對網址與 `format=md` 說明 | 代理程式入口 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
