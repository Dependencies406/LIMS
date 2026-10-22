# Phase 58A — Result: on-screen keyboard on tablets

Date: 2026-10-22 · Branch `feature/trace-ui` · Nothing committed or deployed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]`
- `git status`: 10 modified `src/` files and untracked docs/files from Phases 55–57 (already present before this phase).
- node processes:
  - 31592 `npm-cli.js run dev`
  - 24596 `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` — dev server runs from the project directory
  - 31332 / 33512 / 18180 / 12416 — `@modelcontextprotocol/server-pdf` (npx cache), not the app
- Nothing runs from `LIMS-New-Backup`.

## 2. Task 1 — Gate

1. `npm test` before changes: **229 files / 3961 tests, all passed** (as expected).
2. Installed TREB: `node_modules/@trebco/treb/package.json` → `"version": "38.6.2"`.
   - `dist/chunk-SEIMDT3R.mjs` line 6 (minified):
     `...this.edit_node=this.container_node.querySelector(".treb-overlay-editor"),G.is_firefox&&this.edit_node.classList.add("firefox"),this.edit_node.inputMode="none";...`
     — the only `inputMode` in the whole dist.
   - Class name: `dist/treb-spreadsheet.mjs` line 8 layout HTML:
     `<div class="treb-overlay-container ..."><div class="treb-overlay-inset"><div class="treb-overlay-editor" contenteditable tabindex="-1" ...>`
   - `is_mobile`: `is_ipad=/iPad|iPhone/.test(ee); is_android=/android|samsung/i.test(ee); is_mobile=this.is_ipad||this.is_android` (ee = userAgent). Confirmed.
   - `Focus()`: `G.is_mobile?this.container?.focus():this.overlay_editor?.Focus(e)`. Confirmed.
   - Double-click: `if(!t&&this.IsDoubleClick(r)){G.is_mobile&&this.overlay_editor?.edit_node?.focus(),this.OverlayEditCell(...)`. Confirmed.
   - No `touchstart` / `pointerdown` anywhere in the dist. Confirmed.
   - Extra check: the overlay editor is created synchronously inside `CreateSpreadsheet`
     (`new er(e)` → `this.grid.Initialize(...)` → `InitOverlayEditor` → `new Je(...)`), so the mount-time write finds the node.
3. RecordingGrid.tsx anchors (as found, before edits):
   - `:93-94` `columnRoleFor`, `type ColumnRole` imports — match
   - `:135-139` `ROLE_STYLE` (the role styles start at :131) — match
   - `:482-515` `resolveSelectedTraceableCell` — match
   - `:735-753` `TREB.CreateSpreadsheet({... in_cell_editor: !isReadOnly ...})` — match
   - `:837-841` `sheet.Subscribe` `selection` branch — match

## 3. What in the prompt was wrong (and the owner ruling)

1. **"Input cells" are not only number cells (D4 / Task 2).** `columnRoleFor`
   (`src/services/recordingGridDocument.ts:471`) returns `'input'` for `text`, `number` **and** `selection`
   columns. 'decimal' on every input cell would give text columns a number-only keyboard (no letters on Android).
   **Owner ruling (2026-10-22): split by type** — `number` → `'decimal'`; `text`/`selection` → `'text'`;
   formula, standard, header rows, Summary tab, multi-cell range, no selection → `'none'`. The role still comes
   from `columnRoleFor`; `column.type` only picks between decimal and text inside the input role.
2. **Editor nesting.** The editor is `.treb-overlay-container > .treb-overlay-inset > .treb-overlay-editor`
   (not a direct child). The helper uses a descendant `querySelector`, so it does not matter; the test fake copies
   the real nesting.
3. **Event order (not an error, a risk for the device test).** TREB's `selection` event goes through two
   `Promise.resolve()` deferrals (grid `grid_events.Publish`, then the embed's own `Publish`), so our handler runs
   **after** TREB has already focused the editor for that tap. A tablet browser that reads `inputMode` only at
   focus time may show the keyboard for the **previous** selection (e.g. first tap on a yellow cell after a grey
   one shows nothing, the next tap shows it). The mount-time 'decimal' makes the first tap work. Not fixable inside
   this phase's constraints (no TREB change); the owner's device test decides whether a follow-up is needed.

## 4. What changed

`src/modules/recorder/components/RecordingGrid.tsx` (+64 lines, no lines removed):
- `:517-572` new comment block (TREB facts, file:line, version, event order, rulings), type `EditorInputMode`,
  `setEditorInputMode(container, mode)` (no-op if `.treb-overlay-editor` is missing), and
  `editorInputModeForSelection(sheet, layout, summarySheetId)` (same parsing as `resolveSelectedTraceableCell`:
  `GetSelection(true/false)`, `isSummarySelection`, `FIRST_DATA_ROW`, `getColumnIndex`, `columnRoleFor`).
- `:878-880` after the Summary-tab setup: `if (!isReadOnly) setEditorInputMode(container, 'decimal');`
- `:899-904` `selection` branch: the existing `onCellSelect` call is unchanged; after it, when `!isReadOnly`,
  the editor's inputMode is set for the selected cell.

No change to CreateSpreadsheet options, styles, write paths, `onRowsChange`, `extractInputRows` or standard-column
validation. Read-only grids keep TREB's `'none'`.

New: `src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx` — 8 tests:
a (draft mount → decimal), b (read-only stays none, also after a selection), c (number → decimal, formula / header /
multi-cell → none), c2 (text and selection → text), c3 (Summary tab and empty selection → none), d (standard → none),
e (no editor node: no throw, onCellSelect still called), f (onCellSelect for a formula cell unchanged).

## 5. Checks

| Check | Before | After |
|-------|--------|-------|
| `npm test` | 229 files / 3961 tests passed | **230 files / 3969 tests passed** (3961 + 8) |
| `npx tsc --noEmit` | — | exit 0, no output |
| `npx vite build` | — | exit 0 (usual >500 kB chunk warning only) |

Mutation check: commented out the mount-time `setEditorInputMode(container, 'decimal')` line → test **a** failed
(`Expected "decimal", Received "none"`), the other 7 passed. Line restored; `grep MUTATION` = 0.

Files changed by this phase (`git status`): `M src/modules/recorder/components/RecordingGrid.tsx`,
`?? src/modules/recorder/components/__tests__/phase58aTabletKeyboard.test.tsx`, `docs/PHASE_58A_RESULT.md`,
`docs/PHASE_58_STATUS.md`. All other modified/untracked `src/` files were already so before this phase.

## 6. How to check on a tablet (owner)

On **both an iPad and an Android tablet**, using a draft record:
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

Also note (from §3):
7. If the template has a **text** column, tap it: a full letter keyboard should appear (not numbers only).
8. Watch for the "one tap behind" effect: tap a grey cell, then a yellow cell. If the keyboard only appears
   on the second tap of the yellow cell (or the wrong keyboard type shows once), note the device.
