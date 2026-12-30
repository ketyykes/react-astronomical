## ADDED Requirements

### Requirement: 連到各行星的頁面

「七顆行星怎麼找」的每一顆行星 SHALL 連到自己的頁面，火星連到 `/mars`，連結 MUST 保留所選城市。

#### Scenario: 點木星

- **WHEN** 使用者在東京的行星頁點清單裡的木星
- **THEN** 前往 `/planets/jupiter?city=tokyo`

## MODIFIED Requirements

### Requirement: 看不到的行星下一次什麼時候看得到

「七顆行星怎麼找」裡，那一晚看不到的行星 SHALL 在原因後面寫出下一次看得到的日期與午夜前或午夜後，並連到那一晚。超過一年的 MUST 寫出年份。資料範圍以外 MUST NOT 寫。

#### Scenario: 今晚看不到水星

- **WHEN** 台北 2026 年 12 月 31 日看不到水星
- **THEN** 寫出下一次是 1 月 30 日起的午夜前

#### Scenario: 看不到天王星

- **WHEN** 那一晚看不到天王星
- **THEN** 寫出下一次在天色全暗時升到 10 度以上的日期

#### Scenario: 資料範圍以外

- **WHEN** 使用者查 2050 年的某一晚
- **THEN** 只寫看不到的原因
