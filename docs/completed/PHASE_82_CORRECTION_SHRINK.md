# Phase 82 correction — read each sheet's REAL size before trimming

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One argument changes in one call, plus one comment line and one test in this phase's own test file. High because the
failure is silent: tests stay green while the grid on screen is not trimmed.
STOP if `SerializeDocument` does not take a `shrink` option, or if `{ shrink: false }` does not return `this.rows` /
`this.columns` in TREB's source.

## Context for a fresh session
Read first: `docs/PHASE_82_PROMPT_RECORD_GRID_TRIM.md` (rulings M1-M5) and `docs/PHASE_82_RESULT.md` (§2b u5, §4).

**Owner's check on the PC, 2026-11-16: FAILED.** A Force record (5 rows) still shows many blank rows below the
record, and the box is still full height (screenshot in the planning chat).

**Cause (found by the planner in TREB 38.6.2 source, 2026-11-16):**
- `node_modules/@trebco/treb/treb-embed/src/embedded-spreadsheet.ts:4397-4408` — `SerializeDocument(options = {})`
  sets `shrink: true` by default ("add default for shrink, which can be overridden w/ explicit false").
- `treb-data-model/src/sheet.ts:2756-2768` — with shrink on, `rows` / `columns` are the USED area plus 2 rows and
  1 column, not the sheet's size. Only `!options.shrink` gives `this.rows` / `this.columns`.
- `dist/treb.d.ts:896` `SerializeDocument(options?: SerializeOptions)`; :1540-1541 `/** prune unused rows/columns */
  shrink?: boolean;` — public.
- So `sheetSizes` (`src/modules/recorder/components/RecordingGrid.tsx:351-352`, `sheet.SerializeDocument()`) reads
  e.g. 9 rows for a 30-row sheet, and `trimActiveSheet` deletes 2 rows instead of 23. The RESULT's u5 cited
  sheet.ts:2759-2762 but missed the default at embedded-spreadsheet.ts:4406. The test fakes return 30 x 20 whatever
  the options, so no test could see it.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_82_CORRECTION_SHRINK.md — this file
  - src/modules/recorder/components/RecordingGrid.tsx — ONLY sheetSizes and the Phase 82 comment block above it
  - src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx — ONLY its fake SerializeDocument
  - the two TREB source lines named above
Do not survey other files.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Do not commit; do not ask the owner to commit.

## Task 1 — Gate
Quote embedded-spreadsheet.ts:4404-4408 and sheet.ts:2756-2768 with line numbers. Confirm (or disprove) the cause above.

## Task 2 — Test first
In phase82GridTrim.test.tsx ONLY: make the fake SerializeDocument behave like TREB — with no `shrink: false` it
returns the used rows + 2 and used columns + 1; with `shrink: false` it returns the sheet's real size. Add one test:
a 30 x 20 fresh sheet holding a 5-row record ends at exactly FIRST_DATA_ROW + 5 rows and the template's column count.
Run the file alone: record which tests fail.

## Task 3 — The change
RecordingGrid.tsx: `sheet.SerializeDocument()` in sheetSizes -> `sheet.SerializeDocument({ shrink: false })`.
In the Phase 82 comment block, the size line names `{ shrink: false }` and cites embedded-spreadsheet.ts:4404-4408.
Nothing else. Run the file alone: all pass.

## Task 4 — Checks
npm test · npx tsc --noEmit · npm run build. Mutation: remove `{ shrink: false }` -> the new test fails; restore.

## Task 5 — Report
Append a section "Correction — shrink" to docs/PHASE_82_RESULT.md: pre-work, gate quotes, failing-then-passing tests,
counts before/after, tsc/build exit codes, mutation check, `git status --short` lines that changed.
In docs/PHASE_82_STATUS.md set the 82 row to "correction built, not verified".

## Constraints
  - Touch ONLY RecordingGrid.tsx, phase82GridTrim.test.tsx, PHASE_82_RESULT.md, PHASE_82_STATUS.md.
  - Do NOT change the six older grid test files or any other existing test.
  - No new dependencies, no TREB change, no commit, no deploy, no git checkout / restore / stash / reset / clean.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Same 8 checks as `PHASE_82_PROMPT_RECORD_GRID_TRIM.md` "Done when", on the PC at http://localhost:5173 (dev server
restarted after the change, page reloaded). First look: a 5-row record shows 2 header rows + 5 rows and nothing below.
