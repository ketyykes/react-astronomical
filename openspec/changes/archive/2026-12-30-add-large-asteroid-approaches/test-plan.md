# Test Plan: add-large-asteroid-approaches

## asteroid-approaches

| Test name                    | Scenario  | Assertion                            | Why first        | Tier |
| ---------------------------- | --------- | ------------------------------------ | ---------------- | ---- |
| `large_approaches_match_jpl` | 1999 AN10 | 依時間排列，阿波菲斯和既有的說明一致 | 數字不能錯       | unit |
| `past_approaches_are_hidden` | 已經過去  | 表格與說明都不列；2024 YR4 的答案    | 避免說已過去的事 | unit |
