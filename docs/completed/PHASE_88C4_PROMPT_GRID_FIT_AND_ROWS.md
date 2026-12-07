# Phase 88C4 — Grid fit: no scroll-away on Tab, frame at most 10 data rows, Test Data starting rows, monitor removed

## Model and effort
**Claude Opus 5 · Effort: Maximum**
The cause of the main defect (F1 below) is NOT known. The planner read TREB's source and could not pin it, and the
owner ruled that Claude Code finds it (ruling G1). The fix then goes into `RecordingGrid.tsx`, which every Record page,
every Test Data page and every direction (range) panel of every template uses. If the box size is wrong, the failure is
silent: rows are hidden, or TREB pads the sheet and the record grows rows nobody typed (Phase 82). Task 1 is a gate. If the
cause cannot be proven from source with a file:line chain that predicts BOTH measured numbers, STOP after Task 1 and
change no code. Do not guess a fix.

## Context for a fresh session
- Series status: `docs/PHASE_88C3_STATUS.md`. Read the 88C3 closure lines and findings F1–F4. Previous RESULT:
  `docs/completed/PHASE_88C3_RESULT.md`: branch `feature/trace-ui` at **f78d7d6**; final **330 files / 6017 tests**,
  0 failed, tsc exit 0, build exit 0; git status 172 lines. The baseline change-list command worked as written.
- **F1, measured by the planner in Chrome** (88C3 status, Extensometer Range 1 and Force Tension Test Data, both the
  same). The grid holds 2 header rows + 1 data row, rows at the default 25 px, headers off. The box is fitted:
  `.treb-grid` clientHeight **76**, but its scroll content is **114** (38 px more). The planner typed in the data row
  and pressed Tab. TREB then scrolled `.treb-grid` from scrollTop 0 to 38, and the only data row went out of sight
  under the frozen header rows. The selection showed on the "Standard" header with its dropdown arrow. With **4 data
  rows** the content and the box were equal (**151 / 151**, scrollTop 0). These were measured once, by hand in DevTools,
  and are not otherwise verified.
- Box sizing today (`src/modules/recorder/components/RecordingGrid.tsx`, as it is NOW, after 88C3, md5
  2293A7F54AE1BBA076073611D51940AD. All line numbers below are for this version):
  - The TREB facts comment block :330-371 and `GRID_MAX_HEIGHT_PX = 500` :372.
  - `sheetExtent` :411-424 and `fitBoxToExtent` :437-453. The height cap is applied at :447.
  - `fitBoxToSheet` :456-460 and `trimActiveSheet` :466-.
  - `sheet.Freeze(doc.totalColumns > 0 ? 2 : 0, …)` :865. `FIRST_DATA_ROW` is imported at :95 from
    `src/services/recordingGridDocument`.
  - `targetSizeFor` :952-956 (Summary: one row per summary field × 2 columns; Sheet 1: `FIRST_DATA_ROW` + rows).
  - `refitActiveSheet` :964-983.
  - Pre-layout height 500 px at :1001 ("TREB first lays out at today's full height").
  - Mount fits :1096-1097 (Summary) and :1107-1108 (Sheet 1).
  - The deleteSelectedRow pre-shrink with `skipRow` is at :1500.
- TREB 38.6.2 source is in `node_modules/@trebco/treb/` (`treb-grid/src/...`, `treb-embed/style/...`). The planner
  read the facts below. **None of them is shown to be the cause. Claude Code must confirm any it relies on.**
  - The scroll node is the `.treb-grid` container itself (`treb-grid/src/layout/grid_layout.ts:84`). Its children are
    added at `grid_layout.ts:86-94` and `treb-grid/src/layout/base_layout.ts:1467-1515`: tooltip, spill_border,
    dropdown_caret, dropdown_list, note_node, sort_button and title_node.
  - The contents height is set from the row-header tiles' `logical_size` (`UpdateContentsSize`
    `base_layout.ts:1686-1692`). It is also set in `UpdateTiles` :2341-2342. TREB adds rows when the container is taller
    than the sheet (:2328-2334).
  - The column header's height is the header plus the frozen rows (`grid_layout.ts:156`, `:197`). The grid template
    rows are `${header_offset.y}px auto` (:151).
  - The overlay (in-cell) editor is hidden with `opacity: 0`, not `display: none`
    (`treb-grid/src/editors/overlay_editor.ts:112-117`), and positioned at :221-222. The planner did NOT check whether
    it adds to the scroll height.
  - `dropdown_list` / `dropdown_caret` are placed below the selected cell (`base_layout.ts:1762-1769`) but are
    `display: none` by default (`treb-embed/style/dropdown-select.scss`).
  - `ScrollIntoView` is at `base_layout.ts:1887-1948`. It reduces the viewport by the frozen header's offsetHeight.
- Test Data starting rows: `src/modules/recorder/components/TestDataRecordPreview.tsx:101-109`. `startingRows()`
  returns one blank row on purpose, and its comment :101-106 says why. Callers: :183 (no directions) and :189 (every
  direction). A new draft (`src/services/calibrationRecordService.ts:105` `DRAFT_STARTING_ROW_CAP = 5`, used at
  :1600-1604) starts with `Math.min(defaultRowCount, 5)` blank rows, and every direction gets the same number. Live
  recalculation does not drop blank rows (no `isRowEmpty` in `src/modules/recorder/hooks/useLiveRecalculation.ts`), so
  a `col_*` summary over a formula column waits while a row is blank. The owner accepted this (ruling G4).
- The monitor to remove: `src/modules/recorder/components/GridSizeMonitor.tsx` (untracked, 88C3, md5
  9E4DCD78343E77817665396C41649404) and `src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx`
  (untracked, 88C3, md5 2737A79182C4212F08FCA4F03FF5764E). Every line 88C3 added to or changed in `RecordingGrid.tsx`
  is listed in `docs/completed/PHASE_88C3_RESULT.md` §5 ("Lines added to RecordingGrid.tsx").
- Owner rulings, 2026-12-01 (88C4 planner chat):
  - **G1.** Claude Code finds the F1 cause from source. There is no further planner browser measurement first.
  - **G2.** The grid frame (box) is at most **10 data rows + the header rows** high. More data rows than that scroll
    inside the box. This applies to every template, Record page and Test Data, every device.
  - **G3.** The Summary tab is capped at **10 rows** too (it has no header rows).
  - **G4.** Test Data starts with the same number of blank rows as a new record: `min(defaultRowCount, 5)`. This applies
    to the record-level rows and to each direction. The owner accepts that summaries wait until the extra rows are
    filled or deleted.
  - **G5.** F2 (the Test Data grid is built, thrown away and rebuilt about 0.5 s after the page opens) is NOT fixed in
    this phase. Leave the grid key at `TestDataRecordPreview.tsx:786` as it is.
  - **G6.** Two existing-test changes are allowed, and only these:
    - (a) In `src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx`: the header comment :7, test h's
      title (:478) and its 40-row expectation (:498 `'500px'`), and test l's title (:542) and its expectation
      (:545 `'500px'`). The new value is the 10-data-row cap.
    - (b) Delete `phase88c3GridSizeMonitor.test.tsx` together with the monitor.
- The problem this phase exists to fix: a grid whose box fits all of its rows can still scroll inside itself, so typing
  plus Tab hides the data row. In addition: the box can grow to 500 px; Test Data starts with one row, unlike a new
  record; and a temporary monitor is still in the code.

## Prompt
```
Read first:
  - CLAUDE.md: hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_88C4_PROMPT_GRID_FIT_AND_ROWS.md: this file (Context = the map; do not re-survey)
  - docs/completed/PHASE_88C3_RESULT.md: §1 (status 172 lines), §5 (the monitor lines to remove), §8 (md5s)
  - src/modules/recorder/components/RecordingGrid.tsx: :330-483, :860-1000, :1085-1180, :1420-1515, :1640-1656
  - src/modules/recorder/components/TestDataRecordPreview.tsx: :95-110, :176-192
  - src/services/calibrationRecordService.ts: :92-106, :1596-1606
  - src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx: its TREB fake (copy it for new tests) and :380-400, :470-550
  - TREB source files named in Context, only as Task 1 needs them

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at f78d7d6. Expected git status:
173 lines = 88C3's 172 + ?? docs/PHASE_88C4_PROMPT_GRID_FIT_AND_ROWS.md.
SAVE THE FULL `git status --short` LIST to compare with the end (88A lost one entry
this way). Any other difference: STOP and report.

## BASELINE: run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_88C3_RESULT.md: final 330 files / 6017 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_88C3_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals the expected value AND that list is empty: do NOT run the suite now.
The baseline is the previous RESULT's final counts; say so in the RESULT and show
the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot
and npx tsc --noEmit once and record those counts as the baseline.

## Task 1: GATE. Find the cause of F1 from source (no code change)
Nothing else starts until this passes.
Using TREB 38.6.2's source (node_modules/@trebco/treb) and RecordingGrid.tsx, establish
with a file:line chain:
  1a. Which element(s), size(s) or position(s) make the `.treb-grid` scroll content
      114 px while its clientHeight is 76 px. The sheet is 2 header rows + 1 data row,
      Freeze(2, n) (:865), header track 1 px, the box fitted by fitBoxToExtent. Take into
      account the 500 px pre-layout (:1001) followed by DeleteRows (the mount trim).
  1b. Why the same chain gives content = box (151 / 151) at 4 data rows.
  1c. Why typing in the data row and pressing Tab scrolls the node by 38 px.
  1d. Whether the same cause can appear in a direction panel, the Summary tab, after
      addRow, after deleteSelectedRow, after a tab switch or a zoom.
The candidates in Context are unverified leads, not answers. Check each one you use.
PASS = one explanation that predicts 114 vs 76, 151 vs 151 and the 38 px scroll. Write
the arithmetic out.
FAIL = no such explanation. Then STOP: write docs/PHASE_88C4_RESULT.md with the
pre-work, what you read, the candidates you ruled out (with file:line) and what would
settle it (e.g. which DOM value to read in a browser). Change no file outside docs/.

## Task 2: Remove the temporary monitor
  2a. Before deleting, show `git status --short` for both files (both must be `??`) and
      their MD5 (must equal 88C3 RESULT §8). Any difference: STOP.
  2b. Delete src/modules/recorder/components/GridSizeMonitor.tsx and
      src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx (ruling G6b).
  2c. In RecordingGrid.tsx, undo every line in 88C3 RESULT §5. That covers the import :85,
      the flag + hook :879-883, every gridLog.log line, the box render :1648, and
      refitActiveSheet's `reason` parameter, so it and its callers are back to one argument.
      Keep GridKeyMonitor and the keylog flag exactly as they are.
  2d. `grep -n "gridLog\|GridSizeMonitor\|gridlog\|showSizeMonitor" src -r` must print nothing.
      Show it.

## Task 3: Fix F1 (from Task 1's cause only)
Make a targeted edit in RecordingGrid.tsx so that, whenever the box fits all of a
sheet's rows, the `.treb-grid` scroll content height is no larger than its clientHeight.
This must hold after mount, after typing + Tab, addRow, deleteSelectedRow, a tab switch
and a zoom. Then no inner vertical scroll is possible, and typing + Tab cannot hide the row.
  - The fix must follow from Task 1's chain. Name the chain link it breaks.
  - The box must still never be larger than the sheet when TREB lays out (Phase 82: TREB
    pads, base_layout.ts:2316-2334). State why your fix keeps that true.
  - If the fix needs a file other than RecordingGrid.tsx (e.g. a CSS file), or a change
    inside node_modules, STOP and ask. Do not do it.
  - Test it in the new file (Task 6) to the extent jsdom allows. State plainly in the
    RESULT what jsdom cannot show (real layout and scroll heights). The owner's
    dev-server check (Done when) is the real proof.

## Task 4: Box at most 10 data rows + header rows; Summary at most 10 rows (G2, G3)
  - The height cap at :447 (500 px) becomes a row cap:
    - Sheet 1: the box height is computed from rows [0, min(target.rows, FIRST_DATA_ROW + 10)).
    - Summary: the box height is computed from rows [0, min(target.rows, 10)).
    Use the same serialized row heights and scale as sheetExtent (:411-424).
    `target` (what trimActiveSheet cuts to) does NOT change. The cap limits only the box
    height. All four fit paths must use it: mount Summary :1096, mount Sheet 1 :1107,
    refitActiveSheet :964-983, and the deleteSelectedRow pre-shrink with skipRow :1500.
  - When capped, the box is shorter than the sheet. This is intended: TREB adds rows only
    when the node is TALLER than the sheet (base_layout.ts:2328). Confirm this from source.
  - Width: when capped, a vertical scrollbar appears inside `.treb-grid` and narrows its
    clientWidth. Re-fit the width after the height, so that no horizontal scrollbar appears
    only because of the vertical one. Keep maxWidth 100% and never make the box wider than
    the sheet's columns + header + chrome.
  - Keep GRID_MAX_HEIGHT_PX only for the pre-layout height at :1001, unless Task 1 showed
    that pre-layout is part of F1's cause. In that case say so and follow Task 3.
  - Update the comment block :330-371 so it states the new rule, not 500 px.
  - phase82GridTrim.test.tsx (ruling G6a, nothing else in that file):
    - In test h, :498 '500px' becomes `${neededHeight(FIRST_DATA_ROW + 10)}px`.
    - In test l, :545 '500px' becomes the same value.
    - Reword the titles :478 and :542 and the header comment :7 to say "10 data rows".
    - First check that neededHeight (:390) is chrome + header + rows × row height in that
      fake, and that the 5- and 6-row expectations of test h are unchanged (5 and 6 are
      under the cap).

## Task 5: Test Data starts like a new record (G4)
  - New file src/services/draftStartingRows.ts. It exports `DRAFT_STARTING_ROW_CAP = 5` and
    `draftStartingRows(defaultRowCount: number): RecordRow[]`, which returns
    Math.min(defaultRowCount, DRAFT_STARTING_ROW_CAP) separate blank rows.
  - calibrationRecordService.ts: replace the const at :105 with an import from the new file
    (keep its comment). Make :1600-1604 use draftStartingRows. The behaviour must stay
    byte-for-byte the same: same count, a fresh {} per row.
  - TestDataRecordPreview.tsx: :101-109 startingRows uses draftStartingRows(template.defaultRowCount)
    for :183 and every direction at :189. Rewrite the comment :101-106 to state the new rule
    and the accepted consequence (summaries wait until extra rows are filled or deleted;
    "− Delete Selected Row" removes one).
  - Do NOT touch the grid key :786, live recalculation, or commit-time blank-row dropping.

## Task 6: New tests (no existing test changed except G6a and G6b)
  src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx. Copy the TREB fake from
  phase82GridTrim.test.tsx. Tests:
    - Sheet 1 with 3, 10, 11 and 30 data rows: the box height equals the fitted height for
      3 and 10, and the 10-row cap for 11 and 30.
    - addRow from 10 → 11: the height stays at the cap. deleteSelectedRow from 11 → 10: the
      box shows all 10 again.
    - The sheet rows stay FIRST_DATA_ROW + n in every case (no padding, no extra trim).
    - Summary with 12 fields: the box is capped at 10 rows on the Summary tab.
    - Task 3's fix, as far as the fake can show it.
    - `?gridlog=1` renders no `[data-testid="grid-size-monitor"]` and logs no `[gridlog]`.
  src/pages/__tests__/phase88c4TestDataStartingRows.test.tsx. Copy the mocks from
  phase49jTestDataRecordPreview.test.tsx. Tests:
    - defaultRowCount 3 → 3 rows; 8 → 5; 1 → 1.
    - A template with directions gives each direction the same count.
    - draftStartingRows returns distinct objects.

## Task 7: Final checks
    npx vitest run --reporter=dot      (whole suite, always)
    npx tsc --noEmit                   (always)
    npm run build                      (required: existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both results.
Do not change them. An existing test failing because Test Data now starts with more than
one row, or because of the cap, is NOT pre-approved (only G6a/G6b are): STOP and list each
one with the assertion that failed, for the owner to rule.

## Task 8: Report
Write docs/PHASE_88C4_RESULT.md containing:
  - The pre-work output with HEAD, and the full status list before and after. Every
    added, changed or removed line must be explained.
  - The baseline (carried, with the empty change list shown, or run).
  - Task 1: the cause chain with file:line and the 114 / 76, 151 / 151, 38 arithmetic.
    Also any fact in this prompt found wrong.
  - Task 2: md5s before deletion, and the empty grep.
  - Task 3: the chain link broken, and why TREB still cannot pad.
  - Task 4: the cap rule, the four fit paths changed, how the width re-fit works, and the
    exact phase82 lines changed (old → new).
  - Task 5: the diff of the three files.
  - Task 6: test names and counts.
  - Final counts (files / tests / failed), tsc and build exit codes.
  - The files touched, with line counts and MD5.
  - A short plain-English paragraph for the owner on what changed on screen.

## Constraints
  - Touch ONLY these files:
    - RecordingGrid.tsx
    - TestDataRecordPreview.tsx
    - calibrationRecordService.ts
    - new src/services/draftStartingRows.ts
    - the 2 new test files
    - phase82GridTrim.test.tsx (G6a lines only)
    - the 2 monitor files to delete
    - docs/PHASE_88C4_RESULT.md
    Anything else: stop and ask.
  - Do NOT modify existing tests beyond G6a / G6b. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT edit node_modules. TREB stays 38.6.2.
  - Do NOT touch GridKeyMonitor or the keylog flag. Do NOT touch the Test Data grid key
    (:786, F2 is out of scope). Do NOT change live recalculation or commit-time
    blank-row dropping.
  - No native dialogs are added, and the existing ones are not changed.
  - No commit, no push, no deploy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. The RESULT shows Task 1 PASS, with the 114 / 76, 151 / 151 and 38 px arithmetic. It also shows the whole suite with
   0 failed, tsc 0 and build 0. The only existing-test changes are G6a and G6b.
2. Owner dev-server check (the dev server running from `C:\Users\seela\Desktop\LIMS-New`, `npm run dev`). The planner
   will give the click-by-click steps at VERIFY. The check covers:
   - **Force Test Data:** type a value in the first data row and press Tab. The row stays visible and the selection is
     not on a header.
   - **Rows:** Test Data opens with "Default row count" rows (at most 5).
   - **Cap:** press + Add Row until there are 12 rows. The frame shows 10 data rows under the header, the grid scrolls
     inside to row 12, and no sideways scrollbar appears when the columns fit the screen.
   - **Extensometer Test Data:** the same checks on Range 1.
   - **A committed record:** an existing committed record still shows all its rows and values.
   - **Monitor gone:** with `?gridlog=1` at the end of the address, no blue monitor box appears.
