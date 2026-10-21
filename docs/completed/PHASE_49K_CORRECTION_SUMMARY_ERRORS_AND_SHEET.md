# Phase 49K correction — waiting summaries still show red; summaries drawn over the grid

## Model and effort
**Claude Opus 5.5 · Effort: High**
Two defects the owner saw on screen right after 49K. The grid (TREB) cannot be rendered in
tests, so part B rests on reading the code and the TREB API, plus a test against a recording fake
sheet. The owner checks the picture. **Stop, do not work around:** stop if a fix would change any
committed value, or if the cause of B cannot be shown with file:line evidence.

## Context for a fresh session
- Previous: `docs/PHASE_49K_RESULT.md`, `docs/PHASE_49J_RESULT.md`. Template:
  `src/services/__tests__/fixtures/forceIso7500Template.ts`.
- What the owner saw (2026-10-11), Test Data, Force template, Tension panel. Zero inputs were
  0.01 / 0.2 / 0.3, the Job item **Unit was left blank** (shows "Job: —"), and Reporting unit was kN.
  - **A.** Summaries show RED:
    - WORSTN: `'M_CLSN' is not a known column.`
    - CLSN, CLS and LLV: `… has no value because its dependency … does not have a value.` (red)
    - F0CLSN: red, waiting on SUMMARY_F0
    - F0: red (text cut off)

    The expected result: with Unit blank, every row's A, CLS and CLSN are awaiting-input, so these
    summaries must be quiet grey, not red.
  - **B.** The summary rows are drawn ON TOP of Sheet 1. The labels "Highest point F_N", "Relative
    zero", … sit in column A over the section band and the column-heading row ("UUC Run 1", "Std
    Run 1 (mV/V)", …). Below the grid the only tab is **"Sheet 1"**. There is no "Summary" tab.
    The owner has not checked whether the real record page does the same.
- Verified anchors (read 2026-10-11):
  - `src/modules/recorder/formula/evaluator.ts:669-697` `evaluateColumnAggregate`: no rows gives
    awaiting-input. A column absent from EVERY row gives
    ``invalidComputation(`'${column}' is not a known column.`)`` (:696-697).
  - `src/services/recorderTemplateMockup.ts`: a formula cell is written into the row's data only on
    success (`rowData[column] = value`). A failed cell leaves the key absent. So when a formula
    column fails in every filled row, an aggregate over it sees "absent from every row" and reports
    an authoring error. **This is the suspected cause of A.** Confirm it before relying on it.
  - `src/modules/recorder/components/RecordingGrid.tsx`:
    - `tab_bar: hasSummaryFields` (:671-677).
    - `sheet.AddSheet('Summary')` and the label seeding with `sheet_id: summarySheetId` (:719-726).
    - `updateSummaryValues` writes with `sheet_id: summarySheetId` (:1077-1112).
    - The cell resolver treats `Summary!…` as a summary cell (:445-448).
    Why the tab is missing and the rows land on Sheet 1 is **not known**. Finding it is Task 1.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49K_CORRECTION_SUMMARY_ERRORS_AND_SHEET.md — this file
  - src/services/recorderTemplateMockup.ts, src/services/recordCalculationTrace.ts
  - src/modules/recorder/formula/evaluator.ts:660-760 (column aggregates)
  - src/modules/recorder/components/RecordingGrid.tsx (sheet creation, AddSheet, every SetRange /
    ApplyStyle / Merge / header write, updateSummaryValues, updateHeaders)
  - the TREB typings in node_modules/@trebco/treb (AddSheet, ActivateSheet, sheet_id on ranges)
  - src/modules/recorder/components/TestDataRecordPreview.tsx and DirectionPanel.tsx (how they mount the grid)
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

## Task 1 — GATE: show both causes before fixing
  A. Write the test (Task 2a below) first. Run it on today's code and show it RED with the same
     messages the owner saw. Confirm or correct the suspected cause, with file:line.
  B. From the code and the TREB typings, explain with file:line:
     - why no "Summary" tab appears;
     - why the summary labels and values are drawn on Sheet 1;
     - whether this happens on the real record page too, or only in Test Data / DirectionPanel. The
       grid is shared, so say which mount paths are affected.
     If the cause cannot be shown from the code, STOP and report what you found. Do not guess-fix.

## Task 2 — Fix
  a. Summaries (recorderTemplateMockup.ts, and the same rule in recordCalculationTrace.ts):
     - an aggregate over a formula column that FAILED in the filled rows takes that failure's
       kind: awaiting-input stays quiet, invalid-computation stays red;
     - its message names the column, e.g.
       `SUMMARY_WORSTN has no value because M_CLSN has no value in every row yet.`;
     - "'X' is not a known column." stays only for a name that is not a column of the template;
     - blank rows keep being ignored (49K).
     Test (new file src/services/__tests__/phase49kCorrectionSummaryKinds.test.ts), FORCE_TEMPLATE,
     Tension:
       i.   the 10 Excel rows with UUC unit blank: WORSTN, CLSN, CLS and LLV are awaiting-input,
            nothing is invalid-computation, and "is not a known column" appears nowhere. FN, F0 and
            F0CLSN keep their values (they do not read A).
       ii.  the direction ticked, Z1–Z3 typed, no row typed at all: no summary is invalid-computation.
       iii. a genuine invalid-computation in M_CLS (force one via a template copy) stays red in
            WORSTN, and in CLSN, CLS and LLV after it.
       iv.  a summary naming a column the template does not have still gets "is not a known column".
       v.   the full Excel sample with Unit "N": every summary equals the 49I values, and the Force
            commit hash from 49K case g is unchanged.
     The trace gives the same kinds and messages as the cells for i–iii.
  b. Summary sheet (RecordingGrid.tsx only): summary fields appear on their own "Summary" tab, as
     Phase 21 intended, and nothing of theirs is written on Sheet 1, on every screen that mounts
     the grid. Test with a recording fake of the TREB sheet: every summary write targets the Summary
     sheet's id, and no main-grid write (headers, styles, merges, values) targets it.

## Task 3 — Report
Write docs/PHASE_49K_CORRECTION_RESULT.md:
  - pre-work output;
  - test and tsc counts before and after;
  - the Task 1 evidence for A and B;
  - files changed with reasons;
  - full diffs of any existing test changed (only tests asserting the removed red/"not a known
    column" behaviour for a column that exists; anything else failing: STOP);
  - anything in this prompt that proved wrong;
  - owner check steps:
    - Test Data with Unit blank: the summary waits in grey, no red;
    - then Unit N: the guide values appear;
    - below the grid there are two tabs, "Sheet 1" and "Summary"; the summary is only on "Summary",
      and Sheet 1's headings are clean;
    - the same on a draft record page.

## Constraints
  - Touch only: recorderTemplateMockup.ts, recordCalculationTrace.ts, RecordingGrid.tsx, the new
    test file(s), existing tests as allowed above, and the RESULT. evaluator.ts only if Task 1
    shows the fix cannot sit in the mockup (then say why).
  - Do NOT add dependencies. No Firestore, no dev server start/stop, no commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- The RESULT shows A and B explained with file:line, the new tests red-then-green, all tests
  green, tsc 0 errors, and the Force commit hash unchanged.
- In Test Data, with Unit blank, the summary waits quietly with no red. With Unit = N it shows FN
  50, F0 0.06, CLS 2, LLV 0.001. The summary sits on its own "Summary" tab, not on top of Sheet 1.
  The draft record page behaves the same.
