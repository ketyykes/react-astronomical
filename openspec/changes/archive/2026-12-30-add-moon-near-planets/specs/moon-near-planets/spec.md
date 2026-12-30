# Specification: moon-near-planets

## ADDED Requirements

### Requirement: 那天晚上月亮旁邊有什麼

系統 SHALL 在 `/moon` 寫出所選日期晚上，月亮 10 度以內有哪些肉眼看得到的行星（水星、金星、火星、木星、土星）與亮星（畢宿五、北河三、軒轅十四、角宿一、心宿二），由近到遠。每一項 MUST 有名稱、在月亮的哪一邊、相距幾度，以及幾點最靠近。時刻 MUST 是兩者在該城市都看得到的時候，看得到的時間不到 5 分鐘的 MUST NOT 列出；都沒有時 MUST 寫沒有。

#### Scenario: 木星在旁邊

- **WHEN** 以台北開啟 `/moon?date=2027-03-19`
- **THEN** 寫出木星在月亮旁邊，相距不到 2 度

#### Scenario: 被月亮遮住

- **WHEN** 以雪梨開啟 `/moon?date=2027-03-19`
- **THEN** 寫出木星會被月亮遮住一段時間

#### Scenario: 旁邊沒有

- **WHEN** 選擇的那一晚 10 度以內沒有行星或上列亮星
- **THEN** 寫出沒有，並註明太靠近地平線的不算

#### Scenario: 看不到月亮

- **WHEN** 選擇新月當天
- **THEN** 不寫月亮旁邊有什麼

### Requirement: 接下來的靠近

系統 SHALL 在 `/planets` 列出接下來在所選城市看得到、相距 8 度以內的月亮靠近行星，每一項 MUST 有日期、時刻、行星、相距幾度與月亮的照亮比例，並連到那一刻的星圖。

#### Scenario: 連到星圖

- **WHEN** 點選其中一次
- **THEN** 開啟 `/sky`，日期、時刻與城市相同

### Requirement: 時刻正確

地心赤經相合的時刻和角距 MUST 與臺北天文館年鑑相符：時刻相差不超過 1 分鐘，角距相差不超過 0.02 度。

#### Scenario: 和年鑑比較

- **WHEN** 比較 2027 年年鑑列出的五顆行星合月
- **THEN** 全部相符

### Requirement: 對外資料

系統 SHALL 在公開 API 與 MCP 的 `moon` 提供那天晚上月亮旁邊的行星與亮星，在 `planets` 提供接下來的靠近，內容 MUST 和頁面相同。

#### Scenario: 查詢某一晚

- **WHEN** 查詢 `/api/v1/moon?date=2027-03-19`
- **THEN** 回傳木星、角距與時刻，和頁面相同
