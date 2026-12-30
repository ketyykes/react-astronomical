## Why

「農曆生日是國曆哪一天」每年都要重查，台灣有許多只做這件事的換算頁，例如[農曆生日查詢](https://tw.toolser.net/lunar-birthday)、[國曆農曆換算](https://nongminli.tw/convert)，也有頁面專門回答[國曆與農曆生日幾年會同一天](https://yuanniantang.com/guo-li-nong-li-huan-suan/guo-nong-li-tong-yi-tian)。生日星空頁已經有生日，卻只寫月相，沒有回答這兩題。搜尋量查不到公開數字。

常見的說法是「每 19 年一定同一天」。以站上的農曆資料計算 1940 到 2000 年的每一天，19 歲生日剛好同一天的只有 57%，約 3% 到 100 歲都不會遇到，所以要逐人計算。

## What Changes

- 生日星空頁新增「你的農曆生日」：農曆日期、接下來五次農曆生日的國曆日期，以及國曆與農曆生日落在同一天的年份與年齡。
- 說明閏月與三十日出生時怎麼算。
- 常見問題加入「每 19 年同一天」是不是真的。
- 還沒輸入生日時的說明、頁面描述與公開 API 的 `birthday` 一併加入農曆生日；不移除欄位。
- 連到月相頁當天的月面圖。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `birthday-sky`

## Impact

- `lib/astronomy/lunar-calendar.ts`、`lib/astronomy/birthday.server.ts`、`routes/($lang).birthday`、`lib/agent/resources/birthday.server.ts`、兩個語系的 `birthday.ts`
