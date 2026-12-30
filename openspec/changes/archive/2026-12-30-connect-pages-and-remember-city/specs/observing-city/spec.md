## ADDED Requirements

### Requirement: 記住觀測城市

系統 SHALL 在瀏覽器裡記住使用者自己選的觀測城市。打開有觀測城市、但網址沒有指定的頁面時 MUST 套用，並保留其他查詢參數與錨點；網址有指定城市時以網址為準，且 MUST NOT 改變記住的城市。網址指定的是某個城市才有的內容（例如太空站的一次過境）時 MUST NOT 換城市。站內連結 SHALL 帶著目前的城市。

#### Scenario: 再次造訪

- **WHEN** 使用者選過高雄，之後直接打開月相頁
- **THEN** 頁面顯示高雄的時刻，網址帶有高雄

#### Scenario: 別人分享的連結

- **WHEN** 使用者選過高雄，打開指定東京的連結
- **THEN** 頁面顯示東京，下次直接打開時仍是高雄

### Requirement: 城市選單的分組與說明

城市選單 SHALL 分成台灣與其他地方。網址裡的城市不在清單上時 MUST 說明目前顯示的是哪個城市。

#### Scenario: 打錯城市

- **WHEN** 網址的城市不在清單上
- **THEN** 顯示台北的內容，並說明網址裡的城市不在清單上

## MODIFIED Requirements

### Requirement: 由網址決定觀測城市

系統 SHALL 以網址參數 `city` 決定觀測城市；參數缺少或無法辨識時 MUST 使用台北。伺服器 MUST NOT 依使用者改變同一個網址的內容；記住的城市由瀏覽器加進網址後才生效。

#### Scenario: 指定城市

- **WHEN** 網址參數為 `city=tokyo`
- **THEN** 觀測城市為東京，時區為 `Asia/Tokyo`

#### Scenario: 缺少或無效的城市

- **WHEN** 網址沒有 `city` 參數、使用者也沒有選過城市，或參數的值不在清單內
- **THEN** 觀測城市為台北
