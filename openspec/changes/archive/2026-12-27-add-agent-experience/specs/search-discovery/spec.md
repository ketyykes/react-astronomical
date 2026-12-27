# Specification: search-discovery

## MODIFIED Requirements

### Requirement: 探索檔案

系統 SHALL 提供 `/sitemap.xml`、`/robots.txt` 與 `/llms.txt`。`sitemap.xml` 與 `llms.txt` 的內容 MUST 由同一份公開頁面清單產生。`llms.txt` MUST 另外列出公開 API、Markdown 取得方式與 MCP 伺服器的入口。

#### Scenario: Sitemap 列出每個語系的公開頁面

- **WHEN** 請求 `/sitemap.xml`
- **THEN** 回應類型為 XML，包含每個公開頁面的中文與英文網址及語系對應，且不包含登入頁與 dashboard

#### Scenario: Robots 允許公開頁面

- **WHEN** 請求 `/robots.txt`
- **THEN** 允許爬取公開頁面、排除登入頁與 dashboard（含英文版），並指出 sitemap 的絕對網址

#### Scenario: llms.txt 說明網站內容

- **WHEN** 請求 `/llms.txt`
- **THEN** 回應為純文字 Markdown，以網站名稱為一級標題，並列出每個公開頁面的絕對網址與說明

#### Scenario: llms.txt 列出代理程式入口

- **WHEN** 請求 `/llms.txt`
- **THEN** 內容含 `/openapi.json`、`/mcp` 的絕對網址，以及以 Markdown 取得頁面的說明
