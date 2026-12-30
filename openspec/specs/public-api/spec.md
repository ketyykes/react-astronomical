# public-api Specification

## Purpose

定義本站對外提供的唯讀 JSON API、統一的回應格式與錯誤格式，以及 OpenAPI 文件和說明頁，讓程式與 AI 代理能直接取得與網頁相同的計算結果。

## Requirements

### Requirement: 唯讀資料端點

系統 SHALL 以 `GET /api/v1/<資源>` 提供 `tonight`、`eclipses`、`meteor-showers`、`moon`、`planets`、`events`、`launches`、`probes`、`mars` 與 `iss` 的資料，結果 MUST 與對應網頁使用相同計算來源，並允許跨網域讀取。

#### Scenario: 取得今晚天空

- **WHEN** 請求 `/api/v1/tonight?city=tokyo`
- **THEN** 回應為 JSON，含城市、時區、當晚日期、日落與日出時刻、月相與可見行星

#### Scenario: 取得行星資料

- **WHEN** 請求 `/api/v1/planets?city=taipei`
- **THEN** 回應含七顆行星當夜的可見時段、方位、仰角、亮度與器材，以及未來 12 個月的行星大事與當地可見性

#### Scenario: 每個端點都可用

- **WHEN** 依 OpenAPI 文件請求每一個端點
- **THEN** 狀態都是 200，回應符合文件描述的結構

#### Scenario: 允許跨網域

- **WHEN** 瀏覽器從其他網域請求任一端點
- **THEN** 回應含 `Access-Control-Allow-Origin: *`

### Requirement: 統一的回應格式

系統 SHALL 在每個成功回應提供 `data`、`meta`，其中 `meta` MUST 包含產生時間、對應網頁網址與資料來源，方便引用。

#### Scenario: 附上可引用的網頁

- **WHEN** 請求 `/api/v1/eclipses?city=taipei&lang=zh-TW`
- **THEN** `meta.url` 為中文日月食頁的絕對網址，`meta.sources` 至少一項

### Requirement: 明確的錯誤

系統 SHALL 對無效或不認得的參數回傳 400 與說明可用值的 JSON 錯誤；不存在的端點 MUST 回傳 404 JSON；外部來源完全沒有資料（發射、太空站）時 MUST 回傳 503 JSON，不可回傳空清單讓人誤以為沒有事件；計算過程發生錯誤時 MUST 回傳 500 JSON，不含內部細節。API 不可像網頁一樣默默改用預設城市。

#### Scenario: 無效的城市

- **WHEN** 請求 `/api/v1/tonight?city=atlantis`
- **THEN** 狀態為 400，錯誤訊息列出可用的城市代碼

#### Scenario: 不認得的參數

- **WHEN** 請求 `/api/v1/tonight?location=tokyo`
- **THEN** 狀態為 400，錯誤訊息列出可用的參數名稱，不會默默回傳台北的資料

#### Scenario: 計算失敗

- **WHEN** 端點計算過程拋出例外
- **THEN** 狀態為 500，內容為相同格式的 JSON 錯誤並允許跨網域讀取

#### Scenario: 外部來源沒有資料

- **WHEN** 發射資料來源失效且沒有舊資料時請求 `/api/v1/launches`
- **THEN** 狀態為 503，JSON 錯誤說明資料暫時無法取得

#### Scenario: 不存在的端點

- **WHEN** 請求 `/api/v1/unknown`、`/api/v1` 或 `/api/v1/tonight/extra`
- **THEN** 狀態為 404，內容為 JSON

### Requirement: 文件

系統 SHALL 提供 `/openapi.json`（OpenAPI 3.1）與說明頁 `/developers`，內容 MUST 涵蓋每個端點、Markdown 取得方式與 MCP 連線方式，並說明行事曆訂閱網址的參數。

#### Scenario: OpenAPI 文件涵蓋所有端點

- **WHEN** 請求 `/openapi.json`
- **THEN** 每種公開資料各列出一個端點，都有說明與參數

#### Scenario: 說明頁提供可複製的範例

- **WHEN** 訪客開啟 `/developers`
- **THEN** 頁面有 API、Markdown、MCP 與行事曆訂閱的使用範例

### Requirement: 當地時刻

系統 SHALL 以 ISO 8601 表示時刻，寫成所選城市的當地時間並附時差。只確定到日期或更粗精度的發射時間 MUST 維持世界時，避免換算後日期改變。

#### Scenario: 附時差的當地時間

- **WHEN** 請求 `/api/v1/tonight?city=tokyo`
- **THEN** 日落等時刻以 `+09:00` 結尾，日期與時刻可直接引用，且與世界時為同一時刻

#### Scenario: 日光節約時間

- **WHEN** 請求倫敦 1990-05-20 的生日資料
- **THEN** 星圖時刻以 `+01:00` 表示

#### Scenario: 時間未定的發射

- **WHEN** 發射只確定到日期，而所選城市在世界時以西
- **THEN** 該筆時刻以 `+00:00` 表示，日期與來源相同

### Requirement: 來源失效時的指引

外部來源沒有資料時，系統 SHALL 在 503 回應附上 `Retry-After`；來源允許公開查詢時，錯誤訊息 MUST 附上可直接查詢的網址。

#### Scenario: 發射資料拿不到

- **WHEN** 請求 `/api/v1/launches` 而來源失效
- **THEN** 回應 503、`Retry-After` 為秒數，訊息含來源的查詢網址

### Requirement: 可直接引用的比較結果

系統 SHALL 在 `solar-system` 提供離地球最近與最遠的行星代稱，與網頁開頭句一致。

#### Scenario: 最近的行星

- **WHEN** 請求 `/api/v1/solar-system?date=2026-12-28`
- **THEN** `nearestToEarth` 為 `venus`，`farthestFromEarth` 為 `neptune`

### Requirement: 流量限制

系統 SHALL 依訪客 IP 限制 `/api/v1/*` 與 `/mcp` 合計每分鐘 60 次。超過時 MUST 回傳 429 與既有格式的 JSON 錯誤，附 `Retry-After`，允許跨網域讀取，且訊息說明多久後再試。CORS 預檢請求 MUST NOT 計入。限流功能 MUST NOT 記錄或儲存 IP。

#### Scenario: 未超過

- **WHEN** 同一 IP 一分鐘內的請求未超過上限
- **THEN** 回應與沒有限制時相同

#### Scenario: 超過

- **WHEN** 同一 IP 一分鐘內超過 60 次
- **THEN** 狀態為 429，`error.code` 為 `rate_limited`，`Retry-After` 為秒數，並含允許跨網域讀取的標頭

#### Scenario: 不同 IP

- **WHEN** 一個 IP 已超過上限，另一個 IP 發出請求
- **THEN** 後者照常得到資料

#### Scenario: API 與 MCP 合併計算

- **WHEN** 同一 IP 的 API 與 MCP 請求合計超過上限
- **THEN** 兩者都回 429

#### Scenario: 沒有限流服務或服務出錯

- **WHEN** 執行環境沒有限流服務，或服務拋出錯誤
- **THEN** 請求照常處理

#### Scenario: 不限制的路徑

- **WHEN** 已超過上限的 IP 請求網頁、`/llms.txt` 或 `/openapi.json`
- **THEN** 照常回應

#### Scenario: 改變網址寫法

- **WHEN** 以大小寫不同、百分比編碼或結尾斜線的網址請求 API
- **THEN** 只要會執行到 API，就同樣計入限制

### Requirement: 說明流量限制

系統 SHALL 在 OpenAPI、開發者頁（中英文）與 `llms.txt` 寫明上限、計算方式與超過時的回應。

#### Scenario: 查詢文件

- **WHEN** 代理讀取 OpenAPI
- **THEN** 每個端點都列出 429 回應與 `Retry-After`，說明含每分鐘次數

### Requirement: 日食路徑經過的地區

系統 SHALL 在日月食端點的每一筆日食列出全食帶或環食帶由起點到終點經過的主要國家與海域，文字依 `lang` 參數的語系；日偏食與月食 MUST 為 null，並在 OpenAPI 文件說明。

#### Scenario: 日全食

- **WHEN** 請求 `/api/v1/eclipses?lang=zh-TW`，結果包含 2027 年 8 月 2 日的日全食
- **THEN** 該筆的 `pathRegions` 包含埃及；`lang=en` 時包含 Egypt

#### Scenario: 沒有全食帶

- **WHEN** 結果中有日偏食或月食
- **THEN** 該筆的 `pathRegions` 為 null

### Requirement: 系外行星資料

公開 API 與 MCP SHALL 提供已確認的系外行星總數、離地球最近的，以及大小與星光最接近地球的行星，並附取得日期。說明 MUST 提醒不知道有沒有大氣、水或生命。

#### Scenario: 問最近的系外行星

- **WHEN** 代理查詢系外行星
- **THEN** 第一顆是比鄰星 b，距離 4.24 光年

### Requirement: 登陸地點資料

公開 API 與 MCP SHALL 提供月球與火星每一次軟著陸的日期、單位、座標、結果與現況，並附查證日期。只有大略位置的 MUST 標示。引用的網頁 MUST 是該天體的登陸頁。

#### Scenario: 問火星上有哪些登陸器

- **WHEN** 代理以 `body=mars` 查詢
- **THEN** 得到火星的任務，引用網址是火星登陸地點頁

### Requirement: 地點的官方頁面

看日出日落地點與觀星地點的資料 SHALL 附上管理單位或政府觀光網的網址，並說明沒有查開放時間、封閉與管制。資料 MUST NOT 含有能不能進入的判斷。

#### Scenario: 代理推薦看日出的地點

- **WHEN** 代理查詢 2027 年 1 月 1 日的三貂角
- **THEN** 得到時刻與官方頁面的網址，說明請使用者出發前先看官方公告
