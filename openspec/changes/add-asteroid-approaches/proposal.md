# Proposal: add-asteroid-approaches

## Why

「小行星會不會撞地球」每隔一陣子就上新聞，2029 年 4 月 13 日阿波菲斯會從比同步衛星還近的地方掠過，搜尋量會持續增加。站上完全沒有小行星的內容。

## What Changes

- 新增 `/asteroids`：接下來 60 天最靠近地球的小行星，以和月球的距離比較的圖呈現，附大小、速度與最近的時刻
- 阿波菲斯 2029 年掠過的專區
- 直接回答「會不會撞上地球」，避免恐慌
- API 與 MCP 提供同樣的資料

## Capabilities

### New Capabilities

- `asteroid-approaches`: 近地小行星掠過地球

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).asteroids`、`lib/asteroids/**`、代理資源、語系檔、分享圖，太陽系頁加連結
- 外部來源：NASA JPL SBDB Close Approach Data API（使用者 2026-12-28 接受使用條款，聯絡方式用公開的 repo 網址）
- 相依套件：無新增
