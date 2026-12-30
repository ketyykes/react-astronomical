## ADDED Requirements

### Requirement: 沒有清單時的台灣衛星

發射清單沒有載入時，MUST NOT 說清單裡沒有台灣的衛星，只寫官方公布的目標時間。

#### Scenario: 來源失敗

- **WHEN** 發射資料來源沒有回應
- **THEN** 福衛八號的說明只寫國家太空中心公布的時間
