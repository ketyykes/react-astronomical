## Why

第四輪盤點細讀了前幾輪沒看的頁面與英文版：找到一個錯誤（最近的系外行星漏了兩顆）、幾個第一句沒有回答問題的頁面，以及英文版只適合台灣讀者的寫法。

## What Changes

- 系外行星：資料庫的距離和視差不符時改用視差，補上 GJ 411 的兩顆行星
- 日月食專頁：開頭寫出哪裡看得最久、為什麼叫世紀日食、所選城市下一次什麼時候看得到
- 太空史：可以查任何一天；沒有大事的日子先說最近的一則；生日頁連過來
- 常見問題：航海家號還能撐多久、最近的黑洞、幾個人登月與哪些國家
- 小行星與太空史的車里雅賓斯克傷者人數一致
- 英文版：拼字一致、換成英文來源或標示中文、農曆與台灣的題目排到後面、改寫生硬的句子

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `exoplanet-explorer`、`eclipse-detail`、`space-history`、`birthday-sky`、`deep-space-tracker`、`black-hole-lab`、`landing-sites`、`site-shell`

## Impact

- `scripts/generate-exoplanets.ts` 與產生的資料、公開 API 的 `nearest`、各頁的元件與語系檔
