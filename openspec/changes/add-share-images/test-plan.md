# Test Plan: add-share-images

## search-discovery

### Requirement: 分享圖

| Test name                           | Scenario       | Assertion                                                          | Why first          | Tier |
| ----------------------------------- | -------------- | ------------------------------------------------------------------ | ------------------ | ---- |
| `every_public_page_has_share_image` | 每頁都有分享圖 | 走訪公開頁面清單的中英文版本與兩種專頁 → 標籤齊全、圖片 200        | 新增頁面時最容易漏 | e2e  |
| `share_image_matches_page_language` | 語系對應       | `/en/mars` 與 `/mars` 的圖不同，替代文字語系正確                   | 常見疏漏           | e2e  |
| `share_images_meet_size_limits`     | 檔案大小       | 讀取檔案標頭：1200×630，每張 ≤ 90 KB，數量等於公開頁面數乘以語系數 | 平台會拒絕過大的圖 | unit |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
