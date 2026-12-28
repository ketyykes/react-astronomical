# Tasks: add-stargazing-forecast

## 1. 預報與判斷

- [x] 1.1 RED: write tests `forecast_is_cached_per_city`, `stale_forecast_expires`
- [x] 1.2 GREEN: MET Norway 預報的取得、驗證與依城市快取
- [x] 1.3 RED: write tests `night_rating_follows_cloud_rules`, `night_rating_mentions_moonlight`, `night_without_darkness_uses_lowest_sun`
- [x] 1.4 GREEN: 每晚的天色、月光、等級與建議時段

## 2. 觀星預報頁

- [x] 2.1 RED: write tests `stargazing_html_answers_directly`, `stargazing_hours_are_readable`, `stargazing_page_explains_missing_forecast`
- [x] 2.2 GREEN: `/stargazing` 開頭句、三晚逐時圖與來源
- [x] 2.3 RED: write tests `stargazing_faq_has_answers_and_sources`, `stargazing_resource_matches_page`
- [x] 2.4 GREEN: 常見問題、資源登錄、頁面清單與分享圖

## 3. 整合到既有頁面

- [x] 3.1 RED: write tests `home_shows_cloud_forecast`
- [x] 3.2 GREEN: 首頁今晚雲量
- [x] 3.3 RED: write tests `pass_list_shows_cloud_forecast`
- [x] 3.4 GREEN: 太空站過境清單的雲量

## 4. 審查修正

- [x] 4.1 來源變慢時沿用舊預報、月光與兩小時的邊界、整晚全陰的說法，並補上慢來源的測試
