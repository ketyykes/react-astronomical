# observing-city Specification

## Purpose

定義可選擇的觀測城市清單，以及網站如何由網址參數決定目前的觀測地點與時區，讓所有天文時刻都以同一個城市的當地時間呈現，並且可以分享。

## Requirements

### Requirement: 觀測城市清單

系統 SHALL 提供固定的觀測城市清單，每個城市 MUST 有代碼、經緯度、IANA 時區，以及繁體中文與英文名稱。

#### Scenario: 每個城市資料完整

- **WHEN** 讀取城市清單
- **THEN** 每個城市代碼唯一、經緯度在有效範圍、時區可被 `Intl.DateTimeFormat` 接受，且兩種語系都有名稱

### Requirement: 由網址決定觀測城市

系統 SHALL 以網址參數 `city` 決定觀測城市；參數缺少或無法辨識時 MUST 使用台北。

#### Scenario: 指定城市

- **WHEN** 網址參數為 `city=tokyo`
- **THEN** 觀測城市為東京，時區為 `Asia/Tokyo`

#### Scenario: 缺少或無效的城市

- **WHEN** 網址沒有 `city` 參數，或其值不在清單內
- **THEN** 觀測城市為台北

### Requirement: 選擇觀測城市

系統 SHALL 在首頁提供城市選單，選擇後網址與畫面內容 MUST 一併更新；停用 JavaScript 時 MUST 仍可送出選擇。

#### Scenario: 選擇其他城市

- **WHEN** 訪客在首頁選單選擇東京
- **THEN** 網址帶有 `city=tokyo`，標題與時刻改為東京當地

#### Scenario: 切換語言時保留城市

- **WHEN** 訪客在 `/?city=tokyo` 切換為英文
- **THEN** 網址變成 `/en?city=tokyo`，頁面顯示 Tokyo
