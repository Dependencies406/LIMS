# Phase 88C4 correction — RESULT: Summary tab columns (Task 2 PASS; Task 3 built after owner ruling A)

Date: 2026-12-01 · Branch `feature/trace-ui` at **f78d7d6** · Folder `C:\Users\seela\Desktop\LIMS-New`
Nothing committed, pushed or deployed.

**Status: DONE after the owner's ruling A ("A: widen to fit"). The owner checked it in Chrome: "Yes, 2 columns"
(§5f). This session did not open a browser.**

- Task 1 (H1) had already been applied by the 88C4 session, after the owner's ruling there. The owner said "Yes,
  continue" to treating it as done.
- Task 2 **PASS**: one source chain predicts client 260, layout 400 and scrollWidth 460 (§4).
- Task 3 stopped for a ruling first: columns C and D were **not empty**, they held the rest of B7's red message. The
  owner chose **A: widen to fit**. On the Summary tab, columns A and B are now as wide as their widest text (TREB's own
  auto-size, never below 100 px). No text runs past B, so TREB never creates column C, and Summary stays at exactly
  2 columns (§5).
- Task 4: whole suite **331 files / 6037 tests passed, 0 failed** (6029 + 8 new), tsc exit 0, build exit 0 (§6).

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `f78d7d6`, as expected |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New f78d7d6 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` (the known Phase 75 leftover, not touched) |
| node processes | PID 6400 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js`, listening on `[::1]:5173`; parent PID 25268 `npm run dev`. Nothing runs from `LIMS-New-Backup`. |
| status before | **178** lines, not the prompt's 177. The extra line is ` M src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx`, which is H1 itself. The 88C4 session wrote it at 10:26:36, after the owner ruled there. This prompt was written at 10:13:46, before that. The list matched the 88C4 RESULT §1 list line for line. **STOP reported; the owner answered "Yes, continue."** |
| MD5 (88C4 §10) | All equal: RecordingGrid.tsx `ACB36CD6DF817818A33C1FA541F804C9`, TestDataRecordPreview.tsx `D9098A3FF79EA5E6EB05D948826CE601`, calibrationRecordService.ts `0D6C5C4065DDAEE47E482D3E73709383`, draftStartingRows.ts `427AC8185A57F4FA8F693A9C81EBBC1B`, phase88c4GridFit.test.tsx `C2BCB1A5A27FEBD93EAB28169485C666`, phase88c4TestDataStartingRows.test.tsx `169592FAA3E7A47F45CA864DFB26405E`, phase82GridTrim.test.tsx `FF61142A470C186B947F4A210FCD7F7C`; also phase49jTestDataRecordPreview.test.tsx `1657581FBC67D9E5DE0D96CA37046453` (= 88C4 §9) |

The full `git status --short` list (178 lines) was saved before any work. **Status after: 179 lines.** Compared with
the saved list, exactly one line was added:

```
added    ?? docs/PHASE_88C4_CORRECTION_RESULT.md      (this file)
```

Every other line is identical. The two other files this session changed already had a line, and it stays as it was:
- ` M src/modules/recorder/components/RecordingGrid.tsx` (modified by earlier phases)
- `?? src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx` (new in 88C4, not tracked)

The 178th line, ` M src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx`, is the 88C4 session's (owner ruling).
At the end, the other files in the MD5 row above were hashed again. All are unchanged.

## 2. Baseline

The prompt's command, run exactly as written, printed **an empty list**. `$since` = 2026-12-01 10:33:37, the 88C4
RESULT's write time.

The list is empty for the wrong reason. The 88C4 session changed the 49J test at 10:26:36 and then rewrote its RESULT
at 10:33:37. The one changed file is therefore older than `$since`. So the baseline is 88C4's own final run (its §9):
**331 files / 6029 tests, 0 failed** (not "3 failed" as the prompt says), tsc 0. This session changed no code before
Task 3, so the suite was not re-run before Task 2. It was run in full at the Task 2 stop and again after the fix (§6).

## 3. Task 1: H1 (already done by the 88C4 session)

```
HEAD :262  expect(JSON.parse(within(tensionPanel).getByTestId('recording-grid').getAttribute('data-rows') || '[]')).toEqual([{}]);
now  :262  expect(JSON.parse(within(tensionPanel).getByTestId('recording-grid').getAttribute('data-rows') || '[]')).toEqual([{}, {}, {}, {}, {}]);
```

`git diff --stat HEAD` for the file shows 1 insertion and 1 deletion; nothing else in it differs. This session did not
edit it. Run alone by this session (`npx vitest run src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx`):
**10 passed**.

## 4. Task 2: GATE. **PASS.** Why the Summary tab is 4 columns

Line numbers in this section are RecordingGrid.tsx as it was **before the fix** (1684 lines, MD5 `ACB36CD6…`). §5
gives the new ones.

**The cause:** TREB's text overflow. A left-aligned string that is wider than its cell is drawn on into the empty
cells to its right. To check them, TREB **creates** the next cell, and its search runs **one column past the last
laid-out column**. So every layout pass, followed by its drawing, adds one column to the sheet for as long as the text
still reaches past the last column. The trim to 2 does hold. The tab switch then runs three more layout passes, and
2 + 2 = 4 laid out, with 5 in the sheet.

### The chain (the planner's steps)

The starting state: Data Record tab, box client 699 px. Summary was cut to 2 × 7 at mount. Typing 50 + Tab wrote the 7
Summary values while Summary was not active (`updateSummaryValues`, RecordingGrid.tsx:1563-1606). B7 got
`SUMMARY_WT has no value because M_TW has no value in every row yet.`:
- the label is `SUMMARY_${fieldId}` (recorderTemplateMockup.ts:518) and the message comes from :272
- the field is WT, `col_max(M_TW)` (extensometerIso9513Template.ts:373-379)
- 67 characters, bold red: `INVALID_COMPUTATION_STYLE`, RecordingGrid.tsx:144, written at :1581-1582 and :1590-1600

Those writes stay inside the 2 × 7 sheet, so they do not lay out (grid_base.ts:1647-1660).

0. **Click on the Summary tab.** `ActivateSheetInternal` makes Summary active (grid.ts:2884). It queues the `selection`
   event with reason `'sheet-change'` (grid.ts:2894-2901, relayed at embedded-spreadsheet.ts:1022-1024 and :6584-6596,
   delivered in microtasks, event_source.ts:90-93). Then it lays out **inside the call**: grid.ts:2928, :2939-2945 →
   Repaint → `UpdateTiles`, :3395-3397.
   - The box is still the Data Record's, and 699 > 200 + 60, so TREB pads to 8 columns (base_layout.ts:2316-2322).
   - Drawing the padded tiles creates their cells: tile_renderer.ts:683-692 `CellData` → sheet.ts:1512-1514 →
     cells.ts:340-351. Summary now holds 8 columns.
1. **The refit.** Subscribe gets `'sheet-change'` (RecordingGrid.tsx:1180-1181) and calls `refitActiveSheet(true)`
   (:1002-1016).
   - Target 7 × 2 (:990-993). The box is fitted (:1012 → :498-503 → :469-492): client = 60 + 2 × 100 = **260**,
     height = 25 + 7 × 25 = **200**.
   - Then `trimActiveSheet` (:1016 → :509-515) calls `DeleteColumns(2, 6)`, and Summary holds 2 again.
   - DeleteColumns lays out only in the next microtask: grid.ts:8027 `QueueLayoutUpdate`, :8029 `DelayedRender` →
     :3381-3386 `Promise.resolve().then(Repaint)`.
2. **Pass A** (that microtask). `UpdateTiles` reads 2 columns (base_layout.ts:2289, :2303-2305). 260 > 200 + 60 is
   false, so there is no padding. `last_column = columns` = **2** (:2324): a count, one past the last index (1).
   - Drawing B7: the text is a string, so it is left-aligned (tile_renderer.ts:1836-1839), not wrapped and not merged,
     so it may overflow (:1853-1858).
   - The loop runs `while (overflow_pixels_right > 0 && overflow_right_column < this.layout.last_column)`, steps to
     column 2 and calls `CellData` on it (:1889-1893). `EnsureCell` creates C7 and raises the column count to 3
     (cells.ts:347-350).
   - **Sheet 3, layout 2.**
3. **Both ResizeObservers.** The box changed size (699 → 260 wide, and taller or shorter), so both observers on the
   container fire after layout, in creation order:
   - TREB's own (spreadsheet-constructor.ts:338-339). Its `root` is the container RecordingGrid passes:
     RecordingGrid.tsx:1040-1041 → treb-global.ts:60-61 → spreadsheet-constructor.ts:121.
   - Then RecordingGrid's (:1163-1166).

   Each calls `sheet.Resize()` → `grid.UpdateLayout()`, which runs `UpdateTiles` and `Repaint(true)` inside the call:
   embedded-spreadsheet.ts:3726-3736, grid.ts:1462-1466, tiles drawn at :3464-3470.
   - **Pass B**: lays out 3 (260 > 300 + 60 is false); drawing creates D7. Sheet 4.
   - **Pass C**: lays out **4**; drawing creates E7. Sheet **5**.

(In dev, React StrictMode mounts twice. The first instance's own observer, if still attached, lays out its own sheet,
not the one on screen. It does not change these counts.)

| Measured by the planner | From the chain |
|---|---|
| `.treb-grid` clientWidth **260** | box fitted to header 60 + 2 × 100 (RecordingGrid.tsx:472, :476-480, :486, :488-489) |
| `.treb-contents`, `.treb-top-header`, `.grid-tile`, selection **400** | pass C lays out 4 × 100 (base_layout.ts:2303-2305); `column_header.style.width = contents.style.width = total_width` (:2341) |
| scrollWidth **460** | 60 (header track, `grid-template-columns: 60px auto`) + 400 |
| clientHeight = scrollHeight **200** | 25 + 7 × 25. 7 rows < the 10-row cap (`boxRowCap` :399-401, `sheetExtent` :446-450). 200 > 175 + 25 is false, so no row padding (base_layout.ts:2328) |
| headers C and D after A, B | the 4 laid-out columns |
| B7's text runs into C and "ends …M_TW…" | C7 and D7 are empty, so they are marked as overflowed and B7's text is drawn across them (tile_renderer.ts:1896-1915). The drawing ends at the laid-out edge (x = 400, D's right edge), so the rest, "… has no value in every row yet.", is not shown. This matches what the planner saw. |

### 2a. Does the sheet hold 4 columns, or only the layout?

The **layout is 4** wide. By source, the **sheet holds 5**: one more, because pass C's drawing created E7. The text was
still reaching past D (the planner saw it cut at D), so the loop stepped to column 4.

The serialized `columns` is the cell store's count: `Sheet.columns` → `cells.columns` (sheet.ts:284). It is what
RecordingGrid reads through `SerializeDocument({ shrink: false })` (RecordingGrid.tsx:336-340, :417-425).

What decides it: a pass lays out the count as it is when the pass starts (base_layout.ts:2289). Its own drawing then
adds one column if a row's string still reaches past the last laid-out column (tile_renderer.ts:1889-1893 →
cells.ts:350). So after the last pass the sheet is one ahead of the layout.

**Not measured.** It would be settled by the Summary entry of `SerializeDocument({ shrink: false }).sheet_data`:
expected `columns: 5`, `rows: 7`. (The model test in §5e reproduces 4 / 5.)

### 2b. Candidates

| Candidate | Verdict | Source |
|---|---|---|
| The mount trim of Summary (:1137-1140) | **Out.** It holds: Summary is 2 × 7 after mount. Nothing writes past column B before the click: `updateSummaryValues` writes column 1 only (:1590-1600), and a write inside the sheet does not lay out (grid_base.ts:1647-1660). The click re-grows it anyway. | |
| The first ActivateSheet / tab switch laying out in the 699 px box | **In as step 0, but not what leaves 4.** It pads to 8, and the refit trim removes all 6 extra columns. | grid.ts:2928-2945, base_layout.ts:2316-2322, RecordingGrid.tsx:509-515 |
| The refit's order (fit, then trim) | **Out.** The order is needed: a box wider than the sheet at a layout pass pads (base_layout.ts:2316). The fit leaves exactly 260, so passes A, B and C do not pad. | |
| 88C4's fitWidth → height → fitWidth | **Out.** The width target (columns + header + chrome) is the same before and after 88C4. The second fitWidth does not change it, because `overflow: scroll` reserves the scrollbar either way (88C4 §6). | RecordingGrid.tsx:476-489 |
| The long overflowing text in B7 | **In: the cause.** Each layout pass and its drawing add one column while the text still reaches past the last laid-out column. Three passes follow the trim: the DeleteColumns microtask, TREB's observer and RecordingGrid's observer. | tile_renderer.ts:1853-1858, :1889-1893; cells.ts:347-350; grid.ts:8027-8029; spreadsheet-constructor.ts:338-339; RecordingGrid.tsx:1163-1166 |
| also: padding after the fit | Out: 260 > total + 60 is false for 2, 3 and 4 columns | base_layout.ts:2316 |
| also: `updateSummaryValues` as a layout trigger | Out: no layout flag inside the sheet; a draw only (grid.ts:8349-8351) | grid_base.ts:1647-1660 |
| also: borders on A..B (`applyGridBorders`) | Out: styles only, no cells past B | RecordingGrid.tsx:1123-1126, :1596-1599 |
| also: the `document-change` after DeleteColumns | Out: Subscribe reads Sheet 1 values and returns, no layout | RecordingGrid.tsx:1188-1211 |

### 2c. Did 88C4 introduce it?

**From source: no.** This session cannot run the pre-88C4 code, so this answer comes from source, not a measurement.

88C4's box changes are not links in the chain:
- the sort button: `display: none`, no size or layout change (88C4 §5)
- the row cap: Summary has 7 rows < 10, so the same 200 px height as before
- the second `fitWidth`: same width target (88C4 §6)

The links come from elsewhere:
- **TREB:** the overflow loop's bound and `EnsureCell`
- **Phase 82 correction 2:** the box exactly as wide as 2 columns, and the trim on `'sheet-change'`
- **Phase 20:** RecordingGrid's own ResizeObserver
- **Phase 49K:** the long message in B

So by source, the same 4 columns appear from Phase 82 correction 2 on, whenever a Summary row shows such a message.

### 2d. Every template? First view vs later switch?

- **Which templates.** Any template, **Force included**, whenever a Summary row holds a left-aligned string that
  reaches past B's right edge with blank cells to its right:
  - **(i)** every invalid-computation message in B: `SUMMARY_<ID> has no value because …`, recorderTemplateMockup.ts:261
    and :272, drawn bold. That is far wider than 100 px (WT's is 67 characters).
  - **(ii)** possibly a long label in A when B in that row is blank, which happens while a field awaits input
    (RecordingGrid.tsx:1583-1584). The longest labels are 32 characters (Crosshead E2309 "Lower Limit of Verification
    (mm)"), 28 (E2309 "Points below the Lower Limit") and 27 (Force "Lower limit of verification"). Whether those pass
    B's right edge depends on the font width, which source does not give: **not decided**. (The fix covers it either
    way: A is widened to its longest label, §5.)
  - **(iii)** a text value (CLS) would do the same only if it were wider than B.

  Numbers never overflow (tile_renderer.ts:1814, :1855-1856). So a Summary whose B shows only numbers and blanks stays
  at 2 columns. Force's Summary was not opened in a browser by this session.
- **First view vs later switch: the same.**
  - Summary is never on screen at mount: AddSheet makes it active only inside the mount effect, and :1145 switches
    back. No value is written there until the first recalculation.
  - Every switch into Summary, first or later, runs steps 0 to 2. Passes B and C follow whenever the box size changes.
  - Later passes keep adding one column each. One source is any box resize. Another is a **browser zoom**: a window
    `resize` with a new devicePixelRatio makes TREB lay out and draw (grid.ts:7347-7352) and sends RecordingGrid no
    event, so there is no refit.
  - A TREB **scale** change (`'scale'` → `'view-change'`, embedded-spreadsheet.ts:1033-1035) is refitted and trimmed
    (RecordingGrid.tsx:1176-1178), then pass A leaves layout 2 / sheet 3 until the next pass.
- **Back to Sheet 1:** it is laid out in the 260 box. That does not pad, because its columns are wider. Then it is
  refitted. It would grow the same way only if one of its rows had a string running past its last column. That was not
  seen in the 88C4 check and was not measured here.

## 5. Task 3: built after the owner's ruling A

### 5a. The ruling

Task 3 was stopped because every fix that keeps exactly 2 columns changes what row 7 shows: a 67-character message
cannot be shown on one line in a 100 px column. Four options were offered (A columns fit their text, B wrap, C cut,
D no change). The owner answered **"A: widen to fit"**.

### 5b. The change (RecordingGrid.tsx only, TREB's public API only)

Session diff against the file as it was before this session (MD5 `ACB36CD6…`): **+55 / −2 lines in 5 hunks**, 1684 →
1737 lines.

| Where (new line numbers) | What |
|---|---|
| :390-406, the comment block | Corrects `'view-change'`: it is TREB's own scale change, not the browser zoom (§7 #8). Explains the overflow growth and the fix. |
| :533-550, `fitSummaryColumnsToText` (new) | `SetColumnWidth([0, 1], default width × scale)`: A and B back to 100 px. Then `SetColumnWidth([0, 1], undefined, false)`: TREB's auto-size with `allow_shrinking` false (treb.d.ts:633-642). Each column ends at max(100, widest text + 14). `SetColumnWidth` names no sheet, so it acts on the active one (grid_base.ts:620-627 → grid.ts:8080); the caller makes sure that is Summary. |
| :1043 and :1045-1059, in `refitActiveSheet` | When the refit trims and the active sheet is Summary: the auto-size first (inside the programmatic-write guard), then the sheet is read again, then the box fit and the trim exactly as before. It is read again because the widths changed, and the auto-size can lay out at once (grid.ts:8109-8122). |
| :1655-1658, end of `updateSummaryValues` | If Summary is the active sheet, refit it (auto-size, box fit, trim) after the new values. |

When it runs:
- on a switch to Summary (`'sheet-change'`, :1230)
- on `'view-change'` while Summary is active (:1226)
- after new values while Summary is on screen (:1658)

When it does not run:
- at mount: Summary is never on screen then (§4 2d). The phase49k test that no Summary width is set at mount still
  passes.
- `addRow` / `deleteSelectedRow`: they call `refitActiveSheet(false)` and act on Sheet 1.
- on Sheet 1, ever.

Why both calls:
- With shrinking allowed (TREB's default), the auto-size would cut B to the width of its numbers (42 px in the model).
- With shrinking off but no reset, B would stay wide after the message is gone.
- Reset to 100 px, then auto-size without shrinking: max(100, text + 14) every time.

The mutation check in §5e shows each part is needed.

**Margin.** None was added beyond TREB's own. The auto-size gives text + 14 px, and TREB draws past a cell only when
text > width − 8 (tile_renderer.ts:1821), so 6 px are left. Both numbers come from the same font through `PrepText` /
`MeasureText` (tile_renderer.ts:183-223, :1800). At the stop I wrote that "adding a small margin is part of the build":
TREB's own 6 px is that margin.

### 5c. The chain link broken

**Link 1: a left-aligned string reaching past B's right edge.**
- After the auto-size, every text in A and B is at most its column width − 14. So `overflow` at
  tile_renderer.ts:1821 is false for every Summary cell.
- The loop at :1889-1893 never runs. No `CellData` call goes past B, `EnsureCell` creates nothing (cells.ts:347-350),
  and the sheet stays at 2 columns.
- The trim's own pass and both observers' passes then lay out 2 and draw 2. So does a browser zoom's pass, which sends
  no event.

TREB's own links (the loop bound, `EnsureCell`) are unchanged: node_modules are not edited, and only the public API is
used (ADR-007).

### 5d. Why TREB still cannot pad (Phase 82), and why Sheet 1 is unchanged

- **No padding.** The box is fitted after the auto-size, from the widths read again: chrome + header + A + B
  (`fitBoxToSheet` :514-519 → `sheetExtent` :456-472 → `fitBoxToExtent` :485-508). So the `.treb-grid` client width =
  header + A + B = total + header. TREB pads only when client > total + header (base_layout.ts:2316), which is false.
- **The auto-size's own layout.** The auto-size can lay out in the old box (grid.ts:8109-8122) and pad there, for
  example the reset to 100 px inside Sheet 1's wider box. That happens inside the refit, before the fit and the trim,
  and the sheet is read again after it, so the trim removes those columns. A test checks that no layout after the trim
  pads.
- **Narrow screens.** If the page is narrower than chrome + header + A + B, the box is capped at the page width
  (`max-width: 100%`, :491). The client is then smaller than the columns: no padding, and the grid scrolls sideways
  within A and B, never onto empty columns. Not checked in a browser.
- **Sheet 1.** The new code runs only when the active sheet is Summary (`isSummary` :1045,
  `activeSheetId(sheet) === summarySheetId` :1658). These are untouched:
  - Sheet 1's own widths (Phase 20 `computeColumnWidths`, set once at mount)
  - its refit, trim and 10-row cap
  - the sort button `display: none` (now :1115-1116, was :1066-1067)
  - the Test Data starting rows, GridKeyMonitor and the Test Data grid key

  Undoing this session's 4 edits gives back the exact pre-session file (§8).
- **Phase 20's reason** not to auto-size Sheet 1 (merged section-header rows, :633-656) does not apply to Summary,
  which has no merged cells.

### 5e. Tests: phase88c4GridFit.test.tsx (8 new; 88C4's 13 unchanged)

The fake gets an **opt-in text model**. It is OFF for 88C4's 13 tests: each part is new, or behind `if (textModel)`.
With it on:
- each cell's value is kept (SetRange), and DeleteRows / DeleteColumns move the values
- right after every layout, a draw: a string wider than its cell − 8 runs on to the right, and each cell it checks is
  created, up to index = the laid-out column count. A cell with a value stops it (tile_renderer.ts:1821-1927,
  base_layout.ts:2324, cells.ts:350).
- `SetColumnWidth` takes TREB's arguments: a column list, and a width or the auto-size (widest text + 14,
  `allow_shrinking`). Then it lays out when the box is wider than all the columns, or redraws (grid.ts:8074-8122,
  :2767-2791).
- `browserZoom()`: a layout with no event (grid.ts:7347-7352)
- text width: 7 px per character (a model)

The fixtures:
- the Extensometer template's 7 Summary labels (fixtures/extensometerIso9513Template.ts:341-375)
- B1–B6 numbers, B7 WT's 67-character message
- Sheet 1 with 7 columns (box client 631 px; the planner's was 699)

| Test | Shows |
|---|---|
| control: the auto-size measures nothing, so the columns stay 100 px | The model gives the planner's numbers: client **260**, layout 4 × 100 = **400**, scrollWidth **460**, sheet **5**. A1, A3 and A4 are cut at A's edge; B7 runs on. A browser zoom then makes it layout 5 / sheet 6. |
| on the Summary tab, read-only false and true | A = 147 (widest label, 19 characters + 14), B = 483 (67 + 14). No text is wider than its cell. Sheet 2 / layout 2. Box 15 + 60 + 147 + 483 = 705 wide, 240 high (7 rows). Client 690 = header + the laid-out columns, so there is nothing to scroll onto. No layout after the trim pads. Order: SetColumnWidth 100, auto-size, then DeleteColumns. |
| after mount | Summary 2 columns, no width set on it |
| tab switch Summary → Sheet 1 → Summary | Sheet 1's box and size as in G3, with no width call on Sheet 1 after mount (only Phase 20's, all plain numbers). Summary 2 / 2 again, 147 / 483. |
| TREB scale (`'view-change'`) and browser zoom (no event) | 2 / 2 after each; client = header + A + B |
| new values while on Summary | B 100 → 483 (message) → 100 (numbers only); box 322 → 705 → 322; 2 / 2 throughout |
| a long label (32 characters) beside a blank value | A = 238, B = 100, box 413, 2 / 2 |

**Mutation check.** Each part of the fix was removed in turn, only in memory: a Vite `load` hook in a test config in
this session's scratchpad served the changed RecordingGrid.tsx to the test run. Nothing in the project was changed for
it, and the dev server was not touched.

| Removed in memory | New tests failing |
|---|---|
| 1. the auto-size call in the Summary refit | 6 of 8 (the tab switch gives sheet 5 / layout 4, the planner's state) |
| 2. the refit after new values | 1 (new values: B stays 100) |
| 3. `allow_shrinking` false | 2 (B shrinks to 42 and 21 px) |
| 4. the reset to 100 px | 3 (the order check twice; B stays 483 after the message is gone) |

The control and after-mount tests pass in all four, as they should: they do not depend on the fix.

### 5f. What jsdom cannot show

- **Real text widths.** The model uses 7 px per character. The real width of WT's bold red message, and so B's real
  width, is not known here.
- **Real layout and scrollbars.** The fake's chrome is a fixed 40 px high and 15 px wide.
- **The observers.** The real order and timing of TREB's own ResizeObserver and RecordingGrid's (the fake runs one
  observer twice per settle).
- **A real browser zoom.** That is the device-pixel-ratio change, and whether text measures 1–2 px differently at
  another ratio. TREB does not measure again on a browser zoom. The 6 px margin should cover that, but it is not
  measured.
- **TREB's real drawing.** The fake models only the overflow loop's cell creation, not the text.
- **A narrow screen**, where the box is capped at the page width (§5d).

**The planner's Chrome check is the proof.** Suggested: the same steps as the planner's check (Data Record tab,
50 + Tab, then the Summary tab), then in DevTools:

```js
const g = document.querySelector('.treb-grid');
[g.clientWidth, g.scrollWidth, document.querySelector('.treb-contents').offsetWidth]
```

Expected:
- clientWidth = scrollWidth
- the contents width = A + B
- the whole message readable in B
- no column C header

Then the same after switching tabs both ways, and after a browser zoom in and out.

**The owner's check (2026-12-01):** after checking in Chrome, the owner answered **"Yes, 2 columns"**. Which of the
steps above were run (tab switches, browser zoom, the DevTools numbers) was not reported.

## 6. Task 4: final checks

Run after the fix. Summaries only; the full output is in this session's scratchpad.

| Command | Result | Exit |
|---|---|---|
| `npx vitest run src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx` | **21 passed** (13 + 8) | 0 |
| `npx vitest run --reporter=dot` (whole suite) | **331 files / 6037 tests passed, 0 failed** (331.78 s) | 0 |
| `npx tsc --noEmit` | no output | 0 |
| `npm run build` (`vite build`) | 1088 modules, built in 25.84 s. Warnings only: 8 Rollup `(!)` notices. Seven are "dynamically imported … but also statically imported" (firebase storage, firebase.ts, userService, customerService, jobNumberService, customerIdService, exceljs); one is the chunk size. None names RecordingGrid. | 0 |

6037 = 6029 (the Task 2 stop) + the 8 new tests.

**Logging.** 33 test files write to stderr, the same 33 as in the Task 2 stop run. That run had 169 `stderr |` lines;
this one has 170, the extra one being PowerShell's wrapper around the first. None is a RecordingGrid or 88C4 file, and
none is a failure.

**Correction to this RESULT:** at the Task 2 stop, §6 said there were "two `stderr |` lines". That was wrong: that run
had 169 lines, from the same 33 files.

## 7. Facts in the prompt found wrong

1. Expected status 177: it is **178**. H1 was already applied by the 88C4 session at 10:26:36, after this prompt was
   written (10:13:46). Reported at pre-work; the owner said continue.
2. Baseline "3 failed": after the owner's ruling, 88C4's final run was **0 failed** (88C4 §9).
3. Task 1 was already done (§3).
4. The baseline command's empty list is empty for the wrong reason: `$since` moved when the 88C4 session rewrote its
   RESULT (§2).
5. "column headers C and D, which are empty": **C7 and D7 carry B7's text**, which is cut at D's right edge (§4).
   This is why Task 3 needed a ruling.
6. "either the trim did not hold or something re-grew the sheet": **the trim held**. TREB's drawing re-grew the sheet,
   one column per layout pass (§4).
7. 2a assumes the sheet and the layout are either both 4 or differ. By source the sheet is **5**, one ahead of the
   layout's 4 (§4 2a).
8. "after a zoom": RecordingGrid's comment (:390) called `'view-change'` "a zoom", and the 88C4 test fakes a zoom that
   way. But `'view-change'` is TREB's own scale (embedded-spreadsheet.ts:1033-1035). The **browser** zoom sends no
   event: TREB lays out on window `resize` (grid.ts:7347-7352) and RecordingGrid never refits. The comment is corrected
   (§5b), and the new tests cover both kinds.
9. Minor: "`refitActiveSheet` :1012". The function was :1002-1022; :1012 was its `fitBoxToSheet` call.

## 8. Files touched

| File | Before | After |
|---|---|---|
| `src/modules/recorder/components/RecordingGrid.tsx` | 1684 lines, MD5 `ACB36CD6DF817818A33C1FA541F804C9` | **1737** lines, MD5 `D575BC7A0472D65FAA24CE23AB34171E` |
| `src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx` | 572 lines, MD5 `C2BCB1A5A27FEBD93EAB28169485C666` | **901** lines, MD5 `1EAF0DCE4C008282FFAE074A74F5E62E` |
| `docs/PHASE_88C4_CORRECTION_RESULT.md` (new) | — | this file |

How "only these changes" was checked:
- **RecordingGrid.tsx.** This session's 4 Edit calls were taken from the session transcript and undone in memory. The
  result has MD5 `ACB36CD6…` exactly, so nothing else in the file changed.
- **The test file.** The same undo (19 Edit calls, plus one `sed` rename inside the new tests, `runningOn` →
  `tooWide`) gives the 88C4 file's text exactly. This was compared with the file rebuilt from the 88C4 session's own
  parts, which has MD5 `C2BCB1A5…`.
- **One byte-level difference in the test file:** the 88C4 file had **mixed line endings**.
  - Its lines 21–401 ended in CRLF (381 CRs, from that session's `fake_body.tsx` part, joined with `cat`); the rest
    ended in LF.
  - The Edit tool wrote the file back with LF only.
  - No line's text changed. 88C4's 13 tests (original lines 406–572) were LF and are byte-identical.
  - `.gitattributes` (`* text=auto eol=lf`) would turn those CRLFs into LF at commit anyway.
- **Other files.** TestDataRecordPreview.tsx, calibrationRecordService.ts, draftStartingRows.ts,
  phase88c4TestDataStartingRows.test.tsx, phase82GridTrim.test.tsx and phase49jTestDataRecordPreview.test.tsx have the
  same MD5s as at pre-work. The 49J test was changed by the 88C4 session, not this one.

No dependency was added, node_modules were not edited, and TREB is still 38.6.2. The mutation config and the undo
check live only in this session's scratchpad; nothing was written to `src/`.

## 9. For the owner

The Summary tab now stays at 2 columns.

- **Column B is as wide as the longest thing in it.** The whole red message fits on one line, so the spreadsheet has
  nothing to run on into, and it no longer adds columns C, D and E. When only numbers show, B goes back to its normal
  width.
- **Column A is as wide as the longest label,** so labels are never cut either.
- **The box around the grid is exactly as wide as the two columns,** so there is nothing to scroll sideways onto.
- **The Data Record tab has not changed.**

This was checked with tests that imitate the spreadsheet, and then by you in Chrome: you saw 2 columns. If you did not
try a browser zoom (Ctrl + and Ctrl −) or a narrow window, those are the cases the tests could not prove.

Nothing is committed, pushed or deployed.
