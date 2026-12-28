# embed-widgets Specification

## Purpose

提供可放進任何網站的月相與天象小工具，不執行 JavaScript、不設 cookie，並在說明頁讓網站主選擇城市與樣式、預覽並複製程式碼。

## Requirements

### Requirement: 小工具

系統 SHALL 提供 `/embed/moon` 與 `/embed/events`（英文為 `/en/embed/…`），可放進任何網站的 iframe。以 `city` 選城市、`theme` 選 `light`、`dark` 或 `auto`；無效的值 MUST 使用預設。每個小工具 MUST 連回本站的對應頁面，連結在新分頁開啟。

#### Scenario: 今天的月相

- **WHEN** 網站嵌入月相小工具並選擇台北
- **THEN** 顯示目前的月相圖、名稱、照亮比例，以及下一次滿月或新月的日期

#### Scenario: 接下來的天象

- **WHEN** 網站嵌入天象小工具
- **THEN** 顯示接下來三個天象的名稱、日期與還有幾天，與首頁一致

#### Scenario: 亮暗

- **WHEN** `theme` 為 `auto`
- **THEN** 跟隨訪客裝置的設定；`light` 與 `dark` 則固定

#### Scenario: 窄欄位

- **WHEN** 小工具放在 200 像素寬的側欄
- **THEN** 內容完整、不需要橫向捲動

### Requirement: 輕量且尊重隱私

小工具 MUST NOT 執行 JavaScript、設定 cookie 或載入其他網站的資源，整份回應 SHALL 小於 15 KB。小工具 MUST NOT 被搜尋引擎收錄。

#### Scenario: 載入

- **WHEN** 訪客瀏覽嵌入小工具的網站
- **THEN** 只有一次請求，沒有指令碼與 cookie

### Requirement: 取得程式碼

系統 SHALL 在 `/widgets` 與 `/en/widgets` 讓網站主選擇小工具、城市與亮暗，看到預覽並複製程式碼。

#### Scenario: 複製

- **WHEN** 網站主選好設定並按下複製
- **THEN** 剪貼簿內是可以直接使用的 iframe 程式碼，含說明用的 `title` 與延後載入；貼上後與預覽相同

#### Scenario: 沒有 JavaScript

- **WHEN** 訪客沒有 JavaScript
- **THEN** 仍看得到預覽與預設的程式碼，可以手動選取

### Requirement: 可被找到

系統 SHALL 讓 `/widgets` 出現在網站地圖與 `llms.txt`，並可由頁尾與開發者頁進入。

#### Scenario: 從頁尾進入

- **WHEN** 訪客捲到任何一頁的頁尾
- **THEN** 有前往小工具頁的連結
