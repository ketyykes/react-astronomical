## MODIFIED Requirements

### Requirement: 上火星的難題

系統 SHALL 以問答說明飛行時間、輻射與返程等難題，每個答案的第一句 MUST 可獨立回答問題，並附可信來源連結。降落的難題 MUST 放在火星登陸地點頁，包含載人任務需要新方法的原因。

#### Scenario: 問答附來源

- **WHEN** 不執行 JavaScript 讀取頁面
- **THEN** 每個問題都有完整答案與至少一個來源連結
