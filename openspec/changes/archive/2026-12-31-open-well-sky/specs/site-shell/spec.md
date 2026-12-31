## ADDED Requirements

### Requirement: 主題選單的特效開關

主題選單 SHALL 在主題之後列出「動態特效」的核取項目，至少 44px 高，並說明關閉後會怎樣；自動停用時 MUST 說明原因。漢堡選單 SHALL 有同樣功能的按鈕。不執行 JavaScript 時 MUST NOT 顯示無法使用的開關。

#### Scenario: 以鍵盤切換

- **WHEN** 訪客以鍵盤開啟主題選單，移到「動態特效」並按下空白鍵
- **THEN** 開關狀態改變，報讀器讀得到是否勾選

#### Scenario: 說明自動停用的原因

- **WHEN** 因為系統偏好減少動態而停用
- **THEN** 選單的說明寫出這個原因
