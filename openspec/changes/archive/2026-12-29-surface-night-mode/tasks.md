# Tasks: surface-night-mode

## 1. 主選單與標誌

- [x] 1.1 RED: write test `click_after_hover_keeps_menu_open`
- [x] 1.2 GREEN: 主選單攔住滑過展開後的第一次點擊
- [x] 1.3 RED: write test `brand_link_keeps_city`
- [x] 1.4 GREEN: 品牌連結改用 `useCityPath`

## 2. 夜視模式的入口

- [x] 2.1 RED: write tests `home_offers_night_mode_after_dark`, `leaving_night_mode_restores_theme`, `night_button_hidden_without_script`
- [x] 2.2 GREEN: `use-night-mode.ts`、共用按鈕、中英文文字、首頁，並讓主題選單透過同一個 hook 切換
- [x] 2.3 RED: write test `mobile_menu_toggles_night_mode`
- [x] 2.4 GREEN: 漢堡選單最上方的按鈕

## 3. 主題選單與瀏覽器介面

Depends on: §2

- [x] 3.1 RED: write test `theme_controls_are_easy_to_tap`
- [x] 3.2 GREEN: 按鈕與選項的大小、夜視的圖示
- [x] 3.3 RED: write test `night_mode_colors_browser_chrome`
- [x] 3.4 GREEN: 行內腳本與切換主題時的 `theme-color`
- [x] 3.5 REFACTOR: 更新 `DESIGN.md` 的按鈕說明與衍生的 `.impeccable/design.json`
