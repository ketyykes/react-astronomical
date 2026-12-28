# Specification: site-shell

## MODIFIED Requirements

### Requirement: 主導覽

系統 SHALL 在頁首提供依主題分類的主導覽。寬度 1024px 以上時顯示各分類，展開後列出該分類的所有頁面與一句說明；較窄時改為漢堡選單。所有公開頁面 MUST 恰好屬於一個分類，網站小工具與開發者頁除外，它們放在頁尾。連結 MUST 維持目前語系與觀測城市，目前頁面的連結以 `aria-current="page"` 標示，所屬分類也看得出來。

#### Scenario: 展開分類

- **WHEN** 訪客以滑鼠、觸控或鍵盤展開「天象」
- **THEN** 看到日月食、流星雨、極光與整年天象，每一項有名稱與說明；按 Escape 或點選單外會關閉，焦點回到該分類

#### Scenario: 標示目前單元

- **WHEN** 訪客開啟 `/eclipses` 或其下任一專頁
- **THEN** 「天象」標示為目前所在的分類，展開後「日月食」標示為目前單元

#### Scenario: 小螢幕導覽

- **WHEN** 以 360px 寬的視窗開啟頁面
- **THEN** 頁首有漢堡按鈕，所有項目都可由選單取用，頁面不產生水平捲動

#### Scenario: 保留觀測城市

- **WHEN** 訪客在 `/?city=tokyo` 從選單選擇「日月食」
- **THEN** 網址為 `/eclipses?city=tokyo`，選單關閉

#### Scenario: 新增頁面時漏掉分類

- **WHEN** 開發者新增公開頁面卻沒有放進任何分類，或放進兩個分類
- **THEN** 單元測試失敗並指出是哪一頁

## ADDED Requirements

### Requirement: 漢堡選單

系統 SHALL 在小螢幕以側邊滑出的選單列出所有分類與頁面，不需要逐層展開。開啟時焦點 MUST 移入選單並留在其中，背景不可捲動；選擇頁面、按 Escape、按關閉鈕或點背景 MUST 關閉選單。每個連結的點擊範圍 MUST 至少 44px 高。

#### Scenario: 開啟與關閉

- **WHEN** 訪客按下漢堡按鈕再按 Escape
- **THEN** 選單開啟後關閉，焦點回到漢堡按鈕

#### Scenario: 選擇頁面

- **WHEN** 訪客在選單中選擇「火星」
- **THEN** 前往火星頁，選單關閉，頁面回到頂端且可以捲動

#### Scenario: 很矮或很窄的螢幕

- **WHEN** 視窗為 320×480
- **THEN** 選單可以捲動到最後一項，文字不被切斷，頁面不產生水平捲動

#### Scenario: 轉成寬螢幕

- **WHEN** 選單開啟時視窗加寬到 1024px 以上
- **THEN** 漢堡選單關閉，改為顯示分類列，頁面可以捲動

### Requirement: 頁尾的頁面索引

系統 SHALL 在每一頁的頁尾依相同的分類列出所有公開頁面的連結，並存在於伺服器輸出的 HTML。沒有 JavaScript 時，頁首 MUST 改為連到這份索引，不顯示無法操作的選單按鈕。

#### Scenario: 沒有 JavaScript

- **WHEN** 訪客關閉 JavaScript 並按下頁首的「所有頁面」
- **THEN** 移到頁尾的索引，可以前往任一頁面

#### Scenario: 搜尋引擎與代理

- **WHEN** 讀取任一頁面的 HTML
- **THEN** 找得到每一個公開頁面的連結，網址維持目前語系
