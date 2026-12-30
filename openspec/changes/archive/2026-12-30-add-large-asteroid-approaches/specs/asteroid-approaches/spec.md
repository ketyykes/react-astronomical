# Specification Delta: asteroid-approaches

## ADDED Requirements

### Requirement: 未來十年的大型掠過

系統 SHALL 列出 2027 到 2036 年寬度約 140 公尺以上、最近時在 2.6 倍月球距離以內的已知小行星，每一顆 MUST 有日期、距離、大小與 JPL 資料頁的連結。時刻誤差超過 3 小時的 MUST 標示「約」，距離誤差超過 5% 的 MUST 寫範圍。已經過去的 MUST 不再列出。

#### Scenario: 1999 AN10

- **WHEN** 2027 年 8 月以前查看近地小行星頁
- **THEN** 說明台灣時間 2027 年 8 月 7 日 15:10 最接近、不會撞上地球，以及當天晚上在台灣用雙筒望遠鏡看得到

#### Scenario: 已經過去

- **WHEN** 2027 年 9 月查看
- **THEN** 不再列出 1999 AN10 與它的說明

### Requirement: 2024 YR4

系統 SHALL 在常見問題回答 2024 YR4 會不會撞上地球或月球，並附 NASA 與 ESA 的來源。

#### Scenario: 會不會撞上月球

- **WHEN** 查看常見問題
- **THEN** 說明都不會，並說明 2026 年 3 月排除撞上月球的機會
