# search-discovery Specification

## Purpose

定義搜尋引擎與 AI 回答引擎探索、理解本站所需的頁面中繼資料、結構化資料與探索檔案，確保每個公開頁面都能以正確的語系與網址被引用。

## Requirements

### Requirement: 頁面中繼資料

系統 SHALL 為每個公開頁面輸出標題、描述、canonical、各語系的 hreflang（含 x-default）與 Open Graph 標籤，網址 MUST 為絕對網址且不含 `city` 等查詢參數。

#### Scenario: 中文首頁的中繼資料

- **WHEN** 請求 `/?city=tokyo`
- **THEN** canonical 為網站來源加上 `/`，並有 `zh-TW`、`en` 與 `x-default` 的 alternate 連結

#### Scenario: 英文首頁的中繼資料

- **WHEN** 請求 `/en`
- **THEN** canonical 為網站來源加上 `/en`，標題與描述為英文

### Requirement: 結構化資料

系統 SHALL 在首頁輸出 schema.org `WebSite` 的 JSON-LD，內容 MUST 與頁面語系一致。

#### Scenario: 首頁 JSON-LD

- **WHEN** 請求 `/en`
- **THEN** HTML 內有可解析的 `application/ld+json`，類型為 `WebSite`，名稱為 Skywell，語言為 `en`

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
