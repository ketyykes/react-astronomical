# Specification: constellation-guide

## MODIFIED Requirements

### Requirement: 星座列表頁

系統 SHALL 在 `/constellations` 列出全部 88 個星座，先列所選城市今晚在天上的，再依季節與看不到的分組。開頭 MUST 先給今晚的結論，再說明有幾個星座升得夠高與最容易認的幾個；天色夠暗後，推薦的星座 MUST 都還在天上。每項 MUST 有名稱與連結，並可依名稱篩選；沒有 JavaScript 時仍列出全部。

#### Scenario: 今晚看得到

- **WHEN** 訪客開啟列表
- **THEN** 開頭依序是今晚的結論、數量與幾個最容易認的；第一組為今晚在天上的星座，依最適合的時刻排列

#### Scenario: 半夜造訪

- **WHEN** 天色夠暗後開啟列表，天鵝座已經落下
- **THEN** 最容易認的星座不包含天鵝座，每一個現在的仰角都至少 25 度；不足三個時只列出符合的

#### Scenario: 依名稱篩選

- **WHEN** 訪客輸入「獵戶」或「orion」
- **THEN** 只列出相符的星座，並說明筆數；沒有相符時有提示
