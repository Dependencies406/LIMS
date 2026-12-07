# Phase 88C4 — RESULT: grid fit (F1), 10-row frame, Test Data starting rows, monitor removed

Date: 2026-12-01 · Branch `feature/trace-ui` at **f78d7d6** · Folder `C:\Users\seela\Desktop\LIMS-New`
Nothing committed, pushed or deployed.

**Status: DONE after an owner ruling.** Task 7 first stopped: 3 existing tests failed because Test Data now starts
with 5 rows (G4), and one assertion (`phase49jTestDataRecordPreview.test.tsx:262`) caused all three. **Owner ruling
2026-12-01: "Change :262 to 5 rows."** That line was changed. Final: **331 files / 6029 tests, 0 failed**, tsc 0,
build 0 (see §9).

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `f78d7d6`, as expected |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New f78d7d6 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` (the known Phase 75 leftover, not touched) |
| status before | **173** lines = 88C3's 172 + `?? docs/PHASE_88C4_PROMPT_GRID_FIT_AND_ROWS.md`, as expected. Compared with the list in 88C3 RESULT §1, the planner's doc moves are also there: `docs/PHASE_88C3_RESULT.md` and the 88C3 prompt now sit in `docs/completed/`, and `?? docs/PHASE_88C3_STATUS.md` is new. The count is the same. |
| node processes | PID 6400 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js` listening on `[::1]:5173` (parent PID 25268 `npm run dev`). Nothing runs from `LIMS-New-Backup`. |
| MD5 before | RecordingGrid.tsx `2293A7F54AE1BBA076073611D51940AD`, GridSizeMonitor.tsx `9E4DCD78343E77817665396C41649404`, phase88c3GridSizeMonitor.test.tsx `2737A79182C4212F08FCA4F03FF5764E`. All three equal 88C3 §8 and the prompt. |

The full `git status --short` list was saved before any edit. Status after: **178** lines. Compared with the saved
list, exactly these lines changed:

```
removed  ?? src/modules/recorder/components/GridSizeMonitor.tsx                          (Task 2, G6b)
removed  ?? src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx  (Task 2, G6b)
added     M src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx           (Task 4, G6a: 5 lines)
added    ?? src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx          (Task 6)
added    ?? src/pages/__tests__/phase88c4TestDataStartingRows.test.tsx                   (Task 6)
added    ?? src/services/draftStartingRows.ts                                            (Task 5)
added    ?? docs/PHASE_88C4_RESULT.md                                                    (this file)
added     M src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx                   (owner ruling, §9: 1 line)
added    ?? docs/PHASE_88C4_CORRECTION_SUMMARY_COLUMNS.md                                (NOT made by this session)
```

`docs/PHASE_88C4_CORRECTION_SUMMARY_COLUMNS.md` appeared during this session from outside it, probably from the
planner. It was not opened, read or acted on.

`RecordingGrid.tsx`, `TestDataRecordPreview.tsx` and `calibrationRecordService.ts` were already ` M`. Their lines
are unchanged.

## 2. Baseline

HEAD = f78d7d6, and the change-list command, run exactly as written, printed **an empty list** (`$since` =
2026-11-30 16:47:34, the 88C3 RESULT's write time). The suite was not run first. The baseline is carried from
88C3: **330 files / 6017 tests, 0 failed, tsc exit 0.**

## 3. Task 1: GATE. **PASS.** The cause of F1, from source

**The cause:** TREB's **table sort button**. TREB puts it inside `.treb-grid` on every grid, at `top: 100px`. It is
`1em` = 14 px tall. TREB hides it only with `opacity: 0`, so it still takes up layout space. Its bottom edge is at
**114 px**, so the scroll content can never be shorter than 114 px.

### 1a. Why the scroll content is 114 px while the client height is 76 px

| Link | Source |
|---|---|
| `.treb-grid` is the scroll node: `scroll_reference_node = this.container` | `treb-grid/src/layout/grid_layout.ts:84`; container = first `div` of `.treb-spreadsheet-body` = `.treb-grid` (`treb-grid/src/types/grid.ts:1592-1593`, `:1663-1664`; `treb-embed/markup/layout.html:76-77`) |
| `.treb-grid` is `position: relative; overflow: scroll` | `treb-embed/style/grid.scss:80-85`; the same rule is in the shipped `dist/treb-spreadsheet.mjs` |
| The sort button is created on every grid and appended to that node during CreateSpreadsheet | `base_layout.ts:373-375` (created), `:1489-1490` (`container.appendChild(this.sort_button)`), called from `grid.ts:1697` ← `embedded-spreadsheet.ts:993` (in the constructor, synchronous) |
| Its CSS: `position: absolute; top: 100px; left: 100px; width: 1em; height: 1em; opacity: 0` | `treb-embed/style/table.scss:27-38`. The shipped dist has the same rule: `.treb-main.treb-main .treb-sort-button{…height:1em;left:100px;opacity:0;…position:absolute;top:100px;…width:1em…}` |
| 1em = 14 px, measured as border-box | `.treb-main.treb-main { font-size: 14px }` (`layout.scss:105`), `button { all: revert; box-sizing: border-box }`, `button, input { font: inherit }` (`layout.scss:115-136`); nothing in the grid sets another font size |
| It is never moved or shown here: only `ShowTableSortButton` sets its top/left/opacity, and only for a cell in a TREB **table** | `grid.ts:4078-4080` → `base_layout.ts:778-818`. RecordingGrid creates no tables (no `InsertTable`). `HideTableSortButton` only sets opacity, pointer-events and tabindex (`base_layout.ts:474-477`). No TREB code sets its `display`. |
| An `opacity: 0` absolutely positioned child is part of the scroll node's scrollable overflow | CSS: opacity does not take a box out of layout |
| The rows: header track 1 px (`grid_layout.ts:151`; Sheet 1 header_offset 1×1) + contents in grid row 2, height = Σ row heights = 3 × 25 = 75 (`base_layout.ts:1691`, `:2342`) | content edge = 1 + 75 = **76** |
| The box was fitted so `.treb-grid` clientHeight = 1 + 75 = **76** (`fitBoxToExtent`) | planner measured 76 |

**scrollHeight = max(rows edge, button edge) = max(76, 100 + 14) = 114.** 114 − 76 = **38 px** to scroll.

### 1b. Why 4 data rows give 151 / 151

Rows edge = 1 + (2 + 4) × 25 = **151**. Button edge = 114 < 151. scrollHeight = max(151, 114) = **151** = clientHeight
(box fitted to 151). The scroll range is 0.

### 1c. Why typing and pressing Tab scrolls by 38 px

| Step | Source | Value |
|---|---|---|
| Tab (no modifier) moves the selection and calls `ScrollIntoView(selection.target)` | `grid.ts:6720-6770` | target row 2 (the data row) |
| `height = clientHeight − column_header.offsetHeight` | `base_layout.ts:1892`; column header height = header + frozen rows (`grid_layout.ts:156`, `:197`) | 76 − (1 + 2 × 25) = **25** |
| viewport = [scrollTop, scrollTop + height] | `:1897-1900` | [0, 25] |
| offset.y = frozen row tile height = rows 0–1 | `:1908`; `:2405-2409`, `:2435-2436` | 50 |
| target rect, sheet coordinates (no header) | `CellAddressToRectangle` `:2896-2936` | top 50, bottom 75 |
| `top < viewport.top + offset.y`? 50 < 50: no. `bottom > viewport.bottom`? 75 > 25: **yes** | `:1927-1934` | `options.top = 75 − 25 = 50` |
| `scrollTo({ top: 50 })`. The browser clamps it to scrollHeight − clientHeight | `:1948` | min(50, 114 − 76) = **38** |
| After the scroll, row 2 is drawn at viewport y = 1 + 50 − 38 = 13 … 38, under the sticky frozen header (0 … 51) | `grid.scss:145-153` (sticky top header) | row hidden |

At 4 rows TREB asks for the same scroll, but the clamp is 151 − 151 = 0, so nothing moves. The bottom check at
`:1931` is a TREB quirk: it does not add the frozen height to the bottom edge, so in a grid with frozen rows TREB
always asks to scroll. It does no harm only when there is nothing to scroll.

### 1d. Where the same cause appears

All grids are RecordingGrid: Record page, Test Data, and every direction (range) panel. The cause is the same in each.
Before the fix:

- **Sheet 1** (row edge = 1 + 50 + 25n at scale 1): **1 data row → 38 px**, **2 → 13 px**, 3 or more → none.
  This holds whenever addRow or deleteSelectedRow brings the count to 1 or 2.
- **Summary** (header track 25 px, no frozen rows; edge = 25 + 25k): k = 1 → 64 px, k = 2 → 39 px, k = 3 → 14 px.
  With no frozen rows, ScrollIntoView's check is correct there (offset 0, height = clientHeight − 25), so Tab does
  not scroll it. A mouse wheel or touch drag could.
- **Tab switch**: the same values for whichever sheet is shown.
- **Zoom**: rows scale but the button does not (CSS px), so at scale < 1 more grids fall under 114. Example: at 0.8,
  3 data rows give 1 + 5 × 20 = 101, so 13 px.
- **Sideways**: the button's right edge is also 114 px. A sheet narrower than that (one narrow column) could scroll
  sideways. No current template is that narrow as far as I know, but I have not checked them all.

### Candidates ruled out (with source)

- **Overlay editor**: `opacity: 0` (`overlay_editor.ts:112-117`), but while editing it is placed on the cell rect
  shrunk by 1 px (`grid.ts:6386` `rect.Expand(-1, -1)` → `overlay_editor.ts:360` `ApplyStyle`). Before the first
  edit it has height 0 at the top-left. It never goes below the rows.
- **dropdown_caret**: `display: none` (`dropdown-select.scss:29`) until `ShowDropdownCaret` (`base_layout.ts:1794`).
  Then it sits inside the cell's height (`top = bottom − height`, `:1765`).
- **dropdown_list**: `display: none` unless the caret is `.active` (`dropdown-select.scss:54`, `:79-84`), so only
  while the user has the list open (see §5, "Not fixed").
- **spill_border**: an `<svg>` (300 × 150 by default) at the static position. `RenderSelections` sets it to
  `display: none` on every render (`grid.ts:5499` → `base_layout.ts:1825-1826`). If it were shown, the content would
  be at least 150, not 114.
- **tooltip, note_node, title_node, mock_selection**: `position: fixed` (`tooltip.scss`, `note.scss`,
  `grid.scss:199-204`). Their containing block is the viewport, not `.treb-grid`.
- **column header**: sticky, 51 px tall, in a 1 px track. Edge 51 < 76.
- **annotation_container / grid_selection**: top = header, height = Σ rows (`grid_layout.ts:283-292`). Edge 76.
- **autocomplete**: only with `formula_bar` (`grid.ts:1597`), which is off.
- **500 px pre-layout (`:1001`) then DeleteRows**: not part of the chain. The button's place comes from CSS. The
  measured 76 shows that the contents were already re-laid-out at 3 rows when the planner measured.

### Facts in the prompt found wrong (none changed what a task does, so I did not stop; same handling as 88C3 §3 item 2)

1. **Task 4, width:** "when capped, a vertical scrollbar appears inside `.treb-grid` and narrows its clientWidth".
   This is not what happens. `.treb-grid` is `overflow: scroll` (`grid.scss:85`, also in the shipped dist), so with
   normal scrollbars both scrollbars' space is always reserved. With overlay scrollbars (phones, tablets, macOS) they
   take no width either way. Capping does not change clientWidth. I still added the width re-fit, as asked; it changes
   nothing. Note for VERIFY: on Windows an **empty horizontal scrollbar track is always drawn**, as before this phase.
   What to check is that it has nothing to scroll.
2. **"TREB facts comment block :330-371"**: the Phase 82 block starts at **:317**. Its lines :317-320 also said
   "up to 500 px". Both parts were updated.
3. **"dropdown_list / dropdown_caret are placed below the selected cell (base_layout.ts:1762-1769)"**: only the list
   is below (`top = bottom + 2`). The caret sits beside the cell on the right (`left = right + 1`), at the cell's
   bottom edge (`top = bottom − height`).
4. **"overlay editor … positioned at :221-222"**: that runs only in `Focus()` when the editor is not focused. During
   an edit it is positioned by `rect.ApplyStyle` (`overlay_editor.ts:360`).
5. **G3, "(it has no header rows)"**: Summary has no frozen header rows, but TREB keeps a 25 px header track there
   (60 × 25). The box includes it, so the Summary cap is 10 rows + that 25 px.

## 4. Task 2: monitor removed

- 2a. `git status --short`: both files were `??`. MD5s `9E4DCD78…` / `2737A791…` equal 88C3 §8 (§1 above).
- 2b. Deleted `GridSizeMonitor.tsx` and `phase88c3GridSizeMonitor.test.tsx`.
- 2c. RecordingGrid: removed all 22 added lines from 88C3 §5: import :85; comment, flag and hook :879-883; every
  `gridLog.log` line; render :1648. The 7 changed lines are restored: `refitActiveSheet(trim: boolean)` and its four
  callers have one argument again, and the two early returns are `if (!sheet) return;` and
  `if (rowCount === 0) return;`. 22 + 7 matches 88C3's `git diff --stat` (29 insertions, 7 deletions). The file went
  from 1656 to 1634 lines before the Task 3/4 edits. GridKeyMonitor and the keylog flag were not touched.
- 2d. `grep -rn "gridLog\|GridSizeMonitor\|gridlog\|showSizeMonitor" src` printed **nothing** (exit 1).

## 5. Task 3: F1 fix

`RecordingGrid.tsx`, right after `CreateSpreadsheet` (:1063-1067):

```ts
const sortButton = container.querySelector<HTMLElement>('.treb-sort-button');
if (sortButton) sortButton.style.display = 'none';
```

- **Chain link broken:** "the sort button is laid out at 100–114 px inside `.treb-grid`". With `display: none` it has
  no box, so scrollHeight = max(clientHeight, rows edge). That is equal to clientHeight whenever the box fits all
  rows. For 1 data row: 76 / 76, so there is no scroll range and the Tab scroll (§3 1c) is clamped to 0. This stays
  true after typing + Tab, addRow, deleteSelectedRow, a tab switch and a zoom, because the button is created once
  per grid (`base_layout.ts:373`), never re-created, and TREB never writes its `display`.
- **Why TREB still cannot pad:** the fix changes no box size. TREB's pad test reads only `clientWidth` and
  `clientHeight` (`base_layout.ts:2316`, `:2328`), not the scroll size. With `overflow: scroll` the client size does
  not depend on whether there is anything to scroll.
- **Not fixed (TREB, out of scope):** (i) while the "Standard" dropdown list is open it hangs below the cell
  (`top = bottom + 2`, `max-height: 10em`), so a 1-row grid can scroll while it is open. When it closes the content
  shrinks and the browser clamps scrollTop back. (ii) In a **capped** box, TREB's quirk (§3 1c) can scroll up to
  50 px more than needed when you move into the last two visible rows. The row then sits 50 px above the bottom
  edge and stays visible, because a capped box is at least 1 + 50 + 250 = 301 px > 126 px.
- **What jsdom cannot show:** real layout, `scrollHeight`, `clientHeight`, scrollbars and TREB's ScrollIntoView.
  The new test models scrollHeight from Task 1's chain (§7). That is a model, not a measurement. The owner's
  dev-server check is the proof.

## 6. Task 4: 10-row frame (G2, G3)

- **Rule:** the box height is computed from rows [0, min(target.rows, cap)). The cap is `FIRST_DATA_ROW + 10` = 12
  on Sheet 1 and `10` on Summary: `GRID_MAX_VISIBLE_DATA_ROWS = 10`, `boxRowCap(isSummary)`. It uses the same
  serialized row heights × scale as before (`sheetExtent`, now with a `boxRows` count). `target`, which is what
  `trimActiveSheet` cuts to, is unchanged.
- **The four fit paths** all pass the cap (`fitBoxToSheet(…, rowCap, skipRow?)`, now a required argument): mount
  Summary (:1139, `boxRowCap(true)`), mount Sheet 1 (:1150), `refitActiveSheet` (:1012, `boxRowCap(isSummary)`),
  and the deleteSelectedRow pre-shrink with skipRow (:1530). With skipRow, the rows counted are the first `boxRows`
  rows that are not the deleted one.
- **Box ≤ sheet:** a capped box is shorter than its sheet, so `clientHeight > total_height + header` is false and
  TREB adds no rows (`base_layout.ts:2328-2334`, confirmed).
- **Height cap :447 removed.** `GRID_MAX_HEIGHT_PX` is kept only for the 500 px pre-layout (:1039). Task 1 showed the
  pre-layout is not part of F1.
- **Width re-fit:** `fitBoxToExtent` now runs `fitWidth()` (chrome = offsetWidth − clientWidth; width = chrome + sheet
  columns + header; `max-width: 100%` kept), then the height, then `fitWidth()` again, then the existing
  over-size trims. The box is never wider than the columns + header + chrome. As item 1 in §3 explains, the second
  fit normally changes nothing.
- **Comments updated:** the block at :317-391 (new rule and F1 explanation) and the render comment (:1666-1669).
- **phase82GridTrim.test.tsx (G6a, nothing else)**: `neededHeight` (:390) = `CHROME_H + MAIN_HEADER.height +
  sheetRows × DEFAULT_ROW_HEIGHT`, which is chrome + header + rows × row height, as required. Test h's 5- and 6-row
  expectations are under the cap and unchanged. Its `toBeLessThanOrEqual(500)` / `toBeGreaterThan(500)` lines (:481,
  :496) were not touched and still hold.

```
:7    * columns, and the grid box is as tall as its rows, up to 500 px.
   →  * columns, and the grid box is as tall as its rows, up to 10 data rows (Phase 88C4; was 500 px).
:478  it('h. box height: as tall as the rows up to 500 px, capped above; …
   →  it('h. box height: as tall as the rows up to 10 data rows, capped above; …
:498  expect(large.container.style.height).toBe('500px');
   →  expect(large.container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 10)}px`);
:542  it('l. 30-row record: box 500 px tall; the rows stay FIRST_DATA_ROW + 30', …
   →  it('l. 30-row record: box 10 data rows tall; the rows stay FIRST_DATA_ROW + 30', …
:545  expect(container.style.height).toBe('500px');
   →  expect(container.style.height).toBe(`${neededHeight(FIRST_DATA_ROW + 10)}px`);
```

`git diff --stat`: 5 insertions, 5 deletions. The file passes on its own (17/17) and in the whole suite.

## 7. Task 5: Test Data starts like a new record (G4)

New `src/services/draftStartingRows.ts`: `export const DRAFT_STARTING_ROW_CAP = 5` and
`draftStartingRows(defaultRowCount)`, which returns `Array.from({ length: Math.min(defaultRowCount, 5) }, () => ({}))`.
This is the same expression the draft used, so it gives the same count and a fresh `{}` per row.

```diff
--- calibrationRecordService.ts
+import { draftStartingRows } from './draftStartingRows';              (with the other imports, :78)
@@ :92-104 the Phase 21 Task 2 comment is kept as it was @@
-const DRAFT_STARTING_ROW_CAP = 5;
+// Phase 88C4: DRAFT_STARTING_ROW_CAP (5) and draftStartingRows() now live in ./draftStartingRows (imported above),
+// shared with the builder's Test Data tab (owner ruling G4).
@@ createDraft @@
-      const startingRows = (): RecordRow[] =>
-        Array.from(
-          { length: Math.min(version.snapshot.defaultRowCount, DRAFT_STARTING_ROW_CAP) },
-          () => ({} as RecordRow),
-        );
+      const startingRows = (): RecordRow[] => draftStartingRows(version.snapshot.defaultRowCount);

--- TestDataRecordPreview.tsx
+import { draftStartingRows } from '../../../services/draftStartingRows';
 /**
- * One blank row to start, as the old Test Data had — not a new draft's
- * `defaultRowCount` blank rows. A summary such as col_max over a formula
- * column waits while any row is blank (the record page does the same), so
- * extra blank rows would hide the summary until deleted. "+ Add Row" adds more.
+ * Phase 88C4 (owner ruling G4): Test Data starts like a new record — the same
+ * blank rows a new draft gets, `min(defaultRowCount, 5)` (draftStartingRows,
+ * shared with calibrationRecordService). Without directions these are the
+ * record's rows; with directions every direction gets this many and the
+ * record-level rows stay [], as on a new draft. Accepted consequence: a summary
+ * such as col_max over a formula column waits while any row is blank (the
+ * record page does the same), so it shows only once the extra rows are filled
+ * or removed with "− Delete Selected Row" (one row at a time).
  */
-function startingRows(): RecordRow[] {
-  return [{} as RecordRow];
+function startingRows(template: RecorderTemplate): RecordRow[] {
+  return draftStartingRows(template.defaultRowCount);
 }
-  … (hasDirections ? [] : startingRows()));                          (:183 → :188)
+  … (hasDirections ? [] : startingRows(template)));
-  … [direction.id, { rows: startingRows() }])),                      (:189 → :194)
+  … [direction.id, { rows: startingRows(template) }])),
```

The grid key (was :786, now :791), live recalculation and commit-time blank-row dropping are untouched.

## 8. Task 6: new tests (all pass)

`src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx`: **13 tests.** The TREB fake is copied from
phase82, plus three things: the sort button that TREB appends, a **model** of `.treb-grid` scrollHeight (rows edge
vs the button's 114 edge), and a zoom (layout + `view-change`).
- G2 (it.each): 3 / 10 / 11 / 30 data rows → box from 5 / 12 / 12 / 12 sheet rows; Sheet 1 keeps FIRST_DATA_ROW + n
  rows; width = columns + header + chrome; no padding (4 tests).
- The cap is 341 px in the fake (40 + 1 + 12 × 25).
- addRow 10 → 11 stays at the cap. deleteSelectedRow 11 → 10: the box at DeleteRows is ≤ the sheet after the delete,
  then fits all 10.
- deleteSelectedRow 12 → 11: the skipRow pre-shrink is capped (box at DeleteRows = cap).
- G3: 12 summary fields → on the Summary tab the box is 25 + 10 × 25 + chrome, Summary keeps 12 rows; back on Sheet 1
  the box fits Sheet 1.
- F1 (model): 1 data row: button `display: none`, clientHeight **76**, scrollHeight **76**. With the button laid out
  again the model gives the planner's **114 / 76, 38**. 4 data rows: **151 / 151** either way.
- F1 (model): the button stays out of layout and scrollHeight ≤ clientHeight after addRow, deleteSelectedRow, a tab
  switch each way, and a zoom.
- A capped box (30 rows) scrolls by design: its scroll content is the rows.
- `?gridlog=1` renders no `[data-testid="grid-size-monitor"]` and no `[gridlog]` console line.

`src/pages/__tests__/phase88c4TestDataStartingRows.test.tsx`: **6 tests.** Mocks copied from phase49j.
- No directions, defaultRowCount 3 / 8 / 1 → 3 / 5 / 1 blank rows (3 tests).
- With directions (Force template), defaultRowCount 3 / 10 → Tension and Compression each start with 3 / 5 rows
  (2 tests).
- `draftStartingRows` returns distinct objects; the cap is 5.

## 9. Task 7: final checks — stopped on 3 existing tests (G4), then the owner ruled

**After the ruling (final):**

| Command | Result | Exit |
|---|---|---|
| `npx vitest run src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx` | **10 passed** (the guide's 2 kN row and summary numbers are unchanged) | 0 |
| `npx vitest run --reporter=dot` (whole suite) | **331 files / 6029 tests passed, 0 failed** | 0 |
| `npx tsc --noEmit` | no output | 0 |
| `npm run build` | `✓ built in 27.54s` (run before the ruling; the ruling changed only a test file, so build was not re-run) | 0 |

The one changed line (owner ruling 2026-12-01, "Change :262 to 5 rows"):

```
:262  … .getAttribute('data-rows') || '[]')).toEqual([{}]);
   →  … .getAttribute('data-rows') || '[]')).toEqual([{}, {}, {}, {}, {}]);
```

`phase49jTestDataRecordPreview.test.tsx`: 363 lines, MD5 1657581FBC67D9E5DE0D96CA37046453.

**Before the ruling (the stop):**

| Command | Result | Exit |
|---|---|---|
| `npx vitest run --reporter=dot` (whole suite) | **331 files / 6029 tests: 3 failed, 6026 passed** (= 330 − 1 deleted + 2 new files; 6017 − 7 + 13 + 6 tests) | 1 |
| `npx tsc --noEmit` | no output | 0 |
| `npm run build` | `✓ built in 27.54s` | 0 |

Failing file: `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx`. Run alone once: **10 tests, 3 failed,
7 passed**, the same 3:

| Test | Fails at | Assertion |
|---|---|---|
| "2 kN row: F1 1.9996, Q1 0.0191, …" | :270 → helper `typeGuideStep10` **:262** | `expected [ {}, {}, {}, {}, {} ] to deeply equal [ {} ]` |
| "summary: FN 50, F0 0.06, CLS 2, LLV 0.001" | :282 → **:262** | same |
| "no Firestore write function is called while using Test Data (D3)" | :290 → **:262** | same |

The one line, `phase49jTestDataRecordPreview.test.tsx:262`:
`expect(JSON.parse(within(tensionPanel).getByTestId('recording-grid').getAttribute('data-rows') || '[]')).toEqual([{}]);`.
It checks that the Tension panel starts with one blank row. The Force template has `defaultRowCount: 10`
(`forceIso7500Template.ts:254`), so under G4 it now starts with min(10, 5) = **5**. This is the intended G4
behaviour. The rest of each test (typing the guide's 2 rows and checking the numbers) never ran. It was left
unchanged until the owner ruled (above).

## 10. Files touched

| File | Lines | MD5 |
|---|---|---|
| `src/modules/recorder/components/RecordingGrid.tsx` | 1684 | ACB36CD6DF817818A33C1FA541F804C9 |
| `src/modules/recorder/components/TestDataRecordPreview.tsx` | 887 | D9098A3FF79EA5E6EB05D948826CE601 |
| `src/services/calibrationRecordService.ts` | 2220 | 0D6C5C4065DDAEE47E482D3E73709383 |
| `src/services/draftStartingRows.ts` (new) | 22 | 427AC8185A57F4FA8F693A9C81EBBC1B |
| `src/modules/recorder/components/__tests__/phase88c4GridFit.test.tsx` (new) | 572 | C2BCB1A5A27FEBD93EAB28169485C666 |
| `src/pages/__tests__/phase88c4TestDataStartingRows.test.tsx` (new) | 128 | 169592FAA3E7A47F45CA864DFB26405E |
| `src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx` (G6a) | 608 | FF61142A470C186B947F4A210FCD7F7C |
| `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx` (owner ruling, :262 only) | 363 | 1657581FBC67D9E5DE0D96CA37046453 |
| `src/modules/recorder/components/GridSizeMonitor.tsx` | deleted | was 9E4DCD78343E77817665396C41649404 |
| `src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx` | deleted | was 2737A79182C4212F08FCA4F03FF5764E |
| `docs/PHASE_88C4_RESULT.md` (new) | this file | — |

RecordingGrid compared with its 88C3 version: 77 lines added, 49 removed. That is Task 2's 22 + 7, plus Tasks 3/4
(mostly comments). No dependency added, node_modules not edited, TREB still 38.6.2, no native dialog added or
changed, GridKeyMonitor and the keylog flag untouched.

## 11. For the owner: what changes on screen

- **Typing in a one-row grid and pressing Tab** (Force or Extensometer Test Data, Range 1, or a record) no longer
  scrolls the row out of sight under the grey header rows. The cause was a hidden "sort table" button inside the
  spreadsheet. It was invisible but still took space at 100–114 px, so a short grid could scroll a little inside
  itself. That button is now removed from the grid.
- **The grid frame** is never taller than 10 data rows under the header (the Summary tab: 10 rows). With more rows,
  the grid scrolls inside its frame. Before, the frame grew to 500 px.
- **Test Data** opens with the template's "Default row count" blank rows, at most 5, the same as a new record. In
  every range too. Summaries wait until those rows are filled, or until the empty ones are removed with
  "− Delete Selected Row".
- **The blue `?gridlog=1` box is gone.**
- On Windows the grid shows an empty grey scrollbar track along the bottom, as it always has. It is only a problem if
  it actually scrolls.
- The 3 Test Data tests that expected one starting row now expect five, per your ruling. All tests pass.
