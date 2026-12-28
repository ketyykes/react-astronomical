# Proposal: add-stargazing-forecast

## Why

本站算得出今晚天上有什麼，卻沒回答最實際的問題：「雲會不會擋住？」每頁都寫著「未考慮天氣」，訪客得另外查氣象。把雲量、天黑時段與月光放在一起，才能直接回答今晚適不適合觀星，也讓人有理由每天回來看。

## What Changes

- 新增 `/stargazing`：今晚與接下來兩晚逐時的雲量、天色與月光，並直接回答哪一段最適合
- 首頁加一句今晚的雲量與連結
- 太空站過境清單標出該時刻的預報雲量
- 公開 API 與 MCP 提供相同的資料

## Capabilities

### New Capabilities

- `stargazing-forecast`: 雲量預報的取得、每晚的觀星判斷與頁面

### Modified Capabilities

- `iss-passes`: 過境清單加上預報雲量

## Impact

- 程式碼：`apps/web/src/routes/($lang).stargazing/`、`apps/web/src/lib/weather*`、首頁、太空站頁、資源登錄表、頁面清單、分享圖
- 外部來源：挪威氣象局 MET Norway Locationforecast 2.0（免金鑰、CC BY 4.0）
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
