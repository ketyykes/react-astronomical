# Proposal: improve-loading-stability

## Why

部署到線上後實測發現三個載入問題：帶雜湊的靜態檔每次都要向伺服器重新確認（約四十個請求）；網頁字型載入後文字重新折行，日月食頁的版面位移達 0.12；發射頁由瀏覽器補上資料時，常見問題被整段推走，位移 0.69。

## What Changes

- 帶雜湊的靜態檔設定一年快取
- 網頁字型提前載入，備用字型調整成相同字寬，換字時不再重新折行
- 發射頁等待補抓資料時先預留空間
- 實驗室頁優先載入首屏的圖片

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `site-shell`: 靜態檔快取與字型載入的穩定性
- `launch-schedule`: 補抓資料時不推動版面

## Impact

- 程式碼：`apps/web/public/_headers`、`src/index.css`、`src/root.tsx`、`packages/ui` 的字型變數、發射頁、實驗圖片元件
- 相依套件：無新增
- 不影響：字型外觀、頁面內容與部署流程
