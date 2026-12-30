# Specification: taiwan-stargazing-spots

## ADDED Requirements

### Requirement: 今晚去哪裡看星星

系統 SHALL 在 `/stargazing/taiwan` 與 `/en/stargazing/taiwan` 的開頭，以一句話回答今晚台灣哪一個觀星地點的雲最少、什麼時段。答案 MUST 只從晚上可以直接進入的地點挑選；全部不適合時 MUST 直接說今晚都不適合，並寫出接下來兩晚哪一晚最有機會。

#### Scenario: 有地點放晴

- **WHEN** 今晚至少一個可以直接進入的地點適合觀星
- **THEN** 寫出雲最少的地點、時段與平均雲量

#### Scenario: 全部多雲

- **WHEN** 今晚每個地點都不適合
- **THEN** 說明今晚都不適合，並寫出接下來最有機會的一晚與地點

#### Scenario: 沒有天氣資料

- **WHEN** 天氣來源完全沒有回應
- **THEN** 說明現在沒有雲量預報，地點與注意事項照常列出

### Requirement: 地點清單

系統 SHALL 列出至少 14 個台灣的觀星地點，每個 MUST 有名稱、所在縣市、今晚與接下來兩晚的判斷與平均雲量、夜間能不能進入、出發前要注意的事，以及官方來源的連結。需要住宿或先確認才能進入的地點 MUST 分開列出，每一組 MUST 把今晚最適合的排在前面。頁面 MUST 寫出資料的查證日期。

#### Scenario: 塔塔加

- **WHEN** 查看塔塔加
- **THEN** 寫出台 21 線每日 17:30 到隔日 07:00 封閉

#### Scenario: 部分地點沒有預報

- **WHEN** 只有幾個地點取不到預報
- **THEN** 那幾個寫沒有預報，其他照常

### Requirement: 可被找到與引用

系統 SHALL 讓這一頁出現在網站地圖、公開 API 與 MCP，並由觀星天氣（選擇台灣的城市時）、銀河與流星雨頁連過去。

#### Scenario: 由流星雨頁過來

- **WHEN** 以台北開啟流星雨頁
- **THEN** 有連到這一頁的連結
