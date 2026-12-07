# Phase 88C4 correction — Test 49J starting-row expectation; Summary tab holds 4 columns, not 2

## Model and effort
**Claude Opus 5 · Effort: Maximum**
Two parts. The first is a one-line, owner-approved test expectation change. The second has an unknown cause. The
planner measured, in Chrome, that a Summary tab is 4 columns wide when it should be 2. It is not known whether 88C4
made this happen or whether it was there before. `RecordingGrid.tsx` serves every Record page, every Test Data page
and every direction panel. A wrong guess here can make TREB pad the sheet again (Phase 82). Task 2 is a gate: if the
cause cannot be proven from source, STOP after Task 2 and change no code for it.

## Context for a fresh session
- Phase RESULT: `docs/PHASE_88C4_RESULT.md`. 88C4 stopped at Task 7 with 3 failures, all in
  `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx`. All 3 fail at the one assertion :262. Final counts
  were 331 files / 6029 tests, 3 failed, tsc 0, build 0. The planner VERIFY of everything else passed: pre-work, the
  Task 1 cause (TREB sort button, `treb-embed/style/table.scss:27-38`, `grid.scss:80-85` `overflow: scroll`, re-read
  by the planner), MD5s §10, scope and G6 test changes. git status was 176 lines.
- `RecordingGrid.tsx` is now md5 ACB36CD6DF817818A33C1FA541F804C9. Line numbers below are taken from the 88C4 RESULT:
  - the comment block :317-391
  - the sort button hidden at :1066-1067
  - the pre-layout height at :1039
  - mount Summary fit :1139 and mount Sheet 1 fit :1150
  - `refitActiveSheet` :1012
  - the deleteSelectedRow pre-shrink :1530
  - `fitBoxToExtent`, which now runs fitWidth → height → fitWidth → over-size trims (RESULT §6)
- **Owner ruling H1 (2026-12-01):** in `phase49jTestDataRecordPreview.test.tsx:262`, change the expected starting
  rows from `[{}]` to five blank rows. The Force template has `defaultRowCount: 10` (`forceIso7500Template.ts:254`),
  so G4 gives min(10, 5) = 5. Change nothing else in that file. The next line (:263-264) replaces all rows with the
  guide's 2 rows, so the numbers checked afterwards should not change. That claim is unverified. If any of the 3 tests
  still fails after the change, STOP.
- **Planner Chrome check (2026-12-01, dev server, Chrome window 894×623):** Extensometer ISO 9513 (DRAFT) → Test Data
  → Show → "Range 1 calibrated" ticked. The planner typed 50 in the first data row and pressed Tab, then clicked the
  grid's "Summary" tab. Measured on that grid's `.treb-grid`:
  - The style is `grid-template-columns: 60px auto; grid-template-rows: 25px auto`.
  - clientWidth **260**, scrollWidth **460**. clientHeight 200 = scrollHeight 200 (7 summary fields: 25 + 7 × 25).
  - `.treb-contents`, `.treb-top-header`, `.grid-tile` and `.treb-grid-selection` are all **400 px** wide.
  - Scrolling right (scrollLeft 200) shows column headers **C and D**, which are empty, after A and B (each about
    100 px).
  - Row 7, column B holds a long red text that runs over into C. It ends "…T has no value because M_TW…".
  - The Data Record tab of the same grid was 699 px client wide just before the switch.
  - Not checked: the Force template's Summary, or a Summary seen right after mount without a tab switch.
- Expected per Phase 82 / 88C4: the Summary sheet is cut to `SUMMARY_COLUMN_COUNT = 2` columns (`targetSizeFor`), and
  the box is never wider than the sheet's columns + header + chrome. A 400 px layout over a 260 px client means the
  laid-out sheet holds 4 columns of 100 px. TREB pads only when the node is larger than the sheet
  (`base_layout.ts:2316-2334`), so either the trim did not hold or something re-grew the sheet. Unverified which.
- The problem this correction exists to fix: the 3 failing tests (H1). Also, a Summary tab that scrolls sideways onto
  empty columns C–D.

## Prompt
```
Read first:
  - CLAUDE.md: hard rules, especially RULE 1
  - docs/PHASE_88C4_CORRECTION_SUMMARY_COLUMNS.md: this file (Context = the map; do not re-survey)
  - docs/PHASE_88C4_RESULT.md: §5, §6 (what 88C4 changed in the box code), §9
  - src/modules/recorder/components/RecordingGrid.tsx: the box code (:317-500), mount (:1030-1160), refitActiveSheet,
    the Subscribe sheet-change / view-change handlers
  - src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx: :240-265
  - TREB 38.6.2 source (node_modules/@trebco/treb), only as Task 2 needs it

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch:
feature/trace-ui at f78d7d6. Expected git status: 177 lines = 88C4's 176 +
?? docs/PHASE_88C4_CORRECTION_SUMMARY_COLUMNS.md. SAVE THE FULL `git status --short`
list. Any other difference: STOP and report. Check that the MD5s of the 7 files in
88C4 RESULT §10 are unchanged. Any difference: STOP.

## BASELINE
88C4's final run is the baseline: 331 files / 6029 tests, 3 failed (only the three
named in 88C4 RESULT §9), tsc 0. Show that nothing outside docs/ changed since then:

    $since = (Get-Item docs\PHASE_88C4_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If that list is empty, do not run the suite now. Otherwise, report the list and run
vitest --reporter=dot and tsc once as the baseline.

## Task 1: H1, the test 49J expectation (owner ruling)
In phase49jTestDataRecordPreview.test.tsx:262 only, the expected value becomes five
blank rows, [{}, {}, {}, {}, {}]. Write them out literally, or use
Array.from({ length: 5 }, () => ({})). Nothing else in the file changes. Run the file
alone: all 10 tests must pass. If any fails, STOP and report it. Do not change more.

## Task 2: GATE. Why the Summary sheet is 4 columns (no code change)
Nothing in Task 3 starts until this passes. From RecordingGrid.tsx and TREB source,
establish with a file:line chain:
  2a. Whether the Summary sheet itself holds 4 columns (its serialized `columns`) or
      only TREB's layout is 4 wide. Say what decides that, from source.
  2b. Which step makes it: the mount trim of Summary (:1139 and its trim), the first
      ActivateSheet / tab switch into Summary laying out in the 699 px Data Record box
      before the sheet-change refit, the refit's order (fit, then trim), the
      fitWidth → height → fitWidth sequence added in 88C4, or the long overflowing text
      in B7. Rule each one in or out, with source.
  2c. Whether 88C4 introduced it. You cannot run the pre-88C4 code. Answer from the
      diff 88C4 made to the box code (RESULT §5–§6) and the source chain. Say plainly
      if the answer is "cannot tell from source".
  2d. Whether it happens for every template's Summary (Force included), and on the
      first view of Summary vs a later switch.
PASS = one chain that predicts the measured numbers: client 260 (60 + 2 × 100),
layout 400 (4 × 100) and scrollWidth 460.
FAIL = no such chain. Then STOP: write the RESULT (pre-work, Task 1, findings,
candidates ruled out, and which DOM or sheet value would settle it). Change no file
for Task 2/3.

## Task 3: Fix (only from Task 2's chain)
A targeted edit in RecordingGrid.tsx so that the Summary tab keeps exactly 2 columns
after mount, after a tab switch either way, and after a zoom. Its box must stay no
wider than its 2 columns + header + chrome, with no sideways scroll onto empty columns.
Name the chain link broken. State why TREB still cannot pad (Phase 82) and why Sheet 1's
behaviour is unchanged. Add tests to
src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx (the 88C4 file;
add new tests, do not change its existing 13) as far as the fake allows. State what
jsdom cannot show. If the fix needs any other file, STOP and ask.

## Task 4: Final checks
    npx vitest run --reporter=dot      (whole suite, always)
    npx tsc --noEmit                   (always)
    npm run build                      (required if Task 3 edited RecordingGrid.tsx; else not required, test-only change)
Read only the summaries. If anything fails, list the files, run each alone once, and
report both results. Do not change them.

## Task 5: Report
Write docs/PHASE_88C4_CORRECTION_RESULT.md containing:
  - the pre-work output with HEAD, the status lists before and after with every
    changed line explained, and the MD5 check
  - the baseline (the empty change list, or the run)
  - Task 1: the line before and after, and the 49J run alone
  - Task 2: the chain with file:line and the 260 / 400 / 460 arithmetic, the ruled-out
    candidates, the 2c answer and the 2d answer
  - Task 3: the change, the chain link broken, why there is no padding, and the new tests
  - final counts, tsc and build exit codes
  - the files touched, with line counts and MD5
  - a short plain-English paragraph for the owner

## Constraints
  - Touch ONLY:
    - phase49jTestDataRecordPreview.test.tsx (:262 only, H1)
    - RecordingGrid.tsx (Task 3 only)
    - phase88c4GridFit.test.tsx (new tests only)
    - docs/PHASE_88C4_CORRECTION_RESULT.md
    Anything else: stop and ask.
  - Do NOT modify any other existing test, and do not change 88C4's 13 tests.
  - Do NOT add dependencies. Do NOT edit node_modules. TREB stays 38.6.2.
  - Do NOT touch the sort-button fix (:1066-1067), the 10-row cap rule, Test Data
    starting rows, GridKeyMonitor or the Test Data grid key.
  - No commit, no push, no deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. The RESULT shows Task 1 with 49J at 10/10, and Task 2 PASS with the 260 / 400 / 460 arithmetic. The whole suite has
   0 failed, tsc is 0, and build is 0 (or not required, with the reason). The only existing-test change is H1.
2. **Planner Chrome check** (agreement 9) on the dev server, read-only:
   - On Extensometer and Force Test Data, after mount and after switching tab each way, Summary shows only columns A–B
     and cannot scroll sideways onto empty columns.
   - Sheet 1 behaves as in the 88C4 check: 5 starting rows, no scroll-away on Tab, and the 10-row cap.
