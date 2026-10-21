# Phase 48B — Thai text and tables in Job, Staff and Document PDFs

## Model and effort
**Claude Opus 5.5 · Effort: High**
These are edits to the shared PDF renderer, which has callers and tests. The failure mode
is silent: a PDF that prints garbled Thai, a cut-off column or missing rows, and no error.
The hard part is keeping each table's MEASURE pass (in pdfTemplateRenderer.ts) identical
to its DRAW pass (in pdf-renderers/*.ts). If they differ, rows land on the wrong page.
STOP if a change would alter how a record-table (calibration certificate) is drawn.

## Context for a fresh session
Previous: `docs/completed/PHASE_48A_RESULT.md` (builder edit safety, closed 2026-10-07).

Owner's order for the PDF work:
- Stage 1: the PDF parts that do NOT touch the Recorder (this phase is part of it);
- Stage 2: the Recorder;
- Stage 3: the certificate-from-record seam.

**SEAM FREEZE (whole of Stage 1).** Do not change any of these:
- `pdfTemplateRenderer.renderTemplateWithContext`, `pdfDataResolver.validateTemplate`;
- `RecordTableElement` (`sections`, `columns`);
- `pdfTemplateService.getAllTemplates` / `updateTemplate` signatures;
- `TemplateBasedRecordPdfGenerator` props;
- `src/services/pdf-renderers/renderRecordTable.ts`;
- `src/services/recordTemplatePrintService.ts`, `src/services/templateIdRename.ts`;
- the `record-table` branch of `renderElementInSubPageContext` and
  `measureRecordTableHeights`.
The record table's garbled Thai and its repeat-after-slices behaviour are the same bugs as
below. They are deliberately left for Stage 3.

Verified facts (read 2026-10-07 at commit 53d04b2 + the uncommitted 48A changes; locate
by CONTENT, report actual lines):

1. Fonts, template renderer: `src/services/pdfFontManager.ts`
   - Downloads 4 Sarabun files from raw.githubusercontent.com (:17-22) on every app load.
     There is no local copy, and `public/` holds only favicon.svg and lims-logo.svg.
   - `fontBinaryPromise` (:58-68) caches the first attempt, so a failed download stays
     failed until the page is reloaded.
   - `ensureFontsReadyForPdf` returns false on failure (:88-91). Both callers ignore the
     result (`pdfTemplateRenderer.ts:144`, `:258`).
   - `applyFont` then only logs a console warning and draws Thai in Helvetica (:106-112),
     which prints garbage.
   - The existing test `src/services/__tests__/pdfFontManager.test.ts` stubs fetch with an
     8-byte buffer. It expects exactly 4 fetch calls for two PDFs and 4 `addFont` calls per
     PDF. Do not add a size or magic-byte check to pdfFontManager, or this test breaks.
2. Fonts, equipment export: `src/services/thaiPdfFontService.ts`
   - Used by `equipmentExportService.ts` (:212, :443, :555).
   - Already tries `/fonts/Sarabun-*.ttf` first, then GitHub (:26-35).
   - `fetchPromise` (:75-83) caches a failed (null) result for the whole session.
   - Its warning (:97-100) points to `scripts/downloadFonts.mjs`, which does not exist.
3. Equipment table, draw: `src/services/pdf-renderers/renderEquipmentTable.ts`
   - Every `applyContentFont` call passes an EMPTY sample and 'Helvetica' (:109, :125,
     :145, :179), so Thai is never detected. Thai in equipment names, models etc. prints
     garbage.
   - Line heights use `computeSafeLineHeight({ text: '' })` (:105-106), i.e. the
     non-Thai multiplier.
   - Header defaults: font size `?? fontSize` (:88), bold `?? true` (:99).
   - Column widths are `c.width ?? totalWidth / n` (:102-103) and are never fitted to the
     table width.
4. Equipment table, measure: `pdfTemplateRenderer.ts` `measureEquipmentTableHeights`
   (:1218).
   - It differs from the draw pass: header font size `?? 10` (:1230), header bold
     defaults to normal (:1249), and the font and line height come from text samples
     (:1232-1237).
   - So pages are planned with different row heights from what is drawn.
5. Default column widths are wider than the default table:
   - `types.ts` `EQUIPMENT_TABLE_DEFAULT_COLUMNS` (:495-507) sums to 793pt;
     `DOCUMENTS_TABLE_DEFAULT_COLUMNS` (:523-532) sums to 604pt.
   - `models/PdfElement.ts` (:105-123 and the documents case) saves these as explicit
     `width`s in a 500pt-wide table.
   - The draw passes use `c.width` as-is (equipment :103; documents
     `renderDocumentsTable.ts:112`), so the right-hand columns run past the table and
     the page edge.
   - The training table already scales its columns to the table width
     (`renderTrainingTable.ts:83-85`).
6. Training table: `src/services/pdf-renderers/renderTrainingTable.ts`
   - Heights multiply a line height that is already in pt by `fontSize * 0.3528`:
     header :91, rows :152-155. The measure pass mirrors this (`pdfTemplateRenderer.ts`
     :1567, :1584). Rows come out about 3× too tall.
   - The text baseline is at `cellPadding + fontSize * 0.3528` (:114, :184), so the top
     of the text sits above the cell's top line.
   - Rows compute wrapped lines (:143-149) but then draw the whole string with jsPDF's own
     `maxWidth` wrapping (:184-187). That wrapping does not split Thai, which has no
     spaces.
   - `getPaginationMode` (`pdfTemplateRenderer.ts:326-336`) defaults training-table to
     STATIC. The Staff section's add path (`sections/StaffSection.tsx:150-165`) sets no
     paginationMode, so a training table added there never paginates. Rows past the page
     bottom are lost.
7. Continuation pages: `renderElementInSubPageContext` (`pdfTemplateRenderer.ts:499-623`).
   - Equipment, documents and training tables that were split (`splitCount > 1`) and have
     already printed all their slices are drawn AGAIN IN FULL on every later sub-page
     when `repeatOnOverflowPages` is true (the default): :536-538, :556-558, :576-578.
     This happens when another table on the same page needs more pages.
   - A table that fits on one page (`splitCount <= 1`) repeats on every sub-page by
     design. Existing test "non-overflow dynamic element repeats on overflow pages…"
     (`src/services/__tests__/pdfTemplateRenderer.test.ts:908`) guards this. Keep it.
8. Checkbox labels: `renderCheckboxElement` (`pdfTemplateRenderer.ts:1107`) sets
   `pdf.setFont('Helvetica', …)` directly for the label (~:1159), so Thai labels print
   garbage.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_48B_PROMPT_THAI_FONT_AND_TABLES.md — this file
  - src/services/pdfFontManager.ts, src/services/thaiPdfFontService.ts (whole)
  - src/services/pdf-renderers/renderEquipmentTable.ts, renderDocumentsTable.ts,
    renderTrainingTable.ts (whole)
  - src/services/pdfTemplateRenderer.ts: ONLY :320-345 (getPaginationMode etc.),
    :499-623 (renderElementInSubPageContext), :1107-1175 (checkbox),
    :1218-1279, :1452-1500, :1542-1604 (equipment/documents/training measure + plan)

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git merge-base --is-ancestor 53d04b2 HEAD` fails (HEAD may be 53d04b2 or a later
    commit by the owner; either is fine)
  - docs/completed/PHASE_48A_RESULT.md is missing
  - src/modules/pdf-template-builder/hooks/__tests__/useUndoRedo.test.ts is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself. Uncommitted changes in the tree are expected; leave them alone.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm run build`. Expected 109 files / 2197 tests, all
clean. Else STOP.

## Task 2 — Thai font stored in the app, and retried
  a. Download the four Sarabun files from
     https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/ :
     Sarabun-Regular.ttf, Sarabun-Bold.ttf, Sarabun-Italic.ttf, Sarabun-BoldItalic.ttf,
     and OFL.txt (the licence, which must ship with the fonts).
     Put them in public/fonts/. Check that each .ttf is larger than 50 KB and starts with
     bytes 00 01 00 00. Report the sizes.
  b. pdfFontManager:
     - For each style, try `/fonts/<file>` first and the GitHub URL second; the first
       success wins.
     - If loading fails, clear the cached promise so the NEXT PDF tries again.
     - In `applyFont`: when the text contains Thai and Sarabun is not registered for
       this PDF, THROW
       `new Error('Thai font could not be loaded. Check the internet connection and try again.')`
       instead of drawing Helvetica. Text without Thai is unchanged.
     - Keep the existing test passing as written (fact 1).
  c. thaiPdfFontService:
     - If either weight comes back null, clear `fetchPromise` so the next call retries.
     - Remove the reference to the missing scripts/downloadFonts.mjs from the warning.
     - Keep its fallback to 'helvetica' (equipment export is not in this phase).

## Task 3 — Equipment table: Thai, matching measure, fitted widths
  a. ONE exported helper in renderEquipmentTable.ts returns the layout values both
     passes need:
     - column list (visible, sorted);
     - column widths (step d);
     - font size and header font size, with the DRAW pass's defaults (fact 3);
     - header bold (draw default true) and cell bold;
     - header and body text samples taken from ALL labels and ALL equipment rows of
       the FULL list, never the slice;
     - header and body line heights from those samples.
  b. Draw pass (renderEquipmentTable) and measure pass (measureEquipmentTableHeights)
     both use that helper. Pass the samples to `applyContentFont`, so the font is chosen
     from the real text and is the same on every page. Draw the same wrapped lines
     the measure counted.
  c. Nothing else about how the table is drawn changes: positions, colours, borders,
     padding, empty state, the "No." ordinal, and the bottom boundary all stay as they
     are.
  d. Column widths: if the visible columns' widths add up to MORE than the table width,
     scale them all down in proportion so they total the table width. Otherwise use them
     unchanged. The same rule applies in measure and draw.

## Task 4 — Documents table: fitted widths
Apply the same width rule (Task 3d) in renderDocumentsTable and
measureDocumentsTableHeights through one shared exported function. Nothing else in the
documents table changes; it already passes text samples.

## Task 5 — Training table: real heights, wrapping, pagination
  a. Row height = max(default row height, lines × lineHeight + 2 × padding).
     Header height = max(default row height, header lines × headerLineHeight +
     2 × padding), wrapping header labels like the other tables.
     Remove the `* fontSize * 0.3528` factor in BOTH the draw and measure passes. Use
     one exported helper so they cannot drift.
  b. Draw each cell's wrapped lines one per line, baseline `cellY + padding + fontSize`
     and then + lineHeight, as renderEquipmentTable does. Do not rely on jsPDF
     `maxWidth` wrapping.
  c. Pick the font from samples of the FULL record list (as in Task 3a), not the slice.
  d. `getPaginationMode`: a training-table with no paginationMode and no overflowRole
     defaults to 'dynamic', like the other tables. An explicit 'static' stays static.
     Update the comment there.

## Task 6 — A finished table is not reprinted
In `renderElementInSubPageContext`, for equipment-table, documents-table and
training-table ONLY: when `plan.splitCount > 1` and `k >= plan.slices.length`, draw
nothing. Remove the full redraw at fact 7's lines.
Leave the `splitCount <= 1` branches, and the whole record-table branch, exactly as
they are.

## Task 7 — Checkbox label
In renderCheckboxElement, choose the label font with
`this.applyContentFont(pdf, element.label, 'Helvetica', fontStyle, fontSize)` instead of
`pdf.setFont('Helvetica', …)`. Nothing else changes.

## Task 8 — Proof
NEW tests (no existing test modified):
  - pdfFontManager:
    - a failed load followed by a good one: the second PDF gets Sarabun;
    - `/fonts/` is tried before GitHub;
    - Thai text with no Sarabun throws the exact message; non-Thai text still draws.
  - thaiPdfFontService: a failed first load is retried on the next call.
  - Equipment table:
    - a Thai name draws with Sarabun;
    - default columns in a 500pt table: every cell's right edge is at or before x + 500;
    - columns that already fit keep their widths;
    - measured row heights equal drawn row heights (header and rows, Thai and
      non-Thai), so the slice boundaries match what is drawn.
  - Documents table: default columns fit inside the table width.
  - Training table:
    - a one-line row is about 2 × padding + one line height tall, not ~3× that;
    - a long Thai course name wraps onto several drawn lines inside the cell;
    - 40 records with no paginationMode → more than one page, and every record is drawn
      exactly once;
    - an explicit `paginationMode: 'static'` still does not paginate.
  - Continuation: one page with a long equipment table and a longer documents table →
    each equipment row is drawn exactly once across all pages.
  - Checkbox: a Thai label draws with Sarabun.
Run `npm test`, `npx tsc --noEmit`, `npm run build`. All clean.
If an existing test fails because of these changes, STOP and report it. Do not edit the
test.

## Task 9 — Report
docs/PHASE_48B_RESULT.md:
  - stop gate and pre-work;
  - full diff of source files, plus the list of new files with sizes;
  - test counts before/after, tsc and build;
  - confirmation that no seam-freeze file or branch changed (`git diff --stat` on
    renderRecordTable.ts, recordTemplatePrintService.ts, templateIdRename.ts,
    pdfDataResolver.ts must be empty);
  - anything in this prompt that proved wrong;
  - owner deploy: hosting only (`npm run build`, `firebase deploy --only hosting`),
    then reload LIMS tabs;
  - owner checks:
    (a) a Job PDF whose equipment has a Thai name or model → readable Thai;
    (b) a Job PDF with the default equipment table → no column cut off at the right;
    (c) the document index PDF → no column cut off;
    (d) a staff training PDF → rows of normal height, long Thai topics wrap inside the
        cell, and a staff member with many records gets a second page with nothing
        missing;
    (e) a calibration certificate printed from a record → looks exactly as before.

## Constraints
  - Touch ONLY:
    - src/services/pdfFontManager.ts, src/services/thaiPdfFontService.ts;
    - src/services/pdf-renderers/renderEquipmentTable.ts, renderDocumentsTable.ts,
      renderTrainingTable.ts;
    - src/services/pdfTemplateRenderer.ts, ONLY these parts: getPaginationMode, the
      equipment/documents/training branches of renderElementInSubPageContext,
      measureEquipmentTableHeights, measureDocumentsTableHeights,
      measureTrainingTableHeights, the checkbox label;
    - public/fonts/ (5 new files), new test files, docs/PHASE_48B_RESULT.md.
  - SEAM FREEZE above. Do not change the record-table code paths, rendererHelpers.ts,
    pdfTextLayoutService.ts, element types or their saved fields, ElementPropertiesPanel,
    the builder, or any template data.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_48B_RESULT.md` shows tests, tsc and the build clean, only the listed files
   changed, and no seam-freeze file in the diff.
2. On the dev server or after the hosting deploy, owner checks (a)–(e) pass. For (a)–(d),
   preview the PDFs only; do not save over a real template.
