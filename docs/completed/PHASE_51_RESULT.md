# Phase 51 — RESULT: Record Table column width and alignment; Standards table prints only used lines

Run 2026-10-19 on `feature/trace-ui` in `C:\Users\seela\Desktop\LIMS-New`. Nothing committed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace,
  feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`.
- `git status`: 317 entries before this phase (the owner's uncommitted work from earlier phases).
- node processes: the dev server is `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`
  (PID 15816, under `npm run dev` PID 3124). The other node processes are the PDF-viewer MCP server
  (`@modelcontextprotocol/server-pdf` from the npm cache). Nothing runs from `LIMS-New-Backup`.
- Baseline: `npm.cmd test` → **208 files / 3626 tests, all passed**. `npx.cmd tsc --noEmit` → **exit 0**.

## 2. Task 1 — Gate answers

**a. Planner facts** — all confirmed; one anchor drifts by a line or two:

| Fact | Evidence |
|---|---|
| `RecordTableElement` at `types.ts:364`, doc comment `:362` "Never fixed per-column x positions or widths (ADR-004)" | confirmed |
| `overflowMode` / `maxWrapLines` exist; "Overflow Handling" at `ElementPropertiesPanel.tsx:1926` | confirmed |
| `CellStyle.align` / `decimalPlaces` exist (`types.ts:505-506`), not read for record-table body cells | confirmed |
| `getRecordTableColumns` sets align at `renderRecordTable.ts:81`; `RecordTableColumnPlan.align` typed at `:13` | confirmed |
| Body cell draw `:1220-1229`; header cells centred | confirmed (`:1220-1232`; header `:1187` `align: 'center'`) |
| `computeRecordTableLayout` `:797`, `distributeRecordTableColumnWidths(...)` call `:888`, function `:272` | confirmed |
| Called by draw `:1013` and measure `pdfTemplateRenderer.ts:1349`; font-shrink runs on `colWidths` | confirmed |
| Columns checklist `ElementPropertiesPanel.tsx:1895-1922`, only when a recorder template is picked | **drift:** the section is `:1894-1924` (`{selectedRecorderTemplate && (` at `:1894`) |
| Rename `rewriteRecordTableElement` `templateIdRename.ts:538-566` | confirmed (`:538-565`) |
| Standards: padding loop `:75`, `rowHeight = totalHeight / STANDARDS_TABLE_ROW_COUNT` `:176`, header + six rows `:188-191` | confirmed |

**b. Callers (src/, excluding `__tests__`)** — exactly the two expected:
`computeRecordTableLayout`: `renderRecordTable.ts:1013` (draw) and `pdfTemplateRenderer.ts:1349` (measure).
`distributeRecordTableColumnWidths`: only inside `computeRecordTableLayout` (`renderRecordTable.ts:888`).

**c. Builder canvas** — draws a **placeholder** for a record table, not widths or alignment:
`PdfTemplateBuilderCanvas.tsx:780-786` shows `getElementLabel(element)` text ("🧾 Record Table (N columns)",
`models/PdfElement.ts:421-425`) inside the element box. No second width calculation.

**d. Existing tests failing under decisions 1, 3, 5** — only the decision-6 standards lines. Decisions 1 and 3
change nothing for a table without the new fields; the panel tests query by exact texts ("Sections", "Columns",
"Select all", …) that the new controls do not repeat. Confirmed by the full run in §6.

No STOP condition was met, so Tasks 2-7 went ahead.

## 3. Files changed and lines

Line numbers are in the file after the change (diff against a copy taken before the phase).

| File | Lines | What |
|---|---|---|
| `src/modules/pdf-template-builder/types.ts` | 332-349 | new `RecordTableColumnWidthMode`, `RecordTableColumnAlign` |
| | 364-367, 382-384 | `RecordTableElement` doc comment: Equal/Custom replace ladder steps 1, 2, 5; ADR-004 note |
| | 465-483 | new optional `columnWidthMode`, `columnWidthPercents`, `columnAlign` |
| | 516-519 | `StandardsTableElement` doc comment: only used lines drawn |
| `src/services/pdf-renderers/renderRecordTable.ts` (CRLF kept) | 2-7 | imports |
| | 18-19 | `RecordTableColumnPlan.align` widened to left / center / right |
| | 56-65 | new `recordTableColumnAlignOverride` (unknown value → type rule) |
| | 97-98 | `getRecordTableColumns`: a `columnAlign` entry overrides the type rule |
| | 254-258 | `RECORD_TABLE_MIN_COLUMN_WIDTH` comment: floor is 'auto' only |
| | 323-355 | new exported `declaredRecordTableColumnWidths` (equal / custom; `null` for auto) |
| | 879-885 | `computeRecordTableLayout` new optional params `columnWidthMode`, `columnWidthPercents` |
| | 948-951 | `colWidths = declared ?? distributeRecordTableColumnWidths(...)` |
| | 1082 | draw pass passes the element's mode + percents |
| | 1285-1287 | body cell x: centre = `cx + cw/2` |
| `src/services/pdfTemplateRenderer.ts` | 1355 | measure pass passes the element's mode + percents (the one measure call) |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` (record-table panel only) | 7, 22 | imports |
| | 1687-1718 | mode/percent/align state, setters, Total, narrow columns (via `declaredRecordTableColumnWidths`) |
| | 1764 | Table Height note no longer says widths "can't be fixed per column" |
| | 1944, 1953-1985 | Columns checklist: Align select + Custom-only "% width" beside each checked column |
| | 1989-2000 | under the list in Custom: "Total: …%" line and "Column … is very narrow" notes |
| | 2003-2026 | new "Column Width" section (Auto / Equal / Custom), above "Overflow Handling" |
| `src/services/templateIdRename.ts` | 520-521 | `PdfLayoutElementChange.field` adds `'columnWidthPercents' \| 'columnAlign'` |
| | 564-575 | `rewriteRecordTableElement` moves both maps' keys and reports each as a change |
| `src/services/pdf-renderers/renderStandardsTable.ts` | 10-14, 59-60, 148-152 | header comments: only used lines drawn |
| | 164-165, 197 | `usedLineCount = certificateStandardsList(record).length`; draw loop runs to it |
| decision-6 test lines | see §4 | |
| `docs/adr/ADR-004-pdf-record-table-band.md` | 137-143 | dated Phase 51 note under Consequences |
| `docs/PHASE_50_STATUS.md` → `docs/completed/PHASE_50_STATUS.md` | moved (plain `mv`; the file was untracked) | |
| `docs/PHASE_51_STATUS.md`, `docs/PHASE_51_RESULT.md` | new | |
| New tests | 4 files, see §6 | |

`git status` before/after differs only by these files.

## 4. Decision-6 test lines, before → after

`src/services/pdf-renderers/__tests__/phase50eStandardsTable.test.ts` (the record has three lines):

```
215 before: it('seven equal rows (header + six lines) of five cells fill the element exactly', () => {
215 after:  it('header + the three used lines, five cells each, at height ÷ 7; no rows below them (Phase 51)', () => {
220 before:     expect(pdf.rects).toHaveLength(STANDARDS_TABLE_ROW_COUNT * STANDARDS_TABLE_HEADERS.length);
220 after:      expect(pdf.rects).toHaveLength((1 + 3) * STANDARDS_TABLE_HEADERS.length);
226 before:     expect(rowTops).toHaveLength(STANDARDS_TABLE_ROW_COUNT);
226 after:      expect(rowTops).toHaveLength(1 + 3);
```
Lines 221-222 (row height `112 / STANDARDS_TABLE_ROW_COUNT`) and 225, 227 (row tops from the element top) are
unchanged and still pass: the row height did not change.

`src/services/pdf-renderers/__tests__/phase50eStandardsTableRender.test.ts` (the record has two standards):

```
144 before:     // Header + six line rows, five cells each — always, whatever the record holds.
144 after:      // Header + the two used lines, five cells each — no empty rows below (Phase 51).
145 before:     expect(hoisted.state.rects).toBe(STANDARDS_TABLE_ROW_COUNT * STANDARDS_TABLE_HEADERS.length);
145 after:      expect(hoisted.state.rects).toBe((1 + 2) * STANDARDS_TABLE_HEADERS.length);
```
`STANDARDS_TABLE_ROW_COUNT` is now unused in that file's import (line 68). Left as is: the import line is not
one of the pre-approved lines, and `noUnusedLocals` is off, so it does no harm.

## 5. Task 2 confirmations

- A table with no new fields: `declaredRecordTableColumnWidths` returns `null`, so `colWidths` is
  `distributeRecordTableColumnWidths(natural, …)` exactly as before; alignment falls through to the same type
  rule; the body x for left/right is the same expression. Test 1 (§6) pins the widths and every `pdf.text` call.
- Measure and draw cannot differ: both pass `element.columnWidthMode` / `element.columnWidthPercents` into
  `computeRecordTableLayout`, which applies them. A mutation check confirmed the test catches it: with the
  measure call's two new arguments removed, "measure and draw get the same widths" failed; restored after.
- Printed `headerRows` spans: `layoutRecordTableHeader` sums `colWidths` over each cell's span
  (`renderRecordTable.ts`, `width = colWidths.slice(col, col + colSpan)…`) and both passes call it with the
  layout's `colWidths`, so spans follow Equal/Custom widths with no change. Test 5 pins it.
- Header and section-header cells: unchanged (still centred). Number formatting, Overflow Handling, standards
  columns and font: unchanged.

## 6. Tests

| | Files | Tests | Result |
|---|---|---|---|
| Before | 208 | 3626 | all passed |
| After | 212 | 3660 | all passed (3626 + 34 new) |

`npx.cmd tsc --noEmit`: before exit 0, after exit 0.

New tests (all passing):

| File | Tests |
|---|---|
| `src/services/pdf-renderers/__tests__/phase51RecordTableColumns.test.ts` | 15: no-fields widths = hand-computed content ladder; text calls identical for absent / 'auto' / auto + unused percents; type-rule x for right/left; equal = 539/6 (layout + drawn rects); measure row heights = drawn row heights under equal (and differ from auto); custom {15,15,15,10,25,20} ratio; sum 80 scaled to 539; missing/0 entry = 100/n; no 36 pt floor; auto/absent → null; align centre / left / no entry; header stays centred; unknown align value → type rule; 3-row headerRows spans under equal |
| `src/services/__tests__/phase51RenameColumnMaps.test.ts` | 4: column rename moves both maps' keys and lists both changes; section rename; maps move when `columns` is absent (it stays absent); a map without the key is untouched |
| `src/modules/pdf-template-builder/components/__tests__/phase51RecordTableColumnsPanel.test.tsx` | 9: Column Width shown above Overflow Handling, Auto default; radio saves the mode; % input only in Custom and only for checked columns; % saves, blank removes; Total of checked columns; narrow-column note; Align only on checked columns with Auto/Left/Centre/Right; Align saves, Auto removes; unchecking keeps entries |
| `src/services/pdf-renderers/__tests__/phase51StandardsUsedLines.test.ts` | 6: row count still 7; 2 standards → 15 rects at 112/7, nothing below; 6 → 35 rects; 0 → header only; 7 → existing refusal; `standardsTableCells` still pads to six |

## 7. Found wrong or stale in the prompt (none of it blocking)

1. **Columns checklist anchor** is `ElementPropertiesPanel.tsx:1894-1924`, not `:1895-1922` (§2a).
2. **"Context" names `docs/completed/PHASE_50_STATUS.md`** as the status file, but before this phase it was at
   `docs/PHASE_50_STATUS.md` (untracked); Task 7 moved it there.
3. **Task 4 "report each as a change, as it already does for `columns`"**: a change record is
   `{ field: 'sections' | 'columns'; before: string[]; after: string[] }`, which has no room for a map. I widened
   `field` and report the map's **keys** as `before` / `after`, so the rename preview
   (`RecorderTemplateBuilderPage.tsx:2792-2793`, which joins them) shows them with no change to that page.
4. **Stale text outside the allowed files, left untouched:**
   - `PdfTemplateBuilderCanvas.tsx:84-118` — the builder's Standards preview still draws six empty rows, and its
     comment says "the six line rows it always prints". It is an authoring preview of the box (no record exists
     there), so nothing is wrong on screen, but the comment no longer matches the print.
   - `phase50eStandardsTable.test.ts:8-10` (file header comment) still says the element "always draws a header
     row and SIX line rows". Not a pre-approved line, so not edited.
5. Also updated, inside the allowed files, text the prompt did not list but that the change made false: the
   Table Height note in the record-table panel ("so they can't be fixed per column") and the
   `RECORD_TABLE_MIN_COLUMN_WIDTH` comment ("Columns are NEVER narrower than this").

## 8. Owner screen check (not done by me — needs the owner's sign-in)

As in the prompt's "Done when" §2: set the Machine Classification table (Tension) to Custom 15/15/15/10/25/20 with
Align = Centre for every column, save, open a Force draft → Preview Certificate (Draft). Expect those widths and
centred numbers, the results table unchanged, and the Reference Standards table showing the header plus only the
instruments used, with no empty bordered rows.

## 9. Follow-up (owner, 2026-10-19): "%" printed twice in the Machine Classification header

The owner's draft preview showed "Relative Error (%)" and "Relative Resolution (%)" in header row 1 while row 3
already prints "%" under each column. The text came from the Excel (F128/O128) via the 50H2 script, and the
script never updates an existing template, so the owner chose (option "Edit header in builder"):

| File | Change |
|---|---|
| `scripts/createForceCertificatePdfTemplate.ts` | `CLASS_HEADER_ROWS`: "Relative Error", "Relative Resolution" (no "(%)"); comment says why |
| `src/services/__tests__/phase50h2ForceCertificatePdfTemplate.test.ts` | the two places pinning the old text (`CLASS_HEADER` at :546, the `tables[1].headerRows` expectation at :926-927) — owner-approved with the choice above |
| `ElementPropertiesPanel.tsx` (record-table panel) | the "Printed header: set by script" note is replaced by one text box per printed header cell, row by row, with its span shown ("3 columns", "2 rows"). Only the text is editable; rows and spans are not, so the header always still fills its columns. Saves through the normal builder save. |
| `phase51RecordTableColumnsPanel.test.tsx` | 3 new tests: texts and spans shown; editing saves only that cell's text with every span kept; no editor without a printed header |

Tests: **212 files / 3663 tests, all passed**; `tsc --noEmit` exit 0.

**To fix the live certificate (owner):** PDF builder → "Force ISO 7500-1 Certificate" → click the Machine
Classification table on the Tension page → Section Headers → Row 1: change cell 2 to `Relative Error` and cell 3 to
`Relative Resolution` → Save. Repeat on the Compression page's classification table. The Column Width / Align
settings from Phase 51 are not touched.
