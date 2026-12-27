# Execution Plan: add-meteor-moon-calendar

## Mode

parallel-review

## Units

The tasks.md `##` group is both the parallel lane and the review unit:

- Groups of one batch run side by side; tasks inside a group run one after
  another, one fresh Implementer per RED/GREEN pair (a REFACTOR task is its
  own dispatch)
- One group review (spec compliance + code quality, two sections of a
  single report by a single reviewer) runs once per group, at the group
  boundary (mid-group states are legitimately intermediate and are not
  reviewed)

Groups must satisfy three planning rules:

- Every group ends in a spec-coherent state (no dangling intermediate state
  at the boundary)
- Every group stays within 3 RED/GREEN pairs
- Groups of the same batch share no file and do not depend on each other

## Batch definition

Batches run sequentially; groups within a batch run in parallel.

| Batch | Groups | Rationale                                                    |
| ----- | ------ | ------------------------------------------------------------ |
| 1     | §1, §2 | 流星雨計算與月相頁互不依賴，檔案不重疊                       |
| 2     | §3     | 使用 §1 的計算，並與 §2 都會修改語系登錄、導覽與公開頁面清單 |
| 3     | §4     | 合併時間表需要連到 §3 的專頁                                 |

## Independence proof

### Batch 1

| Group | Depends on | File set                                                                                                                                                                                                                                                                                         |
| ----- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| §1    | (none)     | `apps/web/src/lib/astronomy/meteor-*`                                                                                                                                                                                                                                                            |
| §2    | (none)     | `apps/web/src/lib/astronomy/moon*`, `apps/web/src/components/moon-disc.tsx`, `apps/web/src/routes/($lang).moon/**`, `apps/web/src/routes/($lang)._index/**`, `apps/web/src/locales/{zh-TW,en}/{moon,common,index}.ts`, `apps/web/src/lib/{navigation,site-pages}.ts`, `apps/web/e2e/moon.e2e.ts` |

**File intersection**: (empty)

**Conclusion**: File sets within the batch are disjoint; parallel-safe.

### Batch 2

| Group | Depends on | File set                                                                                                                                                                                                                                                                                     |
| ----- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §3    | §1, §2     | `apps/web/src/routes/($lang).meteor-showers._index/**`, `apps/web/src/routes/($lang).meteor-showers.$id/**`, `apps/web/src/locales/{zh-TW,en}/{meteors,common,index}.ts`, `apps/web/src/lib/{navigation,site-pages}.ts`, `apps/web/src/lib/discovery.test.ts`, `apps/web/e2e/meteors.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe

### Batch 3

| Group | Depends on | File set                                                                                                                                                                                                                                                          |
| ----- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §4    | §3         | `apps/web/src/lib/astronomy/upcoming-events*`, `apps/web/src/lib/calendar-feed*`, `apps/web/src/routes/calendar[.]ics.ts`, `apps/web/src/routes/($lang)._index/**`, `apps/web/src/locales/{zh-TW,en}/{events,home,index}.ts`, `apps/web/e2e/{home,events}.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe

## Per-task contract

Context every dispatched Implementer receives (subagents do not inherit the
main conversation):

- The full text of the task from tasks.md (including the RED + GREEN pair)
- The matching entry in test-plan.md (test name / scenario / assertion / why first / tier)
- The relevant spec.md section (the capability's requirement + scenarios)
- The relevant design.md section (decisions / risks affecting this task)
- For an intermediate-state task: one line naming which later task in the
  group consumes its output, and how
- The group's file set from the Independence proof: touch nothing outside
  it; report BLOCKED if the task cannot be done inside it
- Parallel-safety rules: run only the group's own tests (the orchestrator
  runs the full suite at the wave gate); commit only the group's own files,
  staged by explicit path
- Not given: other groups' tasks; unrelated capability specs

## Per-implementer model assignment

One row per dispatch unit (a RED/GREEN pair, or a REFACTOR task):

| Task      | Model  | Reason                   |
| --------- | ------ | ------------------------ |
| 1.1 + 1.2 | sonnet | 參數表已備妥，公式明確   |
| 1.3 + 1.4 | opus   | 多因素模型需要判斷合理性 |
| 2.1 + 2.2 | sonnet | 明確的日期計算           |
| 2.3 + 2.4 | opus   | 新頁面版面與圖形元件     |
| 3.1 + 3.2 | sonnet | 沿用日月食列表頁的模式   |
| 3.3 + 3.4 | opus   | 圖表與內容組合           |
| 4.1 + 4.2 | sonnet | 合併既有查詢             |
| 4.3 + 4.4 | sonnet | 格式規範明確             |
| 4.5 + 4.6 | sonnet | 首頁單一區塊             |

Upgrade rules:

- Context gap → add context, redispatch with the **same model**
- Reasoning gap → **upgrade model**
- Task too large → split
- Plan itself is wrong → escalate to a human

## Reviewer roles

### Group Reviewer

- **default_model**: `opus`
- **rationale**: one reviewer covers both spec compliance and code quality
  in a single pass; the strongest model keeps spec deviations from being
  buried under quality nits, and halves the reviewer dispatches per group
- **Reviews**: one group's diff — everything changed inside the group's
  file set since the batch started; returns one report with two sections
  in this order. Every finding carries a severity tag (see Review
  findings), belongs to exactly one section, and names the task number(s)
  it concerns. Group Reviewers of one batch are dispatched in parallel
- **Section A — Spec compliance checklist**:
  - [ ] Every spec requirement of this group's capability has matching
        implementation?
  - [ ] Did the implementation do anything the spec did not ask for (over-engineering)?
  - [ ] Does each RED test correspond to the correct Scenario?
  - [ ] Is every intermediate state inside the group consumed by the
        group's end (nothing left dangling)?
  - Never comments on naming / structure / quality here (Section B territory)
- **Section B — Code quality checklist**:
  - [ ] Naming is clear and consistent with existing style?
  - [ ] Any duplication (DRY), including between this group's tasks?
  - [ ] Edge cases handled?
  - [ ] Error handling is reasonable?
  - [ ] Magic numbers / strings extracted?
  - [ ] Readability?
  - Never re-litigates whether the spec is right here (Section A territory)
- **REFACTOR-only group**: Section B only; Section A states "no
  spec-visible change"
- **Out of scope**: other groups' code (cross-group observations belong to
  the Final Code Reviewer)

### Final Code Reviewer (integration)

- **default_model**: `opus`
- **rationale**: cross-group integration review has to hold the whole change
  in view; the strongest model pays off here
- **Review checklist**:
  - [ ] Naming and patterns consistent across groups?
  - [ ] Duplicated logic introduced by separate groups that should be unified?
  - [ ] Does the combined diff stay within the proposal's scope?
  - [ ] Full test suite green on the final state?
- **Also receives**: design.md's `## Deferred Findings` list; gives a
  verdict per entry (stands / resolved / false positive). Verdicts are
  not findings and trigger no fix round
- **Never reviews**: single-group spec compliance or quality details
  beyond those verdicts (the group review already covered those)

## Review findings

The contract every reviewer (group review / Final review) reports against.
The orchestrator pastes this section into every reviewer dispatch.

### Severity scale (exactly one tag per finding)

- `high`: spec requirement missing or violated; wrong behavior; a RED test
  that does not map to its Scenario; data loss, security, or crash path
- `medium`: partial coverage; scope creep; unhandled edge case; duplication
  that will diverge; misleading naming or error handling
- `low`: style, readability, cosmetic, optional improvement

### Pass rule

- k = fix rounds already used for this group (both sections share it;
  every group keeps its own k)
- First review (k = 0): passes only with zero findings of any severity in
  either section; a low-only list still triggers fix round 1
- Re-review (k ≥ 1): passes with zero `medium` / `high` findings in either
  section; leftover `low` findings are recorded (design.md
  `## Deferred Findings`, round k), never fixed on their own

### Fix budget

- 3 fix rounds per group, shared by Section A and Section B;
  Final review: 3 rounds total
- Round 1 fixes every finding → the highest tier assigned to the affected
  tasks; rounds 2-3 fix `medium` / `high` (`low` optional) → one tier up,
  then the strongest tier
- Failed groups of one batch are fixed in parallel, each inside its own
  file set; a fix that needs a file outside the set is dispatched alone
  after the parallel fixers have reported
- A re-review receives the previous round's findings and marks each one
  resolved / unresolved first; new findings count against the same budget
- Budget exhausted with `medium` / `high` remaining → recorded under
  design.md `## Deferred Findings`, review treated as passed-with-deferred,
  apply proceeds. There is never a 4th round.

## Failure policy

When a group fails (a unit still BLOCKED after the upgrade rules, or a
failed wave gate pinned on the group):

- **abort batch**: stop the whole batch immediately; rollback already-committed parts.
- **continue others**: mark the failed group BLOCKED; let the other groups
  run on through review and fixes; revisit at batch end.
- **rollback all**: revert every commit made within the batch; redispatch the entire batch.

**Default**: continue others — independent failures should not block
independent progress.

## Wave gate

Applied by the orchestrator after every implement wave and every fix wave,
while no subagent is running:

1. Read each subagent's report.
2. Check whether any subagent touched a file outside its group's file set.
3. Run the full test suite.

## Escalation

- Fix rounds are bounded by the Review findings budget above; model upgrades
  happen per round, never as "one more try" past round 3
- Section A's judgment is inconsistent (e.g., flips verdicts between rounds
  on unchanged code) → escalate to main conversation for spec clarification
  by a human
- Section B vs. Implementer style disagreements → existing codebase style wins
- Any review BLOCKED for over 30 minutes → escalate to a human
