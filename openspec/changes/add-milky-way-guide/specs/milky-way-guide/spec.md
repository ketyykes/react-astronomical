# Specification: milky-way-guide

## ADDED Requirements

### Requirement: 今晚的答案

系統 SHALL 在 `/milky-way` 與 `/en/milky-way` 回答所選城市今晚看不看得到銀河中心，附上時段、最高的時刻、方向與高度，並說明月光的影響。看不到時 MUST 說明原因與下一次可以看的日期。

#### Scenario: 看得到

- **WHEN** 訪客在七月無月的夜晚選擇台北
- **THEN** 第一段說明今晚幾點到幾點、朝南方，以及最高多少度

#### Scenario: 季節不對

- **WHEN** 訪客在十二月選擇台北
- **THEN** 說明銀河中心和太陽同方向，並給出下一次看得到的日期

#### Scenario: 月光

- **WHEN** 銀河中心在夜空中但月亮很亮
- **THEN** 說明月光會蓋過銀河，並只把沒有月光的時段算入可看的時間

#### Scenario: 高緯度

- **WHEN** 銀河中心在該地永遠升不到足夠的高度，或夏季沒有全黑的夜晚
- **THEN** 直接說明，不出現空白或錯誤

### Requirement: 整年的圖

系統 SHALL 顯示從今天起 12 個月每一晚可以看多久，並列出每個月最好的夜晚。沒有 JavaScript 也 MUST 看得到。

#### Scenario: 選擇日期

- **WHEN** 訪客以滑鼠、觸控或鍵盤選擇某一晚
- **THEN** 顯示那一晚的時段、方向、高度與月相

#### Scenario: 每月最好的夜晚

- **WHEN** 訪客往下看
- **THEN** 逐月列出最好的日期與時段；沒有合適的月份直接說明

### Requirement: 可被找到

系統 SHALL 讓頁面出現在網站地圖與 `llms.txt`，有標題、描述、常見問題、結構化資料與中英文分享圖，並在公開 API 與 MCP 提供相同的答案。

#### Scenario: 代理查詢

- **WHEN** 代理以城市與日期呼叫 `get_milky_way`
- **THEN** 得到當晚的時段、方向、高度、月光情形與下一次看得到的日期
