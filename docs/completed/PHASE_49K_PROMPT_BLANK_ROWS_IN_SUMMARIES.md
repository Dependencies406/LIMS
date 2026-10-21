# Phase 49K — blank rows do not hold up summaries on screen; a waiting summary is not a red error

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is a small change inside the calculator (`evaluateMockup`), but the record page, Test Data,
commit and the trace all call it. Summary values for rows that hold data must not move by one
digit. Only blank rows stop counting, and only the error text and kind for a waiting dependency
change. **Stop, do not work around:** stop if any committed or commit-time value would change.

## Context for a fresh session
- Found in Phase 49J (`docs/PHASE_49J_RESULT.md`, "One design choice…" and "Found on the way").
  With the Force template, a draft holding fewer points than grid rows has blank rows.
  `SUMMARY_WORSTN = col_max(M_CLSN)` then waits, and the summaries that read it (CLSN, CLS, LLV)
  show the red error `'SUMMARY_WORSTN' is not a known summary field.` until the blank rows are
  deleted. Commit already drops blank rows, so committed values are right. Only the screen is wrong.
- Owner decision (2026-10-11): on screen, wholly blank rows must be ignored by summaries, the same
  way commit ignores them. A summary waiting on another summary must show as waiting (quiet grey),
  never as a red "not a known summary field".
- Verified anchors (read 2026-10-11):
  - `src/services/recorderTemplateMockup.ts:67` `isRowEmpty(template, row)`: every non-formula
    column empty. This is the ONE definition of a blank row, used by commit
    (`calibrationRecordService.ts:455-457` and `:1229-1231`) and the trace
    (`recordCalculationTrace.ts:436`).
  - `recorderTemplateMockup.ts:215` `evaluateMockup`:
    - Pre-row summaries (Phase 49G) already use only filled rows (`:273`).
    - Every row is evaluated and pushed to `rowDataForSummary` (:298, :345). This includes blank rows.
    - The remaining summaries are evaluated over `rowDataForSummary` (:356-366). A failed one is
      left out of `summaryValues` (:367-369).
    - Report blocks also read `rows: rowDataForSummary` (:418).
  - `src/modules/recorder/formula/evaluator.ts:502-503`: a summary-context read of a name missing
    from `summary` throws ``invalidComputation(`'${name}' is not a known summary field.`)``.
  - `recorderTemplateMockup.ts:173-213` `resolveRowError`: the existing pattern that turns
    "dependency failed" into the dependency's own KIND, with the message
    `<x> has no value because its dependency '<dep>' does not have a value.` (ADR-010: never upgraded
    or downgraded).
  - Callers of `evaluateMockup`: `recordRecalculation.ts:77` (record page, Test Data),
    `calibrationRecordService.ts:464` and `:1241` (commit, which already passes only non-blank rows),
    and the dead `MockupHarness` (`RecorderTemplateBuilderPage.tsx:2972`).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49K_PROMPT_BLANK_ROWS_IN_SUMMARIES.md — this file
  - src/services/recorderTemplateMockup.ts — isRowEmpty, resolveRowError, evaluateMockup
  - src/modules/recorder/formula/evaluator.ts:480-510 — the SUMMARY_ name resolution
  - src/services/__tests__/fixtures/forceIso7500Template.ts and forceIso7500Excel.ts
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Record counts with `npx vitest run` and `npx tsc --noEmit`.

## Task 1 — GATE: tests first
Create src/services/__tests__/phase49kBlankRowsInSummaries.test.ts. Write it BEFORE changing code,
run it, and show that cases a and b FAIL on today's code. Then make the change (Task 2) and show
everything green.
  a. FORCE_TEMPLATE, Tension, with the 10 Excel rows (EXCEL fixture) plus 3 wholly blank rows, run
     through recalculateRecord. Every summary (FN, F0, F0CLSN, WORSTN, CLSN, CLS, LLV) equals the
     result WITHOUT the blank rows. CLS = 2 and LLV = 0.001.
  b. The same, with one real row left half-filled (U1 blank). WORSTN waits (awaiting-input). CLSN,
     CLS and LLV are awaiting-input, with the message
     `… has no value because its dependency 'SUMMARY_WORSTN' does not have a value.`
     None of them is invalid-computation, and the text "is not a known summary field" appears nowhere.
  c. If the upstream summary failed as invalid-computation (a genuine error), the summaries that
     read it are invalid-computation too (the kind passes through unchanged, as in resolveRowError).
  d. A summary that names a field the template does not have still gets
     "'SUMMARY_X' is not a known summary field." (unchanged).
  e. Blank rows still appear in the per-row results. Their formula cells are awaiting-input, as
     today.
  f. A template without directions and a template with report blocks: summaries and block values
     ignore wholly blank rows. Values over filled rows are unchanged.
  g. The commit result for the Force sample (both directions) is byte-identical before and after
     the change. Record the JSON of the stored values before the change and compare after.

## Task 2 — The change (recorderTemplateMockup.ts only)
  1. Summaries after the rows, and report blocks, read only the rows where
     `!isRowEmpty(template, rawRow)`, the same set the pre-row summaries already use. The per-row
     results array keeps every row.
  2. When a summary fails, remember its kind (as failedSummaries does for rows). When a later
     summary then fails only because it reads that one, give it that kind and the message
     `<FIELD> has no value because its dependency 'SUMMARY_<dep>' does not have a value.`
     Do this in recorderTemplateMockup.ts, as resolveRowError does for rows. Do not change
     evaluator.ts.
  Nothing else changes: not the validator, not commit, not the trace, not any screen.

## Task 3 — Report
Write docs/PHASE_49K_RESULT.md:
  - pre-work output;
  - test and tsc counts before and after;
  - the Task 1 red-then-green evidence;
  - the commit-JSON comparison from case g;
  - files changed with reasons;
  - full diffs of any existing test changed (see Constraints);
  - anything in this prompt that proved wrong;
  - owner check steps: on the record page and in Test Data, type the 2 kN and 50 kN rows and leave
    extra blank rows. FN, F0, CLS and LLV show the guide values. No red "not a known summary
    field" appears.

## Constraints
  - Touch ONLY src/services/recorderTemplateMockup.ts, the new test file, and the RESULT.
  - Do NOT modify existing tests, with one exception. A test that asserts the OLD behaviour this
    phase removes may be changed, and only to the new behaviour. The old behaviours are: a wholly
    blank row holding a summary at awaiting, or "not a known summary field" for a field that
    exists. List every such test with its full diff. Any other failing test: STOP.
  - Do NOT add dependencies. No Firestore, no dev server start/stop, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_49K_RESULT.md` shows the new test red-then-green, all tests green, tsc 0 errors,
  and the Force commit result byte-identical before and after.
- You type the 2 kN and 50 kN rows in Test Data (or a draft record) with blank rows left over.
  FN 50, F0 0.06, CLS 2 and LLV 0.001 show without deleting the blank rows, and no red "not a known
  summary field" appears.
