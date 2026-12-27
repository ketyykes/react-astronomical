# Specification: public-api

## MODIFIED Requirements

### Requirement: 唯讀資料端點

系統 SHALL 以 `GET /api/v1/<資源>` 提供 `tonight`、`eclipses`、`meteor-showers`、`moon`、`planets`、`events`、`launches`、`probes`、`mars` 與 `iss` 的資料，結果 MUST 與對應網頁使用相同計算來源，並允許跨網域讀取。

#### Scenario: 取得今晚天空

- **WHEN** 請求 `/api/v1/tonight?city=tokyo`
- **THEN** 回應為 JSON，含城市、時區、日落與日出時刻、月相與可見行星，時刻為 ISO 8601 UTC

#### Scenario: 取得行星資料

- **WHEN** 請求 `/api/v1/planets?city=taipei`
- **THEN** 回應含七顆行星當夜的可見時段、方位、仰角、亮度與器材，以及未來 12 個月的行星大事與當地可見性

#### Scenario: 每個端點都可用

- **WHEN** 依 OpenAPI 文件請求每一個端點
- **THEN** 狀態都是 200，回應符合文件描述的結構

#### Scenario: 允許跨網域

- **WHEN** 瀏覽器從其他網域請求任一端點
- **THEN** 回應含 `Access-Control-Allow-Origin: *`

### Requirement: 文件

系統 SHALL 提供 `/openapi.json`（OpenAPI 3.1）與說明頁 `/developers`，內容 MUST 涵蓋每個端點、Markdown 取得方式與 MCP 連線方式，並說明行事曆訂閱網址的參數。

#### Scenario: OpenAPI 文件涵蓋所有端點

- **WHEN** 請求 `/openapi.json`
- **THEN** 每種公開資料各列出一個端點，都有說明與參數

#### Scenario: 說明頁提供可複製的範例

- **WHEN** 訪客開啟 `/developers`
- **THEN** 頁面有 API、Markdown、MCP 與行事曆訂閱的使用範例
