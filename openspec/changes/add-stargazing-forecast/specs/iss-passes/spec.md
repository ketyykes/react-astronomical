# Specification: iss-passes

## ADDED Requirements

### Requirement: 過境時的雲量

系統 SHALL 在過境清單標出最高點時刻的預報雲量；超出預報範圍或沒有天氣資料時 MUST 標示尚無預報，不影響過境資料。

#### Scenario: 有預報

- **WHEN** 過境時刻在逐時預報範圍內
- **THEN** 該列顯示預報雲量百分比

#### Scenario: 超出預報範圍

- **WHEN** 過境在逐時預報範圍之後
- **THEN** 該列標示尚無預報
