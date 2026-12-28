# Design: add-category-navigation

## Context

- `NAV_ITEMS` 有 11 個項目，以 `related` 記錄不在同一路徑下的 16 個頁面；公開頁面清單另外在 `PUBLIC_PAGES`。
- 現在的導覽是純連結，沒有 JavaScript 也能用；寬度 1280px 以下自成一列並可左右滑動。
- UI 元件採 shadcn 的 `base-lyra` 風格（Base UI）。設計語彙是細線與留白，不用陰影與圓角；有亮色、暗色與夜視三種主題。
- Base UI 的 Navigation Menu 關閉時，內容預設不在 HTML 裡；選單要等 JavaScript 載入才能操作。
- `common.ts` 的文字每一頁都會下載。

## Goals

- 兩次點擊內到得了任何頁面
- 看分類名稱就猜得到裡面有什麼
- 沒有 JavaScript 時不比現在差

## Non-Goals

- 站內搜尋（見 Open Questions）
- 改變網址、頁面標題或頁面內容
- 移動登入與 dashboard 的入口

## Decisions

### Decision: 分類

**Choice**: 以訪客想做的事分成 5 類，涵蓋 27 頁：

| 分類       | English    | 頁面                                                             |
| ---------- | ---------- | ---------------------------------------------------------------- |
| 今晚觀星   | Tonight    | 今晚的星空、觀星天氣、行星、月相、星座、太空站、銀河             |
| 天象       | Sky events | 日月食、流星雨、極光、整年天象                                   |
| 星球       | Worlds     | 太陽系、火星、近地小行星、系外行星                               |
| 太空任務   | Missions   | 火箭發射、深空探測器、月球登陸地點、火星登陸地點、太空史上的今天 |
| 宇宙實驗室 | Lab        | 實驗室總覽、黑洞、蟲洞、時間膨脹、星球重力、宇宙的大小、生日星空 |

**Rationale**: 每類 4 到 7 項，一眼看得完；「今晚」與「接下來」是最常見的兩種需求，分開後不必猜。

**Alternatives considered**:

- 依天體分類（太陽、月亮、行星）：月相與登月地點會放在一起，但想看月相的人和想看登月的人不同
- 維持 11 個項目再各自展開：頁首仍放不下

### Decision: 寬螢幕用 Navigation Menu

**Choice**: shadcn `navigation-menu`（Base UI），滑過或點擊展開，面板內為兩欄連結，每項有名稱與一句說明。

**Rationale**: 這個元件專為網站導覽設計：連結維持是連結，鍵盤與報讀器行為符合導覽而不是應用程式選單。

**Alternatives considered**:

- Dropdown Menu 或 Menubar：語意是操作指令的選單，報讀器會念成選單項目，不適合導覽
- 電腦與手機共用一顆「選單」按鈕打開全螢幕目錄：只要維護一種，但電腦上什麼都看不到，要多點一次才知道網站有什麼
- Sidebar：固定佔用左側寬度，星圖與地圖會變窄

### Decision: 小螢幕用 Sheet

**Choice**: shadcn `sheet`（Base UI Dialog）從右側滑出，5 個分類全部展開，連結排成兩欄，不放說明文字；選單內可捲動。

**Rationale**: 27 項排兩欄，在 390×844 的手機上大約一個畫面就看得完，不需要手風琴逐層點開。焦點管理、Escape 與背景鎖定由元件處理。

**Alternatives considered**:

- Drawer：從底部拉起，適合短的操作清單；項目多時手勢容易和捲動衝突
- Sheet 加 Accordion：少捲動，但每次要多點一下，也看不到其他分類有什麼
- 維持左右滑動：看不出後面還有什麼

### Decision: 切換寬度 1024px

**Choice**: 1024px 以上顯示分類列，以下顯示漢堡按鈕，兩者以 CSS 切換；加寬時關閉已開啟的漢堡選單。

**Rationale**: 5 個分類加品牌、語言與主題在 1024px 有餘裕，中英文都不會折行；平板直立時觸控使用漢堡較順手。

**Alternatives considered**:

- 768px：英文版的間距太緊

### Decision: 沒有 JavaScript 時

**Choice**: 頁尾放完整的分類索引；沒有 JavaScript 時以既有的 `noscript` 樣式隱藏選單按鈕，改顯示連到索引的「所有頁面」。Navigation Menu 不使用 `keepMounted`。

**Rationale**: 索引對所有訪客、搜尋引擎與代理都有用，一份連結就夠，不必在每頁的 HTML 重複兩三份。

**Alternatives considered**:

- `keepMounted`：連結會在 HTML 裡但看不到也點不到，沒有 JavaScript 的訪客仍然無法使用

### Decision: 單一登錄

**Choice**: `lib/navigation.ts` 改為 `NAV_CATEGORIES`，每個分類列出 path 與文字的鍵；目前單元由 path 前綴判斷，不再需要 `related`。測試比對 `PUBLIC_PAGES`。

**Rationale**: 新頁面只要登錄一次，三處同時出現。

**Alternatives considered**:

- 直接使用各頁的標題：頁面標題是完整句子，放在選單太長；而且會讓每一頁下載所有頁面的文字

### Decision: 加入元件的方式

**Choice**: 用 shadcn CLI 加入 `navigation-menu` 與 `sheet`，不覆蓋既有的 `button.tsx`；`cn` 改由 `@react-astronomical/ui/lib/utils` 匯入，字級、點擊高度與陰影調整成符合本站設計。

**Rationale**: CLI 預覽顯示 `button.tsx` 只差 `cn` 的來源，覆蓋會多一個相依套件。

**Alternatives considered**:

- 全部覆蓋：引入 `cn` 套件，與其他元件的寫法不一致

## Risks / Trade-offs

- [Risk] 原本一次點擊的「日月食」等頁面變成兩次 → Mitigation: 滑過即展開；首頁與內文的連結不變；品牌仍可一次回首頁
- [Risk] 滑過時誤開或斜向移動時關閉 → Mitigation: 使用元件內建的延遲與安全區，實際操作確認
- [Risk] 每一頁的 JavaScript 變大 → Mitigation: 浮動定位已因主題選單載入；量測增加量，超過 15 KB（gzip）時改為開啟時才載入漢堡選單
- [Risk] JavaScript 載入前按下按鈕沒有反應 → Mitigation: 與現有的主題選單相同；頁尾索引一直可用
- [Risk] 頁尾變長 → Mitigation: 寬螢幕排成 5 欄，手機兩欄，字級較小

## Migration Plan

隨一般流程部署到預覽版；有問題時還原該次合併即可，沒有資料或網址的變更。

## Open Questions

- 是否另外開一個 change 做站內搜尋（shadcn `command`，按鈕或 Ctrl/⌘ K 開啟），可直接找到 88 個星座、每次日月食與各頁面。它補足選單但不能取代，因此不放在這次。

## Deferred Findings

（無）

## Deferred Findings

- [low] §2 / quality / round 1: 沒有 JavaScript 且寬度 320px 時，中文版頁首的「所有頁面」等連結會換到第二列，頁首高 97px；不影響操作 (task 1.4)
