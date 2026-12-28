# Specification: page-cache

## ADDED Requirements

### Requirement: 快取公開頁面

系統 SHALL 在伺服器端快取公開頁面與換頁資料的成功回應。1 分鐘內的相同請求 MUST 直接使用快取；1 到 10 分鐘之間先回應快取的內容，並在背景更新；超過 10 分鐘重新產生。瀏覽器收到的快取標頭 MUST 與沒有快取時相同。

#### Scenario: 短時間內重複請求

- **WHEN** 同一頁在 1 分鐘內被請求第二次
- **THEN** 內容與第一次相同，沒有重新渲染

#### Scenario: 稍舊的內容

- **WHEN** 快取的內容已存放 5 分鐘
- **THEN** 立即回應該內容，之後的請求得到更新過的內容；背景更新失敗時不影響訪客

#### Scenario: 不同的版本

- **WHEN** 同一網址以 HTML 與 Markdown 請求，或網站部署了新版本
- **THEN** 各自得到正確的版本，不會拿到舊版本的檔案連結

### Requirement: 不快取的內容

系統 MUST NOT 快取含個人資料的網址、登入與 dashboard、API、MCP、錯誤回應、轉址、帶有 `Set-Cookie` 的回應，以及 GET 以外的請求。

#### Scenario: 含生日的網址

- **WHEN** 請求帶有生日的生日星空頁
- **THEN** 每次都重新產生，不存入快取

#### Scenario: API 與 MCP

- **WHEN** 請求 `/api/v1/*` 或 `/mcp`
- **THEN** 不經過頁面快取，流量限制照常計數

### Requirement: 快取失效時照常運作

系統 SHALL 在沒有快取服務或讀寫失敗時，直接產生頁面。

#### Scenario: 沒有快取服務

- **WHEN** 執行環境沒有快取，或讀寫時拋出錯誤
- **THEN** 頁面照常回應
