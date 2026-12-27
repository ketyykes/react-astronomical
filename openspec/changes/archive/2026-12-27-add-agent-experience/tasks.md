# Tasks: add-agent-experience

## 1. 資源登錄表與公開 API

- [x] 1.1 RED: write tests `tonight_endpoint_returns_city_sky`, `api_meta_links_to_page`, `invalid_city_returns_400_with_options`, `unknown_endpoint_returns_json_404`, `missing_source_returns_503`, `unknown_parameter_returns_400`, `calculation_failure_returns_json_500`, `api_allows_cross_origin_reads`
- [x] 1.2 GREEN: 新增資源登錄表與 `/api/v1/$resource`
- [x] 1.3 RED: write tests `openapi_lists_all_resources`, `every_documented_endpoint_responds`
- [x] 1.4 GREEN: 新增 `/openapi.json`

## 2. Markdown 版本

- [x] 2.1 RED: write tests `accept_header_prefers_markdown`, `eclipse_page_is_available_as_markdown`, `format_param_returns_markdown`, `markdown_url_keeps_city_and_month`, `browsers_still_get_html`, `missing_page_markdown_is_404`, `pages_link_to_markdown_version`
- [x] 2.2 GREEN: 在 `entry.server.tsx` 輸出 Markdown，並於中繼資料加入 alternate 連結

## 3. MCP 與 WebMCP

Depends on: §1

- [x] 3.1 RED: write tests `mcp_lists_read_only_tools`, `mcp_tool_returns_citation`, `mcp_tool_reports_invalid_city`
- [x] 3.2 GREEN: 新增 `/mcp`
- [x] 3.3 RED: write tests `webmcp_registers_tools_when_supported`, `webmcp_supports_earlier_interface`, `webmcp_is_silent_when_unsupported`
- [x] 3.4 GREEN: 新增 WebMCP 註冊模組

## 4. 說明頁與探索

Depends on: §2, §3；另需 `add-iss-passes` 的 `/iss` 頁面先完成（API 的 `meta.url` 會連到該頁）

- [x] 4.1 RED: write tests `developers_page_has_examples`, `llms_text_lists_agent_entry_points`, `api_meta_url_opens_a_page`
- [x] 4.2 GREEN: 新增 `/developers`，更新 `llms.txt` 與公開頁面清單
