# Specification: page-cache

## MODIFIED Requirements

### Requirement: 快取公開頁面

系統 SHALL 快取公開頁面與換頁資料的成功回應，並讓 Cloudflare 在命中時直接回應而不執行 Worker。1 分鐘內的相同請求 MUST 直接使用快取；1 到 10 分鐘之間先回應快取的內容，並在背景更新；超過 10 分鐘重新產生，產生失敗時可以使用 30 分鐘內的內容代替錯誤頁。內容與時間無關的頁面可以在同一次部署內快取一天。瀏覽器收到的快取標頭 MUST 與沒有快取時相同。

#### Scenario: 短時間內重複請求

- **WHEN** 同一頁在 1 分鐘內被請求第二次
- **THEN** 內容與第一次相同，沒有重新渲染

#### Scenario: 稍舊的內容

- **WHEN** 快取的內容已存放 5 分鐘
- **THEN** 立即回應該內容，之後的請求得到更新過的內容；背景更新失敗時不影響訪客

#### Scenario: 與時間無關的頁面

- **WHEN** 黑洞頁在同一次部署的 5 小時前已產生過
- **THEN** 直接使用該內容，沒有重新渲染

#### Scenario: 不同的版本

- **WHEN** 同一網址以 HTML 與 Markdown 請求，或網站部署了新版本
- **THEN** 各自得到正確的版本，不會拿到舊版本的檔案連結

### Requirement: 即時數值不受快取影響

系統 SHALL 讓倒數、太空站位置、火星時鐘等即時數值，不論頁面是否來自快取都以目前時刻計算。裝置時鐘明顯不準時 MUST 改以伺服器的時刻為準，誤差不超過內容存放的時間。過境與發射頁 MUST NOT 使用超過 1 分鐘的內容。

#### Scenario: 來自快取的頁面

- **WHEN** 訪客收到 9 分鐘前產生的頁面
- **THEN** 載入後的即時數值與剛產生的頁面相同

#### Scenario: 裝置時鐘不準

- **WHEN** 裝置時鐘快或慢 3 小時
- **THEN** 剛產生的頁面即時數值正確；來自快取的頁面誤差不超過存放的時間

### Requirement: 不快取的內容

系統 MUST NOT 快取含個人資料的網址、登入與 dashboard、API、MCP、錯誤回應、轉址、帶有 `Set-Cookie` 的回應，以及 GET 以外的請求。這些回應 MUST 明確告訴 Cloudflare 不要儲存。

#### Scenario: 含生日的網址

- **WHEN** 請求帶有生日的生日星空頁
- **THEN** 每次都重新產生，不存入快取

#### Scenario: API 與 MCP

- **WHEN** 請求 `/api/v1/*` 或 `/mcp`
- **THEN** 不經過頁面快取，流量限制照常計數

#### Scenario: 沒有標示快取時間的回應

- **WHEN** 回應沒有 `Cache-Control`
- **THEN** 標示為不儲存，不套用 Cloudflare 預設的 2 小時
