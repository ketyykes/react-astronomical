# Tasks: add-category-navigation

## 1. 分類登錄與頁尾索引

- [x] 1.1 RED: write test `every_public_page_is_in_one_category`
- [x] 1.2 GREEN: `NAV_CATEGORIES` 與中英文的名稱、說明
- [x] 1.3 RED: write tests `html_links_to_every_public_page`, `page_index_works_without_script`
- [x] 1.4 GREEN: 頁尾的分類索引與沒有 JavaScript 時的「所有頁面」

## 2. 寬螢幕的分類選單與漢堡選單

Depends on: §1

- [x] 2.1 RED: write tests `category_opens_with_mouse_and_keyboard`, `navigation_marks_current_section`
- [x] 2.2 GREEN: 加入 `navigation-menu` 元件並改寫主導覽
- [x] 2.3 RED: write tests `mobile_menu_traps_and_restores_focus`, `mobile_menu_navigates_and_closes`, `mobile_menu_scrolls_on_short_screens`
- [x] 2.4 GREEN: 加入 `sheet` 元件與漢堡選單
- [x] 2.5 RED: write tests `navigation_fits_every_width`, `navigation_keeps_city`
- [x] 2.6 GREEN: 1024px 的切換、三種主題與列印
- [x] 2.7 REFACTOR: 改寫以主要導覽判斷目前單元的 e2e，移除 `NAV_ITEMS`，並量測每頁 JavaScript 的增加量
