# Design: add-gravity-lab

## Context

- 實驗室頁的項目由 `components/experiments.tsx` 定義，首頁共用。
- NASA 的比值表定義重力為赤道表面、含自轉；氣態行星取 1 bar 氣壓的高度。個別行星頁另有不含自轉的平均值，兩者不可混用。
- 起跳速度相同時，高度與重力成反比，滯空時間也與重力成反比。

## Goals

- 一眼看出差別，並願意再玩一次

## Non-Goals

- 太空衣、大氣阻力與肌力差異
- 用網址分享體重
- 衛星、小行星與太陽

## Decisions

### Decision: 資料

**Choice**: 相對地球的重力採 NASA NSSDCA「Planetary Fact Sheet – Ratio to Earth Values」：水星 0.378、金星 0.907、月球 0.166、火星 0.377、木星 2.36、土星 0.916、天王星 0.889、海王星 1.12、冥王星 0.071。

**Rationale**: 同一張表、同一種定義，不混用。

**Alternatives considered**:

- 各行星頁的平均值：不含自轉，和站在那裡的感受不同

### Decision: 起跳條件

**Choice**: 以地球上跳 30 公分為準，換算成起跳速度，各星球相同；重心上升的高度為 30 公分 ÷ 比值。

**Rationale**: 介於一般成人男女的研究平均之間，數字整齊。

**Alternatives considered**:

- 讓訪客輸入跳高：多一個欄位，多數人不知道自己跳多高

### Decision: 動畫

**Choice**: 所有星球並排，用同一個高度比例，以真實時間播放，約 8 秒（冥王星約 7 秒落地）。每一格依公式計算位置，不用緩動函式。平常停在最高點的位置並標示高度，作為靜態圖。

**Rationale**: 差別來自真實物理，慢與快本身就是重點。

**Alternatives considered**:

- 加速播放：失去真實感

### Decision: 體重不進網址

**Choice**: 只保存在元件狀態，並在欄位旁說明。

**Rationale**: 體重是個人資料。

**Alternatives considered**:

- 寫入網址方便分享：可能不小心公開

## Risks / Trade-offs

- [Risk] 手機寬度放不下十個並排的人 → Mitigation: 縮小人形並讓名稱可讀，最窄 320 像素仍不可橫向溢出；必要時改為橫列、向右跳
- [Risk] 與火星頁的數值略有不同（0.377 與 0.379）→ Mitigation: 顯示到小數一位時差距不到 0.2 公斤，兩頁各自標示來源

## Open Questions

（無）

## Deferred Findings

- 畫面低於每秒 10 格的極慢裝置，動畫會比真實時間慢（共用的動畫工具每格最多只算 100 毫秒）
- 火星頁的計算機同樣不接受全形數字
