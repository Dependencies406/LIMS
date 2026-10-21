# Phase 50H2A — Record Table printed header like the Excel, and Sarabun for the whole certificate

## Model and effort
**Claude Opus 5 · Effort: High**
These are edits to working renderers that already have callers and tests: `renderRecordTable.ts`, `pdfTemplateRenderer.ts` and `pdfFontManager.ts`. If something goes wrong, nothing errors. A header just prints out of line, or a character prints as garbage. The hard part is making the measuring pass (used for pagination) and the drawing pass use ONE header layout.
**STOP rather than work around it** if any of these happens:
- the builder drops a field it does not know when it saves an element;
- the text of a certificate sentence does not go through `normalizePdfText`, and you cannot fix that in the named files;
- you would have to change an existing test to get a green run.

## Context for a fresh session
- Status and owner decisions: `docs/PHASE_50_STATUS.md`. Previous phase: `docs/completed/PHASE_50H1_RESULT.md` and `docs/completed/PHASE_50H1_CORRECTION_RESULT.md`.
- After this phase, Phase 50H2 is a script that creates the Force certificate PDF template following the Excel `docs/reference/FORCE_RECORD_FINAL.xlsm`, sheet Report. 50H2A gives that script two abilities it does not have today.

Verified facts. The planner read these on 2026-10-19; line numbers may have moved, so locate each by its content:
- `src/modules/pdf-template-builder/types.ts:364` `RecordTableElement`. Its header today has two parts: the section row (`showSectionHeaders`, :420) and ONE column-name row.
- `src/services/pdf-renderers/renderRecordTable.ts:66` `getRecordTableColumns`: each header label is the recorder column's label plus its unit (`joinLabelAndUnit`, :80). Other places:
  - `computeRecordTableLayout` :579: header natural widths at :618-622, header font shrink at :651;
  - `renderRecordTable` :681: header measured at :775-801 and drawn at :830-898;
  - `applyRecordTableFont` :550-558 always asks for `'Helvetica'`.
- `src/services/pdfTemplateRenderer.ts:1291` `measureRecordTableHeights` measures the header again, separately: the section row at ~:1350 and the column row at ~:1366.
- `src/services/pdfFontManager.ts:131-158` `applyFont`: the font is Sarabun ONLY when the text contains Thai (`THAI_REGEX` :3). Otherwise it uses the requested family, lower-cased (`'helvetica'`). Sarabun is registered for every PDF before drawing (`ensureFontsReadyForPdf`, called at `pdfTemplateRenderer.ts:149` and :273).
- Helvetica (jsPDF standard font) cannot draw ′ → ₀ or the combining macron of q̄. The 50H1 sentences use all of them (F0, REV, WORST, F0CLS).
- The planner checked `public/fonts/Sarabun-Regular.ttf` and `Sarabun-Bold.ttf` with fontTools:
  - present: U+2080 ₀, U+0304 (combining macron, advance 0), U+2032 ′, U+2192 →, U+2193 ↓, U+2248 ≈, U+00B1 ±, U+00D7 ×, U+00B0 °, U+2014 —, U+2013 –;
  - ABSENT: U+2099 ₙ and U+1D62 ᵢ.
- `pdfTemplateRenderer.ts:795` `normalizePdfText` already maps ℃ → °C. The renderer helpers use the same method (`normalizePdfText: (text) => this.normalizePdfText(text)`, ~:3627). `renderStandardsTable.ts:104` normalises its cell text and asks for `'Helvetica'` at :111/:114.
- The text element's font is `element.font || 'Helvetica'` (`pdfTemplateRenderer.ts` ~:975). `certificateText` has its own first branch (~:906). Unverified: whether that branch reaches `normalizePdfText` at ~:972. Task 1 checks this.
- `RecordDirectionData.reportUnit` is at `types/index.ts:1269` and the record-level `reportUnit` at :1348 (`ForceUnit` = 'N' | 'kN' | 'kgF' | 'gF', :725).

Owner decisions (2026-10-19):
- The printed header of a Record Table must be able to look like the Excel: several rows, cells that span columns or rows, and a unit row that prints the direction's reporting unit.
- **The whole certificate is printed in Sarabun.**
- **ₙ and ᵢ print as plain "n" and "i"** (so Fₙ prints "Fn"), at PDF time only. Stored text is not changed.
- No thousands comma in tables. No editor for the header in the builder: the 50H2 script writes it. No fixed column widths.

The Excel headers this phase must be able to reproduce (Report rows 79-81 and 128-130, minus the "% of Fₙ" and "Mean" columns, which are not printed). `{DIR_UNIT}` is replaced by the reporting unit:

Results table, printed columns `M_PT, M_F1, M_F2, M_F3, M_F3R, M_K, M_REPU`:
```
row 1: "Machine Indication, Fi" | "Reference Force from Standard, F" (colSpan 4) | "Coverage Factor, k" (rowSpan 2) | "Expanded Uncertainty, U" (rowSpan 2)
row 2: "Fₙ" | "Run 1" | "Run 2" | "Run 3" | "Run 3\n(Decreasing)"
row 3: "{DIR_UNIT}" | "{DIR_UNIT}" | "{DIR_UNIT}" | "{DIR_UNIT}" | "{DIR_UNIT}" | "C.F. 95.45%" | "%"
```
Classification table, printed columns `M_PT, M_QM, M_B, M_V, M_A, M_CLS`:
```
row 1: "Nominal Force" | "Relative Error (%)" (colSpan 3) | "Relative Resolution (%)" (rowSpan 2) | "Class of Machine" (rowSpan 2)
row 2: "Fₙ" | "q (mean)" | "b" | "v"
row 3: "{DIR_UNIT}" | "%" | "%" | "%" | "%" | "-"
```

## Prompt
```
Read first:
  - CLAUDE.md: the hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_50H2A_PROMPT_RECORD_TABLE_HEADER_AND_FONT.md: this file (the facts and the two Excel headers are in it)
  - src/modules/pdf-template-builder/types.ts: RecordTableElement (:364), CellStyle, StandardsTableElement
  - src/services/pdf-renderers/renderRecordTable.ts: the whole file (the work is here)
  - src/services/pdfTemplateRenderer.ts: only normalizePdfText (~:795), resolveTextElementContent incl. the
    certificateText branch (~:900-980), measureRecordTableHeights (~:1291-1400), getRendererHelpers (~:3620)
  - src/services/pdfFontManager.ts: the whole file
  - src/services/pdf-renderers/renderStandardsTable.ts: the cell drawing function (~:95-120)
  - src/services/__tests__/renderRecordTable.test.ts and phase50bDirectionRecordTable.test.ts: only to reuse
    their harness (do not edit them)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (it is nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never use GitHub or a cloud copy. Do not commit, and do not ask for a commit or a clean tree.
Baseline: npm.cmd test (expected 203 files / 3555 tests) and npx tsc --noEmit. Record both.

## Task 1: Gate (nothing else starts until this is reported)
Answer each with file:line evidence:
  a. Every path that draws text for these: a text element (staticText, dataSource, certificateText), a
     record-table header cell and data cell, and a standards-table cell. Does each pass its text through
     normalizePdfText before drawing? List any that do not.
  b. Every call of pdfFontManager.applyFont (directly or through applyContentFont / applyRecordTableFont):
     which family each passes today.
  c. How the builder saves an element (the Properties Panel update path and the Save to updateTemplate).
     Is a field the panel does not know (e.g. headerRows) kept unchanged? Prove it from the code.
  d. Does wrapTextForCell / resolveRecordTableCellLines treat "\n" as a line break today?
  e. In the DRAFT preview (buildDraftPreview), does a direction carry reportUnit as a committed record does?
If (c) is "no", or (a) shows a path you cannot fix inside the files named below: STOP and report.

## Task 2: Font rules (pdfFontManager.ts, renderRecordTable.ts, renderStandardsTable.ts, types.ts)
  1. applyFont: when the requested family is "sarabun" (any case), use the registered 'Sarabun' family with
     the requested style. If Sarabun is not registered for that pdf, throw
     Error("The certificate font (Sarabun) could not be loaded. Check the internet connection and try again.").
     The Thai rule and every other family behave exactly as today.
  2. Record table: header cells use element.headerStyle?.font, data cells use element.cellStyle?.font, and
     section-header cells use element.sectionHeaderStyle?.font. Each falls back to 'Helvetica' as today.
     Thread the font through applyRecordTableFont. Measure and draw (incl. measureRecordTableHeights) must
     use the same font.
  3. Standards table: new optional StandardsTableElement.font (default 'Helvetica' = today). It is used for
     every cell.
  4. normalizePdfText: also map U+2099 ₙ → "n" and U+1D62 ᵢ → "i". Leave everything else in it as it is.
     If Task 1a found a path that skips normalizePdfText, add the call there.
  5. Text elements already pass element.font, so font: 'Sarabun' on a text element works through rule 1.
     Confirm this in the test; do not change the text path for it.

## Task 3: Printed header rows (types.ts, renderRecordTable.ts, pdfTemplateRenderer.ts)
New on RecordTableElement:
    /** Phase 50H2A. Replaces the section row and the column-name row when non-empty. */
    headerRows?: RecordTableHeaderCell[][];
    export interface RecordTableHeaderCell { text: string; colSpan?: number; rowSpan?: number }
Rules:
  - Absent or [] = today's header, unchanged in every byte drawn. showSectionHeaders applies only then.
  - Laid out like an HTML table: each row lists its cells left to right and skips grid places taken by a
    rowSpan from above. Every grid row must be filled exactly to the number of PRINTED columns (after the
    sections/columns filters). If it is not, throw RecordTableHeaderError("The printed header of this Record
    Table does not fit its <n> columns.") before anything is drawn. The print stops, the same way as the
    7-standards rule of 50E.
  - The literal "{DIR_UNIT}" anywhere in a cell's text is replaced by record.directions[element.directionId]
    .reportUnit when the element has a directionId, otherwise by record.reportUnit. Absent → "".
  - "\n" is a forced line break. Header cells always wrap at words and "\n" and are never truncated, whatever
    overflowMode is. Text is centred horizontally and vertically. Background, bold and size come from
    headerStyle / headerFontSize, as today.
  - Each grid row's height = the tallest cell that starts in it with rowSpan 1. A rowSpan cell that needs
    more room grows the last row it spans. A cell spanning columns has x = its first column's x and
    width = the sum of its columns.
  - Column natural widths (computeRecordTableLayout): with headerRows, a column's header width is the widest
    line of the colSpan-1 cell covering it (or 0 if only spanning cells cover it). The header font shrink
    uses those same texts.
  - ONE exported function (e.g. layoutRecordTableHeader) computes the grid: cells, x, width, lines, row heights.
    It is used by renderRecordTable AND measureRecordTableHeights, so the measured header height equals the
    drawn one. Continuation pages repeat the header as today.
Builder (ElementPropertiesPanel.tsx): in the Record Table properties, when headerRows is non-empty, show one
read-only grey line: "Printed header: set by script (<n> rows)". No editor and no other UI change.

## Task 4: Tests (new files only, in src/services/__tests__/)
phase50h2aRecordTableHeader.test.ts:
  - both Excel headers above, with the 49I golden Force record (fixtures used by phase50bDirectionRecordTable):
    the drawn header texts in grid order. Spanning cells' x and width = the sum of their columns. Row 3 shows
    "kN". The same record with direction reportUnit 'N' shows "N".
  - layoutRecordTableHeader's total height == measureRecordTableHeights().headerHeight == the height drawn.
  - a header that does not fit (e.g. 6 cells for 7 columns) → RecordTableHeaderError, no draw call.
  - headerRows undefined and [] → the same draw calls as the same element without the field.
  - "Fₙ" prints "Fn".
phase50h2aCertificateFont.test.ts:
  - text element font 'Sarabun', record table headerStyle/cellStyle font 'Sarabun', standards table font
    'Sarabun' → every setFont on those draws is 'Sarabun'. Without them → the families of today.
  - Sarabun not registered + font 'Sarabun' → the error above.
  - "Relative zero error, f₀ = 0.0600 %  →  Class 1" and "Worst-case point class (q̄, b, v, a) = 2" drawn
    with font 'Sarabun' reach the pdf unchanged. "Fᵢ" → "Fi".

## Task 5: Report
Write docs/PHASE_50H2A_RESULT.md with:
  - pre-work output, and the Task 1 answers a-e with file:line;
  - every file changed with a one-line reason, and git status --short before and after;
  - npm.cmd test files/tests before and after, npx tsc --noEmit exit code, and whether any test is flaky;
  - the final RecordTableHeaderCell type and the error texts, exactly;
  - anything in this prompt that proved wrong.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/types.ts, src/services/pdf-renderers/renderRecordTable.ts,
    src/services/pdfTemplateRenderer.ts, src/services/pdfFontManager.ts,
    src/services/pdf-renderers/renderStandardsTable.ts,
    src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx, the two new test files and the
    RESULT. If anything else is needed, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies or font files.
  - Do NOT change the Job PDF behaviour except through the ₙ/ᵢ mapping, and do not change the recorder,
    commit or certificate-text logic.
  - Do NOT create any PDF template, run any admin script, deploy, or touch Firestore. That is 50H2.
  - Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- The RESULT shows Task 1 answered with evidence, both new test files green, and the full suite at 203 + 2 files with no existing test edited. tsc exit 0.
- The Excel header texts above appear in the test, in grid order, with "kN" (and "N" when the direction reports in N).
- No screen check by the owner in this phase. Nothing visible changes until the 50H2 script creates the certificate template.
