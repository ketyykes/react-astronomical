# Proposal: deepen-eclipse-guide

## Why

2027 年 8 月 2 日的日全食最長超過 6 分鐘，是明年最受注意的天象。現在的日食專頁有路徑地圖與模擬，但順序不對：看不到這次日食的城市，答案後面先是一整段護眼說明，模擬在第二個畫面之後；列表頁列出未來 10 年的 46 次，台北其中 33 次看不到或幾乎察覺不到（整站設計評論 F14、F15、F16）。

常被問的兩個問題也沒有答案：「我住的地方什麼時候看得到日全食」與「這次要去哪裡看」。「next total solar eclipse」與台灣的搜尋量查不到公開數字；[NASA](https://science.nasa.gov/eclipses/future-eclipses/) 與 [Space.com](https://www.space.com/stargazing/eclipses/top-solar-eclipses-next-decade) 都把下一次日全食與觀看地點列為主題。

## What Changes

- 日月食列表：預設只列所選城市看得到的，可以切換成全部
- 列表頁新增「所選城市什麼時候看得到日全食」：2200 年以前的下一次日全食與日環食，沒有就直接說沒有；台灣的城市另外寫出 2070 年 4 月 11 日鵝鑾鼻與蘭嶼看得到日全食
- 日食專頁：答案後面直接是模擬與地圖，護眼完整說明移到後面；看得到的城市在答案裡就有一句護眼提醒並連到完整說明
- 2030 年以前的三次日全食（2027、2028、2030 年）列出全食帶裡的城市：當地時刻、全食多久、太陽多高
- 路徑地圖：看不到的地點只寫原因，不留下整排空白；停在所選城市遮得最多的時刻
- 公開 API 提供各城市的下一次日全食與日環食

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `eclipse-catalog`: 預設只列看得到的、下一次日全食與日環食
- `eclipse-detail`: 護眼提醒的位置、全食帶裡的城市
- `eclipse-map`: 起始時刻與看不到時的內容

## Impact

- 程式碼：`($lang).eclipses._index`、`($lang).eclipses.$slug`、預先產生的資料、公開 API、語系檔
- 相依套件：無
- 不包含：天氣與雲量的統計、旅遊資訊、2200 年以後的日食
