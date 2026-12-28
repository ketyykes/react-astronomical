# Test Plan: add-birthday-sky

## birthday-sky

### Requirement: 生日輸入

| Test name                            | Scenario                 | Assertion                                                              | Why first            | Tier |
| ------------------------------------ | ------------------------ | ---------------------------------------------------------------------- | -------------------- | ---- |
| `birthday_is_validated_in_city_time` | 日期無效                 | `1995-02-30`、`1899-12-31`、明天、`abc` 皆無效；以城市時區判斷今天     | 時區邊界最容易錯     | unit |
| `submitting_birthday_updates_url`    | 送出生日                 | 填表送出 → 網址帶參數、結果出現、重新載入相同；停用 JavaScript 也可用  | 主要流程             | e2e  |
| `birthday_page_starts_empty`         | 尚未輸入                 | HTML 有說明與表單，沒有結果區塊                                        | 首次造訪的畫面       | e2e  |
| `invalid_birthday_is_explained`      | 日期無效、修正錯誤後送出 | 直接開啟無效網址 → 200、說明範圍、表單仍在；改成有效日期後點一次就送出 | 分享的網址可能被改壞 | e2e  |

### Requirement: 出生那晚的星空

| Test name                                      | Scenario                     | Assertion                                                                                             | Why first        | Tier |
| ---------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------- | ---- |
| `birth_night_uses_nine_pm_or_darkness`         | 顯示當晚星空、天還沒暗       | 台北 1995-08-17 為當地 21:00；倫敦六月晚於 21:00 且太陽低於 −6 度；台灣日光節約時間期間仍為當地 21:00 | 時區與高緯度     | unit |
| `birth_sun_constellation_uses_real_boundaries` | 太陽所在的星座               | 12 月 5 日為蛇夫座、8 月 17 日為獅子座                                                                | 與占星不同是重點 | unit |
| `birthday_result_describes_sky`                | 顯示當晚星空、太陽所在的星座 | HTML 句子有日期、星期、月相、比例與太陽星座                                                           | 直接回答         | e2e  |

### Requirement: 行星上的年齡

| Test name                            | Scenario         | Assertion                                                       | Why first  | Tier |
| ------------------------------------ | ---------------- | --------------------------------------------------------------- | ---------- | ---- |
| `planet_ages_follow_orbital_periods` | 行星年齡、剛出生 | 11,688 天 → 火星 17.0、木星 2.7；0 天全為 0；下一次生日晚於現在 | 定義正確性 | unit |

### Requirement: 生日星

| Test name                            | Scenario             | Assertion                                                  | Why first          | Tier |
| ------------------------------------ | -------------------- | ---------------------------------------------------------- | ------------------ | ---- |
| `birthday_star_is_nearest_below_age` | 找到生日星、年紀太小 | 26 歲為織女星；2 歲為尚未走完的南門二；0 到 120 歲都有結果 | 邊界               | unit |
| `birthday_star_is_visible_from_city` | 所選城市看不到       | 任一城市選出的星最高仰角 ≥ 10 度                           | 倫敦看不到南天的星 | unit |

### Requirement: 分享結果

| Test name                        | Scenario | Assertion                                             | Why first    | Tier |
| -------------------------------- | -------- | ----------------------------------------------------- | ------------ | ---- |
| `copy_link_announces_success`    | 複製連結 | 剪貼簿為目前網址，狀態文字出現                        | 分享流程     | e2e  |
| `birthday_result_is_not_indexed` | 標準網址 | canonical 為 `/birthday`、`noindex`；沒有參數時可收錄 | 保護個人日期 | e2e  |

### Requirement: 生日星空資料

| Test name                        | Scenario           | Assertion                            | Why first    | Tier |
| -------------------------------- | ------------------ | ------------------------------------ | ------------ | ---- |
| `birthday_resource_matches_page` | 代理查詢、參數錯誤 | API 數值與 HTML 一致；缺少日期為 400 | 人與代理一致 | e2e  |

### Requirement: 生日星空常見問題

| Test name                              | Scenario       | Assertion            | Why first      | Tier |
| -------------------------------------- | -------------- | -------------------- | -------------- | ---- |
| `birthday_faq_has_answers_and_sources` | 常見問題附來源 | 每題有答案段落與連結 | 供答案引擎引用 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
