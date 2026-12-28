# Design: add-night-vision

## Context

- 主題由 `next-themes` 以 `<html>` 的 class 切換，第一次繪製前就由行內腳本套用；暗色樣式寫在 `.dark` 變數與 `dark:` 變體。
- 畫面含有靜態圖、SVG、WebGL 畫布與多種重點色，逐一定義紅色版本容易遺漏。
- 純紅（255, 0, 0）對黑色的對比度上限約 5.25:1。

## Goals

- 任何頁面、任何元素都不會漏出白光或藍光，包含日後新增的內容

## Non-Goals

- 調整螢幕亮度（網頁做不到，以文字提醒訪客自行調暗）
- 依時間自動開啟

## Decisions

### Decision: 以暗色主題為底，覆上紅色的相乘圖層

**Choice**: 新增主題值 `night`；`dark` 變體與暗色變數同時適用於 `.night`。`.night` 的根元素加上固定定位、`mix-blend-mode: multiply` 的純紅圖層，位於最上層且不接收指標事件；文字色在此模式提高到最亮以維持對比。圖層比視窗四邊各多 100 像素（手機網址列收合時不露出原色），並以 `forced-color-adjust: none` 避免作業系統的高對比模式把它換成黑色或白色。主題 class 由 `<head>` 內的行內腳本先套用，因為 next-themes 的腳本在 `<body>` 內，瀏覽器可能先畫出一格亮色；暗色與跟隨系統也一併處理。

**Rationale**: 相乘後綠色與藍色必為 0，不必逐一處理圖片、畫布與日後的新元件；沿用暗色主題可確保版面與狀態樣式完整。

**Alternatives considered**:

- 另寫一組紅色變數：圖片、畫布與寫死的顏色仍會漏光
- 對整頁套用 CSS `filter`：會讓固定定位的元素改以頁面為基準而錯位，也較耗效能

### Decision: 放進既有的主題選單

**Choice**: 選單第四項「夜視（紅光）」，附一句說明「紅光較不影響眼睛適應黑暗，記得也調低螢幕亮度」；圖示沿用目前的方式由 CSS 切換。

**Rationale**: 主題只有一個狀態來源；不增加頁首按鈕。

**Alternatives considered**:

- 獨立的開關：與暗色主題組合後狀態更複雜

## Risks / Trade-offs

- [Risk] 瀏覽器原生下拉選單、捲軸不在頁面圖層內 → Mitigation: 設定 `color-scheme: dark`，並檢查各平台的原生選單；無法控制的部分在驗證紀錄中說明
- [Risk] 圖表只靠顏色區分時在單色下無法分辨 → Mitigation: 逐頁檢查，既有圖表都有文字或線型區分

## Verification Notes

網頁無法控制或這次沒有驗證的部分：

- 瀏覽器與作業系統自己畫的介面不在紅色圖層內：城市下拉清單、日期與月份選擇器、滑鼠停留時的 SVG `<title>` 提示框。已設定 `color-scheme: dark`，選項的停留與選取顏色由系統決定。
- 只在 Chromium 驗證。Safari 將相乘圖層蓋在 WebGL 畫布上的表現，以及手機實機的網址列收合與工具列取樣顏色，尚未確認。
- 作業系統為淺色高對比模式時，畫面為大面積亮紅底配黑字，符合「紅色且可辨讀」，但亮度偏高。

## Open Questions

（無）

## Deferred Findings

（無）
