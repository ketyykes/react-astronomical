# Proposal: add-cosmic-scale

## Why

「宇宙有多大」很難用數字想像，能一路縮放的比較圖是最多人願意分享的天文內容之一。站上有黑洞、蟲洞與太陽系，卻沒有把它們放在同一把尺上的地方。

## What Changes

- 新增 `/scale`：從一個人的高度一路拉遠到可觀測宇宙，依真實比例比較大小
- 每一站說明實際大小、是前一站的幾倍、光要走多久
- 「把地球縮成一顆彈珠」：換算其他天體會變多大、在多遠的地方
- 加入宇宙實驗室與首頁

## Capabilities

### New Capabilities

- `cosmic-scale`: 宇宙的大小比較

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).scale`、`lib/physics/cosmic-scale.ts`、實驗室項目與圖示、語系檔、分享圖
- 相依套件：無新增
