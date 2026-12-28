# Test Plan: add-home-experiments

## tonight-sky

### Requirement: 首頁的實驗入口

| Test name                            | Scenario                                       | Assertion                                                              | Why first    | Tier |
| ------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------------------- | ------------ | ---- |
| `home_lists_same_experiments_as_lab` | 從首頁進入實驗、與實驗室頁一致、不拖慢首次畫面 | 兩頁的實驗名稱與順序相同；點黑洞可前往並保留城市；圖片為 lazy 且有寬高 | 清單容易分歧 | e2e  |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form (avoid `test_1`, `it_works`)
