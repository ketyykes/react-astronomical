# Test Plan: improve-loading-stability

## site-shell

### Requirement: 載入穩定

| Test name                             | Scenario     | Assertion                                                    | Why first                  | Tier |
| ------------------------------------- | ------------ | ------------------------------------------------------------ | -------------------------- | ---- |
| `hashed_assets_are_cached_for_a_year` | 靜態檔快取   | `_headers` 只對 `/assets/*` 設定一年快取；部署後以 curl 確認 | 設定錯誤不會有任何錯誤訊息 | unit |
| `late_font_does_not_shift_layout`     | 字型較晚載入 | 手機寬度延後字型 1 秒：多個頁面的累計位移 < 0.1              | 重現線上問題               | e2e  |

## launch-schedule

### Requirement: 補抓資料時版面穩定

| Test name                                     | Scenario             | Assertion                                                         | Why first        | Tier |
| --------------------------------------------- | -------------------- | ----------------------------------------------------------------- | ---------------- | ---- |
| `browser_loaded_launches_do_not_shift_layout` | 補上資料、拿不到資料 | 延後來源回應：位移 < 0.1；回 429 或停用 JavaScript 時沒有預留高度 | 線上每次都會遇到 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
