# Design: add-sun-times

## Context

- 首頁的日落與日出由 `getTonight()` 以 Astronomy Engine 計算，每次約 0.6 毫秒，算一整年太慢，套件也太大，不適合放進瀏覽器。
- `/milky-way` 已有「整年都在瀏覽器裡算好、換日期不必重新請求」的做法：純公式、`useSearchWriter`、可用鍵盤操作的整年圖。
- 站上的時刻都捨去秒數；美國海軍天文台與中央氣象署的慣例是四捨五入到分，同一個時刻有一半會差 1 分鐘。

## Goals

- 任何城市、1900 到 2100 年任何一天，換日期時立即更新
- 和官方數字對得上，和站上其他頁面一致
- 不懂天文的人在第一個畫面就得到答案

## Non-Goals

- 地形、海拔與台灣各景點的日出（下一個 change）
- 使用者自訂經緯度
- 月出月落（月相頁處理）

## Decisions

### Decision: 用純公式計算太陽位置

**Choice**: `lib/astronomy/sun-times.ts` 以 Meeus《Astronomical Algorithms》第 25 章的公式，加上 VSOP87 中 14 個主要的週期項與章動，直接解出太陽到達某個仰角的時角。

**Rationale**: 和 Astronomy Engine 比較 15,370 個時刻（10 個年份、14 個城市），平均差 0.14 秒、最多約 1 秒；和臺北天文館 2027 天文年鑑逐日比對，以天文館的座標計算，3,285 個時刻（日出、日落、過中天與三種曙暮光）有 3,249 個分鐘數相同，其餘差 1 分鐘，日出與日落的方位 730 個全部相同（以本站台北的座標計算則有 2,680 個相同，也都不超過 1 分鐘）；算一整年的日出、日落與全黑約 1 毫秒。伺服器與瀏覽器用同一份程式，結果一致。

**Alternatives considered**:

- 在瀏覽器載入 Astronomy Engine：檔案太大
- 由伺服器傳整年的太陽位置：更準（最多差 0.2 秒），但換年份要重新請求，流程複雜
- 沿用 `milky-way.ts` 的低精度公式：誤差最多 3 秒，約 1% 的時刻會和首頁差 1 分鐘

### Decision: 時刻四捨五入到分，在計算的源頭處理

**Choice**: 首頁、行星、觀星天氣與銀河的計算函式，回傳日出日落、曙暮光、月出月落與行星時段時先四捨五入到分。

**Rationale**: 在格式化時才進位的話，23:59:40 會寫成前一天的 00:00。秒數會隨大氣折射改變，本來就沒有意義。

**Alternatives considered**:

- 新頁面也捨去秒數：和氣象署、美國海軍天文台有一半會差 1 分鐘
- 只改新頁面：同一個日落，首頁和新頁面會差 1 分鐘

兩種算法最多差約 1 秒，剛好落在進位邊緣時，新頁面和首頁仍可能差 1 分鐘，約每 500 個時刻 1 次，可以接受。

### Decision: 黃金時刻與藍調時刻的範圍

**Choice**: 黃金時刻是地平線上 6 度到地平線下 4 度，藍調時刻是地平線下 4 到 6 度，並寫明沒有官方定義。

**Rationale**: [PhotoPills](https://www.photopills.com/articles/understanding-golden-hour-blue-hour-and-twilights) 使用這組範圍；[The Photographer's Ephemeris 的調查](https://photoephemeris.com/en/articles/magical-gold-and-blue-confusion-in-the-twilight-zone)裡，五個 App 有三個的黃金時刻相同、兩個的藍調時刻相同，都是最多的一種。

**Alternatives considered**:

- [timeanddate](https://www.timeanddate.com/astronomy/golden-hour.html) 的範圍（黃金時刻到地平線下 6 度、藍調時刻 4 到 8 度）：兩段會重疊，不容易說明

### Decision: 太陽路徑畫在星圖的圓形天空上

**Choice**: 沿用首頁星圖的投影、外框與方位（北在上、東在左），把當天的路徑畫成粗線，6 月與 12 月至日畫成細線。

**Rationale**: 圓形天空是站上「井底看天」的核心圖像，同時回答「太陽從哪個方向升起、中午多高」。

**Alternatives considered**:

- 半圓形的日出日落弧線：看不出方位
- 疊在地圖上：需要圖磚與地點，超出範圍

### Decision: 至日以日期標示

**Choice**: 圖上寫「6月21日」「12月22日」，不寫夏至、冬至。

**Rationale**: 南半球的季節相反，日期不會誤解。

### Decision: 城市選單以目前的網址送出

**Choice**: 有 JavaScript 時，城市選單讀取 `window.location` 的參數再加上城市，不使用表單裡的隱藏欄位；送出的對象只有路徑，不帶網址的 `#`。

**Rationale**: 選日期會改變網址，但畫面晚一點才更新；這段時間內換城市，會送出舊的日期。瀏覽器測試在高負載時重現了這個問題。沒有 JavaScript 時仍使用隱藏欄位。

**Alternatives considered**:

- 等畫面更新才允許換城市：使用者會覺得沒有反應

### Decision: 日期控制項與時差查詢改為共用

**Choice**: `/milky-way` 的日期控制項移到 `components/date-field.tsx`，`/solar-system` 相同的寫法也改用它；時差查詢移到 `lib/utc-offset.ts`。

**Rationale**: 第二個頁面需要時才移到共用層，符合專案規則；三份相同的控制項只留一份。

### Decision: 「今天」在瀏覽器裡跟著時鐘走

**Choice**: 頁面依伺服器的時刻加上經過的時間算出現在的當地日期，不由伺服器給「今天」。

**Rationale**: 開著頁面過了午夜，標題、倒數與時刻表都會換到新的一天，不必連線。

**Alternatives considered**:

- 過了午夜重新載入資料：離線或剛從睡眠恢復時會變成錯誤頁

### Decision: 「天黑」是太陽在地平線下 12 度

**Choice**: 第一個畫面與清單都寫出「天黑」的時刻，和觀星天氣頁相同；「天色全黑」是 18 度。

**Rationale**: 「幾點天黑」是最常見的問題之一，同一個詞在各頁要指同一個時刻。

## Risks / Trade-offs

- [Risk] 公開 API 的使用者依賴秒數 → Mitigation: 格式不變，只有秒數固定為 00；說明文字寫明四捨五入到分
- [Risk] 中央氣象署的表和本站差 1 分鐘左右 → Mitigation: 資料來源寫明核對的對象，並說明可能的差別
- [Trade-off] 香港 1903 年以前用地方平時，和世界時的差有秒數，時刻不會剛好落在整分，顯示時可能差 1 分鐘 → 接受
- [Trade-off] 有山或大樓遮擋時，實際看到太陽會比較晚 → 在限制中說明，下一個 change 處理台灣的山區景點

## Open Questions

（無）

## Deferred Findings

- 銀河頁剛選好日期就立刻換城市時，日期會退回舊的（日出日落頁已處理）。屬於既有行為，留待之後一起調整。
- 月相頁還沒有連到日出日落頁，留到加深月相頁時，和月出月落一起放。
