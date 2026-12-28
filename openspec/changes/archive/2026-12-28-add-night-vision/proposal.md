# Proposal: add-night-vision

## Why

眼睛適應黑暗約需 20 至 30 分鐘，白光或藍光會讓它重來，所以觀星者習慣用紅光。訪客最需要本站的時刻正是站在戶外抬頭看的時候，而目前的暗色主題仍有白色與藍色。提供全紅的夜視模式既實用，也是多數天文網站沒有的功能。

## What Changes

- 主題選單新增「夜視（紅光）」：整個畫面只剩紅色，包含圖片與即時畫面
- 選單以一句話說明用途

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-shell`: 主題選項新增夜視模式

## Impact

- 程式碼：主題切換元件、全站樣式、語系檔
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
