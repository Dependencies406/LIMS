# Phase 51 — Record Table column width and alignment; Standards table prints only used lines

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to files with existing callers and tests (the record-table renderer shared by measure and draw, the
builder Properties panel, the standards-table renderer). The hard part is keeping the measure pass
(`pdfTemplateRenderer.ts`) and the draw pass on the SAME widths. If they differ, rows are sliced across
pages at the wrong heights. A table that has no new settings must print exactly as it does today.
**STOP rather than work around it** if:
- a record table without the new settings would draw differently from today;
- making this work needs an existing test edited, other than the standards-table lines the owner pre-approved below;
- the builder canvas draws record-table column widths itself (then it is a second width calculation, and this prompt missed it);
- any fact below turns out wrong.

## Context for a fresh session
- Previous: `docs/completed/PHASE_50H2_RESULT.md` §5 and §9 (widths and alignment come from the renderer,
  so the owner cannot set them). Status: `docs/completed/PHASE_50_STATUS.md` (Phase 50 closed).
- ADR-004 (`docs/adr/ADR-004-pdf-record-table-band.md:135`): "Column widths must still be computed or
  declared proportionally". Widths given as a percentage of the table width meet this.

Facts read by the planner on 2026-10-19 (confirm each one in Task 1):
- `RecordTableElement` is at `src/modules/pdf-template-builder/types.ts:364`. Its doc comment `:362` says
  "Never fixed per-column x positions or widths (ADR-004)". `overflowMode` (ellipsis / wrap / shrink-only)
  and `maxWrapLines` already exist and are already in the Properties panel ("Overflow Handling",
  `ElementPropertiesPanel.tsx:1926`).
- `CellStyle.align` / `CellStyle.decimalPlaces` exist (`types.ts`, `interface CellStyle`), but the record
  table does not read them for body cells.
- Alignment is fixed per column type: `getRecordTableColumns` sets `align` to number/formula → 'right',
  else 'left' (`renderRecordTable.ts:81`). `RecordTableColumnPlan.align` is typed `'left' | 'right'`
  (`:13`). Body cell draw: `:1220-1229`. Header cells are drawn centred.
- Widths come from `computeRecordTableLayout` (`renderRecordTable.ts:797`), at
  `distributeRecordTableColumnWidths(natural, totalWidth, RECORD_TABLE_MIN_COLUMN_WIDTH)` (`:888`; function
  at `:272`). It is called by the draw pass (`:1013`) and by the measure pass
  (`src/services/pdfTemplateRenderer.ts:1349`). Font-shrink then runs against `colWidths`.
- The Columns checklist for a record table (checkbox, section label, column label per row) is at
  `ElementPropertiesPanel.tsx:1895-1922`. It is shown only when a recorder template is picked.
- Rename ID carries record-table `sections` / `columns` keys through `rewriteRecordTableElement`
  (`src/services/templateIdRename.ts:538-566`).
- Standards table: `renderStandardsTable.ts`. `standardsTableCells` pads to 6 rows (its `while (rows.length < STANDARDS_TABLE_LINE_COUNT)` loop).
  `rowHeight = totalHeight / STANDARDS_TABLE_ROW_COUNT` (`:176`). The header plus six line rows are
  always drawn (`:188-191`).

**The problem.** In the Force certificate's Machine Classification table, the owner cannot make the columns
equal or set their widths, and cannot centre the numbers. The Reference Standards table always draws six
lines, even when the job used only two instruments.

**Owner decisions (2026-10-19):**
1. Record table column width, one setting per table: **Auto** (today's behaviour, the default), **Equal**
   (every printed column the same width), or **Custom** (the owner types a % of the table width for each
   column). Custom percentages that do not add up to 100 are scaled to fill the table width.
2. What happens when text does not fit is the existing Overflow Handling setting (wrap / "…"). No change.
3. Alignment can be set per column: **Left / Centre / Right**. Not set = today's rule (numbers right, text left).
4. Decimals stay in the recorder template's Number format. No decimals setting in the PDF table.
5. Standards table: draw the header plus **only the lines that hold a standard**. No border and no empty
   rows below them. Row height stays `height ÷ 7` as today, and the space below is left blank. The limit of 6
   and its refusal message stay. Reprints of already-approved certificates will also change; the owner
   accepted this.
6. **Owner pre-approves** editing exactly these existing test lines, which pin the old always-six-lines rule:
   `src/services/pdf-renderers/__tests__/phase50eStandardsTable.test.ts:215-227` (test title, rect count,
   row tops) and `src/services/pdf-renderers/__tests__/phase50eStandardsTableRender.test.ts:144-145`
   (comment and rect count). Change them to the new rule only, and show before/after in the RESULT. No
   other existing test.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_51_PROMPT_TABLE_COLUMNS_AND_STANDARDS_ROWS.md — this file
  - src/modules/pdf-template-builder/types.ts — RecordTableElement (:330-440)
  - src/services/pdf-renderers/renderRecordTable.ts — :1-95, :262-300, :797-900, :1000-1236
  - src/services/pdfTemplateRenderer.ts — the measureRecordTableHeights call at :1349
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx — the record-table panel
    (:1660-1990 only)
  - src/services/templateIdRename.ts — :538-566
  - src/services/pdf-renderers/renderStandardsTable.ts — whole file (192 lines)
  - the two standards-table test files named in owner decision 6

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 208 files / 3626 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (read only; nothing else starts until this is reported)
Answer each with file:line evidence:
  a. Confirm or correct every anchor in "Facts read by the planner".
  b. Every caller of computeRecordTableLayout and distributeRecordTableColumnWidths in src/ (excluding
     __tests__). Expected: draw :1013 and measure pdfTemplateRenderer.ts:1349 only.
  c. Does the builder canvas (the page preview in the PDF template builder) draw record-table column
     widths or cell alignment itself? Name the file:line, or say it draws a placeholder.
  d. Every existing test that would fail under owner decisions 1, 3 and 5. Expected: only the standards-
     table lines pre-approved in decision 6.
If (b) shows another caller, (c) shows its own width calculation, or (d) shows another test: STOP, write the
findings to docs/PHASE_51_RESULT.md, and wait for the owner.

## Task 2 — Renderer: width mode and alignment (renderRecordTable.ts, pdfTemplateRenderer.ts)
  New optional fields on RecordTableElement (types.ts). Absent = today's behaviour:
    columnWidthMode?: 'auto' | 'equal' | 'custom'
    columnWidthPercents?: Record<string, number>   // key = `${sectionId}_${columnId}`, as in `columns`
    columnAlign?: Record<string, 'left' | 'center' | 'right'>
  (Maps keyed by column key, never arrays inside arrays — Firestore.)
  Widths, inside computeRecordTableLayout (pass mode + percents in as new optional params, from BOTH
  callers, so measure and draw cannot differ):
    - 'auto' or absent: unchanged (distributeRecordTableColumnWidths, as now).
    - 'equal': totalWidth / number of printed columns.
    - 'custom': weight = the column's percent if > 0, otherwise 100 / n; width = totalWidth × weight / Σweights.
    - In 'equal' and 'custom' the 36 pt floor is NOT applied. Font-shrink and overflowMode then work on
      these widths exactly as today.
  Alignment: RecordTableColumnPlan.align widens to 'left' | 'center' | 'right'. A columnAlign entry
  overrides the type rule. Body cell: left = cx + cellPadding, centre = cx + cw/2, right = as now. Header
  and section-header cells are not changed. Printed headerRows spans follow the new colWidths without a
  change. Confirm this.

## Task 3 — Builder Properties panel (ElementPropertiesPanel.tsx, record table only)
  - New PropertySection "Column Width" above "Overflow Handling": radio Auto (default) / Equal / Custom.
  - In the Columns checklist, beside each CHECKED column: an "Align" select (Auto / Left / Centre / Right;
    Auto removes the entry), and, only in Custom mode, a "% width" number input (0–100, blank removes the
    entry).
  - Under the list, in Custom mode: "Total: <sum>% — widths are scaled to fill the table." Amber note when
    any column would be narrower than 36 pt at the current table width: "Column <label> is very narrow;
    text may be cut off."
  - Unchecking a column leaves its saved entries in place (harmless, and re-checking restores them).

## Task 4 — Rename ID carries the new keys (templateIdRename.ts)
  rewriteRecordTableElement: rename keys of columnWidthPercents and columnAlign with columnKeyRenames,
  and report each as a change (field 'columnWidthPercents' / 'columnAlign'), as it already does for `columns`.

## Task 5 — Standards table prints only used lines (renderStandardsTable.ts)
  - renderStandardsTable draws the header row, then one row per standard listed (not the padding rows).
    Row height stays totalHeight / STANDARDS_TABLE_ROW_COUNT. Rows below stay blank, with no border.
  - Keep standardsTableCells and its 6-row padding as they are (other tests read it). Keep the >6 refusal.
  - Edit ONLY the test lines in owner decision 6. Show each before and after in the RESULT.
  - Update the file header comment and the StandardsTableElement doc comment (types.ts) to the new rule.

## Task 6 — Tests (new files; no existing test edited except decision 6)
  e.g. src/services/pdf-renderers/__tests__/phase51RecordTableColumns.test.ts,
  src/modules/pdf-template-builder/components/__tests__/phase51RecordTableColumnsPanel.test.tsx,
  src/services/pdf-renderers/__tests__/phase51StandardsUsedLines.test.ts. Reuse existing mocks as-is.
  1. No new fields → colWidths and every pdf.text call identical to the auto result (compare with the
     current function output on a 6-column Force-like table).
  2. 'equal' on 6 columns, width 539 → six widths of 539/6; draw and measure layouts get the same colWidths.
  3. 'custom' {15,15,15,10,25,20} → widths in that ratio; sum 80 → scaled to 539; a missing column → 100/n weight.
  4. columnAlign centre on a number column → pdf.text called with x = cx + cw/2, align 'center';
     left → cx + cellPadding; a column without an entry keeps the type rule.
  5. A 3-row headerRows table with 'equal' → spanning header cells use the new widths.
  6. Rename a column ID → its keys in columnWidthPercents and columnAlign move, and both are listed as changes.
  7. Panel: Column Width radio saves the mode; the % input shows only in Custom; Align select saves
     and Auto removes; the Total line shows the sum.
  8. Standards: 2 standards → 15 rects (3 rows × 5) at row height 112/7; 6 standards → 35 rects;
     7 → the existing refusal.

## Task 7 — Docs and report
  - ADR-004: add a dated note under its consequences. A record table may now declare its widths
    proportionally ('equal' / 'custom' %), and the default is still computed from content. Update the
    types.ts :362 comment to match.
  - Move docs/PHASE_50_STATUS.md to docs/completed/ (Phase 50 is closed). Create docs/PHASE_51_STATUS.md with
    one line per phase in this series (51: this prompt, status "run, awaiting verification") and a "How to
    resume" section copied from the Phase 50 status file.
  - Write docs/PHASE_51_RESULT.md containing: pre-work output; Task 1 answers; every file changed and the
    lines changed; the decision-6 test lines before/after; tests before and after (files / tests); tsc result;
    the new test list with status; anything in this prompt found wrong.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/renderRecordTable.ts,
    src/services/pdfTemplateRenderer.ts (the one measure call), ElementPropertiesPanel.tsx (record-table
    panel only), src/services/templateIdRename.ts, src/services/pdf-renderers/renderStandardsTable.ts,
    the decision-6 test lines, the new test files, docs/adr/ADR-004-pdf-record-table-band.md,
    docs/PHASE_51_STATUS.md, docs/PHASE_51_RESULT.md, and the move of docs/PHASE_50_STATUS.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests beyond owner decision 6. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT upgrade Handsontable.
  - Do NOT change: the header or section-header alignment, number formatting/decimals, the Overflow Handling
    behaviour, the standards-table columns or font, firestore.rules, the Force certificate script, any
    PDF template or record in Firestore.
  - Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_51_RESULT.md` shows the new tests green, the full suite above 3626 with nothing failing,
   and tsc 0. Only the decision-6 test lines were edited, and only the allowed files changed.
2. Owner screen check:
   - PDF builder → "Force ISO 7500-1 Certificate" → click the Machine Classification table (Tension). Set
     Column Width = Custom with Fn 15, q 15, b 15, v 10, Resolution 25, Class 20, and set Align = Centre for
     every column. Save.
   - Open a Force draft → Preview Certificate (Draft). The classification table has those widths and centred
     numbers. The results table (not changed) looks as before.
   - The same preview's Reference Standards table shows the header plus only the lines for the instruments
     used (e.g. 2), with no empty bordered rows.
