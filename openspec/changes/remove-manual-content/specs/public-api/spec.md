## ADDED Requirements

### Requirement: 地點的官方頁面

看日出日落地點與觀星地點的資料 SHALL 附上管理單位或政府觀光網的網址，並說明沒有查開放時間、封閉與管制。資料 MUST NOT 含有能不能進入的判斷。

#### Scenario: 代理推薦看日出的地點

- **WHEN** 代理查詢 2027 年 1 月 1 日的三貂角
- **THEN** 得到時刻與官方頁面的網址，說明請使用者出發前先看官方公告

## REMOVED Requirements

### Requirement: 看日出地點的公告

**Reason**: 內容變動快，需要人工更新，過期後會被當成現況。

**Migration**: 改用 `officialUrl`，由使用者看官方公告。
