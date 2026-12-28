# Specification: launch-schedule

## ADDED Requirements

### Requirement: 補抓資料時版面穩定

伺服器沒有發射資料時，系統 SHALL 為即將補上的內容預留空間，補上後 MUST NOT 推動畫面上已顯示的其他區塊。瀏覽器也拿不到資料或沒有 JavaScript 時 MUST 不留下大片空白。

#### Scenario: 補上資料

- **WHEN** 瀏覽器取得資料並顯示時程
- **THEN** 累計版面位移低於 0.1

#### Scenario: 拿不到資料

- **WHEN** 瀏覽器也拿不到資料，或沒有執行 JavaScript
- **THEN** 說明之後直接接著常見問題，沒有預留的空白
