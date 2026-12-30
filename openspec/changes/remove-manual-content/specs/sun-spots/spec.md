## MODIFIED Requirements

### Requirement: 阿里山小火車

阿里山的專頁 SHALL 說明小火車的開車時間跟著日出調整、每天不同，並連到林業鐵路的官方頁面。

#### Scenario: 想搭小火車看日出

- **WHEN** 使用者打開阿里山的專頁
- **THEN** 看得到班次怎麼查，以及官方頁面的連結

### Requirement: 各地點的雲量

看日出地點的清單 SHALL 在有預報時列出每個地點看得到太陽那時候的雲量，開頭 SHALL 寫出雲最少的地點與預報的更新時間。還沒有預報的日子 MUST 說明什麼時候才有；來源失效時 MUST NOT 寫出結論；太陽已經出來的地點 MUST NOT 列入雲最少的結論。

#### Scenario: 元旦前兩天

- **WHEN** 使用者在 2026 年 12 月 30 日查 2027 年元旦
- **THEN** 開頭寫出雲最少的地點與雲量，每一列也有自己的雲量

## ADDED Requirements

### Requirement: 官方公告

每個地點的專頁 SHALL 以一句話提醒出發前先看官方公告，並連到管理單位或政府觀光網的頁面；清單 SHALL 說明連結在專頁。頁面 MUST NOT 寫出封閉、管制或開放時間，也 MUST NOT 推薦去哪裡，只比較看得到太陽的時刻與雲量。

#### Scenario: 元旦想去三貂角

- **WHEN** 使用者打開三貂角的專頁
- **THEN** 看得到時刻、雲量，以及先看官方公告的提醒與連結

## REMOVED Requirements

### Requirement: 封閉與管制

**Reason**: 內容變動快，需要人工更新，過期後會被當成現況。

**Migration**: 改為「官方公告」，連到管理單位或政府觀光網的頁面。
