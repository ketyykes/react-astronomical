# Specification: site-shell

## ADDED Requirements

### Requirement: 網頁快取

系統 SHALL 在所有網頁回應（含 Markdown 版與錯誤頁）標示 `Cache-Control: no-store`，因為內容依當下時刻計算。公開 API、OpenAPI 與行事曆等資源 MUST 保留各自的快取時間。

#### Scenario: 網頁不快取

- **WHEN** 請求任一網頁或不存在的頁面
- **THEN** 回應標頭為 `Cache-Control: no-store`

#### Scenario: 資源保留快取

- **WHEN** 請求 `/api/v1/tonight` 或 `/calendar.ics`
- **THEN** 回應標頭仍為各自設定的快取時間
