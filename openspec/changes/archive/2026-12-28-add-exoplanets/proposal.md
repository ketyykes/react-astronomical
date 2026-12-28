# Proposal: add-exoplanets

## Why

「離地球最近的系外行星」「有沒有第二個地球」是大家對宇宙探索最常問的問題之一。NASA 的資料庫已有 6,488 顆已確認的系外行星（2026-12-28），但原始表格一般人看不懂。

## What Changes

- 新增 `/exoplanets`：把所有已確認的系外行星畫在同一張圖上，和太陽系的行星比較，可以點選查看
- 選一顆行星，看「站在那裡會怎樣」：一年有多長、那裡的太陽看起來多大、光要走多久
- 列出最近的、和地球最像的與最有名的系外行星
- 行星頁與太陽系頁加上連結

## Capabilities

### New Capabilities

- `exoplanet-explorer`: 系外行星

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).exoplanets`、`lib/exoplanets/**`、資料產生腳本、語系檔、分享圖
- 靜態檔：全部行星的精簡資料一份，只在這頁載入
- 相依套件：無新增
- 資料來源：NASA Exoplanet Archive（需依其要求註明）
