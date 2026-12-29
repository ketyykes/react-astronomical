# Tasks: add-taiwan-sun-spots

## 1. 天際線與時刻

- [x] 1.1 產生資料：`scripts/generate-sun-horizons.ts`、地點與山峰清單、`horizon-data.json`
- [x] 1.2 RED: write tests `horizon_matches_known_peaks`, `sighting_matches_alishan_timetable`, `sighting_matches_museum_at_the_coast`, `summit_sees_the_sun_earlier`
- [x] 1.3 GREEN: `lib/sun-spots/`
- [x] 1.4 RED: write tests `clouds_use_the_same_levels_as_stargazing`, `clouds_only_for_forecast_days`
- [x] 1.5 GREEN: 雲量與判斷

## 2. 頁面

- [x] 2.1 RED: write tests `list_answers_who_sees_it_first`, `list_uses_the_next_sunrise_and_sunset`
- [x] 2.2 GREEN: `/sun/taiwan`；`($lang).sun` 改名為 `_index`
- [x] 2.3 RED: write tests `spot_explains_the_delay`, `spot_defaults_to_the_next_time`, `skyline_shows_where_the_sun_appears`, `spot_lists_the_whole_year`
- [x] 2.4 GREEN: `/sun/taiwan/<地點>`
- [x] 2.5 RED: write tests `list_changes_date`, `spot_page_works`, `unknown_spot_is_not_found`, `sun_page_links_to_spots`
- [x] 2.6 GREEN: 導覽、網站地圖、日出日落頁的連結與互動
- [x] 2.7 VERIFY: 亮色、暗色、夜視、手機與桌機；320px 沒有水平捲動

## 3. 對外

- [x] 3.1 RED: write tests `sun_spots_api_matches_the_page`
- [x] 3.2 GREEN: 公開 API 與 MCP、開發者頁的說明
- [x] 3.3 分享圖

## 4. 審查後的修正

- [x] 4.1 雲量改用總雲量，座標最多四位小數
- [x] 4.2 武嶺改用瞭望臺、外澳改到沙灘上，並寫出附近的差別
- [x] 4.3 從高處往下看的折射，以光線追蹤核對
- [x] 4.4 換地點保留日期、過了午夜換日、同一分鐘的先後
- [x] 4.5 圖上的山名避開時刻
- [x] 4.6 文字：蘭嶼紅頭山、和天文館的差別、核對祝山的方式、頁尾與授權聲明
- [x] 4.7 e2e 不寫死會隨日期改變的答案
