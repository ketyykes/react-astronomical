# Proposal: add-aurora-forecast

## Why

極光是很多人想親眼看一次的天象，預報每天都在變，會讓人回來查。中文的極光資訊多半是旅行社文章，少有能直接看懂「今晚有沒有機會、哪幾天比較好」的即時頁面。

## What Changes

- 新增 `/aurora`：目前的地磁活動與接下來三天的 Kp 預報、極光機率地圖、熱門地點接下來三晚的機會、未來 27 天展望
- 常見問題：台灣看不看得到、Kp 是什麼、幾月去、肉眼看到的顏色
- API 與 MCP 新增極光預報
- 加入主導覽、網站地圖與分享圖

## Capabilities

### New Capabilities

- `aurora-forecast`: 極光預報

### Modified Capabilities

（無）

## Impact

- 程式碼：`routes/($lang).aurora`、`lib/aurora/**`、`lib/agent/resources/aurora.server.ts`、導覽、語系檔、分享圖、e2e 假來源
- 外部來源：NOAA 太空天氣預報中心（SWPC）的公開 JSON 與文字產品。屬公眾領域，可免費使用；不得冒充官方、不得暗示背書。由伺服器讀取並快取
- 相依套件：無新增
