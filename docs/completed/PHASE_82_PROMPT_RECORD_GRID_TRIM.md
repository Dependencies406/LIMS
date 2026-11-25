# Phase 82 — Record grid shows only its own rows and columns

## Model and effort
**Claude Opus 5.5 · Effort: High**
`RecordingGrid.tsx` has three callers and six test files, each with its own fake TREB sheet. The hard part is TREB
itself: jsdom cannot run it, so every TREB behaviour this phase relies on is proven from TREB's source in
`node_modules` (Task 1), and the final proof is the owner's check on the PC.
STOP, do not work around, if: TREB's public API cannot shrink a sheet or stop it growing; a row cannot be added after
the trim through the public API; a grid larger than 30 x 20 can no longer be seeded; or there is no reliable way to
learn the sheet's size or the height the grid needs.

## Context for a fresh session
Governing: ADR-007 (extend TREB, public API only — `RecordingGrid.tsx` :1-9) and `docs/PHASE_82_STATUS.md`
(owner rulings M1-M5). `docs/completed/PHASE_58A_RESULT.md` §2-3 shows how TREB facts were proven from its source.

Facts read by the planner in `C:\Users\seela\Desktop\LIMS-New` on 2026-11-15. Lines may move: find each by content.

`src/modules/recorder/components/RecordingGrid.tsx` (70,747 bytes, 2026-11-04 03:40):
- :793-811 `TREB.CreateSpreadsheet({...})` sets container, toolbar, formula_bar, headers, tab_bar, `undo: true`,
  in_cell_editor, add_tab, file_menu, export, chart_menu. `expand` is not set.
- :721 `rowCountRef`, :785 `seedRowCount = Math.max(rows.length, 1)`.
- :834 `applyLayout(...)` (function at :575) writes header rows 0-1 and the data rows from `FIRST_DATA_ROW`
  (= 2, `src/services/recordingGridDocument.ts:52`); column count = `layout.columns.length` (same file :664).
- :855-877 Summary tab: `sheet.AddSheet('Summary')` :856, labels in column 0, values in column 1
  (`updateSummaryValues` :1269), one row per `template.summaryFields`; `sheet.ActivateSheet(0)` :876. The comment
  there says AddSheet makes the new sheet the active one.
- :899 `sheet.Subscribe(...)` is attached after every mount-time write.
- :1095-1172 `addRow` writes row `FIRST_DATA_ROW + rowCountRef.current` with SetRange / ApplyStyle / SetValidation.
  It does not insert a row.
- :1173 `deleteSelectedRow`, :1241 `sheet.DeleteRows(rowIndex, 1)` (active sheet; a Summary selection is refused first).
- :889-892 a ResizeObserver on the container calls `sheet.Resize()`.
- :1378 the container: `className || 'min-h-[400px] h-[60vh] w-full'`.
- Callers pass `className="min-h-[400px] h-[500px] w-full"`: `DirectionPanel.tsx:478`, `src/pages/RecordEntryPage.tsx:1629`,
  `TestDataRecordPreview.tsx:787`. A grep of `src/` for `h-[500px]`, `min-h-[400px]`, `h-[60vh]` finds these four lines only.

TREB 38.6.2, `node_modules/@trebco/treb` (the package ships its source folders):
- `treb-data-model/src/sheet.ts:323` `Sheet.Blank(style_defaults, name?, rows = 30, columns = 20, theme?)`.
- `treb-embed/src/options.ts:390` default `expand: true`; `dist/treb.d.ts:80` `expand?: boolean`.
- `treb-grid/src/types/grid.ts:6663-6670` with expand off, a moved selection is clamped to the last row / column;
  :6471-6475 `EnsureAddress` grows the sheet only when expand is on.
- `dist/treb.d.ts` :661 `InsertRows`, :670 `InsertColumns`, :679 `DeleteRows`, :688 `DeleteColumns` — public.
  `treb-embed/src/embedded-spreadsheet.ts:3400-3411` DeleteRows calls `grid.InsertRows(start_row, -count)`;
  `treb-grid/src/types/grid_base.ts:461-467` that command names no sheet (it acts on the active sheet);
  `treb-base-types/src/cells.ts:255-258` `DeleteRows` lowers the row count.
- **Unverified — Claude Code must settle each in Task 1 before relying on it:**
  - u1 DeleteColumns lowers the column count the same way, and the layout is redrawn after both.
  - u2 With expand off: does SetRange past the sheet's last row / column still grow the sheet and redraw? This decides
    (i) whether a record with more than 28 rows or a template with more than 20 columns is still seeded whole, and
    (ii) whether `addRow` must insert a row first.
  - u3 Do mount-time DeleteRows / DeleteColumns go on the undo stack, so that Ctrl+Z right after opening brings
    blank rows back?
  - u4 How the component learns the height in pixels the grid needs (header rows + data rows + tab bar + horizontal
    scrollbar): a public API first; otherwise the size of TREB's own layout nodes inside the container, the way 58A
    reads `.treb-overlay-editor`.
  - u5 How the component learns a sheet's current row and column count through the public API.

Tests:
- Six files mock `@trebco/treb` with their own fake sheet, all in `src/modules/recorder/components/__tests__/`:
  `RecordingGrid.test.tsx`, `RecordingGridSelection.test.tsx`, `phase49kCorrectionSummarySheet.test.tsx`,
  `phase49mSectionBand.test.tsx`, `phase53GridBorders.test.tsx`, `phase58aTabletKeyboard.test.tsx`.
  None of the fakes has DeleteColumns, InsertRows or InsertColumns.
- Assertions that assume no DeleteRows before the user's own delete: `RecordingGrid.test.tsx` :471, :489, :506, :524
  (`expect(sheet.DeleteRows).not.toHaveBeenCalled()`) and `phase49kCorrectionSummarySheet.test.tsx` :238
  (`fake.calls.filter(... 'DeleteRows')` equals `[]`). `RecordingGrid.test.tsx:455` expects `DeleteRows(3, 1)`.
- Last reported suite (`docs/PHASE_80E_RESULT.md` §2): 296 files / 5278 tests, 0 failed. Known flake:
  `src/pages/__tests__/phase77WorkEntryPage.test.tsx` (passes alone).

**Problem (owner, 2026-11-15).** A record with 5 rows opens as a large blank spreadsheet. Cells outside the coloured
area can be typed into but are never calculated. The owner wants the grid to show the record's rows only.

**Owner rulings (2026-11-15):**
- M1 The grid shows only the record's rows and the template's columns, on every device. Nothing outside can be typed into.
- M2 Rows are added only with + Add Row. Enter or an arrow on the last row, and Tab on the last column, stay where they are.
- M3 The grid box is as tall as its rows, with no blank space below the last row, up to today's 500 px; beyond that
  it scrolls inside as it does now.
- M4 The Summary tab is trimmed too: one row per summary field, two columns.
- M5 Existing grid tests may change in two ways only: the fake sheets gain the TREB methods the trim calls, and the
  five assertions above are adjusted to ignore the mount-time trim.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_82_PROMPT_RECORD_GRID_TRIM.md — this file (the facts and anchors above are the map)
  - src/modules/recorder/components/RecordingGrid.tsx — the mount effect, addRow, deleteSelectedRow, the container div
  - DirectionPanel.tsx, src/pages/RecordEntryPage.tsx, TestDataRecordPreview.tsx — ONLY the <RecordingGrid .../> element
  - the six test files named above — ONLY their fake sheet and the assertions M5 names
  - the TREB source files named above — ONLY as far as needed to settle u1-u5
Do not survey the codebase beyond these.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected: branch feature/trace-ui at 4cf4cb4, and a second worktree
.claude/worktrees/phase-75-email-code-login-5aad3b that you do not touch. Report what you find.
Work only in C:\Users\seela\Desktop\LIMS-New on this PC; never on GitHub or a cloud copy.
Do not commit and do not ask the owner to commit. The folder holds many uncommitted phases.
Save `git status --short` to your scratchpad (outside the repo) as status_before.txt.
Run `npm test` once and record files / tests / failed as the BEFORE count; name any failing test.

## Task 1 — Gate (nothing else starts until this is written into the RESULT file)
a. Table: fact | real line(s) | match — for every fact under "Context for a fresh session".
b. Settle u1-u5 from TREB's source, each with file:line and the quoted line.
c. The plan in at most 10 lines: which TREB calls run at mount and in which order (Summary is the active sheet right
   after AddSheet; Sheet 1 after ActivateSheet(0)), what addRow does, how the height is found.
STOP and report if any STOP condition under "Model and effort" is met.

## Task 2 — Tests first
New file src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx. Its fake sheet keeps a row and column
count per sheet and tracks the active sheet (the phase49kCorrectionSummarySheet fake already tracks the active sheet).
  a. 5 rows, N template columns: Sheet 1 ends with FIRST_DATA_ROW + 5 rows and N columns; CreateSpreadsheet got expand: false.
  b. rows = []: one data row.
  c. Summary: ends with summaryFields.length rows and 2 columns; each sheet is trimmed while it is the active one;
     Sheet 1 is active at the end.
  d. no summary fields: no AddSheet, no Summary trim.
  e. addRow: Sheet 1 has one row more. Then deleteSelectedRow: one row fewer, through the existing DeleteRows(rowIndex, 1).
  f. a read-only grid is trimmed the same way.
  g. mounting does not call onRowsChange.
  h. box height: needed height <= 500 px -> the container is that tall; above 500 -> 500; recalculated after addRow
     and after deleteSelectedRow.
  i. a template with no columns: no throw, and no sheet is cut to zero rows or zero columns.
Run the file alone and record that the tests fail.

## Task 3 — The change
src/modules/recorder/components/RecordingGrid.tsx:
  - CreateSpreadsheet gets expand: false.
  - At mount, before Subscribe: Sheet 1 is cut to FIRST_DATA_ROW + seedRowCount rows and layout.columns.length
    columns; the Summary sheet to summaryFields.length rows and 2 columns. Never fewer than 1 row or 1 column.
  - addRow still ends with one more visible, styled, bordered row (per the gate's answer to u2).
  - The container's height = the height the grid needs, capped at 500 px, no minimum; set after mount, addRow and
    deleteSelectedRow. The fallback className (:1378) keeps only w-full.
  - If u3 shows Ctrl+Z can undo the trim, prevent it through the public API if one exists; if none exists, change
    nothing for it and say so in the RESULT.
  - Update the public-API list in the file header (:7-8) and add one short comment block with the TREB facts used
    (file:line, version), as 58A did.
DirectionPanel.tsx:478, RecordEntryPage.tsx:1629, TestDataRecordPreview.tsx:787: className becomes "w-full". Nothing else in these files.
Run phase82GridTrim.test.tsx alone: all pass.

## Task 4 — Existing tests (ruling M5)
In the six files change ONLY: (1) the fake sheet gains the TREB methods the trim calls; (2) the five assertions named
above, so that each still proves the user's action deleted nothing while ignoring the mount-time trim.
List every changed line in the RESULT. Any other existing test that fails: STOP and report.

## Task 5 — Checks (one after another)
npm test · npx tsc --noEmit · npm run build.
Mutation check: disable the mount-time row trim -> test a fails; restore it; `grep MUTATION` = 0.

## Task 6 — Report
Write docs/PHASE_82_RESULT.md: pre-work output; the Task 1 table, u1-u5 answers and the plan; tests failing first then
passing; every changed line of the six existing test files; test counts before and after (files / tests / failed);
tsc and build exit codes; the mutation check; `git status --short` compared with status_before.txt; every prompt fact
found wrong; and a "Not seen in a real browser" list.
In docs/PHASE_82_STATUS.md set the 82 row to "built, RESULT written, not verified".
Nothing moves to docs/completed/ in this phase (the 80E files are parked, not closed — leave them).

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Do NOT modify existing tests beyond ruling M5. If you think you must, stop and explain.
  - Do NOT add dependencies. TREB is not patched or upgraded; public API only (ADR-007).
  - No git checkout / restore / stash / reset / clean. No commit. No `firebase deploy` of any kind.
  - No change to: seeded values, styles, borders, column widths, Freeze, write paths, onRowsChange,
    extractInputRows, inputMode, key handling, the validation-report (80E) files.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner checks on the PC (`npm run dev`, the app at localhost:5173):
1. A draft record with 5 rows shows the two header rows and 5 rows. No blank rows below, no blank columns to the right.
2. On the last row, Enter and the down arrow stay on that row; on the last column, Tab and the right arrow stay there.
3. + Add Row gives a 6th row with colours and borders; a value typed in it is calculated. Delete row brings it back to 5.
4. No blank space under the last row. With many rows the box stops at its old height and scrolls inside.
5. Save Draft, reopen: every value is there and the results are the same as before. A committed record is trimmed the same way.
6. A Force ISO 7500-1 record still shows every column, up to the last one, and its Summary tab shows only its own rows.
7. Builder > Test Data looks and behaves the same way.
8. Ctrl+Z right after opening a record does not bring blank rows back (or the RESULT says plainly that it does).
