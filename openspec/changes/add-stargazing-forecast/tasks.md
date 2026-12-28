# Tasks: add-stargazing-forecast

## 1. 預報與判斷

- [ ] 1.1 RED: write tests `forecast_is_cached_per_city`, `stale_forecast_expires`
- [ ] 1.2 GREEN: MET Norway 預報的取得、驗證與依城市快取
- [ ] 1.3 RED: write tests `night_rating_follows_cloud_rules`, `night_rating_mentions_moonlight`, `night_without_darkness_uses_lowest_sun`
- [ ] 1.4 GREEN: 每晚的天色、月光、等級與建議時段

## 2. 觀星預報頁

- [ ] 2.1 RED: write tests `stargazing_html_answers_directly`, `stargazing_hours_are_readable`, `stargazing_page_explains_missing_forecast`
- [ ] 2.2 GREEN: `/stargazing` 開頭句、三晚逐時圖與來源
- [ ] 2.3 RED: write tests `stargazing_faq_has_answers_and_sources`, `stargazing_resource_matches_page`
- [ ] 2.4 GREEN: 常見問題、資源登錄、頁面清單與分享圖

## 3. 整合到既有頁面

- [ ] 3.1 RED: write tests `home_shows_cloud_forecast`
- [ ] 3.2 GREEN: 首頁今晚雲量
- [ ] 3.3 RED: write tests `pass_list_shows_cloud_forecast`
- [ ] 3.4 GREEN: 太空站過境清單的雲量
