# Phase 82 RESULT — Record grid shows only its own rows and columns

Run 2026-11-15 in `C:\Users\seela\Desktop\LIMS-New` (Claude Opus 5.5). Prompt: `docs/PHASE_82_PROMPT_RECORD_GRID_TRIM.md`.

## 1. Pre-work

```
git branch            -> * feature/trace-ui  (also: claude/phase-75-email-code-login-5aad3b (+, other worktree),
                         feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                         feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
git log -1 --oneline  -> 4cf4cb4 Phases 60-70B: Crosshead templates, record standards, instrument register, pop-up lists
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status            -> 125 lines in `git status --short` (many uncommitted phases), saved as status_before.txt
                         in the session scratchpad (outside the repo).
node.exe processes    -> PID 9024, 4380: "C:\Program Files\nodejs\node.exe" ...npx-cli.js -y @modelcontextprotocol/server-pdf --stdio
                         PID 19932:     node C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio
netstat :5173         -> nothing listening (no dev server running).
```
- Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no process uses it).
- As expected: branch `feature/trace-ui` at `4cf4cb4`, second worktree `.claude/worktrees/phase-75-email-code-login-5aad3b`
  (not touched).
- BEFORE test count: `npx vitest run --testTimeout=30000` -> **296 files / 5278 tests / 0 failed** (376.8 s).
  (Run with the longer timeout because of the known random 5 s timeouts; `npm test` adds only reporters.)

## 2. Task 1 — Gate

### 2a. Prompt facts

| Fact | Real line(s) | Match |
|---|---|---|
| RecordingGrid.tsx 70,747 bytes, 2026-11-04 03:40 | 70747 bytes, 2026-11-04 10:40:51 +0700 (= 03:40 UTC) | yes |
| `TREB.CreateSpreadsheet({...})` container..chart_menu, `undo: true`, no `expand` | :793-811 | yes |
| `rowCountRef` / `seedRowCount = Math.max(rows.length, 1)` | :721 / :785 | yes |
| `applyLayout(...)` call, function | :834 / :575 | yes |
| `FIRST_DATA_ROW` = 2 | recordingGridDocument.ts:52 | yes |
| column count = `layout.columns.length` | recordingGridDocument.ts:664 | yes |
| Summary: AddSheet :856, labels col 0, values col 1, `updateSummaryValues` :1269, `ActivateSheet(0)` :876, comment "AddSheet also makes the new sheet the active one" | :855-877, :1269 | yes |
| `sheet.Subscribe(...)` after every mount-time write | :899 | yes |
| `addRow` :1095-1172 writes row `FIRST_DATA_ROW + rowCountRef.current`, SetRange/ApplyStyle/SetValidation, no insert | :1095-1172 (:1101, :1112, :1125, :1160) | yes |
| `deleteSelectedRow` :1173, `sheet.DeleteRows(rowIndex, 1)` :1241, Summary selection refused first | :1173, :1241, :1193 | yes |
| ResizeObserver calls `sheet.Resize()` | :889-892 | yes |
| container `className \|\| 'min-h-[400px] h-[60vh] w-full'` | :1378 | yes |
| callers `className="min-h-[400px] h-[500px] w-full"` | DirectionPanel.tsx:478, RecordEntryPage.tsx:1629, TestDataRecordPreview.tsx:787 | yes |
| grep of src/ for the three classes finds these four lines only | same four lines | yes |
| TREB 38.6.2, ships source folders | package.json:3 `"version": "38.6.2"`; treb-*/src present | yes |
| `Sheet.Blank(style_defaults, name?, rows = 30, columns = 20, theme?)` | treb-data-model/src/sheet.ts:323 | yes |
| default `expand: true` / `expand?: boolean` | treb-embed/src/options.ts:390 / dist/treb.d.ts:80 | yes |
| grid.ts:6663-6670 "with expand off, a moved selection is clamped" | :6663-6671 is the **Shift+arrow (extend selection)** branch only. A plain move (arrow / Enter / Tab, no modifier) is clamped at :6747-6756 (`EnsureAddress` grows nothing with expand off, then `Select` with `Math.min(..., rows - 1)` / `columns - 1`). | **imprecise anchor**; behaviour holds (see below) |
| grid.ts:6471-6475 `EnsureAddress` grows only when expand on | :6471, :6475 `if (this.options.expand) {` | yes |
| d.ts :661 InsertRows, :670 InsertColumns, :679 DeleteRows, :688 DeleteColumns | same lines | yes |
| embedded DeleteRows calls `grid.InsertRows(start_row, -count)` | embedded-spreadsheet.ts:3400, :3410 | yes |
| grid_base.ts:461-467 InsertRows command names no sheet | :461-467 (`{ key, before_row, count }`); `FindSheet(undefined)` returns the active sheet :2135-2139 | yes |
| cells.ts:255-258 `DeleteRows` lowers the row count | :255-258 `this.rows_ -= count;` | yes |
| six test files mock `@trebco/treb`, all in `components/__tests__/` | grep of src/: exactly these six | yes |
| none of the fakes has DeleteColumns / InsertRows / InsertColumns | grep: none (none has SerializeDocument either) | yes |
| assertions RecordingGrid.test.tsx :471 :489 :506 :524, phase49k :238, `DeleteRows(3, 1)` :455 | same lines | yes |
| last suite 296 / 5278, 0 failed | BEFORE run: 296 / 5278 / 0 | yes |

**Prompt error found:** the grid.ts:6663-6670 anchor names the wrong block (Shift+arrow extend). Not a STOP: the
behaviour M2 needs (an un-modified move stays on the last row / column) is in TREB's source at :6747-6756.

### 2b. u1-u5

- **u1 — DeleteColumns lowers the column count; the layout is redrawn after both. YES.**
  - embedded-spreadsheet.ts:3430 `this.grid.InsertColumns(start_column, -count);`; grid_base.ts:558-563 command
    `{ key: CommandKey.InsertColumns, before_column, count }` (no sheet -> active sheet, :2135-2139).
  - treb-base-types/src/cells.ts:249-253 `public DeleteColumns(index: number, count= 1): void {` …
    `this.columns_ -= count;` (:252), reached from `Sheet.InsertColumns` (sheet.ts:2002) for `count < 0`.
  - Redraw: grid_base.ts:4360-4375 both commands set `flags.structure_event = true; flags.structure_rebuild_required = true;`.
    grid.ts:7905 `if (target_sheet === this.active_sheet) {` -> :7939 `this.QueueLayoutUpdate();` :7945 `this.Repaint();`
    (rows: tiles rebuilt synchronously, `Repaint` :3395-3397 `if (this.tile_update_pending) { … this.layout.UpdateTiles();`).
    Columns: grid.ts:8027 `this.QueueLayoutUpdate();` :8029 `this.DelayedRender(true, undefined, true);` (next microtask).
    On a sheet that is NOT active both only mark `pending_layout_update` (:7959, :8043) — so each sheet is trimmed
    while it is the active one.
- **u2 — With expand off, SetRange past the last row / column still grows the sheet and redraws. YES.**
  grid_base.ts:1647-1660 (`SetRangeInternal`) — no `expand` test anywhere in it:
  `if (!area.entire_row && !area.entire_column && ( area.end.row >= sheet.rows || area.end.column >= sheet.columns)) {`
  `sheet.cells.EnsureCell(area.end);` … `if (sheet === this.active_sheet) { flags.layout = true; }`;
  cells.ts:340-350 `EnsureCell` sets `this.rows_ = Math.max(this.rows_, row + 1)` / `this.columns_ = Math.max(this.columns_, column + 1)`;
  grid.ts:8362-8364 `if (flags.layout) { this.QueueLayoutUpdate(); }`.
  (i) A record with more than 28 rows / a template with more than 20 columns is still seeded whole (applyLayout's SetRange
  grows the sheet first). (ii) `addRow` needs no insert: its first write, SetRange on row `FIRST_DATA_ROW + n`, makes
  the sheet exactly one row longer (`row + 1`), on Sheet 1 (`onMainSheet`).
- **u3 — Mount-time DeleteRows/DeleteColumns are on the undo stack, but Ctrl+Z right after opening does not bring blank
  rows back.** TREB's undo is a stack of whole-document snapshots:
  embedded-spreadsheet.ts:1416 `this.FlushUndo();` (constructor) pushes the state at creation (an empty 30 x 20 Sheet 1);
  every data / style / structure event calls `DocumentChange` (:1249-1275), which serialises **in a microtask**
  (:6415-6417 `Promise.resolve().then(() => {` … :6428 `JSON.stringify(this.SerializeDocument(...))` … :6457-6458
  `if (this.options.undo) { this.PushUndo(json, undo_selection, false); }`), and the grid events themselves are
  published in a microtask (treb-utils/src/event_source.ts:93 `Promise.resolve().then(() => {`). The whole mount runs
  synchronously, so every snapshot pushed for it is taken AFTER the trim: there is no "seeded but untrimmed" snapshot.
  `Undo()` (:4554-4583) loads `undo_stack[--undo_pointer - 1]`, which right after opening is a trimmed snapshot.
  BUT pressing Ctrl+Z as many times as there were mount-time change events reaches the creation snapshot (empty
  30 x 20 Sheet 1, no record content). That was already so before Phase 82 (it also wipes the seeded values), and the
  stack is capped at 16 (:6539-6545, `if (length > 16)` :6541). Public API to stop it: none. `FlushUndo` is `protected` (:6552); the only public
  route is `LoadDocument(..., { flush: true })` (d.ts:1178-1181), which reloads the whole document — out of scope.
  Per the prompt: nothing is changed for it (see §7).
- **u4 — Height in pixels: no public API.** No TREB method returns row heights or content size (d.ts :430-1162 checked).
  TREB's own layout nodes give it: treb-grid/src/layout/base_layout.ts:1685-1691 `UpdateContentsSize` sets
  `this.row_header.style.height = this.contents.style.height = \`${height}px\`` where height is the sum of the row tiles,
  i.e. of every row's height (UpdateTiles :2288-2300 sums `RowHeight(i)` for `i < active_sheet.rows`). Nodes:
  `.treb-grid` (the scroll node, grid.ts:1664 `this.container.classList.add('treb-grid')`, overflow: scroll,
  style/grid.scss:85), and inside it `.treb-top-header` / `.treb-contents` (grid_layout.ts:44, :51).
  Needed height = (container.clientHeight − `.treb-grid`.clientHeight) [tab bar, horizontal scrollbar, borders]
  + `.treb-top-header`.offsetHeight + `.treb-contents`.offsetHeight. Read in `requestAnimationFrame`, after TREB's
  microtask redraws. If a node is missing or the content height is 0, the height is left as it is.
- **u5 — Row and column count: `SerializeDocument().sheet_data[i].rows / .columns` (public, d.ts:896).**
  treb-data-model/src/sheet.ts:2759-2762 `if (!options.shrink) { rows = this.rows; columns = this.columns; }`,
  :2843-2844 writes `rows, columns`; d.ts:2150-2154 `rows: number;` / `columns: number;`. Order of `sheet_data` =
  `this.model.sheets.list.map(...)` (embedded-spreadsheet.ts:5382). Sheet 1 is index 0 (as the code already assumes
  for GetSheetID(0) / RenameSheet(0) / ActivateSheet(0)); AddSheet appends (grid_base.ts:2092-2097
  `this.model.sheets.Add(sheet)`), so Summary is index 1. A new sheet is `Sheet.Blank(...)` = 30 x 20 (grid_base.ts:2090).

Also from source: base_layout.ts:2291 `if (!rows) rows = 100;` — a sheet cut to 0 rows would draw 100 rows, hence
"never fewer than 1".

### 2c. Plan

1. Container gets an inline `height: 500px` before `CreateSpreadsheet` (TREB lays out at today's height); `expand: false`.
2. RenameSheet(0), applyLayout (Sheet 1 active; SetRange grows it past 30 x 20 when needed).
3. If summary fields: AddSheet('Summary') (now ACTIVE), labels + borders as today.
4. One `SerializeDocument()` -> sizes. Summary (still active): DeleteRows(n, rows − n), DeleteColumns(2, columns − 2)
   when larger (n = summaryFields.length). Then ActivateSheet(0) as today.
5. Sheet 1 (active): DeleteRows(FIRST_DATA_ROW + seedRowCount, …), DeleteColumns(max(1, layout.columns.length), …).
   Targets never below 1; nothing deleted when the sheet is already that size. All before Subscribe.
6. addRow: unchanged writes (its SetRange grows Sheet 1 by one row); then re-measure the height.
7. deleteSelectedRow: unchanged `DeleteRows(rowIndex, 1)`; then re-measure the height.
8. Height (rAF after mount / addRow / delete): min(500, chrome + header + contents) px. Fallback className = `w-full`.

No STOP condition met: TREB's public API shrinks a sheet (DeleteRows / DeleteColumns) and stops it growing
(`expand: false`); a row is still added after the trim (addRow's SetRange, u2); a grid larger than 30 x 20 is still
seeded (u2); the size is known (u5) and the height is measurable (u4, from TREB's own layout nodes).

## 3. Tests — failing first, then passing

New file `src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx` (11 tests: a, a2, b, c, d, e, f, g, h,
h2, i). Its fake keeps a row/column count per sheet, tracks the active sheet, grows a sheet on SetRange past its end,
and builds `.treb-grid` / `.treb-top-header` / `.treb-contents` with fake heights (22 px a row, 1 px header, 40 px chrome).

- **Before the change:** 8 failed / 3 passed. Failing: a (`expected undefined to be false`, expand), b (`expected 30
  to be 3`), c (`expected 30 to be 4`), e (`expected 30 to be 8`), f (`expected 30 to be 7`), g and h (`expected '' to
  be '195px'`), h2 (`expected 'min-h-[400px] h-[60vh] w-full' to be 'w-full'`). Passing already (guards, not trim
  tests): a2 (40 rows x 25 columns kept whole, nothing deleted), d (no summary: no AddSheet), i (no columns: no throw).
- **After the change:** 11 / 11 pass.

## 4. The change

`src/modules/recorder/components/RecordingGrid.tsx`:
- Header public-API list: + DeleteRows / DeleteColumns / SerializeDocument (DeleteRows was already used but not listed).
- New comment block with the TREB facts used (file:line, 38.6.2), constants `GRID_MAX_HEIGHT_PX = 500`,
  `SUMMARY_COLUMN_COUNT = 2`, helpers `sheetSizes`, `trimActiveSheet` (targets never below 1 x 1; deletes nothing from a
  sheet already that size or smaller), `measureNeededGridHeight`.
- Mount: `container.style.height = '500px'` before CreateSpreadsheet; `expand: false`; after the Summary seed one
  `SerializeDocument()`, then the Summary trim (Summary active), `ActivateSheet(0)` (moved, same comment), the Sheet 1
  trim, `updateGridHeight()` — all before Subscribe.
- `updateGridHeight()` (rAF, cancelled on unmount): height = min(500, measured) px; nothing changes if unmeasurable.
  Called after mount, at the end of addRow and after deleteSelectedRow's `DeleteRows(rowIndex, 1)`.
- addRow's writes, deleteSelectedRow's delete, seeded values, styles, borders, widths, Freeze, write paths,
  onRowsChange, extractInputRows, inputMode and key handling: unchanged.
- Fallback className: `'w-full'`.
- **Ctrl+Z (u3):** no public API to clear the undo stack, so nothing was changed for it.

Callers, one line each: `DirectionPanel.tsx:478`, `src/pages/RecordEntryPage.tsx:1629`,
`TestDataRecordPreview.tsx:787` -> `className="w-full"`. Line endings kept (DirectionPanel CRLF, the others LF).

## 5. Existing tests (ruling M5) — every changed line

Only the five named assertions failed after the change (5 failed / 76 passed across the six files); nothing else.

| File | Line (now) | Change |
|---|---|---|
| RecordingGrid.test.tsx | +93, +94 | `DeleteColumns: vi.fn(),` / `SerializeDocument: vi.fn(() => ({ sheet_data: [{ rows: 30, columns: 20 }, { rows: 30, columns: 20 }] })),` |
| RecordingGrid.test.tsx | 473 (was 471) | `expect(sheet.DeleteRows).not.toHaveBeenCalled();` -> `expect(sheet.DeleteRows.mock.calls.filter(([start]) => start < 4)).toEqual([]); // Phase 82: …` |
| RecordingGrid.test.tsx | 491 (was 489) | same as above (`start < 4`) |
| RecordingGrid.test.tsx | 508 (was 506) | same as above (`start < 4`) |
| RecordingGrid.test.tsx | 526 (was 524) | same, `start < 3` (one-row grid) |
| RecordingGridSelection.test.tsx | +76, +77 | the same two vi.fn lines |
| phase58aTabletKeyboard.test.tsx | +70, +71 | the same two vi.fn lines |
| phase49kCorrectionSummarySheet.test.tsx | +117, +118 | `DeleteColumns: (...args: unknown[]) => onActive('DeleteColumns', ...args),` / `SerializeDocument: () => ({ sheet_data: state.sheets.map(() => ({ rows: 30, columns: 20 })) }),` |
| phase49kCorrectionSummarySheet.test.tsx | 240 (was 238) | `fake.calls.filter((c) => c.method === 'DeleteRows')` -> `fake.calls.filter((c) => c.method === 'DeleteRows' && (c.address as number[])[0] < 4)` + `// Phase 82: …` comment |
| phase49mSectionBand.test.tsx | +106, +107 | the same two onActive lines |
| phase53GridBorders.test.tsx | +146, +147 | the same two onActive lines |

Why the adjusted assertions still prove the point: the user's delete is `DeleteRows(rowIndex, 1)` with `rowIndex`
inside the record (rows `FIRST_DATA_ROW` .. `FIRST_DATA_ROW + n − 1`); the mount-time trim always starts at
`FIRST_DATA_ROW + n` (Sheet 1) or at `summaryFields.length` (Summary, 7 for the Force fixture). So "no DeleteRows
starting before the record's end" is exactly "the user's action deleted nothing", with the trim ignored.
The 30 x 20 in the fakes is TREB's own new-sheet size (sheet.ts:323).

## 6. Checks (one after another)

| Check | Result |
|---|---|
| BEFORE `npx vitest run --testTimeout=30000` | 296 files / 5278 tests / 0 failed |
| AFTER `npm test` | **297 files / 5289 tests / 0 failed** (+1 file, +11 tests); the known flake did not appear |
| `npx tsc --noEmit` | exit 0, no output |
| `npm run build` | exit 0 (`built in 59.41s`; the usual "chunks larger than 500 kB" warning only) |
| Mutation: `trimActiveSheet`'s DeleteRows line disabled (`if (false && …) // MUTATION`) | phase82GridTrim: 7 failed / 4 passed — **test a fails** (`expected 30 to be 7`), also b, c, e, f, g, h |
| Restored | 11 / 11 pass; `grep -c MUTATION RecordingGrid.tsx` = 0 |

## 7. `git status --short` compared with status_before.txt

New since the start (and only these): ` M` DirectionPanel.tsx, RecordingGrid.tsx, TestDataRecordPreview.tsx,
RecordEntryPage.tsx, the six test files; `??` docs/PHASE_82_RESULT.md, phase82GridTrim.test.tsx. None of the ten
` M` files was modified before this phase, so their `git diff` is this phase only. `docs/PHASE_82_STATUS.md` was
already untracked and is edited (its 82 row). `test-results/` and the build output are gitignored. Nothing committed.

## 8. Prompt facts found wrong

1. `grid.ts:6663-6670` is the Shift+arrow (extend selection) branch, not the plain move. The plain-move clamp with
   expand off is :6747-6756. The behaviour the prompt relies on holds. (§2a)

No other fact was wrong. Not a fact but worth knowing: before this phase `DeleteRows` was called but missing from
the header's public-API list.

## 9. Not seen in a real browser

Everything below is proven from TREB's source and from fakes only; jsdom cannot run TREB.
1. The trimmed grid on screen (owner checks 1, 6, 7): two header rows + the record's rows, no blank rows or columns;
   Force ISO 7500-1 still shows its last column; the Summary tab shows only its own rows.
2. Enter / down arrow on the last row and Tab / right arrow on the last column stay put (check 2).
3. + Add Row: the 6th row has colours and borders and is calculated; Delete row goes back to 5 (check 3).
4. The box height (check 4): the measurement (chrome + `.treb-top-header` + `.treb-contents`) has never run in a
   browser. A 1-2 px under-measure would leave a tiny inner scroll; an over-measure a thin strip below the last row.
5. Save Draft / reopen, committed record (check 5).
6. Ctrl+Z right after opening (check 8). From source: one Ctrl+Z loads a trimmed snapshot, so no blank rows come
   back. **But** pressing Ctrl+Z repeatedly (as many times as there were mount-time change events, up to 15) reaches
   TREB's creation snapshot: an empty 30 x 20 Sheet 1 with none of the record. That already happened before Phase 82.
   It is not prevented (no public API to clear the undo stack).
7. The box height follows the ACTIVE sheet's rows. It is measured after mount (Sheet 1 active), after + Add Row and
   after Delete row. If + Add Row is pressed while the Summary tab is showing, the box takes the Summary's height.
   Switching tabs does not re-measure: a Summary taller than Sheet 1 scrolls inside the box, a shorter one leaves
   space below it.
8. React StrictMode double mount (dev only): unchanged behaviour; the height frame is cancelled on unmount.
9. After Ctrl+Z undoes an + Add Row, the box height is not re-measured (undo is not hooked).

## Correction — shrink (2026-11-16, prompt `docs/PHASE_82_CORRECTION_SHRINK.md`)

### C1. Pre-work
- `git branch`: `* feature/trace-ui`. `git worktree list`: `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui];
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 (not touched).
- node processes: PID 28372 `npm-cli.js run dev`; PID 28820
  `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (dev server from the main folder);
  PIDs 27808, 28944, 20000, 30736, 11396, 2348 = `@modelcontextprotocol/server-pdf` (not the app).
  Nothing runs from LIMS-New-Backup. Work done only in `C:\Users\seela\Desktop\LIMS-New`. No commit.

### C2. Gate (TREB 38.6.2, `node_modules/@trebco/treb`)
`treb-embed/src/embedded-spreadsheet.ts`:
```
4397:  public SerializeDocument(options: SerializeOptions = {}): TREBDocument {
4401:    // add default for shrink, which can be overridden w/ explicit false
4404:    options = {
4405:      share_resources: true,
4406:      shrink: true,
4407:      ...options,
4408:    };
```
`treb-data-model/src/sheet.ts`:
```
2756:
2757:    let { rows, columns } = serialized_data;
2758:
2759:    if (!options.shrink) {
2760:      rows = this.rows;
2761:      columns = this.columns;
2762:    }
2763:    else {
2764:
2765:      // pad by 1 (2?)
2766:
2767:      rows += 2;
2768:      columns += 1;
```
Cause **confirmed**: without `{ shrink: false }`, `sheet_data[i].rows / .columns` is not the sheet's size.
`dist/treb.d.ts:896` `SerializeDocument(options?: SerializeOptions)`, :1540-1541 `shrink?: boolean` — public.

**Prompt fact found wrong (does not change the fix):** the prompt says shrink gives "used rows + 2". `sheet.ts:2746`
passes `nested: true`, and in the nested branch `treb-base-types/src/cells.ts:787` / `:807` return
`rows: last_row` (a 0-based INDEX), `columns: last_col + 1`. So the reported size is **used row count + 1** and used
column count + 1 (an empty sheet: `cells.ts:813` 0 x 0 -> 2 x 1). In the fake, a 5-row record with every row holding
a value (7 sheet rows used) reads as 8 rows, so the old trim deleted **1** row (30 -> 29), not 2. How many rows the
real Force record reads depends on which of its cells hold values (not checked in a browser). The fake follows the
source, not the prompt.

### C3. Test first (`phase82GridTrim.test.tsx` only)
- Fake `SerializeDocument(options)`: shrink defaults to true as at embedded-spreadsheet.ts:4404-4408; with shrink it
  returns `last_row + 2` rows and `last_col + 2` columns (nested toJSON + pad); with `shrink: false` the real size.
  "Used" = a cell given a non-empty value through SetRange (cells.ts:671, :687-694; styles do not count).
  DeleteRows / DeleteColumns pull the used extent in. Header comment updated with these citations.
- New test **j**: 4 template columns, 5 rows -> Sheet 1 ends at `FIRST_DATA_ROW + 5` rows and 4 columns, through
  `DeleteRows(FIRST_DATA_ROW + 5, 30 - (FIRST_DATA_ROW + 5))` and `DeleteColumns(4, 16)`.
- Run alone BEFORE the change: **9 failed / 3 passed (12)**. Failed: a (29 vs 7), a2 (41 vs 42), b (30 vs 3),
  c (29 vs 4), e (29 vs 8), f (29 vs 7), g ('500px' vs '195px'), h ('500px' vs '195px'), j (29 vs 7).
  Passed: d, h2, i. The 29 shows the failure the owner saw: almost nothing below the record was cut.

### C4. The change (`RecordingGrid.tsx`)
- :354 `sheet.SerializeDocument().sheet_data` -> `sheet.SerializeDocument({ shrink: false }).sheet_data`.
- Phase 82 comment block, size line (:334-337) now names `{ shrink: false }` and cites
  embedded-spreadsheet.ts:4404-4408. Nothing else.
- Run alone AFTER: **12 passed (12)**.

### C5. Checks
| Check | Result |
|---|---|
| `npm test -- --testTimeout=30000` | 297 files / **5290** tests passed (before: 297 / 5289; +1 = test j), exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 (usual >500 kB chunk warning only) |
| Mutation: `{ shrink: false }` removed | phase82GridTrim: 9 failed / 3 passed, **j fails**; restored -> 12 passed |

The six older grid test files were not changed; their fakes ignore the argument and still pass.

### C6. `git status --short` for the touched files
```
 M src/modules/recorder/components/RecordingGrid.tsx
?? src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx
?? docs/PHASE_82_RESULT.md
?? docs/PHASE_82_STATUS.md
```
Same lines as before this correction (all four were already modified / untracked from Phase 82); no other file's
status changed. `git diff --stat` on RecordingGrid.tsx now: 121 insertions, 8 deletions against 4cf4cb4.

### C7. Not verified
Not seen in a browser. The dev server (PID 28820) must be restarted and the page reloaded, then the 8 owner checks
from `PHASE_82_PROMPT_RECORD_GRID_TRIM.md` "Done when". First look: a 5-row record shows 2 header rows + 5 rows and
nothing below.

## Correction 2 — fit box (2026-11-16, prompt `docs/PHASE_82_CORRECTION_FIT_BOX.md`)

### F1. Pre-work
- `git branch`: `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b (+), feature/analysis-module,
  feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
  recovery/20251128-115142).
- `git worktree list`: `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui];
  `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 (not touched).
- `git status`: the same uncommitted phases as before; the four files this correction touches were already
  ` M` / `??` (RecordingGrid.tsx, phase82GridTrim.test.tsx, PHASE_82_RESULT.md, PHASE_82_STATUS.md).
- node processes: PID 34800 `C:/Program Files/nodejs/node.exe ... npm-cli.js run dev`;
  PID 31140 `node C:/Users/seela/Desktop/LIMS-New/node_modules/.bin/../vite/bin/vite.js` (dev server from the main
  folder; paths written with / here); PIDs 27808, 28944, 30736, 2348, 24840, 34628 = `@modelcontextprotocol/server-pdf`
  (not the app). Nothing runs from LIMS-New-Backup. Work only in `C:/Users/seela/Desktop/LIMS-New`. No commit.

### F2. Gate (TREB 38.6.2, `node_modules/@trebco/treb`, package.json `"version": "38.6.2"`)

**a. Padding, sizes, cell creation**

`treb-grid/src/layout/base_layout.ts` (`UpdateTiles`):
```
2288:    let rows = this.view.active_sheet.rows;
2289:    let columns = this.view.active_sheet.columns;
2299:    for (let i = 0; i < rows; i++) {
2300:      total_height += this.RowHeight(i);
2303:    for (let i = 0; i < columns; i++) {
2304:      total_width += this.ColumnWidth(i);
2316:    if (this.container.clientWidth > total_width + this.header_size.width) {
2317:      const add_columns = Math.ceil((this.container.offsetWidth - total_width) /
2318:        this.default_column_width);
2320:      total_width += add_columns * this.default_column_width;
2321:      columns += add_columns;
2322:    }
2328:    if (this.container.clientHeight > total_height + this.header_size.height) {
2329:      const add_rows = Math.ceil((this.container.offsetHeight - total_height) /
2330:        this.default_row_height);
2332:      total_height += add_rows * this.default_row_height;
2333:      rows += add_rows;
2334:    }
```
- The padding is there; the cited range 2312-2329 cuts the row block short (it runs to :2334). Not a STOP.
- `this.container` is the `.treb-grid` node (treb-grid/src/types/grid.ts:1663-1664 `this.container = container;`
  `this.container.classList.add('treb-grid');`, :1697 `this.layout.Initialize(container, {`).
- `RowHeight(i)` / `ColumnWidth(i)` = `Math.round(active_sheet.GetRowHeight(i) * this.scale)` (base_layout.ts:401-407);
  `GetRowHeight` = `row_height_map.get(row)` or `default_row_height`, `GetColumnWidth` = `column_width_[column]` or
  `default_column_width` (treb-data-model/src/sheet.ts:1010-1026). `scale` defaults to 1 (base_layout.ts:128) and is
  public as `get scale()` (dist/treb.d.ts:372).
- **`header_size` is part of the test** (the prompt leaves it out): grid_layout.ts:133-134
  `this.header_size.width = this.header_offset.x;` / `this.header_size.height = this.header_offset.y;`.
  Sheet 1: `headers: false` -> embedded-spreadsheet.ts:1421 `this.grid.ShowHeaders(this.options.headers);` ->
  grid_base.ts:4355 `this.active_sheet.SetHeaderSize(command.show ? undefined : 1, command.show ? undefined : 1);`
  = 1 x 1, applied only to the sheet active at creation. The Summary sheet is `Sheet.Blank` (grid_base.ts:2090) and
  keeps the defaults: row header 60 px (sheet.ts:56 `DEFAULT_ROW_HEADER_WIDTH = 60`, :306), column header 25 px
  (sheet.ts:214). No public API returns it; TREB writes it into the `.treb-grid` node's inline style on every layout:
  grid_layout.ts:150-151 ``this.container.style.gridTemplateColumns = `${this.header_offset.x}px auto`;`` /
  ``gridTemplateRows = `${this.header_offset.y}px auto`;``.

`treb-data-model/src/sheet.ts:2857-2861`:
```
2857:      default_row_height: this.default_row_height,
2858:      default_column_width: this.default_column_width,
2859:
2860:      row_height, // : flatten_numeric_array(this.row_height_, this.default_row_height),
2861:      column_width: flatten_numeric_array(this.column_width_, this.default_column_width),
```
`row_height` = every entry of `row_height_map` (:2822-2825); `column_width` only the non-default entries (:2517-2525);
defaults 100 / 25 (:122, :125). Public type: dist/treb.d.ts:2187-2196, `id?` / `name?` :2205-2208.
STOP condition not met: `SerializeDocument({ shrink: false })` carries all four, per sheet.

Cell creation while drawing — **not `GetCell(address, create_new)`** (the renderer calls GetCell with `false`,
tile_renderer.ts:310, :316). The render-time caller is `Render(tile)`:
```
tile_renderer.ts:692:   const cell = this.view.active_sheet.CellData({ row, column });
sheet.ts:1514:          const cell = this.cells.EnsureCell(address);
cells.ts:345:           this.rows_ = Math.max(this.rows_, row + 1);
cells.ts:350:           this.columns_ = Math.max(this.columns_, column + 1);
```
reached from `Repaint` (grid.ts:3395-3397 `if (this.tile_update_pending) { ... this.layout.UpdateTiles();`, then
:3464-3470 `this.tile_renderer.Render(tile);` for the visible tiles). Tiles are built only for the (padded) `rows` /
`columns` (base_layout.ts:2355, :2382), so without padding no cell outside the sheet is created.

**b. When TREB lays out / draws**

| Call | When | Lines |
|---|---|---|
| DeleteRows | **now**, inside the call | grid.ts:7905 (active sheet) -> :7939 `this.QueueLayoutUpdate();` :7945 `this.Repaint();` |
| DeleteColumns | next microtask | grid.ts:8027 `this.QueueLayoutUpdate();` :8029 `this.DelayedRender(true, undefined, true);` -> :3381-3386 `Promise.resolve().then(() => { ... this.Repaint(force, full_tile);` |
| SetRange past the end | next microtask (also at the end of a Batch) | grid.ts:8349-8350 `DelayedRender`, :8362-8364 `QueueLayoutUpdate`; Batch end :2676-2677 `this.DelayedRender(false);` |
| Resize() | **now** | embedded-spreadsheet.ts:3726-3730 -> grid.ts:1462-1466 `UpdateTiles(); ... Repaint(true)` |
| ActivateSheet (code, or a click on a tab) / AddSheet | **now** | grid.ts:2928 `this.QueueLayoutUpdate();` :2939-2945 `this.Repaint(...)`; AddSheet -> grid_base.ts:4517-4521 ActivateSheetInternal |

Events reach `Subscribe` only in a later microtask (treb-utils/src/event_source.ts:93 `Promise.resolve().then(() => {`).
So the box is set:
- **mount:** before each trim. Summary (active after AddSheet): fit the box to Summary's target, trim it;
  `ActivateSheet(0)` (the Summary-sized box is far smaller than the untrimmed Sheet 1, which has ≥ 30 rows); fit to
  Sheet 1's target, trim it. Earlier layouts ran on untrimmed sheets in the 500 px box; any cells they created are
  cut by the trims, which read the real size afterwards.
- **addRow:** after the writes. The sheet grows first; its layout runs a microtask later (or with the old, smaller
  box) — the box only grows after the sheet has.
- **deleteSelectedRow:** BEFORE `DeleteRows` (which lays out inside the call), to the size without that row.
- **tab switch:** there is no such point: a click on a tab activates the sheet and lays it out at once, before any
  event. So on the event the box is fitted to that sheet's target and the sheet is **trimmed again** (the switch's
  layout may already have created cells) — the case the prompt allows.

**c. Event on a tab switch — prompt fact wrong.** `'view-change'` is not it: both cited lines are in the
`case 'scale':` branches (embedded-spreadsheet.ts:1033-1035, :1227-1229; scale = zoom). A tab switch selects or
clears the selection with reason `'sheet-change'` (grid.ts:2894-2900) -> `Select` publishes
`{ type: 'selection', selection, reason }` (grid.ts:7005-7009) -> embedded-spreadsheet.ts:1022-1024 `UpdateSelection`
-> :6591-6596 `if (reason === 'sheet-change') { event.reason = reason; } this.Publish(event);`. Public type:
dist/treb.d.ts:2117-2120 `type: 'selection'; reason?: 'sheet-change';`. Active sheet: `get active_sheet(): string`
(d.ts:351; embedded-spreadsheet.ts:521-524, quoted when the name has a space). The handler takes `'view-change'`
(zoom changes every row height) the same way.

**d. Plan**
1. One function fits the box to the ACTIVE sheet for a target rows x columns: height = chrome + header + sum of row
   heights (≤ 500), width = chrome + header + sum of column widths, `max-width: 100%` (the parent caps it).
   Heights / widths from `SerializeDocument({ shrink: false })` x `scale`, rounded per row as TREB does.
2. chrome = container size − `.treb-grid` client size; header = `.treb-grid`'s inline grid template (TREB's own).
3. After setting the size, read the `.treb-grid` client size back and take off any excess over total + header —
   TREB's exact test (:2316, :2328), so rounding can never leave the box larger.
4. Mount: fit Summary, trim, ActivateSheet(0), fit Sheet 1, trim — all before Subscribe.
5. addRow: writes, then fit. deleteSelectedRow: fit without the row, DeleteRows, fit again.
6. Subscribe: `selection` with reason `'sheet-change'` (and `view-change`): fit the active sheet, trim it again.
7. measureNeededGridHeight / updateGridHeight (rAF) removed.

### F3. Tests first (`phase82GridTrim.test.tsx` only)
The fake now has a layout like TREB's (header comment cites each line):
- box = the container's inline height, and its inline width (or the page's 1200 px), capped by the page when
  `max-width: 100%`; `.treb-grid` client size = box − chrome (40 px high: tab bar + scrollbar; 15 px wide: scrollbar);
- a layout pads the ACTIVE sheet when the `.treb-grid` client size is larger than its rows / columns plus its header
  (base_layout.ts:2316-2334) and the padded rows / columns become part of the sheet (drawing creates the cells);
  the header is 1 x 1 on Sheet 1, 60 x 25 on a new sheet, and is written into `.treb-grid`'s grid template;
- timing as TREB: CreateSpreadsheet, AddSheet, ActivateSheet, DeleteRows, Resize lay out inside the call;
  DeleteColumns and SetRange in a microtask; events reach Subscribe in a microtask; AddSheet / ActivateSheet / a
  tab click send `{ type: 'selection', reason: 'sheet-change' }`; the ResizeObserver mock calls back on `settle()`;
- `SerializeDocument` carries default_row_height 25, default_column_width 100, row_height, column_width (non-default
  only); `SetColumnWidth` stores widths; `active_sheet` (quoted with a space) and `scale` getters; every layout is
  recorded as `layout` with [rows added, columns added].
New tests: **k** (5 rows, 4 columns: 7 x 4 after mount + layout; box height = 40 + 1 + 7 x 25 = 216 px, width =
15 + 1 + the 4 widths applyLayout set; `max-width: 100%`; no padding layout), **l** (30 rows: 500 px, rows stay 32),
**l2** (30 columns wider than the page: box capped at the page, no column added — added beyond the prompt's list, for
the width cap), **m** (addRow then deleteSelectedRow: 8 then 7 rows; at the moment of `DeleteRows` the box is already
≤ the height without the row; no padding layout), **n** (4 columns, 1 row, 6 summary fields: the click on Summary
pads it in the fake — asserted, the hazard is real — then Summary ends 6 x 2 with a 215 px x (15 + 60 + 200) px box;
back on Sheet 1 (padded by the switch, asserted) it ends 3 x 4 and the box fits Sheet 1 again).
Adjusted in THIS file only: g and h (old measurement chrome + top-header + contents with 22 px rows -> chrome +
1 px header + 25 px rows, after `settle()`), e and j (`DeleteRows` args sliced to the first two, because the fake now
also records the box height as a third value). a, a2, b, c, d, f, h2, i unchanged.
- **Before the change (run alone): 13 failed / 4 passed (17).** Failed: a (`expected 19 to be 7` — the owner's
  19 rows reproduced), b (19 vs 3), c (19 vs 4), e (19 vs 8), f (19 vs 7), g ('500px' vs '216px'), h ('500px' vs
  '216px'), j (19 vs 7), k (19 vs 7), l (13 vs 3 columns), l2 ('' vs '100%'), m (19 vs 8), n ('500px' vs '116px').
  Passed: a2, d, h2, i.
- **After the change: 17 / 17 pass.**

### F4. The change (`RecordingGrid.tsx` only)
- Removed `measureNeededGridHeight`, `updateGridHeight`, its rAF ref and the cleanup that cancelled it; `sheetSizes`
  replaced by `serializedSheets` (same `SerializeDocument({ shrink: false })` read) + `sizeOf`.
- New module helpers: `activeSheetId` (public `active_sheet` name -> `GetSheetID`), `sheetExtent` (row heights /
  column widths for a target size, rounded x scale, optional `skipRow`), `headerTrack` (TREB's grid template),
  `fitBoxToExtent` (max-width 100%; width = chrome + header + widths; then height = chrome + header + heights, ≤ 500;
  then TREB's own test on the real client size, any excess taken off), `fitBoxToSheet`.
- In the component: `targetSizeFor(isSummary)` and `refitActiveSheet(trim)`.
- Mount: Summary (active) fitted, then trimmed; `ActivateSheet(0)`; Sheet 1 re-read, fitted, then trimmed — all
  before Subscribe, as before. The 500 px start height before CreateSpreadsheet is kept.
- addRow: unchanged writes, then `refitActiveSheet(false)`.
- deleteSelectedRow: Sheet 1 fitted to its size without the selected row BEFORE `DeleteRows(rowIndex, 1)`, then
  `refitActiveSheet(false)`.
- Subscribe: `selection` with `reason === 'sheet-change'` and `view-change` -> `refitActiveSheet(true)` (fit, then
  trim again, inside the programmatic-write guard); the existing selection handling follows unchanged.
- Kept: `expand: false`, `shrink: false`, both trims, never below 1 x 1, the 58A/69 keyboard code, write paths.
- Comment block: the padding fact, the layout timing, the sizing rule; header API list + the two getters.

### F5. Checks
| Check | Result |
|---|---|
| `npm test -- --testTimeout=30000` | Run 1 (alongside the build): 297 files / **5295** tests passed, 0 failed, but 2 Vitest "Unhandled Errors" `[vitest-worker]: Timeout calling "onTaskUpdate"` -> exit 1. Run 2 (alone): 297 / 5295 passed, 0 failed, 1 such error -> exit 1. The error is a worker -> main-process report timeout; its stack names no test file. Before this correction: 297 / 5290 (+5 = k, l, l2, m, n). Not seen in correction 1 (exit 0); cause not proven. |
| `npx vitest run src/modules/recorder` (the area touched) | 34 files / 860 tests passed, no errors, exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 (`built in 2m 12s`; usual >500 kB chunk warning only) |
| Mutation: `fitBoxToExtent` sets a fixed `500px` and returns | phase82GridTrim alone: 13 failed / 4 passed — **k fails** (`expected 19 to be 7`), also a, b, c, e, f, g, h, j, l, l2, m, n |
| Restored | 17 / 17 pass; `grep -c MUTATION RecordingGrid.tsx` = 0 |

The six older grid test files were not changed (last written 2026-11-15) and pass; their fakes have no
`.treb-grid`, so the fit does nothing there and only the trims run, as before.

### F6. `git status --short` for the touched files
```
 M src/modules/recorder/components/RecordingGrid.tsx
?? src/modules/recorder/components/__tests__/phase82GridTrim.test.tsx
?? docs/PHASE_82_RESULT.md
?? docs/PHASE_82_STATUS.md
```
Same lines as before this correction (all four were already modified / untracked). `git diff --stat` on
RecordingGrid.tsx against 4cf4cb4: 246 insertions, 8 deletions. Nothing committed.

### F7. Prompt facts found wrong
1. `'view-change'` (embedded-spreadsheet.ts:1035, :1229) is published for a zoom (`case 'scale':`), not a tab switch.
   A tab switch sends `selection` with `reason: 'sheet-change'` (F2c). Did not change the fix: the prompt asked to
   confirm before relying on it.
2. Cells are created while drawing by `CellData` -> `EnsureCell` (tile_renderer.ts:692, sheet.ts:1514,
   cells.ts:340-353), not by `GetCell(address, create_new)` (the renderer passes `false`, tile_renderer.ts:310, :316).
3. The padding block is base_layout.ts:2316-2334; the cited 2312-2329 stops in the middle of the row part.
4. The sizing rule leaves out TREB's header: the test is `client > total + header_size` (:2316, :2328). Sheet 1's
   header is 1 x 1 px, the Summary's 60 x 25 px (TREB's new-sheet defaults; ShowHeaders(false) reaches only the
   sheet active at creation). Without it the Summary box would be 25 px too short and 60 px too narrow (a scroll).
   Side fact (from source, not seen): the Summary tab therefore shows TREB's A/B column letters and row numbers; Sheet 1 does not.

### F8. Not seen in a real browser
Everything is proven from TREB's source and a fake only. The owner's checks decide (restart `npm run dev`, reload):
1. A 5-row record: 2 header rows + 5 rows, nothing below or to the right; the box ends at the last row and the last
   column. With few columns the box is narrower than the page (left-aligned), by design.
2. Clicks right below / right of the grid select no cell (check 9).
3. Summary tab (check 10): only its rows and two columns; the box shrinks to it (about 60 + 200 px of columns plus
   the scrollbar — the tab bar inside such a narrow box may be cramped; not seen). Back to Data Record: its rows only.
   For one frame inside the switch TREB pads the new sheet before the trim runs; no paint happens in between
   (microtasks), but it is not seen.
4. Rounding: the fit re-runs TREB's own test on the real client size and takes any excess off, so a box can come
   out up to 1 px smaller than the sheet (a 1 px inner scroll), never larger. Not seen.
5. A box mounted while hidden (zero size): chrome reads 0, the box comes out smaller than needed (safe: no padding,
   an inner scroll), and is not refitted when shown until the next add / delete / tab switch.
6. After Ctrl+Z undoes a Delete row, Sheet 1 has one row more than the grid counts; the next tab switch trims that
   row away again (the grid already ignored it before this correction). After Ctrl+Z of + Add Row the box is not
   refitted (undo is not hooked).
7. The retrim on a tab switch is a DeleteRows / DeleteColumns, so it fires a document-change; the handler drops it
   when the rows are unchanged (`rowsEqual`), but before the first edit `lastEmittedRowsRef` is empty and it may
   report the same rows once (same as the mount-time trims' events already could).
8. Builder > Test Data (TestDataRecordPreview) uses the same component; not seen.
