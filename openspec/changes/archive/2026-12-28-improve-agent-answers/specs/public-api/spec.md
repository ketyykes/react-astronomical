# Specification: public-api

## MODIFIED Requirements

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

## ADDED Requirements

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
