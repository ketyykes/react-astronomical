# Specification: public-api

## ADDED Requirements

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
