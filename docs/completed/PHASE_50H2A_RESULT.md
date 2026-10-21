# Phase 50H2A — Record Table printed header and Sarabun for the whole certificate: RESULT

**Date:** 2026-10-19 · **Branch:** feature/trace-ui · **Not committed, not deployed.**

The phase first stopped at the Task 1 gate. The prompt's `headerRows: RecordTableHeaderCell[][]` puts an array directly inside an array, and Firestore cannot store that. The full gate report is `docs/PHASE_50H2A_RESULT_STOPPED.md`. The owner then ruled **Option A**: `headerRows?: RecordTableHeaderRow[]`, where `RecordTableHeaderRow { cells: RecordTableHeaderCell[] }`. Every other 50H2A rule is unchanged. The work continued from Task 2.

## Pre-work
- Branch `feature/trace-ui`. One worktree: `C:/Users/seela/Desktop/LIMS-New` at 53d04b2.
- The dev server runs from `C:\Users\seela\Desktop\LIMS-New` (vite PID 30564). Nothing runs from LIMS-New-Backup.
- Baseline: `npm.cmd test` gave 203 files / 3555 tests. `npx tsc --noEmit` exited 0.

## Task 1 (gate): answers a–e
These are in `docs/PHASE_50H2A_RESULT_STOPPED.md`, with file:line evidence. In short:
- **a.** Every listed path normalises its text: text element :972, record-table header and cells, standards cells `:104`.
- **b.** Every font call asked for Helvetica (or undefined), except text elements (`element.font`) and the documents/training tables.
- **c.** The builder keeps unknown fields. It was only the nested array that could not be saved.
- **d.** `wrapTextForCell` turns `"\n"` into a break **plus a blank line**.
- **e.** A draft-preview direction carries `reportUnit`, the same way a committed one does.

## Files changed

| File | Why |
|---|---|
| `src/services/pdfFontManager.ts` | New `CERTIFICATE_FONT_UNAVAILABLE_MESSAGE`. `applyFont`: requested family "sarabun" (any case) → registered `'Sarabun'` with the requested style; throws when Sarabun is not registered. The Thai rule and every other family are unchanged. |
| `src/services/pdfTemplateRenderer.ts` | `normalizePdfText` also maps ₙ → n and ᵢ → i. `measureRecordTableHeights` passes each band's font, places the printed header grid (throws on a bad header), and measures the header with `layoutRecordTableHeader`. |
| `src/services/pdf-renderers/renderRecordTable.ts` | `applyRecordTableFont` takes a family (default 'Helvetica'). New: `recordTableFonts`, `RecordTableHeaderError`, `hasRecordTableHeaderRows`, `recordTableReportUnit`, `placeRecordTableHeaderGrid`, `layoutRecordTableHeader`. `computeRecordTableLayout` takes the band fonts and `headerGrid` (header natural widths and header shrink from the colSpan-1 cells). `renderRecordTable` draws the printed header. |
| `src/services/pdf-renderers/renderStandardsTable.ts` | `element.font` (default 'Helvetica') is used for every cell. |
| `src/modules/pdf-template-builder/types.ts` | `StandardsTableElement.font`, `RecordTableElement.headerRows`, `RecordTableHeaderRow`, `RecordTableHeaderCell`. |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | In Section Headers, one grey read-only line: "Printed header: set by script (n rows)". It shows only when `headerRows` is non-empty. |
| `src/services/__tests__/phase50h2aRecordTableHeader.test.ts` | New, 11 tests. |
| `src/services/__tests__/phase50h2aCertificateFont.test.ts` | New, 11 tests. |
| `docs/PHASE_50H2A_RESULT_STOPPED.md`, `docs/PHASE_50H2A_RESULT.md` | The gate report and this report. |

`git status --short`: before, 300 lines. After, the same 300 plus three new files: the two tests and `docs/PHASE_50H2A_RESULT_STOPPED.md` (and this RESULT). All six edited source files were already modified (or untracked) from earlier uncommitted phases, so no file changed state. **No existing test was edited.**

## Tests
- Before: **203 files / 3555 tests** passed. After: **205 files / 3577 tests** passed (+2 files, +22 tests).
- `npx tsc --noEmit`: exit **0**.
- Flakiness: one full run, no failures. I did not rerun to look for flakes.
- No browser check. Nothing visible changes until 50H2 creates a template with `headerRows`. The panel line only appears for such an element.

## Final types and error texts (exact)
```ts
headerRows?: RecordTableHeaderRow[];          // on RecordTableElement
export interface RecordTableHeaderRow { cells: RecordTableHeaderCell[] }
export interface RecordTableHeaderCell { text: string; colSpan?: number; rowSpan?: number }
font?: string;                                 // on StandardsTableElement
```
- `RecordTableHeaderError`: `The printed header of this Record Table does not fit its <n> columns.` Here `<n>` is the number of printed columns.
- Sarabun asked for but not loaded: `The certificate font (Sarabun) could not be loaded. Check the internet connection and try again.`

## How the printed header behaves (for the 50H2 script)
- **Placement.** Rows are placed like an HTML table over the printed columns. The error above is thrown for any of these:
  - a row left short or overfilled;
  - a cell running past the last column or the last row;
  - overlapping spans;
  - a span that is not a whole number ≥ 1.
- **When it throws.** The check happens as soon as the table has printed columns, before anything is measured or drawn. It throws even when the chosen direction has no rows, so a bad header always stops the print.
- **`{DIR_UNIT}`.** Replaced with `directions[directionId].reportUnit` when the element has a `directionId`, otherwise with `record.reportUnit`. Absent → "".
- **Line breaks.** `"\n"` is split by the header layout itself, so there is no extra blank line. Each part is then wrapped at words. Header text is never truncated, in any `overflowMode`.
- **Drawing.** Text is centred both ways. It is drawn without `maxWidth`, because the lines are already wrapped.
- **Row heights.** Each grid row is at least 18 pt. A rowSpan cell grows the last row it spans.
- **Section row.** With `headerRows`, `showSectionHeaders` is ignored.
- **Unchanged without it.** Absent or `[]` gives draw calls identical to an element without the field (tested).

## What in the prompt proved wrong
1. **`RecordTableHeaderCell[][]` cannot be saved to Firestore** (nested array). Fixed by owner ruling, Option A.
2. The tests whose harness Task 4 said to reuse are in `src/services/pdf-renderers/__tests__/`, not `src/services/__tests__/`. The new files are in `src/services/__tests__/` as asked. The golden-record builder from `phase50bDirectionRecordTable.test.ts` was copied into the new test, because a test file cannot be imported.
3. Not wrong, but worth knowing: `wrapTextForCell` inserts a blank line at each `"\n"`. The header layout splits on `"\n"` itself for that reason.
4. The Sarabun glyph list was not re-checked: fontTools is not installed, and the prompt forbids adding dependencies.

## Not covered (outside this phase's files and list)
Three things still print in Helvetica whatever the template says:
- checkbox-element labels (`pdfTemplateRenderer.ts` ~:1207, always 'Helvetica', not normalised);
- the chart title (~:1242, no font call);
- TREB tables (family undefined).

If the Force certificate uses any of these, "the whole certificate in Sarabun" needs another small change.
