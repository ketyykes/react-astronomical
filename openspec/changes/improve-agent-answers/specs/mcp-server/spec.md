# Specification: mcp-server

## ADDED Requirements

### Requirement: 工具說明與 API 一致

系統 SHALL 在 MCP 的說明中寫明時刻已是城市當地時間、不需再換算，且來源失效時的錯誤訊息 MUST 與 API 提供相同的指引。

#### Scenario: 來源失效

- **WHEN** 代理呼叫 `get_rocket_launches` 而來源失效
- **THEN** 工具回報錯誤，內容含建議的重試時間與可直接查詢的網址
