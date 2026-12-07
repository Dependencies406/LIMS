# Phase 88C3 — RESULT: temporary grid size monitor (`?gridlog=1`)

Date: 2026-11-30 · Branch `feature/trace-ui` at **f78d7d6** · Folder `C:\Users\seela\Desktop\LIMS-New`
Nothing committed, pushed or deployed.

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `f78d7d6` — as expected |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New f78d7d6 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` (the known Phase 75 leftover; not touched) |
| status before | **168** lines = 88C2's 167 + `?? docs/PHASE_88C3_PROMPT_GRID_SIZE_MONITOR.md` (line 90 of the list) — as expected |
| node processes | PID 35392 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 10296 `npm run dev`), listening on `[::1]:5173`; the other node processes are the PDF viewer MCP server (`npm-cache\_npx\...\@modelcontextprotocol\server-pdf`). Nothing runs from `LIMS-New-Backup`. |

Status after: **172** lines = 168 + exactly these four, nothing else changed:

```
 M src/modules/recorder/components/RecordingGrid.tsx
?? src/modules/recorder/components/GridSizeMonitor.tsx
?? src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx
?? docs/PHASE_88C3_RESULT.md
```

## 2. Baseline

HEAD = f78d7d6 and the change-list command (exactly as written in the prompt) printed **an empty list**
(`$since` = 2026-11-30 11:24:33, the 88C2 RESULT's write time). So the suite was not run first; the baseline is
carried from 88C2: **329 files / 6010 tests, 0 failed, tsc exit 0.**

## 3. Facts checked in the prompt

All line numbers in the prompt's Context matched the code before the edit (`GRID_MAX_HEIGHT_PX` :371,
`fitBoxToExtent` :436-452, `fitBoxToSheet` :455-459, `trimActiveSheet` :465, `refitActiveSheet` :958-975, mount fits
:1089-1090 / :1100-1101, Subscribe :1123, view-change :1126-1128, sheet-change :1131, `updateComputedValues` :1277,
`addRow` :1326, refit :1405, `deleteSelectedRow` :1407, alerts :1422/:1428/:1434/:1439/:1443, confirm :1463, refit
:1489, keylog flag :874-877, GridKeyMonitor import :84 and render :1624-1626). Test Data's one-row start is
`TestDataRecordPreview.tsx:101-109` (`startingRows()` returns `[{}]`), its grid key is :786 as stated.

Two errors in the prompt were found:

1. **Task 3c cannot pass as written.** Task 2 makes the monitor call `SerializeDocument({ shrink: false })` for every
   line it logs; Task 3c asked for an *identical* sheet-call list with `?gridlog=1`. Stopped and asked; **owner ruling
   2026-11-30: "subsequence check"** — the monitor-off call list must appear, in the same order, inside the
   `?gridlog=1` list, and every extra call must be exactly `SerializeDocument({"shrink":false})`; inline styles must
   be identical. That is what case c tests.
2. **Task 3d's order** lists "addRow start", "addRow end", "refit trim=false reason=addRow". Task 2 puts "addRow end"
   *after* :1405 (the refit), so the real order is addRow start → refit → addRow end. Case d tests the real order.

## 4. Task 1 — gate (monitor off changes nothing)

New test file, TREB fake copied from `phase83aKeyMonitor.test.tsx` plus: every method call recorded (Proxy; method +
JSON args, a function shown as `"[fn]"`), a fixed sheet id 1 and `active_sheet` so `refitActiveSheet` really runs
(the 83A fake has no `active_sheet`, so refit would return early and record nothing), `SerializeDocument` returning
the live rows/columns (`DeleteRows` lowers them), and phase82's fake page sizes (40 px chrome under the grid, 15 px
beside it, page 1200 px) so `fitBoxToExtent` writes real numbers. Steps: mount with 1 row, `addRow()` twice,
select grid row A4 (data row 2), `deleteSelectedRow()` with `confirm` stubbed to yes.

Recorded on the **unchanged** RecordingGrid (before any 88C3 line), saved as `EXPECTED` in the test:

| Step | Calls | Methods in order | style height / width / max-width |
|---|---|---|---|
| mount | 16 | GetSheetID, RenameSheet, Batch, SetRange, SetRange, ApplyStyle, ApplyBorders, ApplyStyle, SetRange, ApplyStyle, SetColumnWidth, Freeze, SerializeDocument, DeleteRows, DeleteColumns, Subscribe | 116px / 116px / 100% |
| addRow 1 | 6 | Batch, SetRange, ApplyStyle, ApplyBorders, GetSheetID, SerializeDocument | 141px / 116px / 100% |
| addRow 2 | 6 | same | 166px / 116px / 100% |
| deleteSelectedRow | 8 | GetSelection, GetSelection, GetRange, SerializeDocument, DeleteRows, GetSheetID, SerializeDocument, GetRange | 141px / 116px / 100% |

Each step's full call list (with arguments) is also pinned by SHA-256 (c9eeb700…, a01ffbbf…, 5d344e23…, 294ae6fb…).
**Gate passed:** cases a (no gridlog) and b (`?gridlog=0`) matched this recording on the unchanged code, and still
match after Task 2's edit.

## 5. Task 2 — the monitor

`src/modules/recorder/components/GridSizeMonitor.tsx` (new). Header like GridKeyMonitor's (TEMPORARY, "Phase 88C4
removes this file").

- `useGridSizeLog(enabled, getContainer, getSheet)` gives each grid a `log(label)`. Flag off: the hook's effect
  returns at once, `log` returns at once — no observers, no interval, no console output (tested, case e).
- One page-wide list (last 30 lines). Grid number = mount order on the page, 1-based, kept across a React StrictMode
  effect re-run. The box is shown by the **earliest grid still mounted** — so if grid #1 is remounted (e.g. Test Data's
  key changes), the box stays and shows "grid #1 unmount" then "grid #2 mount".
- Box: `position: fixed`, bottom-right, at most 560 px wide and 35 % of the screen high, `pointer-events: none`,
  `data-testid="grid-size-monitor"`, newest line at the bottom. It sits at the bottom so it does not cover the key
  monitor's box (top) if both flags are on.
- Every line also goes to `console.info("[gridlog] …")`.
- Line: `<ms since page load, 1 decimal> grid #<n> <label> · box <offsetWidth>x<offsetHeight> h=<style.height> ·
  treb-grid <clientWidth>x<clientHeight> · sheet <rows>x<columns> · scrollY <window.scrollY> · top <getBoundingClientRect().top>`.
  Any value that cannot be read shows "-".
- Observers (monitor side only): two ResizeObservers per grid (container, `.treb-grid`), attached at the first log
  after mount (`.treb-grid` exists only after `CreateSpreadsheet`) → `resize container <w>x<h>` /
  `resize treb-grid <w>x<h>`. One 250 ms heartbeat per page; a gap over 1000 ms → `page blocked <gap> ms (last event:
  grid #<n> <label>)`. Lines are counted in 1-second windows; a window with more than 50 → one
  `page burst: <n> lines in 1 s`.
- The rows x columns read: `SerializeDocument({ shrink: false })`, entry whose `id` equals the returned
  `active_sheet`. The monitor calls no other sheet method (not even `GetSheetID`), never writes the container's style,
  never calls preventDefault, never writes the record / Firestore / localStorage.

### Does SerializeDocument lay out? — No (TREB 38.6.2 source read)

- `treb-embed/src/embedded-spreadsheet.ts:4397-4472` `SerializeDocument` → `this.Serialize(options)` (:4411), then
  only builds the result object (shared resources, flags).
- `embedded-spreadsheet.ts:5367-5422` `Serialize`: `this.grid.GetSelection()` (`treb-grid/src/types/grid.ts:2562-2564`,
  returns a field), `this.grid.ScrollOffset()` (`grid.ts:2717-2724` → `treb-grid/src/layout/base_layout.ts:136-144`,
  reads `scrollLeft` / `scrollTop`), `sheet.toJSON(options)` for each sheet (`treb-data-model/src/sheet.ts:2513-2901`,
  no layout, render, update or publish call), `model.SerializeNames`.
- No TREB layout call. **Two things it does that are not pure reads**, reported as asked: it copies the grid's
  current selection and scroll offset onto the active sheet object (`embedded-spreadsheet.ts:5371`, `:5376-5378`),
  and reading `scrollLeft` / `scrollTop` makes the browser finish any pending style/layout (as `offsetWidth` does).
  RecordingGrid's own `serializedSheets()` (:388-392) already does exactly the same on every refit and delete.
  Not changed — owner ruling above keeps the read.

### Lines added to RecordingGrid.tsx (line numbers after the edit)

| Line | Added / changed |
|---|---|
| 85 | `import { GridSizeMonitor, useGridSizeLog } from './GridSizeMonitor';` |
| 879-882 | comment + `const [showSizeMonitor] = useState(() => … .get('gridlog') === '1')` (next to keylog's) |
| 883 | `const gridLog = useGridSizeLog(showSizeMonitor, () => containerRef.current, () => sheetRef.current);` |
| 964 | **changed**: `function refitActiveSheet(trim: boolean, reason: string)` (a `reason` parameter, needed for the label) |
| 974 | `gridLog.log(\`refit trim=${trim} reason=${reason}\`);` (after `fitBoxToSheet`) |
| 1109 | `gridLog.log('mount');` (after the mount fits/trims) |
| 1135, 1139 | **changed**: `refitActiveSheet(true, 'view-change')`, `refitActiveSheet(true, 'sheet-change')` |
| 1175 | `gridLog.log('unmount');` (first line of the effect cleanup) |
| 1287 | `gridLog.log('recalc start');` |
| 1289, 1292 | **changed**: the two early returns become `{ gridLog.log('recalc end'); return; }` |
| 1334 | `gridLog.log('recalc end');` (inside the existing `finally`, so it also logs if a write throws) |
| 1338 | `gridLog.log('addRow start');` |
| 1417 | **changed**: `refitActiveSheet(false, 'addRow');` |
| 1418 | `gridLog.log('addRow end');` |
| 1421 | `gridLog.log('deleteRow start');` |
| 1436, 1443, 1450, 1456, 1461 | `gridLog.log('deleteRow before-dialog');` before each `window.alert` |
| 1482 | `gridLog.log('deleteRow before-dialog');` before `window.confirm` |
| 1509 | **changed**: `refitActiveSheet(false, 'deleteSelectedRow');` |
| 1510 | `gridLog.log('deleteRow end');` |
| 1648 | `{showSizeMonitor && <GridSizeMonitor gridLog={gridLog} />}` |

`git diff --stat`: 29 insertions, 7 deletions (the 7 changed lines above). Box sizing, trimming, refits, starting
rows, native dialogs, GridKeyMonitor and the keylog flag are unchanged.

## 6. Task 3 — tests (`phase88c3GridSizeMonitor.test.tsx`, 7 tests, all pass)

- **a / b** gate (above).
- **c** `?gridlog=1`: monitor-off list re-checked against `EXPECTED`, then the same steps with the flag on: inline
  styles identical every step; the recording is kept in order; the only extra calls are
  `SerializeDocument({"shrink":false})` — **1 / 3 / 3 / 4** per step (one per line logged).
- **d** `?gridlog=1`: box rendered; lines in order: mount, addRow start, refit trim=false reason=addRow, addRow end
  (x2), deleteRow start, deleteRow before-dialog, refit trim=false reason=deleteSelectedRow, deleteRow end; 11
  `[gridlog]` console.info lines. Sample:
  `14092.8 grid #1 mount · box 116x116 h=116px · treb-grid 101x76 · sheet 3x1 · scrollY 0 · top 0.0`
- **e** no gridlog and `?gridlog=0`: no box, no `[gridlog]` output, ResizeObserver count 1 (RecordingGrid's own),
  `setInterval` never called. For contrast, flag on: 3 observers, 1 interval.
- **f** fake timers, a 1500 ms gap → exactly one `1250.0 page blocked 1500 ms (last event: grid #1 mount)`; none
  before, no second one after.
- **g** two grids: one box; lines tagged grid #1 and grid #2.

Limit: jsdom has no real layout and the fake sheet does not grow on `SetRange`, so the "sheet" column in tests stays
3x1 during addRow; on the real page it shows TREB's real size.

## 7. Task 4 — final checks

| Command | Result | Exit |
|---|---|---|
| `npx vitest run --reporter=dot` (whole suite) | **330 files / 6017 tests passed, 0 failed** (= 329 / 6010 + this phase's 1 file / 7 tests) | 0 |
| `npx tsc --noEmit` | no output | 0 |
| `npm run build` | `✓ built in 25.27s` (PowerShell shows vite's stderr warnings as `NativeCommandError`; the exit code is 0) | 0 |

`phase83aKeyMonitor.test.tsx` and `phase82GridTrim.test.tsx` are unchanged and pass inside the whole suite.

## 8. Files touched

| File | Lines | MD5 |
|---|---|---|
| `src/modules/recorder/components/GridSizeMonitor.tsx` (new) | 330 | 9E4DCD78343E77817665396C41649404 |
| `src/modules/recorder/components/RecordingGrid.tsx` | 1656 | 2293A7F54AE1BBA076073611D51940AD |
| `src/modules/recorder/components/__tests__/phase88c3GridSizeMonitor.test.tsx` (new) | 429 | 2737A79182C4212F08FCA4F03FF5764E |
| `docs/PHASE_88C3_RESULT.md` (new) | this file | — |

No existing test changed. No dependency added.

## 9. How to read the monitor (for the owner)

Open a Record or Test Data page with `?gridlog=1` at the end of the address (or `&gridlog=1` if there is already a
`?`). A small pale-blue box appears at the bottom right. It never takes a tap — touches go through to the page.
Each line, oldest at the top, newest at the bottom:

`2345.6 grid #1 addRow end · box 820x341 h=341px · treb-grid 805x301 · sheet 12x9 · scrollY 640 · top 212.0`

- **2345.6** — milliseconds since the page was opened.
- **grid #1** — which grid on the page (a direction page has several; #1 is the first one that appeared). If the
  same grid is rebuilt, it comes back with a new number — so "grid #1 unmount" followed by "grid #2 mount" means the
  grid was thrown away and built again.
- **the label** — what just happened:
  - `mount` — the grid was built and sized. `unmount` — the grid was removed (its box values show "-", the box is
    already gone from the page).
  - `addRow start` / `addRow end` — you pressed + Add Row (start and finish).
  - `deleteRow start` / `deleteRow end` — you pressed − Delete Selected Row. `deleteRow before-dialog` — the browser is
    about to show its own pop-up (a message or "Delete row …?"). Nothing else can run until that pop-up is closed.
  - `refit … reason=…` — the program set the grid's box size. `reason` says why: addRow, deleteSelectedRow, a tab
    switch (sheet-change) or a zoom (view-change).
  - `recalc start` / `recalc end` — the calculated columns were being rewritten after you typed a value.
  - `resize container …` / `resize treb-grid …` — the outer box or the spreadsheet area inside it changed size, for
    any reason (this is how a "grid moves" would show up).
  - `page blocked 1500 ms (last event: …)` — the page stopped responding for that long; "last event" is what happened
    just before. A freeze shows here (and, if the page never recovers, the last lines are in DevTools → Console,
    filter `[gridlog]`).
  - `page burst: 120 lines in 1 s` — something repeated very fast (a loop).
- **box W x H h=…** — the grid's outer box size in pixels, and the height the program set on it.
- **treb-grid W x H** — the spreadsheet area inside the box.
- **sheet R x C** — how many rows and columns the spreadsheet holds (header rows included).
- **scrollY** — how far the page is scrolled down. **top** — where the grid's top edge is on the screen. If the grid
  "moves" while nothing above it changed, one of these numbers changes.

Phase 88C4 removes the box and this file.
