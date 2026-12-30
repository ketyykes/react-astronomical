## ADDED Requirements

### Requirement: 任何一晚的星座

星座列表頁 SHALL 可以用網址參數 `date` 選 1900 到 2100 年的任何一晚，列出那一晚在天上的星座、大三角與星雲星團。沒有選擇、無效或就是今晚時 MUST 顯示今晚。其他日期 MUST NOT 寫雲量，文字 MUST NOT 說成今晚。頁面 SHALL 連到同一晚的星圖。公開 API 與 MCP SHALL 接受相同的 `date`。

#### Scenario: 8 月看得到什麼

- **WHEN** 使用者選 2027 年 8 月 15 日、台北
- **THEN** 標題與內容是那一晚，夏季大三角寫出時刻與方向，冬季大三角寫下一個適合的月份

#### Scenario: 日期無效

- **WHEN** 網址的 `date` 是 2027-02-30
- **THEN** 顯示今晚，不出現錯誤

#### Scenario: 換城市

- **WHEN** 選了日期之後換城市
- **THEN** 日期不變，時刻改成新城市的當地時間
