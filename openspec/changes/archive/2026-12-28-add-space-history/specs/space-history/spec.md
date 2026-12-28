# Specification: space-history

## ADDED Requirements

### Requirement: 今天的大事

系統 SHALL 在 `/history` 與 `/en/history` 以所選城市的當地日期，顯示歷史上今天發生的太空與天文大事，說明是哪一年、距今幾年、發生什麼事。今天沒有時 MUST 說明，並顯示下一則與還有幾天。

#### Scenario: 今天有大事

- **WHEN** 訪客在 7 月 20 日開啟頁面
- **THEN** 第一段說明 1969 年阿波羅 11 號降落月球與距今幾年

#### Scenario: 今天沒有

- **WHEN** 當天沒有收錄的大事
- **THEN** 直接說明今天沒有，並顯示最近的下一則是哪一天

#### Scenario: 整年

- **WHEN** 訪客往下看或選擇月份
- **THEN** 依日期列出整年的大事，今天的位置看得出來；沒有 JavaScript 也看得到

#### Scenario: 閏日

- **WHEN** 大事發生在 2 月 29 日而今年不是閏年
- **THEN** 列在 2 月 29 日，不會被當成今天，也不會造成錯誤

### Requirement: 內容可查證

系統 SHALL 收錄至少 120 則、涵蓋十二個月份的大事，每則有權威來源。日期 MUST 註明以哪個時區為準，並全部一致。

#### Scenario: 來源

- **WHEN** 訪客想查證一則大事
- **THEN** 每則都有來源連結；站內有相關頁面時一併提供

### Requirement: 首頁與查詢

系統 SHALL 在首頁顯示今天的大事或下一則，並在公開 API 與 MCP 提供依日期查詢。

#### Scenario: 從首頁進入

- **WHEN** 訪客開啟首頁
- **THEN** 看得到今天或下一則大事的一句話，按下後進入該則

#### Scenario: 代理查詢

- **WHEN** 代理呼叫 `get_space_history` 並指定月日
- **THEN** 得到當天的大事、年份、說明與來源；沒有時明確回報並附下一則

### Requirement: 可被找到

系統 SHALL 讓頁面出現在網站地圖與 `llms.txt`，並有標題、描述、麵包屑與中英文分享圖；每則大事有固定的錨點可以分享。

#### Scenario: 分享一則

- **WHEN** 訪客分享某一則的連結
- **THEN** 開啟時直接捲到該則
