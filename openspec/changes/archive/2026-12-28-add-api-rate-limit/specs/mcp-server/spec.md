# Specification: mcp-server

## ADDED Requirements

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
