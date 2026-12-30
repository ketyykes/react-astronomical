# Specification: planet-guide

## ADDED Requirements

### Requirement: 其他日期的行星

系統 SHALL 讓訪客在 `/planets` 以網址參數 `date` 選擇 1900 到 2100 年的任何一晚，沒有指定或無效時是今晚。看其他日期時，標題、結論與清單 MUST 寫出那個日期，不可稱為今晚，也不可列出雲量或現在的狀態。

#### Scenario: 選擇日期

- **WHEN** 以台北開啟 `/planets?date=2027-02-19`
- **THEN** 標題寫出 2 月 19 日，火星標示為整夜可見

#### Scenario: 和今晚一致

- **WHEN** 選擇今晚的日期
- **THEN** 內容和沒有指定日期時相同
