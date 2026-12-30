## Why

初學者認星座通常從幾個大圖形開始：冬季、春季、夏季大三角與秋季四邊形。星座頁有全部 88 個星座，卻沒有告訴人該從哪裡開始。各星座頁也沒有回答「這裡有什麼值得看」，例如獵戶座大星雲與昴宿星團。盤點清單第 16 項。

## What Changes

- 星座列表頁加上「先從大三角開始認」：四個圖形由哪幾顆星組成，今晚幾點往哪裡看，看不到時下一個適合的月份
- 星座列表頁加上「今晚用望遠鏡看什麼？」：今晚升得夠高的星雲、星團與星系，由容易到難
- 各星座頁加上「值得看的天體」：共 22 個，說明要用什麼工具看、距離與來源
- 亮星表的說明加上中文星名的由來（星官與編號）

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `constellation-guide`：四季的大三角、值得看的天體

## Impact

- `apps/web/src/lib/astronomy/star-patterns.server.ts`、`deep-sky-objects.ts`、`constellations.server.ts`
- `routes/($lang).constellations._index`、`routes/($lang).constellations.$id`、語系檔 `star-guide`
