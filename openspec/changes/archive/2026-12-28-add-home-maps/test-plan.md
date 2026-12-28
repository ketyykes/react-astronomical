# Test Plan: add-home-maps

## tonight-sky

### Requirement: 太空地圖入口

| Test name                  | Scenario                   | Assertion                                                                                | Why first | Tier |
| -------------------------- | -------------------------- | ---------------------------------------------------------------------------------------- | --------- | ---- |
| `home_links_to_space_maps` | 從首頁進入、各種寬度與主題 | 四個連結保留城市與語言且都開得到；圖片延後載入；320 到 1280 寬每列數量相同、沒有橫向溢出 | 主要流程  | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
