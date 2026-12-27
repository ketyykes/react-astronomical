# Design: add-planet-guide

## Context

- 首頁的 `getTonight()` 已算出五顆肉眼行星的最佳時刻、仰角與亮度，門檻為太陽 −6 度、仰角 10 度。
- `astronomy-engine` 提供衝（`SearchRelativeLongitude`）與大距（`SearchMaxElongation`），沒有兩顆行星相合的搜尋，需自行取樣。
- 日月食已有「腳本產生靜態資料、伺服器依城市算可見性」的模式（`generate-eclipses.ts`）。
- 日本國立天文台公布 2027 年行星現象的時刻，可作為參考資料。

## Goals

- 一句話回答今晚看得到哪些行星，並說清楚往哪看、用什麼看
- 列出值得預先記下的日子，而且誠實說明在當地看不看得到

## Non-Goals

- 可拖曳的天象儀、任意日期的星圖
- 矮行星、小行星與彗星
- 木星衛星位置與土星環傾角

## Decisions

### Decision: 沿用今晚天空的規則，擴充為七顆行星與起訖時段

**Choice**: 新增 `src/lib/astronomy/planets.server.ts`。以升落與仰角 10 度的穿越時刻（`SearchAltitude`）和天黑起訖取交集得到可見時段；最佳時刻沿用首頁的求法並共用同一個函式。時段涵蓋天黑期間八成以上為「整夜」（衝的當晚行星在天剛黑時還不到 10 度，要求完全涵蓋會讓木星衝也不算整夜），天黑後才升到 10 度、天亮前又降到 10 度以下且涵蓋不到八成者為「深夜」（高緯度夏季的衝會發生），其餘依時段中點在午夜（天黑中點）之前或之後分為「傍晚」與「清晨」。天王星與海王星的「整夜」是指全暗期間，文案一律附起訖時刻。天王星與海王星改以太陽 −18 度為天黑。

**Rationale**: 首頁與行星頁不會互相矛盾；穿越時刻比逐時取樣省 CPU。

**Alternatives considered**:

- 逐 10 分鐘取樣：每顆行星約 70 次位置計算，Workers 免費方案的 CPU 時間不夠

### Decision: 行星大事以腳本預先算好

**Choice**: `scripts/generate-planet-events.ts` 產生 2026 至 2035 年的衝、大距與相合（角距小於 5 度的地心最小角距），存成 `planet-events-data.json`；伺服器只為列表中的項目計算當地可見性。相合的可見性取最接近時刻前後各一次的黃昏與黎明，在太陽 −6 度時兩顆行星仰角都至少 10 度才算看得到，並回傳較好的那一次；太陽角距小於 16 度（仰角門檻加上天黑時太陽的角度，與當夜計算相同）者標示離太陽太近。

**Rationale**: 相合搜尋每年約需數萬次位置計算，不適合在請求時執行；事件與地點無關，資料量小。

**Alternatives considered**:

- 請求時搜尋並快取：冷啟動時仍會超時

### Decision: 器材以行星固定標示，亮度另列

**Choice**: 水、金、火、木、土為肉眼；天王星、海王星為雙筒望遠鏡以上；另以一句話說明小型天文望遠鏡能多看到什麼（土星環、木星衛星、金星盈虧）。

**Rationale**: 直接回答「需不需要望遠鏡」，不必讓讀者理解星等。

**Alternatives considered**:

- 依當夜亮度動態判定：天王星約 5.7 等，在城市看不到，依亮度判定會誤導

### Decision: 時間軸為伺服器輸出的 SVG

**Choice**: 橫軸為日落到日出，每顆行星一條橫線標示時段與最佳時刻，底色標示天色全暗範圍；目前時刻以一條直線標示。資料表格為等價文字。

**Rationale**: 不需要 JavaScript；與流星雨每小時圖表的語彙一致。

**Alternatives considered**:

- 仰角曲線圖：資訊更多但七條曲線在手機上難以辨讀

### Decision: 合併時間表只納入看得到的相合與木星衝、土星衝

**Choice**: `getUpcomingEvents()` 加入 `conjunction` 與 `opposition` 兩種類型，火星衝沿用既有類型。大距、天王星衝與海王星衝只列在行星頁。

**Rationale**: 首頁只有 5 項，納入的必須是一般人抬頭就看得到的事。

**Alternatives considered**:

- 全部納入：大距每年 6 至 8 次，會擠掉更值得看的項目

## Risks / Trade-offs

- [Risk] 首頁多算相合可見性增加 CPU → Mitigation: 依時間先後逐項計算，湊滿即停；資料已預先算好
- [Risk] 導覽項目增為 10 個 → Mitigation: 沿用既有的窄螢幕橫向捲動；1280 寬需仍為一列
- [Risk] 靜態資料只到 2035 年 → Mitigation: 測試確認資料至少涵蓋未來 3 年，過期前會先失敗提醒

## Open Questions

（無）

## Deferred Findings
