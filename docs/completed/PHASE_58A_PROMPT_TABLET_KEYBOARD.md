# Phase 58A — Recording grid: on-screen keyboard on tablets

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is a small edit to one file, but the file has many callers and tests. The tricky part is
event order inside TREB (when the editor gets focus compared with when our `selection` event runs).
The real proof is the owner's test on a physical iPad and Android tablet, because jsdom cannot
show a keyboard. STOP if the TREB facts below are not true of the INSTALLED copy in
`node_modules/@trebco/treb`, or if any existing test fails.

## Context for a fresh session
Follows Phase 57A (`docs/completed/PHASE_57A_RESULT.md`: 229 files / 3961 tests, all passing).

**Problem.** On a tablet, tapping a cell in the Record grid never brings up the on-screen keyboard,
so a technician cannot type readings. On a PC it works because a physical keyboard exists.

**Cause. Verified by the planner from TREB 38.6.2 source (npm tarball). Claude Code must re-confirm these against the installed copy:**
- `treb-grid/src/editors/overlay_editor.ts:139` — the in-cell editor node is `.treb-overlay-editor`
  (inside `.treb-overlay-container`), and the constructor sets `this.edit_node.inputMode = 'none'`
  ("attempting to cancel 'auto' keyboard on ios"). This setting suppresses the on-screen keyboard every time.
  In the built bundle the line is in `dist/chunk-*.mjs`.
- `treb-grid/src/util/ua.ts:39-49` — `is_mobile = /iPad|iPhone/ || /android|samsung/i` on the userAgent.
  iPadOS Safari normally reports a desktop "Macintosh" userAgent, so an iPad is probably
  treated as desktop (**unverified on a device**).
- `treb-grid/src/types/grid.ts:1880-1885` — `Focus()`: if `is_mobile`, it focuses the container.
  Otherwise it focuses the overlay editor. `grid.ts:4406-4411`: on a double-click/double-tap and `is_mobile`,
  it focuses `overlay_editor.edit_node` and opens the in-cell editor.
- TREB has no touch-event handling anywhere in its source.
- Result: on Android a double-tap opens the editor, and on iPad a single tap focuses it. In both
  cases `inputMode = 'none'` hides the keyboard.

**Our file. `src/modules/recorder/components/RecordingGrid.tsx` (67,352 bytes, mtime 2026-10-22 14:23,
read by planner). Locate each item by CONTENT and report the lines you actually find:**
- `:93-94` imports `columnRoleFor`, `type ColumnRole` from `services/recordingGridDocument`
- `:131-139` `ROLE_STYLE`: roles `input` (yellow, typed), `formula` (grey), `standard` (dropdown)
- `:482-515` `resolveSelectedTraceableCell`: how a selection maps to a layout column
  (`GetSelection(false)`, `FIRST_DATA_ROW`, `getColumnIndex`, `layout.columns[].gridColumnIndex`)
- `:735-756` `TREB.CreateSpreadsheet({... in_cell_editor: !isReadOnly ...})`
- `:837-841` `sheet.Subscribe`: the `selection` branch (runs for read-only grids too)

`RecordingGrid` is used by `DirectionPanel.tsx:440` (Record page) and
`TestDataRecordPreview.tsx:639` (builder Test Data). Both get the change, and that is intended.

**Owner decisions (2026-10-22):**
- D1 Scope is only making the keyboard appear. No bigger touch targets, no entry bar, no form view.
- D2 Readings can be negative, so the keyboard must allow a minus sign.
- D3 The lab uses both iPad and Android tablets.
- D4 (planner) Use `inputMode = 'decimal'` on input cells and `'none'` on formula, standard
  (dropdown), header and Summary-tab cells, so the keyboard does not cover the screen there.
  Whether 'decimal' shows a minus key on each device is **unverified**. The owner's device test decides,
  and a follow-up correction would switch to `'text'` if needed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_58A_PROMPT_TABLET_KEYBOARD.md — this file
  - src/modules/recorder/components/RecordingGrid.tsx — lines 80-140, 160-260, 455-520,
    650-860 only
  - src/services/recordingGridDocument.ts — only the `columnRoleFor` function and the
    `GridLayout` type
  - src/modules/recorder/components/__tests__/RecordingGridSelection.test.tsx — as the
    pattern for a fake TREB (do NOT edit it)
  - node_modules/@trebco/treb: package.json version, and grep the dist for `inputMode`
    and `treb-overlay-editor`
Do not read or survey other files.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or any cloud
copy. Do not commit; do not require a clean tree.

## Task 1 — Gate (nothing else starts until this passes)
1. `npm test`: record files/tests/pass. Expected 229 files, 3961 tests. If different,
   report it before continuing.
2. Installed TREB: report the version, and show the dist line(s) that set
   `inputMode = "none"` (or equivalent minified) on the overlay editor, and the
   `treb-overlay-editor` class name. If the installed copy does NOT set inputMode
   'none', or the class name differs, STOP and report: the cause in this prompt is wrong.
3. Confirm the RecordingGrid.tsx anchors in Context. If any is materially different, STOP.

## Task 2 — Let the keyboard appear (RecordingGrid.tsx only)
- Add one small module-level helper, e.g. `setEditorInputMode(container, mode)`. It finds
  `.treb-overlay-editor` inside the grid's container and sets `inputMode`. If the node
  is missing it does nothing and does not throw.
- Right after CreateSpreadsheet (and after the Summary-tab setup), when `!isReadOnly`:
  set `'decimal'`. When read-only, leave TREB's `'none'` as is.
- In the existing `selection` branch of Subscribe (keep its current onCellSelect call
  unchanged), when `!isReadOnly`: set `'decimal'` if the single selected cell is a data
  row on the main sheet in a column whose role is `input`. Otherwise set `'none'`
  (formula column, standard column, header rows, Summary tab, multi-cell selection,
  nothing selected). Use `columnRoleFor` / the layout; do not invent a second role rule.
  Reuse `isSummarySelection`, `FIRST_DATA_ROW` and `getColumnIndex` as
  `resolveSelectedTraceableCell` does.
- Add a short comment block that names the TREB source facts above (file:line, version)
  and says why this exists.
- Do not change TREB, CreateSpreadsheet options, styles, write paths, or onRowsChange.

## Task 3 — Test (new file only)
Create `src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx`
(jsdom, fake TREB like RecordingGridSelection.test.tsx). The fake CreateSpreadsheet must
append `div.treb-overlay-container > div.treb-overlay-editor` (inputMode 'none') to the
container it receives. Cases:
  a. draft grid: after mount the editor's inputMode is 'decimal'
  b. read-only grid: stays 'none'
  c. selection on an input-column data cell → 'decimal'; on a formula column → 'none';
     on a header row → 'none'; on a multi-cell range → 'none'
  d. selection on a standard (dropdown) column → 'none' (if the test template can have one)
  e. no `.treb-overlay-editor` in the container → mount and selection do not throw
  f. onCellSelect still receives the same values as before for a formula cell
Mutation check: temporarily remove the mount-time 'decimal' line and confirm (a) fails,
then restore. Report it.

## Task 4 — Re-check
`npm test` (expected 230 files, 3961 + new), `npx tsc --noEmit`, `npx vite build`.
`git diff --stat` for this phase's files and confirm no other src/ file changed.

## Task 5 — Report
Write docs/PHASE_58A_RESULT.md containing:
  - pre-work output; Task 1 outputs (TREB version + dist lines, anchors as found)
  - what changed, file:line ranges
  - test counts before/after, mutation check, tsc, build
  - anything in this prompt that was wrong
  - "how to check on a tablet" for the owner (copy the Done-when list below)
Create docs/PHASE_58_STATUS.md with a table: 58A "Run, awaiting owner device check";
58B "Planned: group the Record inputs checkboxes (RecordInputsBlock.tsx)".

## Constraints
  - Touch ONLY: src/modules/recorder/components/RecordingGrid.tsx, the new test file,
    docs/PHASE_58A_RESULT.md, docs/PHASE_58_STATUS.md. Anything else, stop and ask.
  - Do NOT edit anything in node_modules, and do NOT patch or upgrade TREB.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change CreateSpreadsheet options, cell styles, the write path, extractInputRows,
    or the standard-column validation.
  - Do NOT commit, push, or work on any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows the same 3961 tests still passing plus the new ones, tsc and build passing, and only the
named files changed. The owner then checks on **both an iPad and an Android tablet**, using a draft record:
1. Tap a yellow input cell. On Android a **double-tap** may be needed, because that is how TREB opens a cell
   on Android. The on-screen keyboard appears.
2. Type `-0.5` and confirm with Enter or by tapping another cell. The value stays in the cell. Press Save Draft,
   reopen the record, and the value is still `-0.5`.
   **If the keyboard on either device has no minus key, note which device. This is the expected trigger for a
   small correction.**
3. Tap a grey formula cell or the blue standard-dropdown cell. The keyboard does not appear (or closes).
4. Open a committed record and tap a cell. No keyboard appears and nothing can be typed.
5. On the PC, typing into the grid works exactly as before.
6. Note anything odd, e.g. the page zooming in when a cell is tapped, or the keyboard covering the row being typed.
