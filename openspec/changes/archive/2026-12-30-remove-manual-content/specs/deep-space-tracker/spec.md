## MODIFIED Requirements

### Requirement: 探測器頁

系統 SHALL 在 `/probes` 開頭以完整句子說明離地球最遠的人造物體是哪一艘、此刻距離與訊號單程所需時間，並列出五艘探測器的距離、光行時間、速度與發射日期。已經確定失聯的 SHALL 寫出最後一次聯絡的日期；其他探測器的任務現況 MUST 只連到 NASA。

#### Scenario: 開頭直接回答

- **WHEN** 不執行 JavaScript 請求 `/probes`
- **THEN** HTML 含航海家一號、與地球的距離及光行時間

#### Scenario: 數字即時更新

- **WHEN** 訪客停留在頁面
- **THEN** 與太陽的距離公里數每秒更新，且螢幕報讀器不會每秒播報

#### Scenario: 探測器方向圖

- **WHEN** 訪客檢視位置圖
- **THEN** 圖以太陽為中心標示五艘探測器的方向與距離比例，並有等價的文字資料

#### Scenario: 訊號往返時間

- **WHEN** 訪客閱讀「現在說聲嗨」時間軸
- **THEN** 顯示訊號抵達航海家一號所需時間，以及最快收到回覆的時間為單程的兩倍

#### Scenario: 常見問題附來源

- **WHEN** 不執行 JavaScript 讀取頁面
- **THEN** 每個問題都有完整答案，事實性說法附來源連結

## REMOVED Requirements

### Requirement: 航海家號的儀器

**Reason**: 內容變動快，需要人工更新，過期後會被當成現況。

**Migration**: 每艘探測器連到 NASA 的說明。

### Requirement: 航海家號還能撐多久

**Reason**: 內容變動快，需要人工更新，過期後會被當成現況。

**Migration**: 每艘探測器連到 NASA 的說明。
