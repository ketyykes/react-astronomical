# Proposal: add-iss-passes

## Why

「國際太空站今晚幾點會飛過我家上空」是最容易讓一般人抬頭看天空的題目，也是 Heavens-Above、NASA Spot the Station 等網站的流量來源。本站已有即時星圖，可以把過境路徑直接畫在星圖上，讓人知道從哪顆星旁邊經過，這是其他中文網站沒有的呈現方式。

## What Changes

- 新增國際太空站頁 `/iss`：所選城市下一次看得到的過境時刻、方向、最高仰角與持續時間
- 列出未來 7 天所有看得到的過境
- 把過境路徑畫在當時的星圖上
- 顯示太空站此刻的位置、高度與速度
- 主導覽新增「太空站」，合併天象時間表不納入（變動快，只有數天準確）

## Capabilities

### New Capabilities

- `iss-passes`: 軌道資料取得、可見過境計算與頁面

### Modified Capabilities

（無）

## Impact

- 程式碼：`apps/web` 的路由、共用星圖元件、語系檔、`src/lib/astronomy`、導覽與公開頁面清單
- 相依套件：`satellite.js`（MIT，只在伺服器端執行）
- 外部系統：軌道根數來源 `api.wheretheiss.at`（免金鑰）
- 不影響：登入、dashboard、後端 API 與部署設定
