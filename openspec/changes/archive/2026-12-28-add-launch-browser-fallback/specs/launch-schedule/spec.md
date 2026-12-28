# Specification: launch-schedule

## ADDED Requirements

### Requirement: 瀏覽器補抓發射資料

伺服器沒有可用的發射資料時，系統 SHALL 由訪客的瀏覽器直接向 Launch Library 2 取得，並顯示與伺服器有資料時相同的內容。取得期間 MUST 有螢幕報讀器也讀得到的提示。伺服器已有資料時 MUST NOT 由瀏覽器請求來源。

#### Scenario: 伺服器沒有資料時由瀏覽器補上

- **WHEN** 伺服器沒有發射資料，而訪客的瀏覽器連得到來源
- **THEN** 頁面顯示下一次發射、後續發射與資料更新時間，不再顯示無法取得的說明

#### Scenario: 裝置時鐘不準

- **WHEN** 由瀏覽器補抓，而訪客的裝置時鐘快或慢
- **THEN** 下一次發射與倒數仍以伺服器的時刻為準

#### Scenario: 瀏覽器也拿不到

- **WHEN** 伺服器與瀏覽器都拿不到資料
- **THEN** 頁面維持無法取得的說明與來源連結，取得中的提示消失

#### Scenario: 伺服器有資料

- **WHEN** 伺服器已有發射資料
- **THEN** 瀏覽器不向來源發出請求
