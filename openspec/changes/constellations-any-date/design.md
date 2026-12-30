## Context

星座的位置計算已經換算到當日的赤道座標（含歲差），所以任何一年都能用同一套函式。

## Goals / Non-Goals

**Goals:** 選一個日期，就得到和今晚一樣完整的答案。

**Non-Goals:** 不為每個月另做頁面；單一星座頁已經寫出適合的月份，不加日期。

## Decisions

- **沿用行星頁的做法**：`date` 參數、`DateField` 與 `useDateParam`，今晚不留在網址上。
- **其他日期以當天下午計算那一晚**，推薦的星座以整晚為準，不請求雲量。
- **文字用「今晚」或「那一晚」代入**，不另寫一份。

## Risks / Trade-offs

無。

## Deferred Findings

（審查後填寫）
