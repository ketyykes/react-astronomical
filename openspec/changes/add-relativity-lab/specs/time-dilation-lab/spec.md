# Specification: time-dilation-lab

## Purpose

定義時間膨脹計算機的公式、輸入限制、可分享的網址與說明內容，涵蓋高速飛行與黑洞附近兩種情況，以及已被實驗證實的真實案例。

## ADDED Requirements

### Requirement: 高速飛行的時間差

系統 SHALL 依狹義相對論計算以固定速度往返時，旅行者與地球各經過多少時間。

#### Scenario: 接近光速

- **WHEN** 速度為光速的 99%，旅行者經過 1 年
- **THEN** 地球經過約 7.09 年

#### Scenario: 目的地旅程

- **WHEN** 選擇前往比鄰星並以光速的 90% 飛行
- **THEN** 顯示單程地球時間約 4.7 年、旅行者時間約 2.1 年

### Requirement: 黑洞附近的時間差

系統 SHALL 依史瓦西度規計算靜止在黑洞外某距離的觀察者與遠處的時間差，並 MUST 說明此為不自轉黑洞的靜止觀察者。

#### Scenario: 距離為 1.5 倍史瓦西半徑

- **WHEN** 觀察者位於 1.5 倍史瓦西半徑，經過 1 小時
- **THEN** 遠處經過約 1.73 小時

#### Scenario: 不可進入視界

- **WHEN** 訪客嘗試設定小於或等於 1 倍史瓦西半徑
- **THEN** 輸入受限於最小值，並說明視界內沒有靜止的觀察者

### Requirement: 計算結果可分享

系統 SHALL 將計算條件放在網址參數，伺服器 MUST 依參數輸出結果文字；參數無效時 MUST 使用預設值。

#### Scenario: 以網址重現結果

- **WHEN** 請求 `/time-dilation?mode=speed&beta=0.99`
- **THEN** HTML 含光速的 99% 與約 7.09 倍

#### Scenario: 無效參數

- **WHEN** 請求 `/time-dilation?mode=speed&beta=2`
- **THEN** 使用預設速度，頁面狀態為 200

### Requirement: 真實案例說明

系統 SHALL 說明時間膨脹已被實驗證實，並舉衛星導航系統的時鐘修正為例，附來源連結。

#### Scenario: 說明實際應用

- **WHEN** 讀取頁面
- **THEN** 內容提到衛星導航的時鐘每天需修正約 38 微秒，並有來源連結
