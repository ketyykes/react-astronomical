# Specification: constellation-guide

## ADDED Requirements

### Requirement: 星座資料

系統 SHALL 提供 IAU 的 88 個星座，每個有代稱、中英文與拉丁文名稱、連線、範圍面積、主要亮星與分類（托勒密 48 星座或近代新增）。恆星 MUST 有中文、拜耳或佛氏名稱與視星等；距離只在來源有可靠數值時提供。

#### Scenario: 資料完整

- **WHEN** 檢查產生的資料
- **THEN** 恰好 88 個星座，每個都有名稱、連線與至少一顆亮星，面積總和約為全天 41,253 平方度

#### Scenario: 已知數值

- **WHEN** 查詢長蛇座與南十字座
- **THEN** 長蛇座面積最大（約 1,303 平方度），南十字座最小（約 68 平方度）

### Requirement: 可見時間

系統 SHALL 依所選城市計算星座是否看得到、一年中晚上 9 點位置最高的月份，以及今晚天黑後最高的時刻、方向與仰角。中心永遠升不到 10 度的星座 MUST 標示看不到，並附最高仰角；其中有亮星升得到 10 度的，MUST 標示只看得到一部分並指出是哪幾顆。

#### Scenario: 獵戶座在台北

- **WHEN** 查詢台北的獵戶座
- **THEN** 最適合的月份為 1 月到 2 月，最高時在南方、仰角約 71 度

#### Scenario: 看不到的星座

- **WHEN** 查詢倫敦的南十字座
- **THEN** 說明在倫敦看不到，並指出要到多南的緯度才看得到

#### Scenario: 只看得到一部分

- **WHEN** 查詢台北的船底座
- **THEN** 說明整個星座升不高，但老人星看得到

#### Scenario: 今晚的位置

- **WHEN** 星座今晚在天黑期間高於 10 度
- **THEN** 說明最高的時刻、方向與仰角；否則說明今晚看不到與下一個適合的月份

### Requirement: 星座列表頁

系統 SHALL 在 `/constellations` 列出全部 88 個星座，先列所選城市今晚看得到的，再依季節與看不到的分組。每項 MUST 有名稱與連結，並可依名稱篩選；沒有 JavaScript 時仍列出全部。

#### Scenario: 今晚看得到

- **WHEN** 訪客開啟列表
- **THEN** 第一組為今晚看得到的星座，依最適合的時刻排列，開頭句說明數量與幾個最容易認的

#### Scenario: 依名稱篩選

- **WHEN** 訪客輸入「獵戶」或「orion」
- **THEN** 只列出相符的星座，並說明筆數；沒有相符時有提示

### Requirement: 星座頁

系統 SHALL 在 `/constellations/{id}` 開頭直接回答在所選城市何時、往哪裡看，並顯示該星座放大的星圖（連線、亮星名稱、相鄰星座）與亮星清單。不存在的代稱 MUST 回傳 404。

#### Scenario: 直接回答

- **WHEN** 訪客或爬蟲讀取 `/constellations/ori` 的 HTML
- **THEN** 開頭句包含最適合的月份、方向與今晚是否看得到

#### Scenario: 放大的星圖

- **WHEN** 訪客開啟星座頁
- **THEN** 星圖以星座為中心、北方朝上，整個星座都在畫面內，跨越赤經 0 度與天極附近的星座形狀也正確

#### Scenario: 亮星清單

- **WHEN** 訪客閱讀亮星清單
- **THEN** 每顆有名稱、視星等，有距離時顯示光年

#### Scenario: 不存在的星座

- **WHEN** 請求 `/constellations/xyz`
- **THEN** 回傳 404 與回到列表的連結

### Requirement: 搜尋與分享

系統 SHALL 為每個星座頁提供不重複的標題與描述、標準網址與語系對應，並列入 sitemap。

#### Scenario: 列入 sitemap

- **WHEN** 讀取 sitemap
- **THEN** 含列表頁與 88 個星座頁的中英文網址

### Requirement: 星座資料介面

系統 SHALL 以公開 API `/api/v1/constellations` 與 MCP 提供星座清單與所選城市的可見時間，可用 `id` 篩選單一星座。

#### Scenario: 代理查詢

- **WHEN** 代理查詢 `id=ori&city=taipei`
- **THEN** 回傳名稱、最適合的月份、今晚的時刻與方向、亮星，數值與頁面一致
