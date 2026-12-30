# Execution Plan: add-taiwan-stargazing-spots

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                       |
| ----- | ------ | ------------------------------- |
| 1     | §1     | 頁面與 API 都用到這些資料       |
| 2     | §2     | 新頁面與連結                    |
| 3     | §3     | API、網站地圖與分享圖引用新頁面 |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。
