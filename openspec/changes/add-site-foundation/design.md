# Design: add-site-foundation

## Context

- 前端為 React Router 8 framework mode（SSR），部署在 Cloudflare Workers；語系由網址決定，文字放在 `apps/web/src/locales`。
- 目前沒有任何頁面內容、設計語言與單元測試；根目錄的 `vp test` 解析不到 `@/` 別名。
- 已用探針確認：`astronomy-engine` 2.1.19 算出的 2027 年日食、月食日期與 NASA 清單一致；單次請求所需的升降、月相與行星計算合計不到 5 毫秒。
- 研究結論：AI 回答引擎偏好直接、可擷取的答案；`llms.txt` 的實證效果很弱，因此只做成低成本的附帶輸出。

## Goals

- 首頁打開就回答「今晚看得到什麼」，且答案存在於伺服器輸出的 HTML
- 建立可供後續頁面沿用的設計權杖、版面框架、中繼資料函式與公開頁面清單
- 天文計算只在伺服器端執行，不增加前端套件大小

## Non-Goals

- 日月食、流星雨、發射、火星與蟲洞等內容頁（後續 change）
- 主導覽選單（目前只有一個公開頁面，等有第二頁時再加）
- 使用者定位、收藏城市、帳號相關功能
- 頁面快取策略

## Decisions

### Decision: 天文計算使用 astronomy-engine，且限定伺服器端

**Choice**: 計算模組以 `.server.ts` 結尾，在 loader 執行，把結果傳給元件；元件只以 `import type` 取用型別。

**Rationale**: 套件壓縮後約 116 KB，放到前端會拖慢首次載入；`.server.ts` 由 React Router 保證不進入前端套件。

**Alternatives considered**:

- 前端計算：可離線與即時更新，但體積大，且爬蟲拿不到答案
- 呼叫外部天文 API：多一個故障點與流量限制，準確度沒有更好

### Decision: 星圖使用伺服器端產生的 SVG

**Choice**: `getSkyChart()` 以 `Rotation_EQJ_HOR` 旋轉矩陣換算座標，用立體投影（`r = tan(天頂距 / 2)`，地平線剛好為半徑 1）轉成 `-100..100` 的平面座標。恆星依亮度分級合併為少數 `<path>`，不逐顆輸出元素。北在上、東在左。

**Rationale**: 立體投影不扭曲星座形狀，是紙本星圖的慣用作法；合併路徑可讓約 900 顆星只占少量 HTML 節點；SVG 可用 CSS 變數跟著主題變色。

**Alternatives considered**:

- Canvas：需要 JavaScript 才看得到，主題切換要重畫
- 現成星圖套件（d3-celestial）：依賴 d3 v3，體積大且難以套用設計語言

### Decision: 整夜時間帶

**Choice**: 首頁以一條純色分段的時間帶呈現暮光、全黑與曙光，下方以線段標示月亮在地平線上的時段；純裝飾，`aria-hidden`。

**Rationale**: 一眼看出「幾點之後沒有月光」，比六個時刻更快理解。

**Alternatives considered**:

- 只列文字時刻：正確但需要自行換算區間

### Decision: 觀測夜以當地正午切分

**Choice**: 先找出觀測城市時區中「最近一次已過的正午」，日落、暮光、曙光、日出、月出與月落都從該時刻往後搜尋 24 小時內的第一次；找不到則為 `null`。若該夜日出已過，改用下一個正午起算，讓早晨造訪的人看到即將到來的晚上。

**Rationale**: 半夜造訪的人要看的是同一個晚上，用日期切分會跳到隔天。

**Alternatives considered**:

- 以當地日期切分：凌晨 00:01 會顯示還有 17 小時才開始的夜晚

### Decision: 觀測城市放在網址參數

**Choice**: `?city=<代碼>`，選單是 GET 表單，有 JavaScript 時選擇後自動送出，沒有時顯示送出按鈕（`<noscript>`）。

**Rationale**: 可分享、可加書籤、對代理程式友善，不需要 cookie，也不會有 hydration 不一致。

**Alternatives considered**:

- localStorage：伺服器不知道選擇，首次畫面會閃動
- 瀏覽器定位：需要授權，且無法分享；之後可作為選單的加值功能

### Decision: 設計語言取材自印刷星圖集

**Choice**: 亮色為印刷星圖，暗色為觀測夜空。權杖寫在 `packages/ui/src/styles/globals.css`，沿用 shadcn 的語意名稱：

| 權杖                                   | 亮色                                              | 暗色                                |
| -------------------------------------- | ------------------------------------------------- | ----------------------------------- |
| `--background`                         | `oklch(0.985 0.006 230)`                          | `oklch(0.17 0.035 262)`             |
| `--foreground`                         | `oklch(0.23 0.045 262)`                           | `oklch(0.95 0.012 235)`             |
| `--card` / `--popover`                 | `oklch(1 0 0)`                                    | `oklch(0.215 0.042 262)`            |
| `--primary`                            | `oklch(0.42 0.12 256)`                            | `oklch(0.84 0.13 82)`               |
| `--primary-foreground`                 | `oklch(0.985 0.006 230)`                          | `oklch(0.2 0.04 262)`               |
| `--secondary` / `--muted` / `--accent` | `oklch(0.945 0.018 232)`                          | `oklch(0.275 0.045 262)`            |
| `--muted-foreground`                   | `oklch(0.47 0.04 258)`                            | `oklch(0.75 0.03 240)`              |
| `--border` / `--input`                 | `oklch(0.87 0.025 238)`                           | `oklch(0.36 0.045 260)`             |
| `--ring`                               | `oklch(0.55 0.13 256)`                            | `oklch(0.84 0.13 82)`               |
| `--destructive`                        | `oklch(0.55 0.21 27)`（比預設略深，留足對比餘裕） | `oklch(0.704 0.191 22.216)`（沿用） |

另加星圖專用權杖（同時登記到 `@theme inline`）：`--sky`（星圖底色，亮 `oklch(0.93 0.03 234)`、暗 `oklch(0.13 0.04 265)`）、`--star`（亮＝前景色、暗 `oklch(0.97 0.01 230)`）、`--constellation`（亮 `oklch(0.62 0.06 245)`、暗 `oklch(0.5 0.07 250)`）、`--planet`（亮 `oklch(0.55 0.19 35)`、暗 `oklch(0.78 0.15 50)`）、`--moon`（亮 `oklch(0.6 0.12 85)`、暗 `oklch(0.93 0.06 95)`）。

字型：拉丁字母與數字使用 B612（空中巴士為駕駛艙儀表設計的開源字型，只載入 latin 400／700），中文使用系統黑體。圓角縮小為 `0.25rem`，以細線分隔取代陰影與大量卡片。

**Rationale**: 顏色語彙來自真實星圖圖例，而不是常見的紫色漸層太空風；B612 的數字清楚好讀，符合以時刻與角度為主的內容。

**Alternatives considered**:

- 思源宋體網頁字型：字型宣告 CSS 壓縮後仍有 46 KB，會拖慢首次繪製
- 沿用 shadcn 預設灰階：沒有辨識度

### Decision: 公開頁面清單為單一來源

**Choice**: `src/lib/site-pages.ts` 匯出 `PUBLIC_PAGES`（路徑與語系命名空間），`sitemap.xml`、`llms.txt` 由它產生；標題與說明取自各頁語系檔的 `meta`。網站來源（origin）一律取自請求網址。

**Rationale**: 新增頁面時只改一處；網域尚未確定，不寫死網址。

**Alternatives considered**:

- 環境變數設定網域：現在沒有正式網域，會多一個部署設定

### Decision: 頁首與頁尾放在 root 的 Layout

**Choice**: `ThemeProvider`、頁首、頁尾移到 `Layout`，讓 `ErrorBoundary` 也套用。

**Rationale**: React Router 的 `Layout` 會包住 `App` 與 `ErrorBoundary`，不必重複。

**Alternatives considered**:

- 在 `ErrorBoundary` 內重複框架：兩處容易不一致

## Risks / Trade-offs

- [Risk] 不同執行環境的 `Intl` 輸出不同造成 hydration 不一致 → Mitigation: 時刻一律用 24 小時制 `HH:mm`，並以端對端測試檢查 hydration 錯誤
- [Risk] Workers 免費方案每次請求 CPU 時間有限 → Mitigation: 星圖用矩陣運算，不逐顆呼叫 `Horizon()`
- [Risk] 首頁以伺服器當下時間渲染，頁面久放會過時 → Mitigation: 明確標示星圖時刻
- [Risk] 亮色主題的星圖不像夜空 → Mitigation: 採用印刷星圖「白底黑星」慣例，這正是亮色主題的特色

## Open Questions

（無）

## Deferred Findings
