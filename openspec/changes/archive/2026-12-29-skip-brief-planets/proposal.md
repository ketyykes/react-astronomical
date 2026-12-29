# Proposal: skip-brief-planets

## Why

有些晚上，某顆行星只有幾秒到幾分鐘升到仰角 10 度以上，清單仍會列出，例如台北 2027-11-04 的金星「17:35–17:35」。實際上來不及看，還會讓人以為資料有錯。使用者已決定不到 5 分鐘的不列。

## What Changes

- 天色夠暗、仰角 10 度以上的時間不到 5 分鐘的行星，改為看不到；`/planets` 會說明原因
- 首頁、`/planets`、生日星空、公開 API 與 MCP 使用同一個標準
- 公開 API 與 MCP：這樣的行星不再出現在 `tonight` 與 `birthday` 的清單；`planets` 標示為看不到，原因新增 `tooBrief`
- 「行星連珠」的常見問題寫清楚五顆都在 10 度以上的時間有多長，才不會和當天的清單矛盾

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tonight-sky`: 今晚可見的行星要在天上至少 5 分鐘
- `planet-guide`: 今晚的行星多一種看不到的原因；行星大事寫明大距與相合不受這個限制

## Impact

- 程式碼：`tonight.server.ts` 與 `planets.server.ts` 的判斷，以及中英文的說明
- 公開 API 與 MCP：`planets` 的 `reason` 多一個可能的值，欄位不變
- 相依套件：無新增
- 不影響：大距與相合、星座、銀河、太空站與其他天象
