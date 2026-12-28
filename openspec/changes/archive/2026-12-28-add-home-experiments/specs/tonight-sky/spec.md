# Specification: tonight-sky

## ADDED Requirements

### Requirement: 首頁的實驗入口

系統 SHALL 在首頁列出宇宙實驗室的所有實驗，每項有圖與連結，並可前往實驗室頁。圖片 MUST 延後載入，不影響首次畫面。

#### Scenario: 從首頁進入實驗

- **WHEN** 訪客在首頁捲動到實驗區並點選「黑洞」
- **THEN** 前往 `/black-hole`，保留語系與城市

#### Scenario: 與實驗室頁一致

- **WHEN** 比較首頁與 `/lab`
- **THEN** 兩頁列出相同的實驗，順序相同

#### Scenario: 不拖慢首次畫面

- **WHEN** 開啟首頁而尚未捲動
- **THEN** 實驗圖片標示為延後載入，且預留空間，載入時版面不跳動
