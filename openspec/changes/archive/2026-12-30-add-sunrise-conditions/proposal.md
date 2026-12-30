## Why

元旦日出是一年裡最多人查日出的一天，但「台灣看日出、日落的地點」只依時刻排序：看不出哪裡雲少，也沒寫三貂角已經封閉、合歡山清晨可能封路。照著清單去會撲空。

## What Changes

- 清單每個地點列出那時候的雲量，開頭寫出雲最少的幾個
- 封閉、管制與開放時間：清單寫短句，專頁寫完整內容與來源；過期後自動不顯示
- 封閉的地點不列入「最早」與「雲最少」的結論
- 公開 API 的看日出地點附上這些公告

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `sun-spots`：雲量、封閉與管制
- `public-api`：看日出地點的公告欄位

## Impact

- `lib/sun-spots/notices.ts`、`spot-list.server.ts`、`spots-answer.tsx`、`spot-notices.tsx`、語系檔與公開 API
