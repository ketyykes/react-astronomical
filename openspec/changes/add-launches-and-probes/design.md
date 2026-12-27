# Design: add-launches-and-probes

## Context

- Launch Library 2（LL2）v2.3.0 免金鑰，`/api-throttle/` 回報上限為每個 IP 每小時 15 次；回應沒有可用的快取標頭。
- 網站跑在 Cloudflare Workers，官方文件說明對外部來源的 `fetch()` 可用 `cf.cacheTtl` 指定邊緣快取時間。
- JPL Horizons 可取得五艘探測器在 2027-01-01 與 2032-01-01 的日心位置與速度（J2000 赤道座標，天文單位與天）。

## Goals

- 來源掛掉時頁面照常可讀
- 不誤導：時間沒確定就不顯示倒數
- 探測器距離不依賴任何執行時外部服務

## Non-Goals

- 發射影片直播、推播通知、歷史發射資料庫
- 個別發射專頁（資料更新頻繁，之後再評估）
- 繞行其他天體的探測器（軌道無法用簡單內插表示）

## Decisions

### Decision: 伺服器端擷取並分兩層快取

**Choice**: `launches.server.ts` 以 `fetch(url, { cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 1800, "400-599": 0 } }, signal: AbortSignal.timeout(5000) })` 取得資料；另在模組層級保留最近一次成功結果與時間，30 分鐘內直接使用，失敗時回傳舊資料。失敗後 5 分鐘內不再重試。只共用解析後的資料，不共用進行中的 promise，因為 Workers 不允許跨請求使用 I/O 物件。

**Rationale**: 邊緣快取擋掉多數請求；記憶體層處理失效時的舊資料；不需改部署設定。伺服器端擷取讓爬蟲與 AI 引擎讀得到內容。

**Alternatives considered**:

- 瀏覽器直接呼叫：來源允許跨網域，但 HTML 沒有內容，且使用者端也可能遇到上限
- 排程寫入 D1：最穩定，但需要新增排程、資料表與服務間呼叫；流量變大時再改

### Decision: 用 Zod 驗證每一筆，略過不合格者

**Choice**: 只驗證並保留需要的欄位，逐筆 `safeParse`。

**Rationale**: 外部資料格式可能變動，一筆壞資料不該讓整頁失敗。

**Alternatives considered**:

- 整份驗證：任一筆缺欄位就全部失效

### Decision: 時間精度分三類

**Choice**: 來源精度 `SEC`、`MIN` 歸為 `exact`（時刻與倒數）；`HR` 歸為 `hour`（顯示「約 HH 時」，不倒數）；其餘（日、月、季、年）歸為 `date` 或 `month`，只顯示該精度並標「時間未定」。狀態為 TBD 或 Hold 時不倒數（TBC 仍倒數）。

**Rationale**: 來源對未定時間會填 00:00 或月底，直接顯示會誤導。

**Alternatives considered**:

- 全部顯示時刻加註「暫定」：讀者仍會記住錯誤時間

### Decision: 探測器位置以兩點三次埃爾米特內插

**Choice**: 以兩個時刻的位置與速度做三次埃爾米特內插；2032 年後以末點速度線性外推。地球位置用 `astronomy-engine`。伺服器算出此刻的值與距離變化率，前端用變化率每秒更新數字。

**Rationale**: 這些探測器幾乎等速直線運動，誤差遠小於顯示精度；前端不需要天文套件。

**Alternatives considered**:

- 執行時呼叫 Horizons：多一個外部依賴
- 只用線性外推：5 年誤差約 0.1 天文單位

### Decision: 即時數字不播報

**Choice**: 每秒更新的數字放在 `aria-hidden` 元素，旁邊提供一份載入時的靜態文字給螢幕報讀器；倒數同理。更新週期 1 秒，`prefers-reduced-motion` 不影響數字更新（沒有動畫）。

**Rationale**: 每秒播報會讓報讀器無法使用。

**Alternatives considered**:

- `aria-live="off"`：部分報讀器瀏覽到時仍會讀到變動中的數字

## Risks / Trade-offs

- [Risk] 多個 Workers 實體共用出口 IP 而超過上限 → Mitigation: 邊緣快取加失敗冷卻，並保留舊資料
- [Risk] LL2 改版 → Mitigation: 路徑含版本號、逐筆驗證、完全失效時有降級畫面
- [Risk] 測試依賴外部網路而不穩定 → Mitigation: 單元測試注入假的 fetch；端對端測試以 `LAUNCH_API_URL` 指向本機假伺服器
- [Risk] 任務名稱為英文 → Mitigation: 保留原文，只翻譯狀態、軌道與固定欄位

## Open Questions

（無）

## Deferred Findings
