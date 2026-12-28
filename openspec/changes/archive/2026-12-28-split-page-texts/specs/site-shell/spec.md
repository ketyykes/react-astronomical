# Specification: site-shell

## ADDED Requirements

### Requirement: 頁面只載入需要的文字

系統 SHALL 讓瀏覽器在每個頁面只下載該頁與共用版面用到的文字，且 MUST NOT 因此增加載入的往返次數、延後可操作的時間，或在任何時候顯示文字的鍵名。

#### Scenario: 第一次開啟頁面

- **WHEN** 訪客直接開啟任一頁
- **THEN** 其他頁面的文字不會被下載；文字與頁面的程式同時開始下載

#### Scenario: 換頁

- **WHEN** 訪客從一頁換到另一頁
- **THEN** 新頁面的文字在顯示前就緒，畫面不出現鍵名或空白

#### Scenario: 新增頁面時漏掉

- **WHEN** 開發者使用某個分類的文字，卻沒有在頁面載入
- **THEN** 單元測試失敗並指出是哪個頁面、哪個分類
