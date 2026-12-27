# Tasks: add-site-foundation

## 1. 觀測城市與測試基礎

- [x] 1.1 RED: write tests `every_city_has_valid_coordinates_time_zone_and_names`, `resolve_city_returns_matching_city`, `resolve_city_falls_back_to_taipei`
- [x] 1.2 GREEN: 讓根目錄 `vp test` 解析 `@/`；安裝 `astronomy-engine` 與 `@fontsource/b612`；新增 `lib/cities.ts` 與兩種語系的 `cities.ts`；在 `common.ts` 加入 `site`（名稱、標語）

## 2. 今晚天象計算

Depends on: §1

- [x] 2.1 RED: write tests `evening_visit_uses_current_night`, `after_midnight_visit_stays_in_same_night`, `morning_visit_uses_upcoming_night`, `taipei_sunset_matches_reference`, `london_midsummer_has_no_astronomical_night`, `full_moon_is_named_and_fully_lit`, `lists_planets_visible_from_taipei`, `excludes_planets_below_ten_degrees`
- [x] 2.2 GREEN: 新增 `lib/astronomy/tonight.server.ts` 的 `getTonight()`
- [x] 2.3 RED: write tests `chart_uses_current_time_at_night`, `chart_uses_tonight_during_daytime`, `chart_keeps_all_objects_inside_circle`
- [x] 2.4 GREEN: 加入精簡星表與授權聲明，新增 `lib/astronomy/sky-chart.server.ts` 的 `getSkyChart()`

## 3. 探索檔案

Depends on: §1

- [x] 3.1 RED: write tests `sitemap_lists_public_pages_in_each_locale`, `robots_disallows_private_pages_and_links_sitemap`, `llms_text_describes_public_pages`
- [x] 3.2 GREEN: 新增 `lib/site-pages.ts` 與 `sitemap.xml`、`robots.txt`、`llms.txt` 三個資源路由

## 4. 全站框架與主題

Depends on: §1

- [x] 4.1 RED: write tests `theme_follows_system_by_default`, `theme_choice_survives_reload`, `text_contrast_meets_aa_in_both_themes`
- [x] 4.2 GREEN: 在 `globals.css` 套用設計權杖與 B612 字型，新增主題切換元件並設定 `ThemeProvider`
- [x] 4.3 RED: write tests `pages_show_header_and_footer`, `english_brand_links_to_english_home`, `not_found_page_keeps_shell`, `skip_link_moves_focus_to_main`, `page_fits_small_screen`
- [x] 4.4 GREEN: 新增頁首、頁尾與跳至主要內容連結，移入 `Layout`，錯誤頁沿用框架

## 5. 今晚天空首頁

Depends on: §2, §3, §4

- [x] 5.1 RED: write tests `build_meta_creates_absolute_canonical_and_alternates`, `home_head_ignores_city_in_canonical`, `english_home_has_english_metadata`, `home_has_website_json_ld`
- [x] 5.2 GREEN: 新增 `lib/seo.ts` 的 `buildMeta()`，root loader 提供 origin，首頁輸出中繼資料與 JSON-LD
- [x] 5.3 RED: write tests `home_html_contains_tonight_summary`, `sky_chart_has_accessible_name`, `night_band_is_decorative`, `planet_labels_stay_inside_chart`，並把 `i18n.e2e.ts` 的 Hello World 檢查改為新首頁內容
- [x] 5.4 GREEN: 以 `getTonight()` 與 `getSkyChart()` 完成首頁的星圖、摘要、日月時刻與行星清單
- [x] 5.5 RED: write tests `selecting_city_updates_url_and_content`, `city_form_works_without_javascript`, `language_switch_keeps_city`
- [x] 5.6 GREEN: 新增城市選單元件
