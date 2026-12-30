# Execution Plan: add-future-missions

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale        |
| ----- | ------ | ---------------- |
| 1     | §1     | 頁面最重要的答案 |
| 2     | §2     | 改到同一個頁面檔 |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。
