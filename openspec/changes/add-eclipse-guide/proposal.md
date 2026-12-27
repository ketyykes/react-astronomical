# Proposal: add-eclipse-guide

## Why

「下一次日食／月食是什麼時候、我這裡看得到嗎」是天文類搜尋量最穩定的問題，每次食發生前都會有一波流量，而多數網站只給世界時與全球範圍，沒有直接回答「台灣看不看得到」。本站可以用計算結果直接給出答案，並讓人親手操作整個食的過程。

## What Changes

- 新增「日食與月食」列表頁 `/eclipses`：開頭直接回答所選城市下一次看得到的日食與月食，並列出未來 10 年所有日月食
- 新增每一次食的專頁 `/eclipses/<slug>`：所選城市的時刻表、可見程度、各城市比較、觀測安全提醒
- 專頁內新增可拖曳、可播放的「食相模擬」，呈現從該城市看到的畫面
- 新增 2026–2050 年的日月食資料檔與產生程式
- 頁首新增主導覽（今晚天空、日月食）
- `sitemap.xml` 納入每一次食的專頁
- 首頁的城市選單移到共用元件，供列表頁與專頁使用

## Capabilities

### New Capabilities

- `eclipse-catalog`: 日月食資料、列表頁與「下一次看得到」的答案
- `eclipse-detail`: 單次日月食的專頁與食相模擬

### Modified Capabilities

- `site-shell`: 新增主導覽需求

## Impact

- 程式碼：`apps/web` 的路由、共用元件、語系檔、`src/lib/astronomy`、`src/lib/site-pages.ts`
- 資料：新增由 `astronomy-engine` 產生的 JSON（只在伺服器端使用）
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
