# Execution Plan: clarify-tonight-visibility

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

| Batch | Groups | Rationale                              |
| ----- | ------ | -------------------------------------- |
| 1     | §1     | 結論依賴修正後的時段                   |
| 2     | §2     | 建立共用的計算、元件與文字             |
| 3     | §3     | 兩頁使用 §2 的元件，且共用一致性的測試 |
| 4     | §4     | 收尾的量測要在三頁完成之後             |

## Independence proof

### Batch 1

| Group | Depends on | File set                                                                                                                                                                                           |
| ----- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §1    | (none)     | `apps/web/src/lib/astronomy/stargazing*`, `apps/web/src/lib/agent/resources/stargazing.server.ts`, `apps/web/src/locales/*/{stargazing,developers}.ts`, `apps/web/e2e/{stargazing,api,mcp}.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 2

| Group | Depends on | File set                                                                                                                                                                                                                                                                                                                                          |
| ----- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §2    | §1         | `apps/web/src/lib/astronomy/tonight-outlook*`, `apps/web/src/lib/astronomy/planets.server.ts`, `apps/web/src/components/tonight-outlook*`, `apps/web/src/locales/*/{tonight,home}.ts`, `apps/web/src/locales/{index,all.server}.ts`, `apps/web/src/locales/texts/tonight.ts`, `apps/web/src/routes/($lang)._index/**`, `apps/web/e2e/home.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 3

| Group | Depends on | File set                                                                                                                                                                                                                                                             |
| ----- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §3    | §2         | `apps/web/src/routes/($lang).planets/**`, `apps/web/src/routes/($lang).constellations._index/**`, `apps/web/src/lib/astronomy/{planets,tonight-outlook}*`, `apps/web/src/locales/*/{planets,constellations}.ts`, `apps/web/e2e/{planets,constellations,home}.e2e.ts` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

### Batch 4

| Group | Depends on | File set                                                                                                                                                 |
| ----- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §4    | §3         | `apps/web/src/locales/*/milky-way*`, `apps/web/src/routes/($lang).milky-way/**`, `apps/web/e2e/milky-way.e2e.ts`, `DESIGN.md`, `.impeccable/design.json` |

**File intersection**: 只有一組，不適用

**Conclusion**: parallel-safe.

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

| Task      | Model | Reason                             |
| --------- | ----- | ---------------------------------- |
| 1.1 – 1.3 | opus  | 判斷規則影響四個頁面與公開 API     |
| 2.1 – 2.6 | opus  | 時刻與雲量的組合多，中英文都要通順 |
| 3.1 – 3.6 | opus  | 兩頁改寫開頭，並要與首頁一致       |
| 4.1 – 4.3 | opus  | 用詞與量測需要對照前面三組的結果   |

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
