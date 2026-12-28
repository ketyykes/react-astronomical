# mcp-server Specification

## Purpose

定義 MCP 伺服器與瀏覽器端 WebMCP 提供的工具，讓 AI 助理能直接查詢本站的天文計算結果，並在回答中附上可引用的網頁。

## Requirements

### Requirement: MCP 伺服器

系統 SHALL 在 `/mcp` 以無狀態的 Streamable HTTP 提供 MCP 伺服器，每種公開資料各有一個工具。工具 MUST 標示為唯讀，並說明何時該使用。

#### Scenario: 列出工具

- **WHEN** MCP 用戶端初始化後請求工具清單
- **THEN** 每種公開資料各有一個工具，都有說明與輸入結構，且標示唯讀

#### Scenario: 呼叫工具

- **WHEN** 以 `{ "city": "taipei" }` 呼叫今晚天空工具
- **THEN** 回傳文字與結構化內容，並含對應網頁網址

#### Scenario: 無效參數

- **WHEN** 以不存在的城市呼叫工具
- **THEN** 回傳工具錯誤，訊息列出可用城市

### Requirement: 瀏覽器端工具

系統 SHALL 在瀏覽器支援 WebMCP 時註冊相同工具；不支援時 MUST 不產生任何錯誤或額外下載。

#### Scenario: 支援的瀏覽器

- **WHEN** 瀏覽器提供 WebMCP 介面
- **THEN** 頁面載入後註冊與 MCP 伺服器相同的工具，執行時取得公開 API 的結果

#### Scenario: 只有舊版介面的瀏覽器

- **WHEN** 瀏覽器只提供較早的 `document.modelContext` 介面
- **THEN** 同樣註冊與 MCP 伺服器相同的工具，執行時取得公開 API 的結果

#### Scenario: 不支援的瀏覽器

- **WHEN** 瀏覽器沒有 WebMCP 介面
- **THEN** 頁面正常運作，主控台沒有錯誤

### Requirement: 工具說明與 API 一致

系統 SHALL 在 MCP 的說明中寫明時刻已是城市當地時間、不需再換算，且來源失效時的錯誤訊息 MUST 與 API 提供相同的指引。

#### Scenario: 來源失效

- **WHEN** 代理呼叫 `get_rocket_launches` 而來源失效
- **THEN** 工具回報錯誤，內容含建議的重試時間與可直接查詢的網址

### Requirement: MCP 流量限制

系統 SHALL 對 `/mcp` 套用與公開 API 合併計算的流量限制。批次請求 MUST 依訊息數量計數。超過時 MUST 回傳 HTTP 429、`Retry-After` 與 JSON-RPC 錯誤，讓用戶端得到含等待時間的訊息；MCP 的使用說明 MUST 寫明限制。

#### Scenario: 用戶端超過上限

- **WHEN** 官方 MCP 用戶端在超過上限時呼叫工具
- **THEN** 呼叫失敗並拋出錯誤，內容含 429 狀態與等待時間，不會卡住或誤判為成功

#### Scenario: 批次請求

- **WHEN** 一個請求放入多則訊息
- **THEN** 每則各計一次

#### Scenario: 連線時就超過上限

- **WHEN** 官方 MCP 用戶端在超過上限時連線
- **THEN** 連線失敗並得到相同的說明
