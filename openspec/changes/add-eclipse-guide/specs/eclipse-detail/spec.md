# Specification: eclipse-detail

## Purpose

定義單次日食或月食專頁的內容，包含所選城市的可見情形與各階段時刻、觀測安全提醒，以及可以親手操作的食相模擬。

## ADDED Requirements

### Requirement: 專頁網址

系統 SHALL 以 `/eclipses/<slug>` 提供資料範圍內每一次食的專頁，不存在的代稱 MUST 回傳 404。每個專頁 MUST 出現在 `sitemap.xml`，並有自己的標題、描述與麵包屑結構化資料。

#### Scenario: 開啟存在的專頁

- **WHEN** 請求 `/eclipses/total-solar-eclipse-2027-08-02`
- **THEN** 狀態為 200，標題含「2027 年 8 月 2 日」與「日全食」

#### Scenario: 不存在的代稱

- **WHEN** 請求 `/eclipses/total-solar-eclipse-2027-08-03`
- **THEN** 狀態為 404

#### Scenario: Sitemap 包含專頁

- **WHEN** 請求 `/sitemap.xml`
- **THEN** 內容含 `/eclipses/total-solar-eclipse-2027-08-02` 與其英文版網址

### Requirement: 所選城市的可見情形

系統 SHALL 在專頁開頭以完整句子說明所選城市看不看得到、何時最精彩、遮蔽多少，並以表格列出各階段的當地時刻。看不到時 MUST 明確說明，並指出其他看得到的觀測城市。

#### Scenario: 看得到的城市

- **WHEN** 以倫敦開啟 2027-08-02 日全食專頁
- **THEN** 說明倫敦可見日偏食與遮蔽比例，並列出初虧、食甚、復圓的倫敦時間

#### Scenario: 看不到的城市

- **WHEN** 以台北開啟 2027-08-02 日全食專頁
- **THEN** 說明台北看不到，並列出看得到的觀測城市

#### Scenario: 月食的階段

- **WHEN** 以台北開啟 2028-12-31 月全食專頁
- **THEN** 依序列出初虧、食既、食甚、生光、復圓的台北時間

### Requirement: 觀測安全提醒

系統 SHALL 在每個日食專頁說明必須使用符合 ISO 12312-2 的日食眼鏡或投影法，並指出只有全食階段可以直接觀看；月食專頁 MUST 說明可以直接用肉眼觀看。

#### Scenario: 日食安全提醒

- **WHEN** 訪客開啟任一日食專頁
- **THEN** 頁面有安全提醒區塊，內容提到 ISO 12312-2

#### Scenario: 月食不需要護眼

- **WHEN** 訪客開啟任一月食專頁
- **THEN** 頁面說明月食可以直接用肉眼觀看

### Requirement: 食相模擬

系統 SHALL 在專頁提供食相模擬，顯示太陽與月球（或月球與地球影子）的相對位置，讓訪客以滑桿或播放按鈕查看任一時刻。所選城市看得到時 MUST 以該城市視角呈現；看不到時 MUST 改用食甚地點並標示。沒有食甚地點可用的日食 MUST 不顯示模擬。

#### Scenario: 拖曳改變時刻與畫面

- **WHEN** 訪客以鍵盤或滑鼠移動滑桿
- **THEN** 顯示的時刻、遮蔽比例與圖形一併改變，滑桿以 `aria-valuetext` 說明目前時刻

#### Scenario: 播放與暫停

- **WHEN** 訪客按下播放
- **THEN** 時間自動前進，按鈕變為暫停；到達結尾時停止

#### Scenario: 不自動播放

- **WHEN** 頁面載入完成
- **THEN** 模擬停在所選視角的食甚時刻，不會自動播放

#### Scenario: 全食時呈現日冕

- **WHEN** 日全食模擬的時刻落在全食階段
- **THEN** 圖形顯示日冕，畫面背景變暗
