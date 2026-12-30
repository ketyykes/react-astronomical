## Why

太空站頁的常見問題說天宮太空站肉眼也看得到，接著卻說「這一頁只算國際太空站」，看到亮點對不上時刻的人查不到答案。同類網站（[Heavens-Above](https://www.heavens-above.com/)、[AstroViewer](https://www.astroviewer.net/iss/en/observation-css.php)）都把兩座太空站並列。天宮的軌道傾斜約 41.5 度，常常從台灣、香港與東京的高空飛過，是這些地方除了國際太空站以外最容易看到的人造天體。搜尋量查不到公開數字。

## What Changes

- 新增 `/iss/tiangong`：下一次在所選城市看得到天宮的日期、時刻與方向，未來 7 天的過境、星圖路徑、雲量，以及天宮現在在哪裡。
- 沿用國際太空站頁的計算、星圖、清單與地圖，只換軌道資料、名稱與常見問題。
- 兩頁在開頭互相連結；國際太空站頁的常見問題改為連到天宮的頁面。
- 公開 API 的 `iss` 加入可以省略的參數 `station`，並在結果寫出是哪一座太空站；預設仍是國際太空站，沒有移除欄位。
- 點日期連結後馬上按前後一天時，不再漏掉後一次點擊（元旦時鐘的測試發現的既有問題）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `iss-passes`

## Impact

- 新的外部來源 [TLE API](https://tle.ivanstanojevic.me/)，資料來自 CelesTrak；失效時說明暫時無法預報，不影響國際太空站。
- 不移除任何頁面、欄位或 API。
