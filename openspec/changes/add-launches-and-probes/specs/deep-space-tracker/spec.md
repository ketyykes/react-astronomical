# Specification: deep-space-tracker

## Purpose

定義深空探測器位置的計算方式與探測器頁的內容。

## ADDED Requirements

### Requirement: 探測器此刻位置

系統 SHALL 以 JPL Horizons 在兩個時刻的位置與速度內插，計算五艘探測器在 2026 至 2032 年間任一時刻與太陽、地球的距離、光行時間與相對太陽的速度。

#### Scenario: 與 JPL 資料相符

- **WHEN** 計算 2029-07-01 航海家一號與太陽的距離
- **THEN** 與 JPL Horizons 的數值相差小於 0.01 天文單位

#### Scenario: 與地球的距離隨地球公轉變化

- **WHEN** 計算航海家一號一年內每個月與地球的距離
- **THEN** 最大值與最小值相差超過 1 天文單位

### Requirement: 探測器頁

系統 SHALL 在 `/probes` 開頭以完整句子說明離地球最遠的人造物體是哪一艘、此刻距離與訊號單程所需時間，並列出五艘探測器的距離、光行時間、速度、發射日期與任務現況。

#### Scenario: 開頭直接回答

- **WHEN** 不執行 JavaScript 請求 `/probes`
- **THEN** HTML 含航海家一號、與地球的距離及光行時間

#### Scenario: 數字即時更新

- **WHEN** 訪客停留在頁面
- **THEN** 與太陽的距離公里數每秒更新，且螢幕報讀器不會每秒播報

#### Scenario: 探測器方向圖

- **WHEN** 訪客檢視位置圖
- **THEN** 圖以太陽為中心標示五艘探測器的方向與距離比例，並有等價的文字資料
