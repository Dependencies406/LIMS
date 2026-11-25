# Phase 82 correction 2 — the box must never be larger than the sheet

## Model and effort
**Claude Opus 5.5 · Effort: High**
The cause is proven (live browser + TREB source, below). The work is changing how the box is sized in one file, with
timing that matters: TREB re-creates rows and columns for any part of the box not covered by the sheet. Tests cannot
see this (jsdom has no TREB); the owner's check on the PC decides.
STOP, do not work around, if `SerializeDocument({ shrink: false })` does not carry `default_row_height`,
`row_height`, `default_column_width`, `column_width` per sheet, or if TREB's padding is not at the lines cited.

## Context for a fresh session
Read first: `docs/PHASE_82_PROMPT_RECORD_GRID_TRIM.md` (M1-M5), `docs/PHASE_82_RESULT.md` (incl. "Correction — shrink").

**Owner's check after correction 1, 2026-11-16: FAILED again** — same picture: blank rows under a 5-row Force record.

**Live evidence (planner, 2026-11-16, owner's Chrome, http://localhost:5173, that Force record, current code with
`expand: false` and `shrink: false` both present):**
- After mount the real sizes were Data Record **19 rows x 54 columns**, Summary **19 rows x 2 columns**. The column
  trim held on Data Record; the rows did not (should be 7).
- In the 500 px box: `DeleteRows(7, …)` -> still 19 rows. A single delete through `ExecCommand` took 18 -> 19.
- Box set to 230 px (+ `Resize()`), then `DeleteRows(7, …)` -> 8 rows, and still 8 a second later.
  Box back to 500 px -> 19 rows again.
- Summary activated in the same box, `DeleteRows(7, …)` -> rows stayed 19, columns went **2 -> 11**.
- `.treb-contents` height covers EVERY row including the two frozen header rows (19 rows -> 475 px; 8 rows -> 200 px;
  row height 25 px). `.treb-top-header` (51 px) is the frozen-row overlay. So `measureNeededGridHeight`
  (`RecordingGrid.tsx:377`, chrome + top-header + contents) counts the header rows twice, and it reads a padded
  `.treb-contents` whenever the box is taller than the rows.

**Cause (TREB 38.6.2 source):** `treb-grid/src/layout/base_layout.ts:2312-2329` (`UpdateTiles`) — when the container
is wider than the columns or taller than the rows, TREB adds columns / rows to fill it; drawing those tiles then
creates the cells (`treb-base-types/src/cells.ts` `GetCell(address, create_new)` grows `rows_` / `columns_` —
Claude Code: confirm the exact line and the caller during render). So a trim only lasts if the box is never larger
than the sheet when TREB lays out and draws. The test fakes have no layout, so every test stayed green.

**Facts for the sizes (source):** `treb-data-model/src/sheet.ts:2857-2861` — each serialized sheet carries
`default_row_height`, `default_column_width`, `row_height`, `column_width`; defaults 25 and 100 (sheet.ts:122-125).
Event `'view-change'` is published at `treb-embed/src/embedded-spreadsheet.ts:1035, :1229` (unverified: whether it
fires on a tab switch — Claude Code must confirm before relying on it).

**Planner decision:** size the box from the sheet's own numbers, not from TREB's padded nodes —
height = chrome + sum of the active sheet's row heights; width = chrome + sum of its column widths;
each capped by today's limit (height 500 px; width the space the parent gives, as now). "Chrome" = what is not the
grid's viewport (tab bar, scrollbars, borders) = container size − `.treb-grid` client size, which does not depend on
padding. Set the box size BEFORE TREB lays out after every change of the sheet's size, so the box is never larger
than the sheet. With few columns the box becomes narrower than the page; on the Summary tab it is as wide as its
two columns.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_82_CORRECTION_FIT_BOX.md — this file
  - src/modules/recorder/components/RecordingGrid.tsx — the Phase 82 block (:316-390), updateGridHeight (:858),
    the mount effect (:880-990), addRow, deleteSelectedRow, the Subscribe handler
  - src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx
  - TREB source: the lines cited above, only as far as needed for Task 1
Do not survey other files.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup. Expected branch: feature/trace-ui.
Work only in C:\Users\seela\Desktop\LIMS-New on this PC. Do not commit; do not ask the owner to commit.

## Task 1 — Gate (write into the RESULT before any edit)
a. Quote base_layout.ts:2312-2329 and sheet.ts:2857-2861 with line numbers; name the cells.ts line that grows the
   sheet when a cell is created, and the render-time caller that creates it.
b. When does TREB lay out / draw after DeleteRows, DeleteColumns, SetRange past the end, Resize(), ActivateSheet()
   — synchronously or in a later frame / microtask? Cite lines. From this, say at which point in each flow (mount,
   addRow, deleteSelectedRow, tab switch) the box size must be set so TREB never lays out a box larger than the sheet.
c. Does 'view-change' (or another public event) fire when the user switches tab? Cite lines.
d. Plan in at most 10 lines.
STOP if any STOP condition under "Model and effort" is met, or if (b) shows no point where the size can be set first.

## Task 2 — Tests first (phase82GridTrim.test.tsx only)
Give the fake a layout like TREB's: when the box (its container size minus chrome) is taller / wider than the active
sheet, the next layout adds rows / columns to fill it (base_layout.ts:2312-2329). Fake SerializeDocument carries
default_row_height 25, default_column_width 100, row_height, column_width. New tests:
  k. 5-row record, 4 columns of known widths: after mount + layout, Sheet 1 is FIRST_DATA_ROW + 5 rows and 4 columns,
     and the box height = chrome + 7 x 25, width = chrome + the 4 widths.
  l. 30-row record: box height 500 px; rows stay FIRST_DATA_ROW + 30.
  m. addRow then deleteSelectedRow: rows +1 then back; the box follows; no extra row after the delete.
  n. tab switch to Summary and back (per Task 1c): Summary is summaryFields.length x 2 and the box fits it; back on
     Sheet 1 the box fits Sheet 1 again.
Adjust existing tests in THIS file only where they assert the old measurement (chrome + top-header + contents).
Run the file alone; record what fails.

## Task 3 — The change (RecordingGrid.tsx only)
  - Replace measureNeededGridHeight / updateGridHeight with one function that sizes the box from the ACTIVE sheet's
    serialized row heights and column widths plus chrome, height capped at 500 px, width capped at the parent's width.
  - Call it at the points Task 1b names, before TREB lays out: mount (before and after the trim), addRow,
    deleteSelectedRow, tab switch. Trim again after re-sizing only if Task 1b shows cells can already have been
    created by an earlier layout.
  - Keep: expand: false, shrink: false, both trims, never below 1 x 1, the 58A/69 keyboard code, write paths.
  - Update the Phase 82 comment block: the padding fact (base_layout.ts:2312-2329) and the sizing rule.
Run the file alone: all pass.

## Task 4 — Checks
npm test · npx tsc --noEmit · npm run build.
Mutation: size the box at a fixed 500 px -> test k fails; restore.

## Task 5 — Report
Append "Correction 2 — fit box" to docs/PHASE_82_RESULT.md: pre-work, Task 1 answers with quotes, failing-then-passing
tests, counts before/after, tsc/build exit codes, mutation, `git status --short` for touched files, prompt facts found
wrong, and what is not seen in a browser. In docs/PHASE_82_STATUS.md set the 82 row to "correction 2 built, not verified".

## Constraints
  - Touch ONLY RecordingGrid.tsx, phase82GridTrim.test.tsx, PHASE_82_RESULT.md, PHASE_82_STATUS.md.
  - Do NOT change the six older grid test files or any other existing test. If one fails, STOP and report.
  - No new dependencies, no TREB change or patch, public API plus TREB's own class-named DOM nodes only (as 58A).
  - No commit, no deploy, no git checkout / restore / stash / reset / clean.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
Restart `npm run dev`, reload the record page on http://localhost:5173, then the 8 checks in
`PHASE_82_PROMPT_RECORD_GRID_TRIM.md` "Done when". Also:
9. Click into the area right below and right of the grid: no cell can be selected there.
10. Open the Summary tab: only its own rows and two columns; back to Data Record: the record's rows only.
