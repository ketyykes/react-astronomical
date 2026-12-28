# Proposal: add-black-hole-lab

## Why

黑洞是大眾最想看的天文主題之一，「掉進黑洞會怎樣」常年有人搜尋。蟲洞頁已證明即時光線計算可行；黑洞和蟲洞不同，是真的有觀測證據的天體，放在一起更能說清楚哪些已證實、哪些還是假設。

## What Changes

- 新增 `/black-hole`：即時計算光線彎曲的黑洞畫面，可拖曳視角、調整距離、開關吸積盤的都卜勒效應
- 「如果掉進去」：選一個真實的黑洞，算出大小、在視界的潮汐力，以及從視界到中心的時間
- 實驗室頁加入這個實驗

## Capabilities

### New Capabilities

- `black-hole-lab`: 黑洞的光線計算、互動畫面、墜落計算與說明

### Modified Capabilities

- `wormhole-lab`: 實驗室索引加入黑洞

## Impact

- 程式碼：`apps/web/src/routes/($lang).black-hole/`、`apps/web/src/lib/physics/black-hole*`；蟲洞頁的 WebGL 共用部分移到 `apps/web/src/lib/webgl/`
- 相依套件：無新增
- 不影響：蟲洞頁的畫面與行為、登入、dashboard、後端 API 與部署設定
