# Phase 54C1 — PDF display options for the data record (number format per column, tick-box wording, RawData standards table)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to renderer files that every PDF uses (certificate, Job, Staff, Document index), with existing callers and tests. The failure mode is silent: a wrong digit or a changed certificate still produces a PDF. So the gate is that every existing test stays green **unmodified** (it pins today's certificate output), and every new option is optional, with "absent = exactly today's behaviour".
**STOP rather than work around it** if:
- an existing test fails and the only fix is to edit it;
- any change would alter the output of a template that does not use the new fields;
- a fact below is wrong in a way that changes the design (not just a moved line).

## Context for a fresh session
- Series: Phase 54 = a backup PDF of the data record and calculation tables (Excel RawData + RelErr + UncBudget), signed by the Reviewer. 54A and 54B are closed (`docs/completed/PHASE_54A_RESULT.md`, `docs/completed/PHASE_54B_RESULT.md`, `docs/completed/PHASE_54B_CORRECTION_RESULT.md`; tests 218 files / 3748, tsc 0). Plan and owner decisions: `docs/PHASE_54_STATUS.md` ("Owner decisions for 54C").
- 54C1 (this) = three display options the Force data-record template (54C3) needs and the renderer cannot do today. 54C2 = Force recorder template Rev.3 (more budget columns). 54C3 = the template script. Nothing here builds a Force template.
- Pattern to copy: Phase 51 added optional per-column settings to the record table (`docs/completed/PHASE_51_RESULT.md` §3): `columnAlign` keyed `${sectionId}_${columnId}`, a builder control per printed column, and the template-id rename carrying the keys.
- The Excel: `docs/reference/FORCE_RECORD_FINAL.xlsm` (planner read it 2026-10-20).

Verified facts (planner read these 2026-10-20; locate each by content if the line moved):
- `src/modules/pdf-template-builder/types.ts` (29,818 bytes): `TextElement` :82-115; `RecordTableElement` :386, `columnAlign` :482, `headerRows` :492; `StandardsTableElement` :527-535 (`width`, `height`, `fontSize`, `font`).
- `src/services/pdf-renderers/renderRecordTable.ts` (58,514 bytes): `recordTableColumnAlignOverride` :59-63; `getRecordTableColumns` sets `align` :97; `formatRecordValueForPdf` :202-245 — the ONLY place a record cell becomes text; a number goes to `formatColumnValueForDisplay(display, column)` (:243), i.e. the pinned recorder template's column `numberFormat`, AFTER any unit conversion. It is called at `renderRecordTable.ts:904`, `:1147`, `:1278` and `pdfTemplateRenderer.ts:1407` (height measuring). A non-number (e.g. the "-" a formula returns) prints as `String(display)`.
- `src/modules/recorder/formula/numeric.ts:31` `roundHalfAwayFromZero(x, dp)` — Excel ROUND semantics. `textFunctions.ts:345-355` `fixed()` shows the pad-after-round pattern (private).
- `src/services/pdfTemplateRenderer.ts` (162,504 bytes): a text element bound to a boolean value (`:943-962`): width ≤ 18 and height ≤ 18 draws a checkbox; otherwise prints "Yes" / "No" (`:962`). `pdfDataResolver.isEmpty` (:521-528) treats `false` as a value, so an unticked box reaches this branch.
- Record keys for the tick boxes: `record.recordInputs` is `Record<string, boolean | string>` (`src/types/index.ts:1370`); the Force inputs are INS1–INS6 (checkbox).
- `src/services/pdf-renderers/renderStandardsTable.ts` (7,328 bytes): `STANDARDS_TABLE_HEADERS` :29-35, `STANDARDS_TABLE_COLUMN_PERCENTS` :38, `standardsTableCells` :62-82, `drawCellText` :101-147 (one line per cell, shrinks to 6 pt, then clips), `renderStandardsTable` :156-200 (row height = height ÷ 7; draws header + the used lines only). Existing tests import these exports by name (`phase50eStandardsTable.test.ts`, `phase50eStandardsTableRender.test.ts`, `phase51StandardsUsedLines.test.ts`, `phase50eStandardsTableBuilder.test.tsx`): keep every existing export and its value.
- `src/services/certificateStandards.ts:144-156` `certificateStandardsList(record)`: thermometer first, then one line per force device by equipment id; each line has `equipmentId`, `name`, `calibratedRange` (force: the ranges used, e.g. "2–20 kN"; thermometer: its Capacity), `serialNumber`, `dueDate?`.
- `ReferenceStandardSnapshot` (`src/types/index.ts:799-851`): `equipmentId`, `equationId`, `displayName` composed as `` `${equipment.name} — ${equation.name}` `` (`src/services/referenceStandardVariables.ts:375`), `equipmentName` (:376), `coefficients` CANONICAL ASCENDING (`coefficients[i]` multiplies Rⁱ), `inputUnit`, `outputUnit`. `EquipmentRecord.id` is the lab code "CAL-AAA-NNN" (`types/index.ts:1498`). Reporting units: `RecordDirectionData.reportUnit` (:1271), `CalibrationRecord.reportUnit` (:1350).
- Builder: `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` (147,175 bytes): Phase 51 state and setters :1687-1712, the per-printed-column controls :1963-1995 (Align select, % width); the standards-table panel starts :2601. `PdfTemplateBuilderCanvas.tsx:11-12, 96-110` previews the standards table with `STANDARDS_TABLE_HEADERS` / `_PERCENTS`.
- `src/services/templateIdRename.ts`: `field` union :521, `rewriteRecordTableElement` :539, the per-column maps loop :568 (`['columnWidthPercents', 'columnAlign']`).

The Excel formats this phase must be able to reproduce (cell number formats read from the workbook):
- RawData: mV/V readings `0.00000`; RelErr: forces `#,##0.00000` (print WITHOUT the comma: owner's standing "no thousands comma in tables"), q/b/v/a `0.000`; UncBudget: `0.00000` for most, ν_eff `0.00E+00`, k `0.00`, Report U `0.00`.
- RawData "Usage Standard Reference" block, columns Standard ID | Name / Serial No. / Capacity | Conversion Equation Coefficient (Input→Output Unit) | Unit Conversion Used | Due Date (Next Cal.); Excel column widths 13 | 17.6 | 43.8 (J:L merged) | 13 | 13 → percents **13, 18, 43, 13, 13**. Cell texts in the golden workbook:
  - `CAL-TMP-001` | `Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ℃` | `n/a` | `None` | `December 4, 2026`
  - `CAL-FRC-004` | `Standard Load Cell / S/N 66782 / 250 kN` | `… Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3 … (mV/V→kN)` | `None` | `December 16, 2026`
  - The Excel builds the equation text as `<equation name>: y=<c0> + <c1>x + <c2>x^2 + <c3>x^3`, each coefficient as TEXT(…,"0.000E+00"), equations joined with "; ", then ` (<input unit>→<output unit>)` once. "Unit Conversion Used" = `None` when the standard's output unit is blank/"-" or equals the 1st direction's standard output unit, else `<output unit> → <that unit>`.
  - Golden coefficients (ascending, from `docs/completed/PHASE_49I_GUIDE_FORCE_TEMPLATE.md:765-768`): CAL-FRC-003 Tensile 2-20 kN = 0, -9.9843932910607, -0.0016699665217, -0.001309719197 → `y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3`; CAL-FRC-004 Tensile 10-100 kN = 0, -125.01507375942, -0.0013649195817, 0.0138082758396 → `y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3`.

Owner decisions (2026-10-20, `docs/PHASE_54_STATUS.md`): data-record numbers use the Excel's decimals, separately from the certificate's; halves round like Excel ROUND (2.675 → 2.68); ticked prints "Normal", unticked "Abnormal"; the standards table uses the Excel's RawData columns, with a force standard's Capacity replaced by the range(s) used (the record does not freeze a load cell's capacity); dates DD/MM/YYYY (not the Excel's "December 16, 2026"); no thousands comma in tables.

The problem: the data-record PDF (54C3) needs (1) a record-table column to print with its own decimals, not the recorder template's, which the certificate shares; (2) a tick box to print a chosen word instead of "Yes"/"No"; (3) the standards table with the RawData columns, including long equation text that must wrap, not clip.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_54C1_PROMPT_PDF_DISPLAY_OPTIONS.md — this file (facts, formats, goldens)
  - src/modules/pdf-template-builder/types.ts :82-115, :330-350, :386-500, :527-535
  - src/services/pdf-renderers/renderRecordTable.ts :1-110, :195-245, and the three call sites :904, :1147, :1278
  - src/services/pdfTemplateRenderer.ts :900-965 and :1380-1415
  - src/modules/recorder/formula/numeric.ts (whole, small) and textFunctions.ts :300-360
  - src/services/pdf-renderers/renderStandardsTable.ts (whole) and src/services/certificateStandards.ts (whole)
  - src/services/pdfTextLayoutService.ts :60-110 (layoutTextToLines, for wrapping)
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx :1680-1720, :1955-2030, :2601-2700
  - src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx :1-20, :80-120
  - src/services/templateIdRename.ts :510-580
  - src/services/__tests__/phase51*.test.ts* — pick ONE as the harness pattern for the new tests
Do not survey other files. If you need one, name it and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 218 files / 3748 tests) and npx.cmd tsc --noEmit. Record both.

## Task 1 — Gate (report before editing anything)
Answer each with file:line evidence; STOP if one contradicts this prompt:
  a. Every anchor and file size above (sizes may differ if a file changed since 2026-10-20 — report).
  b. Every caller of formatRecordValueForPdf has the element in reach, so it can pass the column's
     setting (the four sites above). Any other caller?
  c. roundHalfAwayFromZero(2.675, 2) === 2.68 and (-2.675, 2) === -2.68 and (0.0005, 3) === 0.001
     (run it). If any fails, STOP.
  d. Every test that renders a standards table or a boolean text element, and confirm none sets
     the new fields (so they stay green unmodified).
  e. Where a record's first performed direction and its reportUnit are read elsewhere (one existing
     helper if there is one; do not write a second rule if one exists).

## Task 2 — Number format per record-table column
types.ts: `export interface RecordTableColumnNumberFormat { decimals: number; scientific?: boolean }`
and on RecordTableElement `columnNumberFormat?: Record<string, RecordTableColumnNumberFormat>`, keyed
like `columns` (doc comment in the Phase 51 style: absent = the recorder template's format, today's output).
New file src/services/pdf-renderers/excelNumberText.ts, pure, no imports beyond numeric.ts:
  - excelFixedText(x, d): Excel TEXT(x,"0.000…") with d decimals: round half away from zero, pad,
    minus sign "-", never a thousands comma, never "-0.00" (prints "0.00").
  - excelScientificText(x, d): Excel "0.00E+00" with d decimals: mantissa rounded half away from
    zero, a mantissa that rounds to 10 moves the exponent (9.9996, 2 → "1.00E+01"), exponent sign
    always shown, at least 2 digits; 0 → "0.00E+00".
renderRecordTable.ts: formatRecordValueForPdf gains an optional last parameter (the column's entry);
when the value to print is a finite NUMBER (after conversion, as today) and the entry is valid
(integer decimals 0–10), it prints excelFixedText / excelScientificText (+ the existing marker);
otherwise exactly today's path. Pass `element.columnNumberFormat?.[col.key]` at all four call sites
(drawing and measuring must stay identical).
templateIdRename.ts: add 'columnNumberFormat' to the field union and to the per-column maps loop.
Builder (ElementPropertiesPanel, the Phase 51 per-printed-column row): a "Decimals" number input
(blank = Auto, 0–10) and an "E" checkbox (scientific), enabled only when Decimals is set; an empty map
is saved as undefined, as setColumnAlign does.

## Task 3 — Wording for a tick box
types.ts TextElement: `booleanText?: { true: string; false: string }` (doc comment: Phase 54C1;
absent = today: small box draws a checkbox, else "Yes"/"No").
pdfTemplateRenderer.ts boolean branch: when the element has booleanText, print booleanText.true /
.false and never draw the checkbox. Nothing else changes. No builder control (the 54C3 script sets it).

## Task 4 — RawData layout for the standards table
types.ts StandardsTableElement: `columnsLayout?: 'certificate' | 'dataRecord'` (absent = 'certificate').
renderStandardsTable.ts, keeping every existing export unchanged:
  - STANDARDS_TABLE_DATA_RECORD_HEADERS = ['Standard ID', 'Name / Serial No. / Capacity',
    'Conversion Equation Coefficient (Input→Output Unit)', 'Unit Conversion Used', 'Due Date (Next Cal.)']
    and _PERCENTS = [13, 18, 43, 13, 13].
  - dataRecordStandardsTableCells(record, formatDate): one row per certificateStandardsList line, same
    order, same six-line refusal:
      Standard ID = line.equipmentId;
      Name / Serial No. / Capacity = `${name} / S/N ${serialNumber} / ${calibratedRange}` ("-" parts kept as "-");
      Equation: thermometer "n/a"; a force device: its snapshots in equationId order, each
        `${equationName}: y=${c0}` + for i ≥ 1 ` + ${ci}x` (i = 1) or ` + ${ci}x^${i}`, every ci =
        excelScientificText(ci, 3), joined "; ", then ` (${inputUnit}→${outputUnit})` of the first
        snapshot. equationName = displayName with the leading `${equipmentName} — ` removed when it is
        there, else displayName;
      Unit Conversion Used: thermometer "None"; a force device "None" when its outputUnit is blank or
        "-" or equals the reporting unit of the record's first performed direction (else the record's
        reportUnit; none known → compare with nothing and print "None" only for blank/"-"), else
        `${outputUnit} → ${thatUnit}`;
      Due Date = DD/MM/YYYY via formatDate, "-" when absent.
  - renderStandardsTable: with columnsLayout 'dataRecord' use those headers, percents and cells, and
    WRAP each cell to its width (layoutTextToLines) at the element's font size, shrinking in 0.5 pt
    steps to 6 pt until every line of the row fits the row height (height ÷ 7); clip only if 6 pt
    still does not fit. The 'certificate' path is untouched (same function calls, same order).
  - Builder: a "Columns" select in the standards-table panel (Certificate / Data record (RawData));
    the canvas preview uses the chosen layout's headers and percents.

## Task 5 — Tests (new files only) and report
  1. excelNumberText: 1.9996178243273723 @5 → "1.99962"; 0.019112435785383936 @3 → "0.019";
     2.675 @2 → "2.68"; -2.675 @2 → "-2.68"; 0.0005 @3 → "0.001"; -0.0001 @2 → "0.00";
     11619.888433 sci 2 → "1.16E+04"; 1000000 sci 2 → "1.00E+06"; 9.9996 sci 2 → "1.00E+01";
     -9.9843932910607 sci 3 → "-9.984E+00"; -0.0016699665217 sci 3 → "-1.670E-03"; 0 sci 3 → "0.000E+00";
     0.0138082758396 sci 3 → "1.381E-02".
  2. Record table: a column with an entry prints the override (fixed and scientific); a "-" cell stays
     "-"; a converted value is rounded AFTER conversion; an invalid entry (decimals 11, -1, 1.5) and
     no entry both print exactly what the recorder format prints; measured row heights use the same text.
  3. Template-id rename carries a columnNumberFormat key like columnAlign.
  4. Boolean: booleanText prints "Normal"/"Abnormal" for true/false, even in an 18 × 18 box; without it,
     unchanged ("Yes"/"No", checkbox for a small box).
  5. Standards 'dataRecord': the golden lines above (thermometer, CAL-FRC-003 with Tensile 2-20 kN,
     CAL-FRC-004 with Tensile 10-100 kN) give exactly the expected cells, e.g.
     `CAL-FRC-003` | `Standard Load Cell / S/N 66841 / 2–20 kN` |
     `Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V→kN)` | `None` | `16/12/2026`;
     a kgF-output standard on a kN record prints `kgF → kN`; the long two-equation cell wraps and no
     text is clipped at 9 pt in a 770 pt-wide element; the 'certificate' layout draws exactly as before.
  6. Builder: the Decimals/E controls write and clear the map; the Columns select writes columnsLayout
     and the canvas shows the RawData headers.
Run the new tests, then npm.cmd test and npx.cmd tsc --noEmit.
Write docs/PHASE_54C1_RESULT.md: pre-work; baseline and final counts; tsc; Task 1 answers; files
changed with line ranges; every new test; a mutation check (break each of the three features once,
show which new tests fail, restore and cmp); what in this prompt proved wrong; owner checks in Thai
(set Decimals on one column of a test template → Preview Data Record shows the new decimals while
Preview Certificate is unchanged). Update the 54C1 row in docs/PHASE_54_STATUS.md. No closed phase
files are in the docs/ root today; if you find one, move it to docs/completed/.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/excelNumberText.ts
    (new), src/services/pdf-renderers/renderRecordTable.ts, src/services/pdfTemplateRenderer.ts,
    src/services/pdf-renderers/renderStandardsTable.ts, src/services/templateIdRename.ts,
    src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx,
    src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx, new test files,
    docs/PHASE_54C1_RESULT.md, docs/PHASE_54_STATUS.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT change formatColumnValueForDisplay, the recorder template, certificateStandards.ts,
    record commit, firestore.rules, or any Force template. Do NOT change today's rounding anywhere.
  - Do NOT add dependencies. Do NOT run anything against Firestore. Do NOT commit.
  - Keep each file's line endings (renderRecordTable.ts is CRLF).
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_54C1_RESULT.md` shows the new tests green, the full suite above 3748 with nothing failing and no existing test edited, tsc 0, and only the allowed files changed.
2. The owner opens a test PDF template in the builder, sets Decimals on one record-table column, and Preview Data Record shows those decimals, while Preview Certificate with the Force certificate template looks exactly as before.
3. The "Columns" select appears on the Reference Standards element, and choosing "Data record (RawData)" shows the five RawData headers on the canvas.
