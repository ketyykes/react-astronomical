# Specification: site-shell

## Purpose

定義全站共用的版面框架、亮色與暗色主題、語言切換與錯誤頁，讓每一頁有一致且無障礙的瀏覽體驗。

## ADDED Requirements

### Requirement: 全站框架

系統 SHALL 在每一頁（包含錯誤頁）顯示頁首與頁尾。頁首 MUST 包含連回目前語系首頁的品牌名稱、主題切換與語言切換；頁尾 MUST 標示星表與天文計算的資料來源。

#### Scenario: 一般頁面顯示框架

- **WHEN** 訪客開啟首頁
- **THEN** 頁面有 banner 與 contentinfo 地標，頁首的品牌連結指向 `/`，頁尾有資料來源連結

#### Scenario: 英文頁面的品牌連結維持英文

- **WHEN** 訪客開啟 `/en/login`
- **THEN** 品牌名稱為 Skywell，連結指向 `/en`

#### Scenario: 找不到頁面時保留框架

- **WHEN** 訪客開啟不存在的網址
- **THEN** 回應狀態為 404，頁面仍有頁首與頁尾，並提供回首頁的連結

### Requirement: 亮色與暗色主題

系統 SHALL 提供亮色、暗色與跟隨系統三種主題選項，預設跟隨系統，並記住訪客的選擇。

#### Scenario: 預設跟隨系統

- **WHEN** 作業系統為暗色模式的訪客第一次造訪
- **THEN** 頁面以暗色主題顯示

#### Scenario: 手動切換並保留選擇

- **WHEN** 訪客選擇亮色主題後重新載入頁面
- **THEN** 頁面仍以亮色主題顯示，且沒有 hydration 錯誤

#### Scenario: 兩種主題的文字對比

- **WHEN** 以亮色或暗色主題顯示頁面
- **THEN** 內文與次要文字對背景的對比度都至少為 4.5:1

### Requirement: 鍵盤與小螢幕可用性

系統 SHALL 讓訪客只用鍵盤也能略過頁首，並在 360px 寬的螢幕上不產生水平捲動。

#### Scenario: 跳至主要內容

- **WHEN** 訪客載入頁面後按一次 Tab 再按 Enter
- **THEN** 焦點移到主要內容區

#### Scenario: 小螢幕不水平捲動

- **WHEN** 以 360px 寬的視窗開啟頁面
- **THEN** 文件寬度不超過視窗寬度
