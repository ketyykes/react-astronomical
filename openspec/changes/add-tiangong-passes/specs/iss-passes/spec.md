## ADDED Requirements

### Requirement: 天宮過境預報

系統 SHALL 在 `/iss/tiangong` 以和國際太空站相同的條件，說明所選城市下一次看得到天宮太空站的日期、時刻與方向，並列出未來 7 天的過境、星圖路徑、雲量與天宮現在的位置。頁面上的句子 MUST 寫明是天宮太空站，MUST NOT 出現把天宮寫成國際太空站的文字。

#### Scenario: 開頭直接回答

- **WHEN** 不執行 JavaScript 請求 `/iss/tiangong?city=taipei`
- **THEN** HTML 含下一次看得到天宮的日期、時刻與方向，或明確說明 7 天內沒有

#### Scenario: 選擇其他過境

- **WHEN** 在天宮的清單點選另一次過境
- **THEN** 星圖改為該次過境，網址留在 `/iss/tiangong`

#### Scenario: 與獨立計算相符

- **WHEN** 以天宮的軌道根數比對另一套逐秒計算得到的過境
- **THEN** 次數相同，最高點時刻相差不超過 10 秒，仰角相差不超過 1 度

#### Scenario: 兩座太空站互不影響

- **WHEN** 同一座城市先後查詢兩座太空站，或其中一座的來源失效
- **THEN** 各自列出自己的過境；失效的那一頁說明暫時無法預報，另一頁照常

### Requirement: 分辨兩座太空站

國際太空站頁與天宮頁 SHALL 在第一個畫面互相連結。天宮頁 MUST 說明怎麼分辨兩座太空站、哪些緯度看得到天宮，以及目前的組員要到哪裡查；組員 MUST 只連到官方頁面，不寫出姓名與人數。

#### Scenario: 時刻對不上

- **WHEN** 使用者看到的亮點和國際太空站的預報對不上
- **THEN** 從開頭或常見問題可以直接到天宮頁，查同一座城市的時刻

### Requirement: API 指定太空站

公開 API 與 MCP 的太空站過境 SHALL 接受可省略的 `station`，值為 `iss` 或 `tiangong`，預設 `iss`；結果 MUST 寫出是哪一座，`meta.url` MUST 指向對應的頁面。

#### Scenario: 查詢天宮

- **WHEN** 請求 `/api/v1/iss?station=tiangong&city=tokyo`
- **THEN** 回傳天宮的過境與目前位置，`meta.url` 是 `/iss/tiangong?city=tokyo`

## REMOVED Requirements

### Requirement: 天宮太空站

**Reason**: 天宮有自己的過境預報，不再只說明「這一頁只算國際太空站」。
**Migration**: 由「天宮過境預報」與「分辨兩座太空站」取代。
