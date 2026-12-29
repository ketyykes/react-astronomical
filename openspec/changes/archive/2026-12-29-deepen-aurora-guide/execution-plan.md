# Execution Plan: deepen-aurora-guide

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit.

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                   |
| ----- | ------ | --------------------------- |
| 1     | §1     | 頁面與 API 都依賴判斷與資料 |
| 2     | §2     | 文字與格式由頁面決定        |
| 3     | §3     | API 引用頁面的資料與說明    |

## Independence proof

每一批只有一組，沒有同時修改同一個檔案的可能。

### Batch 1

| Group | Depends on | File set                                                                                                                       |
| ----- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| §1    | (none)     | `apps/web/src/lib/aurora/**`, `apps/web/src/lib/astronomy/stargazing.server.ts`, `apps/web/scripts/generate-aurora-climate.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 2

| Group | Depends on | File set                                                                                                                                        |
| ----- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| §2    | §1         | `apps/web/src/routes/($lang).aurora/**`, `apps/web/src/components/{query-select,city-picker}.tsx`, `apps/web/src/locales/**`, `apps/web/e2e/**` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 3

| Group | Depends on | File set                                                                                             |
| ----- | ---------- | ---------------------------------------------------------------------------------------------------- |
| §3    | §2         | `apps/web/src/lib/agent/**`, `apps/web/src/locales/*/{developers,share}.ts`, `apps/web/public/og/**` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.
