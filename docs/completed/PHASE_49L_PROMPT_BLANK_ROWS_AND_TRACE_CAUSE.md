# Phase 49L — untouched rows show nothing; View calculation names the real missing input

## Model and effort
**Claude Opus 5.5 · Effort: High**
This changes the calculator's per-row results and the Calculation Trace, which the record page,
Test Data and commit all touch. Values of rows that hold data must not move. Only blank rows
change (to "nothing"), and only the trace's explanation of a waiting or failed cell changes.
**Stop, do not work around:** stop if any committed value or commit refusal would change for a
row that holds data.

## Context for a fresh session
- Found in `docs/completed/PHASE_49K_RESULT.md` ("Still open") and
  `docs/completed/PHASE_49K_CORRECTION_RESULT.md` ("Still open"):
  1. A new draft's untouched starting rows are stored as `{}`. Their formula cells show red ⚠
     `'M_PT' is not a known column.` until the grid re-sends them with null keys. A blank row that
     has null keys shows quiet waiting, except DT, which reads only temperatures and shows a
     value.
  2. View calculation on a ROW cell can disagree with the grid. With the Job item Unit blank, the
     grid shows M_CLSN grey ("has no value because its dependency 'M_CLS'…"), while its View
     calculation shows red `'M_CLS' is not a known column.` The trace's row nodes keep the
     evaluator's raw errors and never get the cells' cascade rule.
- Owner decisions (2026-10-12):
  - **L1** A wholly blank row (nothing typed or picked: `isRowEmpty`) shows NOTHING in its formula
    cells. No value, no error, no warning, and no exception for DT. This holds whether the row
    is stored as `{}` or with null keys.
  - **L2** View calculation on a waiting cell is grey like the grid, and it names the ROOT cause:
    the input actually missing, in words the technician knows (e.g. "Unit in the Job item",
    "UUC Run 1 (row 2)", "Tension Run 1 start", "Zero after Run 1", "Standard not selected in
    this row"), not just the column before it. A genuine error (red) names the column whose own
    formula failed, with its message.
  - **L3** Do this before Stage 3.
- Verified anchors (read 2026-10-12):
  - `src/services/recorderTemplateMockup.ts`:
    - `isRowEmpty` (:72) is the one definition of a blank row (commit uses it).
    - `resolveRowFailure` (:252) and `mergeFailureKind` (:286) are exported and give the cells'
      cascade rule.
    - `evaluateMockup` (:305) evaluates every row, blank ones included.
  - `src/services/recordCalculationTrace.ts:642` `traceRecord`.
  - `src/modules/recorder/components/CalculationTraceModal.tsx:121-123` prints
    `[awaiting input | invalid] <message>` for a node with an error.
  - `src/modules/recorder/components/RecordingGrid.tsx:863-880`: an invalid-computation cell
    gets `INVALID_COMPUTATION_STYLE` (red), and awaiting-input is quiet.
  - Consumers of per-row results: `RecordEntryPage.tsx:397` and `DirectionPanel.tsx:204`
    (`findConversionFailures`), the grid's `updateComputedValues` and `updateHeaders`, and commit
    (which already drops blank rows).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49L_PROMPT_BLANK_ROWS_AND_TRACE_CAUSE.md — this file
  - src/services/recorderTemplateMockup.ts (isRowEmpty, resolveRowFailure, evaluateMockup)
  - src/services/recordCalculationTrace.ts
  - src/modules/recorder/components/CalculationTraceModal.tsx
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

## Task 1 — GATE: list the consumers, then tests first
  a. List every place that reads per-row results or their errors (start from the consumers
     above). For each, say what changes when a blank row's cells become "nothing". Stop if any of
     them would change a commit decision or a value for a row that holds data.
  b. Write src/services/__tests__/phase49lBlankRowsAndTraceCause.test.ts BEFORE changing code.
     Show cases i–iii RED on today's code, then green after Task 2.
     i.   FORCE_TEMPLATE, Tension, 2 real rows plus 3 rows stored as `{}` and 2 rows with
          null keys: every formula cell of the 5 blank rows is `{ value: null }` with no error,
          DT included. The 2 real rows and every summary equal the same 2 rows alone.
     ii.  Job item Unit blank: View calculation (traceRecord) of row 1's M_CLSN, M_CLS and M_A is
          awaiting-input, not invalid, and names the root cause "Unit in the Job item"
          (UUC_TO_N). The kinds equal the grid cells' kinds for every row cell.
     iii. UUC Run 1 blank in row 1: the trace of row 1's M_Q1, M_QM, M_CLS and M_U names
          "UUC Run 1 (row 1)" as the root cause. With several inputs missing, all of them are
          listed once each.
     iv.  A genuine error (force one in M_F1 via a template copy): the trace is red, names M_F1
          and its own message, and every cell after it is red too (as the grid is).
     v.   Blank row: the trace of one of its cells says the row has no data yet (quiet).
     vi.  The Force commit hash from 49K case g is unchanged.

## Task 2 — The change
  1. recorderTemplateMockup.ts: for a row where isRowEmpty is true, do not evaluate its formula
     cells. Give each one `{ value: null }` (L1). Rows that hold data are evaluated exactly as now.
  2. recordCalculationTrace.ts:
     - row-cell nodes get the same cascade rule as the cells (resolveRowFailure), so trace and
       grid always agree on kind;
     - add the root causes to a waiting or failed cell's trace: the missing inputs (typed
       columns with row number, ENV rounds by their round label, DIR_IN by input label, REC by
       checkbox label, UUC_RES/UUC_TO_N as "Resolution / Unit in the Job item", REPORT_TO_N as
       "Reporting unit", STD_* as "Standard not selected in this row") or, for red, the column
       whose own formula failed;
     - a blank row's cell traces as "This row has no data yet.".
  3. CalculationTraceModal.tsx: at the top of a waiting or failed trace, one line,
     "Waiting for: <causes>" (grey) or "Error in <column>: <message>" (red). Keep the existing tree
     below it unchanged.

## Task 3 — Report
Write docs/PHASE_49L_RESULT.md:
  - pre-work output;
  - the Task 1a consumer list;
  - test and tsc counts before and after;
  - the red-then-green evidence;
  - files changed with reasons;
  - full diffs of any existing test changed (see Constraints);
  - anything in this prompt that proved wrong;
  - owner check steps:
    - open a NEW draft or Test Data: the blank rows show nothing;
    - leave the Job item Unit blank, type a row, click a waiting cell → View calculation: grey,
      "Waiting for: Unit in the Job item";
    - type the Unit: values appear.

## Constraints
  - Touch only: recorderTemplateMockup.ts, recordCalculationTrace.ts, CalculationTraceModal.tsx,
    the new test file, existing tests as allowed below, and the RESULT.
  - Existing tests may be changed ONLY where they assert the old behaviour removed here:
    - errors or values in a wholly blank row;
    - a trace row node whose kind or message differs from the cell's.
    List each, with its full diff. Any other failing test: STOP.
  - Do NOT add dependencies. No Firestore, no dev server start/stop, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_49L_RESULT.md` shows the new tests red-then-green, all tests green, tsc 0 errors,
  and the Force commit hash unchanged.
- On a new draft or in Test Data, blank rows show nothing. With the Job item Unit blank, clicking a
  waiting cell's View calculation shows grey "Waiting for: Unit in the Job item".
