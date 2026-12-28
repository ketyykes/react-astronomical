# site-shell Specification

## Purpose

定義全站共用的版面框架、亮色與暗色主題、語言切換、導覽與錯誤頁，讓每一頁都有一致的操作方式，並且只用鍵盤或小螢幕也能完整使用。

## Requirements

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

系統 SHALL 提供亮色、暗色、夜視與跟隨系統四種主題選項，預設跟隨系統，並記住訪客的選擇。夜視模式 MUST 讓整個畫面只使用紅色，包含圖片、圖表與即時畫面，避免破壞眼睛的暗適應。

#### Scenario: 預設跟隨系統

- **WHEN** 作業系統為暗色模式的訪客第一次造訪
- **THEN** 頁面以暗色主題顯示

#### Scenario: 手動切換並保留選擇

- **WHEN** 訪客選擇亮色主題後重新載入頁面
- **THEN** 頁面仍以亮色主題顯示，且沒有 hydration 錯誤

#### Scenario: 兩種主題的文字對比

- **WHEN** 以亮色或暗色主題顯示頁面
- **THEN** 內文與次要文字對背景的對比度都至少為 4.5:1

#### Scenario: 夜視模式只有紅光

- **WHEN** 訪客選擇夜視模式後瀏覽任一頁
- **THEN** 畫面上每個像素的綠色與藍色成分都接近 0；內文對比度至少 4.5:1，次要文字至少 3:1

#### Scenario: 作業系統高對比模式

- **WHEN** 作業系統開啟高對比模式且訪客選擇夜視模式
- **THEN** 畫面仍為紅色且可辨讀，不會全黑或漏出白光

#### Scenario: 暗色主題不閃白

- **WHEN** 選擇暗色主題，或跟隨系統且系統為暗色的訪客載入頁面
- **THEN** 從第一次繪製起就是暗色

#### Scenario: 夜視模式不閃白

- **WHEN** 訪客選擇夜視模式後重新載入或換頁
- **THEN** 從第一次繪製起就是紅色，沒有白色或藍色閃現

### Requirement: 鍵盤與小螢幕可用性

系統 SHALL 讓訪客只用鍵盤也能略過頁首，並在 360px 寬的螢幕上不產生水平捲動。

#### Scenario: 跳至主要內容

- **WHEN** 訪客載入頁面後按一次 Tab 再按 Enter
- **THEN** 焦點移到主要內容區

#### Scenario: 小螢幕不水平捲動

- **WHEN** 以 360px 寬的視窗開啟頁面
- **THEN** 文件寬度不超過視窗寬度

### Requirement: 主導覽

系統 SHALL 在頁首提供主導覽，連到各個主要單元，並以 `aria-current="page"` 標示目前單元。小螢幕 MUST 仍能取用所有項目，且連結維持目前語系與觀測城市。

#### Scenario: 標示目前單元

- **WHEN** 訪客開啟 `/eclipses` 或其下任一專頁
- **THEN** 導覽中的「日月食」標示為目前單元

#### Scenario: 小螢幕導覽

- **WHEN** 以 360px 寬的視窗開啟頁面
- **THEN** 導覽項目都可操作，頁面不產生水平捲動

#### Scenario: 保留觀測城市

- **WHEN** 訪客在 `/?city=tokyo` 點選「日月食」
- **THEN** 網址為 `/eclipses?city=tokyo`

### Requirement: 網頁快取

系統 SHALL 在所有網頁回應（含 Markdown 版與錯誤頁）標示 `Cache-Control: no-store`，因為內容依當下時刻計算。公開 API、OpenAPI 與行事曆等資源 MUST 保留各自的快取時間。

#### Scenario: 網頁不快取

- **WHEN** 請求任一網頁或不存在的頁面
- **THEN** 回應標頭為 `Cache-Control: no-store`

#### Scenario: 資源保留快取

- **WHEN** 請求 `/api/v1/tonight` 或 `/calendar.ics`
- **THEN** 回應標頭仍為各自設定的快取時間
