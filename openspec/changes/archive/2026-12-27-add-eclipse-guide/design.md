# Design: add-eclipse-guide

## Context

- `add-site-foundation` 已提供觀測城市（`?city=`）、設計權杖、`buildMeta()`、`PUBLIC_PAGES` 與只在伺服器端執行的天文計算。
- 探針結果：全球日食搜尋 10 年約 60 毫秒，單一城市的 22 次日食局部計算約 120 毫秒，超出 Cloudflare Workers 單次請求適合的 CPU 時間；單次食 60 個時刻的相對位置只需約 1 毫秒。

## Goals

- 開頭一句話就回答「我這裡下一次看得到的是哪一次」
- 請求時不做大量搜尋
- 模擬畫面與實際從該城市看到的方向一致

## Non-Goals

- 世界地圖上的見食帶（需要地圖資料與大量取樣，另案處理）
- 日食對流星雨、天氣預報與提醒通知
- 2026–2050 年以外的日月食

## Decisions

### Decision: 日月食目錄預先產生為 JSON

**Choice**: `apps/web/scripts/generate-eclipses.ts` 用 `astronomy-engine` 產生 `src/lib/astronomy/eclipse-data.json`，計算邏輯放在 `src/lib/astronomy/eclipse-catalog-builder.ts`，產生程式與測試共用；測試重新計算其中一年並與資料檔比對。執行期由 `eclipses.server.ts` 讀取。

**Rationale**: 日月食是固定事實，請求時重算只是浪費 CPU；測試可防止資料與程式分歧。

**Alternatives considered**:

- 請求時計算：每次超過 100 毫秒
- 存進 D1：多一次查詢與 migration，資料卻不會變

### Decision: 網址代稱包含類型與世界時日期

**Choice**: `total-solar-eclipse-2027-08-02`，類型為 `total`／`annular`／`hybrid`／`partial`／`penumbral`，日期為食甚的 UTC 日期。

**Rationale**: 與搜尋字詞一致、可讀、唯一（同一天不會有兩次食）。

**Alternatives considered**:

- `/eclipses/2027-08-02`：看不出類型

### Decision: 日食遮蔽比例取地平線上的最大值

**Choice**: 每 2 分鐘取樣一次太陽仰角與遮蔽比例，只計仰角大於 0 度的時刻；低於 0.5% 視為看不到。太陽越過地平線的時刻以二分法求出並納入取樣，因為最大值常發生在日出或日落當下。資料另存各城市的可見起訖時刻，「下一次看得到」以可見結束時刻判斷。

**Rationale**: `SearchLocalSolarEclipse` 的食甚可能發生在日落後，直接引用會給出看不到的數字。

**Alternatives considered**:

- 只用食甚值並標示仰角：讀者需要自行推論

### Decision: 模擬畫面由伺服器取樣、前端內插

**Choice**: `eclipse-simulation.server.ts` 輸出約 90 個影格（時刻、兩個圓的相對位移、半徑、遮蔽比例、仰角），座標以觀測者的地平座標表示（上方為天頂方向、右方為方位角增加方向），單位為太陽或月球半徑。前端元件用一個範圍滑桿選影格，位置以距離與角度內插（天體經過天頂時方向會急轉，直線內插會失真），繪製成 SVG；播放使用 `requestAnimationFrame`，全程約 12 秒，全食與環食階段至少播 3 秒。

**Rationale**: 前端不需載入天文套件；方向與抬頭所見一致。

**Alternatives considered**:

- 前端載入 `astronomy-engine`：多 116 KB
- 赤道座標（北在上）：與實際看到的角度不同

### Decision: 主導覽在小螢幕改為第二列橫向清單

**Choice**: 導覽項目由 `src/lib/navigation.ts` 定義；寬度達 `xl` 時與品牌同列，其餘換到第二列；項目過多時該列自身可橫向捲動，載入時自動捲到目前單元，還有內容的那一側以淡出提示。

**Rationale**: 所有項目一眼可見、不需多按一次，也不需要 JavaScript；目前項目少，不需要抽屜選單。

**Alternatives considered**:

- 漢堡選單：把主要內容藏起來，且需要焦點管理

### Decision: 城市選單移到共用元件

**Choice**: 依 CLAUDE.md 的就近原則，第二個頁面開始使用時，將首頁的城市選單移至 `src/components/city-picker.tsx`；送出時保留其他查詢參數。

**Rationale**: 三個頁面共用同一行為。

**Alternatives considered**:

- 各頁各自實作：行為會分歧

## Risks / Trade-offs

- [Risk] 資料檔過大影響 Worker 載入 → Mitigation: 只輸出看得到的城市，時刻以 ISO 字串到秒；目標壓縮後小於 40 KB
- [Risk] 計算與 NASA 公布值有數秒差異（月球半徑取法不同）→ Mitigation: 時刻顯示到分鐘，持續時間標「約」
- [Risk] 使用者誤以為模擬代表可直視太陽 → Mitigation: 安全提醒固定放在模擬上方
- [Risk] 滑桿連續更新造成重繪過多 → Mitigation: 只更新 SVG 屬性，不重建節點

## Open Questions

（無）

## Deferred Findings

- [low] §2 / quality / round 1: 英文版列表在 640 與 1024px 寬時，可見情形文字仍會折成兩行，列高不一（task 2.2） → stands；最終修正第 1 輪已處理
