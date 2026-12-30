## ADDED Requirements

### Requirement: 查任何一天

太空史頁 SHALL 可以選擇日期，標題與開頭依那一天改變；網址的日期無效時 SHALL 使用今天。

#### Scenario: 7 月 20 日

- **WHEN** 使用者選 1995 年 7 月 20 日
- **THEN** 標題是太空史上的 7月20日，看得到阿波羅 11 號

### Requirement: 沒有大事的日子

那一天沒有收錄的大事時，開頭 SHALL 先寫離那天最近的一則，再寫另一個方向的一則。

#### Scenario: 12 月 30 日

- **WHEN** 使用者在 12 月 30 日打開
- **THEN** 第一句是 2 天後的 1 月 1 日
