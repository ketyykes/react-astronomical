## Why

第二輪盤點以獨立計算與官方資料核對 36 頁，找到 12 處錯誤或互相矛盾的說法，例如說台灣看不到南十字座、節氣與月食的時刻比中央氣象署早 1 分鐘、不同頁的雲量結論相反。

## What Changes

- 星座中心最高 1 到 10 度時改說「很難看到」；南十字座頁說明在墾丁、蘭嶼幾月幾點看得到
- 日月食與二分二至的時刻四捨五入到分，和天文年曆的慣例相同
- 半影月食的食甚在地平線下時，說明看不出來，不再寫「最明顯」
- 有雲量結論的頁面都寫出預報的更新時間
- 發射清單沒有載入時，不說清單裡沒有福衛八號
- 荷巴特需要的 Kp、行星時段的標籤、五星到齊的日子、清晨的天色、星空頁的星座仰角、參宿四的距離，都補上說明

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `constellation-guide`：很低的星座與南十字座
- `year-calendar`：時刻與半影月食
- `stargazing-forecast`：預報更新時間與清晨的天色
- `launch-schedule`：沒有清單時的說法

## Impact

- `lib/format-time.ts`、`lib/astronomy/year-events.server.ts`、`upcoming-events.server.ts`、日月食與星座的頁面、語系檔
