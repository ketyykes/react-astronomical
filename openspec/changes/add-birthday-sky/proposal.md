# Proposal: add-birthday-sky

## Why

現有頁面都在回答「現在」與「接下來」，缺少和個人有關、讓人想分享的內容。「我出生那晚的星空」「我在火星幾歲」是常年有人搜尋的題目，而本站已有星圖、月相與行星位置的計算，可以直接用在任何一天。

## What Changes

- 新增 `/birthday`：輸入生日與出生城市，顯示那晚的星圖、月相與看得到的行星
- 換算在其他行星上的年齡與下一次生日
- 找出一顆「生日星」：今晚看到的星光大約在出生那年出發
- 結果寫在網址，可以複製連結分享
- 公開 API 與 MCP 提供相同的資料

## Capabilities

### New Capabilities

- `birthday-sky`: 依生日與城市計算出生那晚的星空、行星年齡與生日星

### Modified Capabilities

（無）

## Impact

- 程式碼：`apps/web/src/routes/($lang).birthday/`、`apps/web/src/lib/astronomy/birthday*`、資源登錄表、實驗室頁與首頁的入口、頁面清單、分享圖
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
