# Proposal: add-compass-chart

## Why

星圖固定北方在上，到了戶外要先知道哪邊是北方，還得在腦中把圖轉過來，這是新手用星圖最常卡住的地方。手機本身有指南針，可以直接替使用者轉好。

## What Changes

- 首頁星圖加入「跟著手機方向轉動」：開啟後，使用者面向的方向永遠在圖的下方，名稱保持正立
- 顯示目前面向的方位；沒有指南針的裝置不顯示這個功能
- 名稱旁說明怎麼拿、指南針不準時怎麼辦

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `tonight-sky`: 星圖可依裝置方位轉動

## Impact

- 程式碼：首頁、共用星圖元件、`apps/web/src/hooks/use-compass.ts`
- 相依套件：無新增
- 權限：iOS 需使用者同意動作與方向存取；方位只在裝置上使用，不傳送
- 不影響：沒有開啟時的星圖外觀、其他頁面的星圖
