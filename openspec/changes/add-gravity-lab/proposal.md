# Proposal: add-gravity-lab

## Why

「你在其他星球有多重」是天文教育網站長年受歡迎的主題，好懂、好玩，也適合分享。火星頁只算得到火星，站上沒有能一次比較各星球重力的地方。

## What Changes

- 新增 `/gravity`：輸入體重，看在月球、七顆行星與冥王星上的體重計讀數
- 各星球同時起跳的動畫，以真實速度播放，比較跳得多高、多久落地
- 常見問題：重量與質量、氣態行星沒有地面、土星為什麼不重、太空站的人為何飄浮、阿波羅太空人為何沒跳那麼高
- 加入宇宙實驗室、首頁、網站地圖與分享圖

## Capabilities

### New Capabilities

- `gravity-lab`: 各星球的重量與跳躍比較

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).gravity`、`lib/physics/gravity.ts`、實驗室項目與圖示、語系檔、分享圖
- 相依套件：無新增
- 不影響：火星頁的計算機維持原樣
