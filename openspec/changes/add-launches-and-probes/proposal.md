# Proposal: add-launches-and-probes

## Why

火箭發射是太空類最即時、回訪率最高的內容，但中文讀者常得自己換算時區、也分不清哪些時間還沒確定。另外，「航海家一號現在在哪裡」是長年熱門的問題，本站可以用 JPL 的軌道資料直接給出此刻距離。

## What Changes

- 新增火箭發射時程頁 `/launches`：下一次發射倒數、未來發射清單，以所選城市時區顯示，並標示時間確定程度
- 新增深空探測器頁 `/probes`：航海家一號、二號、先鋒十號、十一號與新視野號此刻與地球、太陽的距離、光行時間與速度，數字即時跳動
- 新增外部發射資料的擷取與快取，來源失效時仍可正常顯示頁面
- 主導覽新增「發射」「深空探測器」

## Capabilities

### New Capabilities

- `launch-schedule`: 火箭發射資料的取得、快取、失效處理與時程頁
- `deep-space-tracker`: 深空探測器位置計算與頁面

### Modified Capabilities

（無）

## Impact

- 程式碼：`apps/web` 的路由、語系檔、`src/lib`、導覽與公開頁面清單
- 外部系統：The Space Devs Launch Library 2（免金鑰，每個 IP 每小時 15 次）
- 資料：由 JPL Horizons 取得的五艘探測器位置與速度，隨 repo 提交
- 相依套件：無新增
- 不影響：登入、dashboard、後端 API 與部署設定
