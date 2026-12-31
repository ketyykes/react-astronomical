# visual-effects Specification

## Purpose

TBD - created by archiving change open-well-sky. Update Purpose after archive.

## Requirements

### Requirement: 單一的特效開關

系統 SHALL 在每一頁提供同一個「動態特效」開關，桌機與手機都找得到。第一次造訪 MUST 預設開啟；切換後 MUST 立即生效，不必重新整理，並記住選擇。所有裝飾性的動畫與即時繪圖 MUST 由這個開關控制。

#### Scenario: 關閉後立即生效並記住

- **WHEN** 訪客在首頁的主題選單關閉「動態特效」
- **THEN** 即時星空立刻換回靜態星圖；重新整理或換頁後仍是關閉

#### Scenario: 手機也找得到

- **WHEN** 訪客在 390px 寬的手機開啟漢堡選單
- **THEN** 選單裡有特效的按鈕，按下後切換並關閉選單

#### Scenario: 其他分頁同步

- **WHEN** 訪客在另一個分頁關閉特效
- **THEN** 這個分頁也停止特效

### Requirement: 自動改用靜態畫面

系統 SHALL 在訪客沒有自己選擇時，遇到系統偏好減少動態、瀏覽器開啟省流量，或裝置連續多格來不及繪製，自動改用靜態畫面。訪客明確開啟特效後 MUST NOT 再自動關閉。

#### Scenario: 系統偏好減少動態

- **WHEN** 系統設定減少動態，且訪客沒有選擇過
- **THEN** 特效是關閉的，選單顯示原因；訪客仍可自己開啟

#### Scenario: 裝置跑不動

- **WHEN** 即時星空連續多格的繪製時間過長，且訪客沒有選擇過
- **THEN** 換回靜態星圖，這次瀏覽不再載入特效，選單說明原因

#### Scenario: 自己選擇開啟

- **WHEN** 訪客在減少動態的裝置上開啟特效
- **THEN** 特效照常播放，重新整理後仍是開啟

### Requirement: 靜態畫面仍然完整

特效關閉、瀏覽器不支援或不執行 JavaScript 時，系統 MUST 顯示完整的靜態畫面與所有文字、連結，且 MUST NOT 下載只供特效使用的程式與資料。特效開啟時，這些檔案 MUST 在頁面內容出現之後才載入。

#### Scenario: 關閉時不下載

- **WHEN** 特效關閉時開啟首頁
- **THEN** 看得到井壁與靜態星圖，沒有下載恆星、銀河資料與繪圖程式

#### Scenario: 不執行 JavaScript

- **WHEN** 瀏覽器不執行 JavaScript
- **THEN** 首頁有井壁、星圖與所有文字，不顯示特效的按鈕

### Requirement: 模擬畫面是內容

黑洞、蟲洞、太陽系等模擬畫面 SHALL 視為內容，特效關閉時仍可使用，但 MUST 停在靜止畫面，由訪客按下播放或拖曳才會動。

#### Scenario: 關閉特效時的黑洞

- **WHEN** 特效關閉時開啟黑洞頁
- **THEN** 吸積盤靜止，按下播放後才開始轉動
