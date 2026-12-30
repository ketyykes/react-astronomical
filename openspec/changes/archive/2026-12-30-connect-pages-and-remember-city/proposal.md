## Why

整站評論與盤點清單第 13 項：網站不記得上次選的城市（F10）；麵包屑和選單的分類對不上（F12）；選單的「行星」與「星球」太像（F13）；很多頁面結尾沒有下一步（F25、F26）；404 頁沒有建議（F46）；城市選單沒有分組，網址裡的城市打錯時無聲變成台北（F50、F51）；按鈕與輸入框的焦點框太淡、連結底線的對比只有 1.4（F29、F43、F44、F52–F56、F61）。

## What Changes

- 記住使用者自己選的觀測城市，下次打開沒有指定城市的網址時套用，所有站內連結也帶著它
- 城市選單分成台灣與其他地方；網址裡的城市不在清單上時說明
- 選單裡的頁面結尾加上「接著看」三個相關頁面，頁尾加上「回到頁首」
- 六個和選單對不上的麵包屑拿掉，因為它們本來就是選單裡的頁面
- 分類「星球」改名「太陽系內外」
- 404 頁改成「找不到這一頁」，建議所屬的頁面與所有頁面
- 焦點框統一成 2px 實線；連結底線與控制項邊框的對比提高到 3:1 以上

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `observing-city`：記住城市、分組與說明
- `site-shell`：相關頁面、404 頁、焦點框與連結底線

## Impact

- `apps/web/src/hooks/use-remembered-city.ts`、`use-city-path.ts`、`root.tsx`、`lib/navigation.ts`
- `components/related-pages.tsx`、`city-picker.tsx`、`query-select.tsx`、`site-footer.tsx`
- `packages/ui` 的主題顏色與按鈕、輸入框；約 90 個檔案的底線與焦點樣式
