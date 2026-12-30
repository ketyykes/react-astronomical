## Why

做完一個實驗後，頁面結尾沒有下一步（整站評論 F25）；蟲洞與黑洞的主要按鈕要往下捲一個畫面才看得到（F24）。另外，「蟲洞能不能回到過去」和「一直加速能飛多遠」是常見的問題，頁面沒有回答。

## What Changes

- 六個實驗頁的結尾都有上一個與下一個實驗的連結，順序和實驗室總覽相同，頭尾相接
- 蟲洞的「穿越蟲洞」與黑洞的「暫停旋轉」移到畫面的右上角，第一個畫面就看得到
- 蟲洞頁的常見問題加上「蟲洞可以用來回到過去嗎？」
- 時間膨脹頁加上「一直加速，人一輩子到得了多遠？」，列出四個目的地在船上與地球上經過的時間

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `wormhole-lab`：實驗之間的連結、主要按鈕的位置與回到過去的問答
- `black-hole-lab`：主要按鈕的位置
- `time-dilation-lab`：一直加速的旅行

## Impact

- `apps/web/src/components/experiment-links.tsx`（新增）、`components/live-figure.tsx`
- 六個實驗頁的 `route.tsx`、`lib/physics/time-dilation.ts`、語系檔
