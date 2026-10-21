# Phase 48B — Result: Thai text and tables in Job, Staff and Document PDFs

Date: 2026-10-07 · Model: Claude Opus 5.5 · Not committed, not deployed.

## 1. Stop gate and pre-work

| Check | Result |
|---|---|
| Working directory | `C:\Users\seela\Desktop\LIMS-New` ✓ |
| `git merge-base --is-ancestor 53d04b2 HEAD` | passes; HEAD = `53d04b2` ✓ |
| `docs/completed/PHASE_48A_RESULT.md` | present ✓ |
| `src/modules/pdf-template-builder/hooks/__tests__/useUndoRedo.test.ts` | present ✓ |
| `git branch` | `feature/trace-ui` (active) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New 53d04b2 [feature/trace-ui]` |
| `git status` (start) | the 4 uncommitted 48A source files + 48A tests/docs — left untouched |
| Dev servers | `vite.js` PID 19652 (listening on :5173) and PID 4580, both `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`. Nothing runs from LIMS-New-Backup. |

### The stop and the owner's decision
Fact checking found a wrong fact (see §6). Work stopped before any edit and
was reported. The owner chose **option 2**: go ahead, keep Task 5d as a safety
net, record the corrected fact, **and** make the documents table's measure and
draw passes use the same values (full-list samples, header bold default true,
the same font family).

## 2. Tests, tsc, build

| | Before (baseline) | After |
|---|---|---|
| `npm test` | 109 files / 2197 tests, all pass | **112 files / 2220 tests, all pass** |
| `npx tsc --noEmit` | exit 0 | **exit 0** |
| `npm run build` | ✓ built | **✓ built** (`dist/fonts/` holds the 5 font files) |

No existing test was modified. No existing test failed at any point.

**The new tests catch the old bugs.** I backed up my 6 changed source files,
put back their `HEAD` versions, and ran the 3 new test files. 17 of the 23 new
tests **failed** against the old code. Then I restored my versions (md5
checksums matched). The 6 that also pass on the old code were expected to:
- columns that already fit keep their widths;
- an explicit `static` training table does not paginate;
- training measure equals draw (old code was wrong in BOTH passes, identically);
- the HTML-response guard (the old code never tried `/fonts/`);
- a successful load stays cached;
- non-Thai text still uses the requested font.

### Dev-server check of the fonts
`curl http://localhost:5173/fonts/<file>` returns `200 font/ttf` for all four
files, at the exact byte sizes below. A missing file
(`/fonts/Nope.ttf`) returns `200 text/html`: that is the SPA fallback (see §6, item 5).

## 3. New files

| Size (bytes) | File |
|---|---|
| 90 220 | `public/fonts/Sarabun-Regular.ttf` (starts `00 01 00 00`) |
| 89 804 | `public/fonts/Sarabun-Bold.ttf` (starts `00 01 00 00`) |
| 93 248 | `public/fonts/Sarabun-Italic.ttf` (starts `00 01 00 00`) |
| 92 948 | `public/fonts/Sarabun-BoldItalic.ttf` (starts `00 01 00 00`) |
| 4 387 | `public/fonts/OFL.txt` (SIL Open Font License 1.1, Sarabun Project Authors) |
| 4 451 | `src/services/__tests__/pdfFontManager.phase48b.test.ts` (6 tests) |
| 2 677 | `src/services/__tests__/thaiPdfFontService.test.ts` (3 tests) |
| 19 633 | `src/services/__tests__/pdfTemplateRenderer.phase48b.test.ts` (14 tests) |
| — | `docs/PHASE_48B_RESULT.md` (this file) |

Source: `https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/`.
`public/fonts/` is not git-ignored (`git check-ignore` → no match).

## 4. What changed, task by task

**Task 2 — fonts**
- `pdfFontManager.ts`:
  - Each style tries `/fonts/<file>` first and the GitHub URL second.
  - A failed load clears `fontBinaryPromise`, so the next PDF retries.
  - `applyFont` throws `Error('Thai font could not be loaded. Check the internet connection and try again.')`
    when the text has Thai and Sarabun isn't registered for that PDF. Non-Thai text is unchanged.
  - The message is exported as `THAI_FONT_UNAVAILABLE_MESSAGE`.
  - **Added beyond the prompt:** a response whose `content-type` is `text/html` is rejected (§6, item 5).
    There is no size or magic-byte check, so the existing test passes unchanged.
- `thaiPdfFontService.ts`:
  - If either weight comes back `null`, `fetchPromise` is cleared.
  - The warning no longer mentions `scripts/downloadFonts.mjs`. The file's header comment
    mentioned the same missing script, so I updated it too.
  - The Helvetica fallback is kept.

**Task 3 — equipment table** (`renderEquipmentTable.ts`)
- `computeEquipmentTableLayout(element, equipment, helpers)` is the one helper both passes use. It returns:
  - visible sorted columns and fitted widths;
  - font size and header font size, using the draw pass's defaults (`?? fontSize`);
  - header bold (default true) and cell bold;
  - normalized header labels;
  - header and body samples taken from the FULL list;
  - header and body line heights from those samples.
- `measureEquipmentTableRows(pdf, layout, rows, offset, helpers)` applies the fonts from the
  samples, wraps the text, and returns the heights **and the wrapped lines**:
  - The draw pass draws exactly those lines.
  - `measureEquipmentTableHeights` calls the same function with the full list and offset 0.
- Positions, colours, borders, padding, the empty state, the `No.` ordinal and the bottom
  boundary are unchanged.
- `fitColumnWidths(widths, tableWidth)` scales widths down in proportion only when their sum
  is greater than the table width. It does nothing when `element.width` isn't a positive
  number (§6, item 7).

**Task 4 + owner's option 2 — documents table** (`renderDocumentsTable.ts`)
- The same width rule, through the same exported `fitColumnWidths`.
- `computeDocumentsTableLayout` and `measureDocumentsTableRows` are shared by draw and measure.
  This means:
  - header bold defaults to true in both passes (the measure pass used to default to normal);
  - samples come from the full list in both (the draw pass used to sample only the slice);
  - both use `headerStyle.font` / `cellStyle.font` (the measure pass used to ignore them);
  - both wrap the same normalized text.
- Nothing else drawn changed.

**Task 5 — training table** (`renderTrainingTable.ts`)
- `computeTrainingTableLayout` and `measureTrainingTableRows` are shared by draw and measure.
- Heights:
  - row = `max(16, lines × lineHeight + 2 × 3)`;
  - header = `max(16, headerLines × headerLineHeight + 2 × 3)`;
  - header labels now wrap;
  - the `* fontSize * 0.3528` factor is removed from both passes.
- Each wrapped line is drawn on its own, at baseline `cellY + padding + fontSize` and then
  `+ lineHeight`. jsPDF's `maxWidth` is no longer passed.
- One font is chosen for the header and one for the body, from samples of the FULL record list.
- Column scaling (always to the table width), the alternating row colours and the separators
  are unchanged.
- **Two additions (§6, items 3 and 4):**
  - the empty-state baseline loses the same `0.3528` factor;
  - `getCellText` gains the missing `staffName` case.
- `getPaginationMode`: `training-table` now defaults to `dynamic`. An explicit `paginationMode`
  or `overflowRole` still wins. The comment is updated.

**Task 6 — continuation pages** (`renderElementInSubPageContext`)
- For equipment, documents and training tables with `splitCount > 1` and
  `k >= plan.slices.length`, nothing is drawn. The `repeatOnOverflowPages` full redraw is gone.
- The `splitCount <= 1` branches and the whole record-table branch are untouched.
- The existing test at `pdfTemplateRenderer.test.ts:908` still passes.

**Task 7 — checkbox**
- `pdf.setFont('Helvetica', fontStyle)` is replaced by
  `this.applyContentFont(pdf, element.label, 'Helvetica', fontStyle, fontSize)`.

**Parts of `pdfTemplateRenderer.ts` touched** (hunks):
- the import lines (the measure functions need the new exports; §6, item 6);
- `getPaginationMode`;
- the equipment, documents and training branches of `renderElementInSubPageContext`;
- the checkbox label line;
- `measureEquipmentTableHeights`, `measureDocumentsTableHeights`, `measureTrainingTableHeights`
  (bodies, plus the training one's doc comment).

## 5. Seam freeze

```
git diff --stat -- src/services/pdf-renderers/renderRecordTable.ts \
  src/services/recordTemplatePrintService.ts src/services/templateIdRename.ts \
  src/services/pdfDataResolver.ts
(empty)
```

Also unchanged:
- `rendererHelpers.ts`, `pdfTextLayoutService.ts`, `pdfTemplateService.ts`;
- `renderTemplateWithContext`;
- `validateTemplate`;
- `RecordTableElement`;
- `TemplateBasedRecordPdfGenerator`;
- the record-table branch of `renderElementInSubPageContext`, and `measureRecordTableHeights`;
- element types and saved fields, `ElementPropertiesPanel`, the builder, template data.

The only `src/modules/pdf-template-builder/` changes in `git status` are your uncommitted
48A files (`PdfTemplateBuilderCanvas.tsx`, `useClipboard.ts`, `useUndoRedo.ts`). They were
there before this session started.

**One indirect effect on certificates:** the record table picks its fonts through
`pdfFontManager.applyFont`. So if Sarabun fails to load, a certificate with Thai text now
**throws the Thai-font error** instead of printing garbled Thai. Its layout is unchanged when
the font loads, so owner check (e) should look exactly as before.

## 6. What in the prompt proved wrong, and other deviations

1. **Fact 6, last bullet, is wrong.** A training table added from the Staff section does get
   `paginationMode: 'dynamic'`:
   - Both add paths call `createPdfElement`: `SectionPanel.tsx:37` and `PdfTemplateBuilderModal.tsx:581`.
   - For `training-table`, `createPdfElement` sets `paginationMode` and `overflowRole` to
     `'dynamic'` when they're missing (`models/PdfElement.ts:174-176`).
   - So the Task 5d default only matters for **older saved** training tables that lack both
     fields. It's kept as a safety net (owner decision).
2. **Task 4 said nothing else in the documents table needed to change. It did.** Its measure
   and draw passes disagreed on three things:
   - header bold default (`:1476` normal vs `renderDocumentsTable.ts:105` true);
   - sample source (the draw pass used the slice, `:117`);
   - font family (the measure pass ignored `headerStyle.font` / `cellStyle.font`).

   Fixed under the owner's option 2.
3. **"About 3× too tall"** is about 2.4× in practice: a 9pt one-line row was 40.9pt instead of
   17pt. The factor on the line-height part alone is 3.175×. The new test asserts the exact
   17pt.
4. **Staff Name column printed "—".**
   - The draw pass's `getCellText` had no `staffName` case, but `staffName` is the first of the
     training table's default columns, and `TrainingRecord.staffName` exists
     (`types/index.ts:438`).
   - The old measure pass did handle it. Because measure now uses the draw pass's text, I added
     the case, so the column now shows the name.
   - Same file: the empty-state "No training records." baseline had the same `* 0.3528` bug,
     and it's fixed too.
5. **A missing `/fonts/` file is not a fetch failure.**
   - Vite and Firebase Hosting both return `index.html` with status `200` for a missing path.
     `firebase.json` has `"source": "**"` → `/index.html`, and the dev server returns
     `200 text/html` for a missing font.
   - Without a guard, pdfFontManager would register that HTML as the font. So `text/html`
     responses are now rejected and the GitHub URL is tried next.
6. **Import lines** of `pdfTemplateRenderer.ts` changed:
   - The three renderer imports now also bring in the layout and measure helpers.
   - `resolveEquipmentCellText` is no longer imported.
   - These lines aren't in the prompt's allowed list, but the measure functions can't call the
     shared helpers without them.
7. **Width fitting needs a real table width.** `fitColumnWidths` does nothing when
   `element.width` is missing. Otherwise a legacy element with no width but explicit column
   widths would be squeezed into the draw pass's `?? 100` default. New elements always save
   `width: 500`.
8. **Now-unused private methods** are left in place: `getDocumentsTableCellText`,
   `formatDocumentSourceForPdf` and `getTrainingTableCellText` in `pdfTemplateRenderer.ts`.
   They're outside the allowed parts, and `noUnusedLocals` is off, so they're safe to remove
   in a later cleanup.
9. **Where the new Thai-font error shows up.** The thrown message reaches the user as-is only
   through `useTemplatePdfWorkflow` (`setError(e.message)`). Elsewhere:
   - `TemplateBasedPdfPreviewModal.tsx:202` logs it and returns no PDF;
   - `StaffPage.tsx:678` shows its own "Failed to generate PDF. Please try again."

   Both callers are outside this phase's allowed files. They're worth a small follow-up if the
   exact message should appear there.
10. **Noticed, not changed (frozen file):** `layoutTextToLines` (`pdfTextLayoutService.ts`)
    never splits a line's **first** segment, even when that segment is wider than the cell
    (`|| current === ''`). A long unbroken first token can still overflow its cell. Thai is
    normally split into words first by `Intl.Segmenter`, so ordinary Thai text isn't affected.

## 7. Owner deploy

Hosting only:

```
npm run build
firebase deploy --only hosting
```

Then reload every open LIMS tab. The fonts ship inside `dist/fonts/` with the hosting deploy.
No rules or functions changes.

## 8. Owner checks

Preview the PDFs only. Don't save over a real template.

- (a) A Job PDF whose equipment has a Thai name or model → the Thai is readable.
- (b) A Job PDF with the default equipment table (all 11 columns) → no column is cut off at the
  right. The columns are narrower and the text wraps more.
- (c) The document index PDF with the default documents table → no column is cut off.
- (d) A staff training PDF:
  - rows are normal height;
  - long Thai topics wrap inside the cell;
  - the Staff Name column shows the name;
  - a staff member with many records gets a second page with nothing missing and no row printed twice.
- (e) A calibration certificate printed from a record → looks exactly as before.

I could not run these myself: the browser check needs your sign-in.

## 9. Full diff of source files

```diff
diff --git a/src/services/pdf-renderers/renderDocumentsTable.ts b/src/services/pdf-renderers/renderDocumentsTable.ts
index 2060055..b9e531d 100644
--- a/src/services/pdf-renderers/renderDocumentsTable.ts
+++ b/src/services/pdf-renderers/renderDocumentsTable.ts
@@ -3,6 +3,7 @@ import type { DocumentsTableElement } from '../../modules/pdf-template-builder/t
 import type { DocumentIndexItem, DocumentSource } from '../../types';
 import { computeSafeLineHeight } from '../pdfTextLayoutService';
 import type { RendererHelpers } from './rendererHelpers';
+import { fitColumnWidths } from './renderEquipmentTable';
 
 /**
  * Renders the documents index table element onto a jsPDF document.
@@ -49,6 +50,122 @@ function getCellText(item: DocumentIndexItem, colId: string, helpers: RendererHe
   }
 }
 
+export const DOCUMENTS_TABLE_CELL_PADDING = 4;
+export const DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT = 18;
+
+/** Layout values shared by the draw pass and `measureDocumentsTableHeights`. */
+export interface DocumentsTableLayout {
+  /** Visible columns, sorted by `order`. */
+  columns: any[];
+  colWidths: number[];
+  fontSize: number;
+  headerFontSize: number;
+  headerBold: boolean;
+  cellBold: boolean;
+  headerFont: string;
+  cellFont: string;
+  /** Normalized header label per column (what is drawn). */
+  headerLabels: string[];
+  headerSample: string;
+  /** All cells of the FULL item list (never a slice). */
+  bodySample: string;
+  lineHeight: number;
+  headerLineHeight: number;
+}
+
+/**
+ * Phase 48B: the ONE place the documents table's layout is decided, so the
+ * measure pass (pdfTemplateRenderer.ts) and the draw pass cannot drift —
+ * before this, the measure defaulted the header to normal weight while the
+ * draw defaulted it to bold, and the draw took its font sample from the slice.
+ */
+export function computeDocumentsTableLayout(
+  element: DocumentsTableElement,
+  allItems: DocumentIndexItem[],
+  helpers: Pick<RendererHelpers, 'normalizePdfText' | 'formatDate'>,
+): DocumentsTableLayout {
+  const columns = ((element as any).columns ?? [])
+    .filter((c: any) => c.visible !== false)
+    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
+
+  const headerStyle = (element as any).headerStyle || {};
+  const cellStyle = (element as any).cellStyle || {};
+  const fontSize = (element as any).fontSize ?? cellStyle.fontSize ?? 9;
+  const headerFontSize = (element as any).headerFontSize ?? headerStyle.fontSize ?? 10;
+
+  const colWidths = fitColumnWidths(
+    columns.map((c: any) => c.width ?? 60),
+    element.width,
+  );
+
+  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label ?? c.id ?? ''));
+  const headerSample = headerLabels.join(' ');
+  const bodySample = allItems
+    .map((it) => columns.map((c: any) => helpers.normalizePdfText(getCellText(it, c.id, helpers as RendererHelpers))).join(' '))
+    .join(' ');
+
+  return {
+    columns,
+    colWidths,
+    fontSize,
+    headerFontSize,
+    headerBold: headerStyle.bold ?? true,
+    cellBold: cellStyle.bold ?? false,
+    headerFont: headerStyle.font ?? 'Helvetica',
+    cellFont: cellStyle.font ?? 'Helvetica',
+    headerLabels,
+    headerSample,
+    bodySample,
+    lineHeight: computeSafeLineHeight({ fontSize, text: bodySample }),
+    headerLineHeight: computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample }),
+  };
+}
+
+/**
+ * Wraps the header and the given rows exactly as they will be drawn and
+ * returns the heights plus the wrapped lines (the draw pass draws these lines).
+ */
+export function measureDocumentsTableRows(
+  pdf: jsPDF,
+  layout: DocumentsTableLayout,
+  items: DocumentIndexItem[],
+  helpers: RendererHelpers,
+): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
+  const { columns, colWidths } = layout;
+  const cellPadding = DOCUMENTS_TABLE_CELL_PADDING;
+
+  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
+  let headerHeight = DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT;
+  const headerLines = columns.map((_c: any, i: number) => {
+    const lines = helpers.wrapTextForCell(
+      layout.headerLabels[i],
+      Math.max(1, colWidths[i] - cellPadding * 2),
+      layout.headerFontSize,
+      pdf
+    );
+    const needed = lines.length * layout.headerLineHeight + cellPadding * 2;
+    if (needed > headerHeight) headerHeight = needed;
+    return lines;
+  });
+
+  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, layout.cellBold ? 'bold' : 'normal', layout.fontSize);
+  const rowHeights: number[] = [];
+  const rowLines = items.map((item) => {
+    let rowHeight = DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT;
+    const cells = columns.map((col: any, i: number) => {
+      const text = helpers.normalizePdfText(getCellText(item, col.id, helpers));
+      const lines = helpers.wrapTextForCell(text, Math.max(1, colWidths[i] - cellPadding * 2), layout.fontSize, pdf);
+      const needed = lines.length * layout.lineHeight + cellPadding * 2;
+      if (needed > rowHeight) rowHeight = needed;
+      return lines;
+    });
+    rowHeights.push(rowHeight);
+    return cells;
+  });
+
+  return { headerHeight, rowHeights, headerLines, rowLines };
+}
+
 export function renderDocumentsTable(
   pdf: jsPDF,
   element: DocumentsTableElement,
@@ -86,68 +203,30 @@ export function renderDocumentsTable(
   }
   if (items.length === 0) return;
 
-  // Visible columns in display order — must match measureDocumentsTableHeights.
-  const columns = ((element as any).columns ?? [])
-    .filter((c: any) => c.visible !== false)
-    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
+  // Phase 48B: the same layout + measuring helpers measureDocumentsTableHeights
+  // uses — samples from the FULL list, so every page picks the same font.
+  const layout = computeDocumentsTableLayout(element, allItems, helpers);
+  const { columns, colWidths, fontSize, headerFontSize, headerBold, cellBold, lineHeight, headerLineHeight } = layout;
 
   if (columns.length === 0) return;
 
-  const fontSize = (element as any).fontSize ?? (element as any).cellStyle?.fontSize ?? 9;
-  const headerFontSize = (element as any).headerFontSize ?? (element as any).headerStyle?.fontSize ?? 10;
   const headerStyle = (element as any).headerStyle || {};
   const cellStyle = (element as any).cellStyle || {};
-  const cellPadding = 4;
-  const defaultRowHeight = 18;
+  const cellPadding = DOCUMENTS_TABLE_CELL_PADDING;
+  const defaultRowHeight = DOCUMENTS_TABLE_DEFAULT_ROW_HEIGHT;
 
   const headerBg = headerStyle.backgroundColor ?? '#e5e7eb';
   const headerTextColor = headerStyle.color ?? '#111827';
-  const headerBold = headerStyle.bold ?? true;
-  const cellBold = cellStyle.bold ?? false;
   const textColor = cellStyle.color ?? '#374151';
   const borderColor = (element as any).borderColor ?? '#d1d5db';
   const borderWidth = (element as any).borderWidth ?? 0.5;
 
-  // Same width convention as measureDocumentsTableHeights (no rescaling).
-  const colWidths: number[] = columns.map((c: any) => c.width ?? 60);
-
-  // Font selection is content-driven (Thai-capable fonts when needed), so pass
-  // the real text samples — same as the measuring pass in the renderer class.
-  const headerSample = columns.map((c: any) => String(c.label || c.id || '')).join(' ');
-  const bodySample = items
-    .map((it) => columns.map((c: any) => getCellText(it, c.id, helpers)).join(' '))
-    .join(' ');
-
-  const lineHeight = computeSafeLineHeight({ fontSize, text: bodySample });
-  const headerLineHeight = computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample });
-
-  // ── Pass 1: header height (mirrors measureDocumentsTableHeights) ──────────
-  helpers.applyContentFont(pdf, headerSample, headerStyle.font ?? 'Helvetica', headerBold ? 'bold' : 'normal', headerFontSize);
-  let headerHeight = defaultRowHeight;
-  for (let i = 0; i < columns.length; i++) {
-    const col = columns[i];
-    const cellWidth = colWidths[i] - cellPadding * 2;
-    const lines = helpers.wrapTextForCell(col.label || col.id, Math.max(1, cellWidth), headerFontSize, pdf);
-    const cellHeight =
-      lines.length > 0 ? lines.length * headerLineHeight + cellPadding * 2 : defaultRowHeight;
-    if (cellHeight > headerHeight) headerHeight = cellHeight;
-  }
-
-  // ── Pass 1: per-row heights (mirrors measureDocumentsTableHeights) ────────
-  helpers.applyContentFont(pdf, bodySample, cellStyle.font ?? 'Helvetica', cellBold ? 'bold' : 'normal', fontSize);
-  const rowHeights: number[] = items.map((item) => {
-    let rowHeight = defaultRowHeight;
-    for (let i = 0; i < columns.length; i++) {
-      const text = getCellText(item, columns[i].id, helpers);
-      const lines = helpers.wrapTextForCell(text, Math.max(1, colWidths[i] - cellPadding * 2), fontSize, pdf);
-      const needed = lines.length * lineHeight + cellPadding * 2;
-      if (needed > rowHeight) rowHeight = needed;
-    }
-    return rowHeight;
-  });
+  // ── Pass 1: header + row heights and their wrapped lines ──────────────────
+  const { headerHeight, rowHeights, headerLines, rowLines } =
+    measureDocumentsTableRows(pdf, layout, items, helpers);
 
   // ── Pass 2: render header row ──────────────────────────────────────────────
-  helpers.applyContentFont(pdf, headerSample, headerStyle.font ?? 'Helvetica', headerBold ? 'bold' : 'normal', headerFontSize);
+  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, headerBold ? 'bold' : 'normal', headerFontSize);
   pdf.setFontSize(headerFontSize);
 
   let curX = x;
@@ -162,7 +241,6 @@ export function renderDocumentsTable(
     pdf.rect(curX, y, cw, headerHeight);
 
     pdf.setTextColor(headerTextColor);
-    const label = helpers.normalizePdfText(col.label ?? col.id ?? '');
     const align: 'left' | 'center' | 'right' = col.align ?? 'left';
     const textX = align === 'center'
       ? curX + cw / 2
@@ -170,7 +248,7 @@ export function renderDocumentsTable(
         ? curX + cw - cellPadding
         : curX + cellPadding;
 
-    const lines = helpers.wrapTextForCell(label, Math.max(1, cw - cellPadding * 2), headerFontSize, pdf);
+    const lines = headerLines[i];
     let lineY = y + cellPadding + headerFontSize;
     for (const line of lines) {
       pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
@@ -181,7 +259,7 @@ export function renderDocumentsTable(
   }
 
   // ── Pass 2: render data rows ───────────────────────────────────────────────
-  helpers.applyContentFont(pdf, bodySample, cellStyle.font ?? 'Helvetica', cellBold ? 'bold' : 'normal', fontSize);
+  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, cellBold ? 'bold' : 'normal', fontSize);
   pdf.setFontSize(fontSize);
 
   // Hard clip: never render past element.y + element.height so we never paint
@@ -193,7 +271,6 @@ export function renderDocumentsTable(
   let curY = y + headerHeight;
   for (let ri = 0; ri < items.length; ri++) {
     if (curY >= bottomBoundary) break; // remaining rows belong on the next sub-page
-    const item = items[ri];
     const rowHeight = rowHeights[ri];
     curX = x;
 
@@ -207,7 +284,6 @@ export function renderDocumentsTable(
       pdf.setLineWidth(borderWidth);
       pdf.rect(curX, curY, cw, rowHeight);
 
-      const text = helpers.normalizePdfText(getCellText(item, col.id, helpers));
       const align: 'left' | 'center' | 'right' = col.align ?? 'left';
       const textX = align === 'center'
         ? curX + cw / 2
@@ -216,7 +292,7 @@ export function renderDocumentsTable(
           : curX + cellPadding;
 
       pdf.setTextColor(textColor);
-      const lines = helpers.wrapTextForCell(text, Math.max(1, cw - cellPadding * 2), fontSize, pdf);
+      const lines = rowLines[ri][i];
       let lineY = curY + cellPadding + fontSize;
       for (const line of lines) {
         pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
diff --git a/src/services/pdf-renderers/renderEquipmentTable.ts b/src/services/pdf-renderers/renderEquipmentTable.ts
index 5a82c9b..7b50b7a 100644
--- a/src/services/pdf-renderers/renderEquipmentTable.ts
+++ b/src/services/pdf-renderers/renderEquipmentTable.ts
@@ -29,6 +29,143 @@ export function resolveEquipmentCellText(
   return raw === undefined || raw === null ? '' : String(raw);
 }
 
+/**
+ * Column-width rule shared by the equipment and documents tables (Phase 48B).
+ * If the widths add up to MORE than the table width, scale them all down in
+ * proportion so they total the table width; otherwise return them unchanged.
+ * No table width (undefined / non-positive) → unchanged.
+ */
+export function fitColumnWidths(widths: number[], tableWidth: number | undefined): number[] {
+  if (typeof tableWidth !== 'number' || !(tableWidth > 0)) return widths;
+  const sum = widths.reduce((s, w) => s + w, 0);
+  if (!(sum > tableWidth)) return widths;
+  const scale = tableWidth / sum;
+  return widths.map((w) => w * scale);
+}
+
+export const EQUIPMENT_TABLE_CELL_PADDING = 4;
+export const EQUIPMENT_TABLE_MIN_ROW_HEIGHT = 18;
+
+/** Layout values shared by the draw pass and `measureEquipmentTableHeights`. */
+export interface EquipmentTableLayout {
+  /** Visible columns, sorted by `order`. */
+  columns: any[];
+  colWidths: number[];
+  fontSize: number;
+  headerFontSize: number;
+  headerBold: boolean;
+  cellBold: boolean;
+  /** Normalized header label per column (what is drawn). */
+  headerLabels: string[];
+  /** All header labels — font choice is driven by this. */
+  headerSample: string;
+  /** All cells of the FULL equipment list (never a slice) — font choice is driven by this. */
+  bodySample: string;
+  headerLineHeight: number;
+  bodyLineHeight: number;
+}
+
+/**
+ * Phase 48B: the ONE place the equipment table's layout is decided, so the
+ * measure pass (pdfTemplateRenderer.ts) and the draw pass cannot drift. The
+ * samples come from the FULL list so every page picks the same font and line
+ * height (a Thai name on page 2 must not change page 1's row heights).
+ */
+export function computeEquipmentTableLayout(
+  element: EquipmentTableElement,
+  equipment: any[],
+  helpers: Pick<RendererHelpers, 'normalizePdfText'>,
+): EquipmentTableLayout {
+  const columns = ((element as any).columns ?? [])
+    .filter((c: any) => c.visible !== false)
+    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
+
+  const fontSize = (element as any).fontSize ?? (element as any).cellStyle?.fontSize ?? 9;
+  const headerFontSize = (element as any).headerFontSize ?? (element as any).headerStyle?.fontSize ?? fontSize;
+  const cellBold = !!((element as any).cellStyle?.bold);
+  const headerBold = !!((element as any).headerStyle?.bold ?? true);
+
+  const totalWidth = element.width ?? 100;
+  const equalW = columns.length > 0 ? totalWidth / columns.length : 0;
+  const colWidths = fitColumnWidths(
+    columns.map((c: any) => c.width ?? equalW),
+    element.width,
+  );
+
+  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label ?? c.id ?? ''));
+  const headerSample = headerLabels.join(' ');
+  const bodySample = equipment
+    .map((eq, i) => columns.map((c: any) => helpers.normalizePdfText(resolveEquipmentCellText(eq, c, i, 0))).join(' '))
+    .join(' ');
+
+  return {
+    columns,
+    colWidths,
+    fontSize,
+    headerFontSize,
+    headerBold,
+    cellBold,
+    headerLabels,
+    headerSample,
+    bodySample,
+    headerLineHeight: computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample }),
+    bodyLineHeight: computeSafeLineHeight({ fontSize, text: bodySample }),
+  };
+}
+
+/**
+ * Wraps the header and the given rows exactly as they will be drawn and
+ * returns the heights plus the wrapped lines. The draw pass draws these very
+ * lines; `measureEquipmentTableHeights` calls this with the full list and
+ * offset 0 (same absolute ordinals as a slice with `rowStart` offset).
+ */
+export function measureEquipmentTableRows(
+  pdf: jsPDF,
+  layout: EquipmentTableLayout,
+  rows: any[],
+  rowNumberOffset: number,
+  helpers: RendererHelpers,
+): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
+  const { columns, colWidths } = layout;
+  const cellPadding = EQUIPMENT_TABLE_CELL_PADDING;
+
+  helpers.applyContentFont(pdf, layout.headerSample, 'Helvetica', layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
+  let headerHeight = EQUIPMENT_TABLE_MIN_ROW_HEIGHT;
+  const headerLines = columns.map((_c: any, i: number) => {
+    const lines = helpers.wrapTextForCell(
+      layout.headerLabels[i],
+      Math.max(1, colWidths[i] - cellPadding * 2),
+      layout.headerFontSize,
+      pdf
+    );
+    const needed = lines.length * layout.headerLineHeight + cellPadding * 2;
+    if (needed > headerHeight) headerHeight = needed;
+    return lines;
+  });
+
+  helpers.applyContentFont(pdf, layout.bodySample, 'Helvetica', layout.cellBold ? 'bold' : 'normal', layout.fontSize);
+  const rowHeights: number[] = [];
+  const rowLines = rows.map((eq, ri) => {
+    let rh = EQUIPMENT_TABLE_MIN_ROW_HEIGHT;
+    const cells = columns.map((col: any, i: number) => {
+      const text = helpers.normalizePdfText(resolveEquipmentCellText(eq, col, ri, rowNumberOffset));
+      const lines = helpers.wrapTextForCell(
+        text,
+        Math.max(1, colWidths[i] - cellPadding * 2),
+        layout.fontSize,
+        pdf
+      );
+      const needed = lines.length * layout.bodyLineHeight + cellPadding * 2;
+      if (needed > rh) rh = needed;
+      return lines;
+    });
+    rowHeights.push(rh);
+    return cells;
+  });
+
+  return { headerHeight, rowHeights, headerLines, rowLines };
+}
+
 /**
  * Renders the equipment table element onto a jsPDF document.
  * This function was extracted from PdfTemplateRenderer for maintainability.
@@ -76,18 +213,15 @@ export function renderEquipmentTable(
   // continues correctly across continuation pages rather than restarting.
   const rowNumberOffset = slice?.rowStart ?? 0;
 
-  // Filter to visible columns only and sort by display order — must match
-  // measureEquipmentTableHeights in pdfTemplateRenderer.ts so layout is consistent.
-  const columns = ((element as any).columns ?? [])
-    .filter((c: any) => c.visible !== false)
-    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
+  // Phase 48B: layout comes from the helper `measureEquipmentTableHeights`
+  // (pdfTemplateRenderer.ts) also uses — samples from the FULL list.
+  const layout = computeEquipmentTableLayout(element, equipment, helpers);
+  const { columns, colWidths, fontSize, headerFontSize, headerBold, cellBold, headerLineHeight, bodyLineHeight } = layout;
 
   if (columns.length === 0) return;
 
-  const fontSize = (element as any).fontSize ?? (element as any).cellStyle?.fontSize ?? 9;
-  const headerFontSize = (element as any).headerFontSize ?? (element as any).headerStyle?.fontSize ?? fontSize;
-  const cellPadding = 4;
-  const minRowHeight = 18;
+  const cellPadding = EQUIPMENT_TABLE_CELL_PADDING;
+  const minRowHeight = EQUIPMENT_TABLE_MIN_ROW_HEIGHT;
 
   const headerBg = (element as any).headerStyle?.backgroundColor
     ?? (element as any).headerBackgroundColor
@@ -95,54 +229,12 @@ export function renderEquipmentTable(
   const borderColor = (element as any).borderColor ?? '#d1d5db';
   const borderWidth = (element as any).borderWidth ?? 0.5;
 
-  const cellBold = !!((element as any).cellStyle?.bold);
-  const headerBold = !!((element as any).headerStyle?.bold ?? true);
-
-  // Per-column widths (matches measureEquipmentTableHeights).
-  const equalW = totalWidth / columns.length;
-  const colWidths: number[] = columns.map((c: any) => c.width ?? equalW);
-
-  const bodyLineHeight   = computeSafeLineHeight({ fontSize, text: '' });
-  const headerLineHeight = computeSafeLineHeight({ fontSize: headerFontSize, text: '' });
-
-  // ── Pass 1: compute header row height ────────────────────────────
-  helpers.applyContentFont(pdf, '', 'Helvetica', headerBold ? 'bold' : 'normal', headerFontSize);
-  let headerHeight = minRowHeight;
-  for (let i = 0; i < columns.length; i++) {
-    const col = columns[i];
-    const cw = colWidths[i];
-    const lines = helpers.wrapTextForCell(
-      helpers.normalizePdfText(col.label ?? col.id ?? ''),
-      Math.max(1, cw - cellPadding * 2),
-      headerFontSize,
-      pdf
-    );
-    const needed = lines.length * headerLineHeight + cellPadding * 2;
-    if (needed > headerHeight) headerHeight = needed;
-  }
-
-  // ── Pass 1: compute each data row height ─────────────────────────
-  helpers.applyContentFont(pdf, '', 'Helvetica', cellBold ? 'bold' : 'normal', fontSize);
-  const rowHeights: number[] = items.map((eq, ri) => {
-    let rh = minRowHeight;
-    for (let i = 0; i < columns.length; i++) {
-      const col = columns[i];
-      const cw = colWidths[i];
-      const text = helpers.normalizePdfText(resolveEquipmentCellText(eq, col, ri, rowNumberOffset));
-      const lines = helpers.wrapTextForCell(
-        text,
-        Math.max(1, cw - cellPadding * 2),
-        fontSize,
-        pdf
-      );
-      const needed = lines.length * bodyLineHeight + cellPadding * 2;
-      if (needed > rh) rh = needed;
-    }
-    return rh;
-  });
+  // ── Pass 1: header + row heights and their wrapped lines ─────────
+  const { headerHeight, rowHeights, headerLines, rowLines } =
+    measureEquipmentTableRows(pdf, layout, items, rowNumberOffset, helpers);
 
   // ── Pass 2: render header row ─────────────────────────────────────
-  helpers.applyContentFont(pdf, '', 'Helvetica', headerBold ? 'bold' : 'normal', headerFontSize);
+  helpers.applyContentFont(pdf, layout.headerSample, 'Helvetica', headerBold ? 'bold' : 'normal', headerFontSize);
   pdf.setFontSize(headerFontSize);
 
   let curX = x;
@@ -157,7 +249,6 @@ export function renderEquipmentTable(
     pdf.rect(curX, y, cw, headerHeight);
 
     pdf.setTextColor('#111827');
-    const label = helpers.normalizePdfText(col.label ?? col.id ?? '');
     const align: 'left' | 'center' | 'right' = col.align ?? 'left';
     const textX = align === 'center'
       ? curX + cw / 2
@@ -165,7 +256,7 @@ export function renderEquipmentTable(
         ? curX + cw - cellPadding
         : curX + cellPadding;
 
-    const lines = helpers.wrapTextForCell(label, Math.max(1, cw - cellPadding * 2), headerFontSize, pdf);
+    const lines = headerLines[i];
     let lineY = y + cellPadding + headerFontSize;
     for (const line of lines) {
       pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
@@ -176,7 +267,7 @@ export function renderEquipmentTable(
   }
 
   // ── Pass 2: render data rows ──────────────────────────────────────
-  helpers.applyContentFont(pdf, '', 'Helvetica', cellBold ? 'bold' : 'normal', fontSize);
+  helpers.applyContentFont(pdf, layout.bodySample, 'Helvetica', cellBold ? 'bold' : 'normal', fontSize);
   pdf.setFontSize(fontSize);
 
   // Hard clip: never render past element.y + element.height so we never
@@ -192,7 +283,6 @@ export function renderEquipmentTable(
   let curY = y + headerHeight;
   for (let ri = 0; ri < items.length; ri++) {
     if (curY >= bottomBoundary) break; // stop — remaining rows belong on the next sub-page
-    const eq = items[ri];
     const rowHeight = rowHeights[ri];
     curX = x;
 
@@ -206,7 +296,6 @@ export function renderEquipmentTable(
       pdf.setLineWidth(borderWidth);
       pdf.rect(curX, curY, cw, rowHeight);
 
-      const text = helpers.normalizePdfText(resolveEquipmentCellText(eq, col, ri, rowNumberOffset));
       const align: 'left' | 'center' | 'right' = col.align ?? 'left';
       const textX = align === 'center'
         ? curX + cw / 2
@@ -215,7 +304,7 @@ export function renderEquipmentTable(
           : curX + cellPadding;
 
       pdf.setTextColor('#374151');
-      const lines = helpers.wrapTextForCell(text, Math.max(1, cw - cellPadding * 2), fontSize, pdf);
+      const lines = rowLines[ri][i];
       let lineY = curY + cellPadding + fontSize;
       for (const line of lines) {
         pdf.text(line, textX, lineY, { align, maxWidth: cw - cellPadding * 2 });
diff --git a/src/services/pdf-renderers/renderTrainingTable.ts b/src/services/pdf-renderers/renderTrainingTable.ts
index 142e0cc..336b315 100644
--- a/src/services/pdf-renderers/renderTrainingTable.ts
+++ b/src/services/pdf-renderers/renderTrainingTable.ts
@@ -1,11 +1,11 @@
-﻿/**
+/**
  * Training Records Table Sub-Renderer
  *
  * Renders a single training-table element to jsPDF.
  * Data is supplied by staffPdfService as staffData.training.records.
  *
  * Column IDs map directly to TrainingRecord field names:
- *   courseName | trainingFormat | duration | organizer | status | completionDate | remarks
+ *   staffName | courseName | trainingFormat | duration | organizer | status | completionDate | remarks
  */
 
 import type jsPDF from 'jspdf';
@@ -29,6 +29,7 @@ function fmtDate(iso: string | undefined): string {
 /** Get display text for a cell in the training records table. */
 function getCellText(record: TrainingRecord, colId: string): string {
   switch (colId) {
+    case 'staffName':      return record.staffName || '—';
     case 'courseName':     return record.courseName || '—';
     case 'trainingFormat': return record.trainingFormat || '—';
     case 'duration':       return record.duration || '—';
@@ -41,6 +42,125 @@ function getCellText(record: TrainingRecord, colId: string): string {
   }
 }
 
+export const TRAINING_TABLE_CELL_PADDING = 3;
+export const TRAINING_TABLE_DEFAULT_ROW_HEIGHT = 16;
+
+/** Layout values shared by the draw pass and `measureTrainingTableHeights`. */
+export interface TrainingTableLayout {
+  /** Visible columns, sorted by `order`. */
+  columns: any[];
+  /** Column widths scaled to the table width. */
+  colWidths: number[];
+  tableWidth: number;
+  fontSize: number;
+  headerFontSize: number;
+  headerBold: boolean;
+  cellBold: boolean;
+  headerFont: string;
+  cellFont: string;
+  /** Normalized header label per column (what is drawn). */
+  headerLabels: string[];
+  headerSample: string;
+  /** All cells of the FULL record list (never a slice). */
+  bodySample: string;
+  lineHeight: number;
+  headerLineHeight: number;
+}
+
+/**
+ * Phase 48B: the ONE place the training table's layout is decided, so the
+ * measure pass (pdfTemplateRenderer.ts) and the draw pass cannot drift.
+ * Samples come from the FULL record list so every page picks the same font.
+ */
+export function computeTrainingTableLayout(
+  element: TrainingTableElement,
+  allRecords: TrainingRecord[],
+  helpers: Pick<RendererHelpers, 'normalizePdfText'>,
+): TrainingTableLayout {
+  const columns = (element.columns || [])
+    .filter((c: any) => c.visible !== false)
+    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
+
+  const headerStyle = element.headerStyle || {};
+  const cellStyle = element.cellStyle || {};
+  const fontSize = element.fontSize ?? element.cellStyle?.fontSize ?? 9;
+  const headerFontSize = element.headerFontSize ?? element.headerStyle?.fontSize ?? 9;
+
+  // Columns are always scaled to the table width (up or down).
+  const totalColWidth = columns.reduce((sum: number, c: any) => sum + (c.width ?? 60), 0);
+  const tableWidth = element.width ?? totalColWidth;
+  const scale = totalColWidth > 0 ? tableWidth / totalColWidth : 1;
+  const colWidths = columns.map((c: any) => (c.width ?? 60) * scale);
+
+  const headerLabels: string[] = columns.map((c: any) => helpers.normalizePdfText(c.label || c.id));
+  const headerSample = headerLabels.join(' ');
+  const bodySample = allRecords
+    .map((r) => columns.map((c: any) => helpers.normalizePdfText(getCellText(r, c.id))).join(' '))
+    .join(' ');
+
+  return {
+    columns,
+    colWidths,
+    tableWidth,
+    fontSize,
+    headerFontSize,
+    headerBold: headerStyle.bold ?? true,
+    cellBold: cellStyle.bold ?? false,
+    headerFont: headerStyle.font ?? 'Helvetica',
+    cellFont: cellStyle.font ?? 'Helvetica',
+    headerLabels,
+    headerSample,
+    bodySample,
+    lineHeight: computeSafeLineHeight({ fontSize, text: bodySample }),
+    headerLineHeight: computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample }),
+  };
+}
+
+/**
+ * Wraps the header and the given records exactly as they will be drawn and
+ * returns the heights plus the wrapped lines (the draw pass draws these lines).
+ * Height = max(default row height, lines × lineHeight + 2 × padding); line
+ * heights are already in pt.
+ */
+export function measureTrainingTableRows(
+  pdf: jsPDF,
+  layout: TrainingTableLayout,
+  records: TrainingRecord[],
+  helpers: RendererHelpers,
+): { headerHeight: number; rowHeights: number[]; headerLines: string[][]; rowLines: string[][][] } {
+  const { columns, colWidths } = layout;
+  const cellPadding = TRAINING_TABLE_CELL_PADDING;
+
+  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, layout.headerBold ? 'bold' : 'normal', layout.headerFontSize);
+  let headerHeight = TRAINING_TABLE_DEFAULT_ROW_HEIGHT;
+  const headerLines = columns.map((_c: any, i: number) => {
+    const lines = helpers.wrapTextForCell(
+      layout.headerLabels[i],
+      Math.max(1, colWidths[i] - cellPadding * 2),
+      layout.headerFontSize,
+      pdf,
+    );
+    headerHeight = Math.max(headerHeight, lines.length * layout.headerLineHeight + cellPadding * 2);
+    return lines;
+  });
+
+  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, layout.cellBold ? 'bold' : 'normal', layout.fontSize);
+  const rowHeights: number[] = [];
+  const rowLines = records.map((record) => {
+    let rowHeight = TRAINING_TABLE_DEFAULT_ROW_HEIGHT;
+    const cells = columns.map((col: any, i: number) => {
+      const text = helpers.normalizePdfText(getCellText(record, col.id));
+      const lines = helpers.wrapTextForCell(text, Math.max(1, colWidths[i] - cellPadding * 2), layout.fontSize, pdf);
+      rowHeight = Math.max(rowHeight, lines.length * layout.lineHeight + cellPadding * 2);
+      return lines;
+    });
+    rowHeights.push(rowHeight);
+    return cells;
+  });
+
+  return { headerHeight, rowHeights, headerLines, rowLines };
+}
+
 export function renderTrainingTable(
   pdf: jsPDF,
   element: TrainingTableElement,
@@ -55,40 +175,25 @@ export function renderTrainingTable(
   const rowEnd   = slice ? Math.max(rowStart, slice.rowEnd) : allRecords.length;
   const records  = allRecords.slice(rowStart, rowEnd);
 
-  const columns = (element.columns || [])
-    .filter((c: any) => c.visible !== false)
-    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
+  const layout = computeTrainingTableLayout(element, allRecords, helpers);
+  const { columns, colWidths, tableWidth, fontSize, headerFontSize, headerBold, cellBold, lineHeight, headerLineHeight } = layout;
   if (columns.length === 0) return;
 
   const borderColor   = element.borderColor  || '#000000';
   const borderWidth   = element.borderWidth  ?? 0.5;
-  const fontSize      = element.fontSize     ?? element.cellStyle?.fontSize   ?? 9;
-  const headerFontSize = element.headerFontSize ?? element.headerStyle?.fontSize ?? 9;
   const headerStyle   = element.headerStyle  || {};
   const cellStyle     = element.cellStyle    || {};
+  const cellPadding      = TRAINING_TABLE_CELL_PADDING;
+  const defaultRowHeight = TRAINING_TABLE_DEFAULT_ROW_HEIGHT;
 
-  const headerSample  = columns.map((c: any) => String(c.label || c.id || '')).join(' ');
-  const bodySample    = records
-    .map((r) => columns.map((c: any) => getCellText(r, c.id)).join(' '))
-    .join(' ');
-
-  const lineHeight       = computeSafeLineHeight({ fontSize, text: bodySample });
-  const headerLineHeight = computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample });
-  const cellPadding      = 3;
-  const defaultRowHeight = 16;
+  const { headerHeight, rowHeights, headerLines, rowLines } =
+    measureTrainingTableRows(pdf, layout, records, helpers);
 
   let currentY = element.y;
 
-  // â”€â”€ Total table width â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-  const totalColWidth = columns.reduce((sum: number, c: any) => sum + (c.width ?? 60), 0);
-  const tableWidth    = element.width ?? totalColWidth;
-  const scale         = tableWidth / totalColWidth;
-
-  // â”€â”€ Header row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
+  // ── Header row ──────────────────────────────────────────────────────────
   const headerBgColor = headerStyle.backgroundColor || '#e5e7eb'; // gray-200
   const headerTextColor = headerStyle.color || '#111827';
-  const headerBold = headerStyle.bold ?? true;
-  const headerHeight = headerLineHeight * headerFontSize * 0.3528 + cellPadding * 2;
 
   pdf.setFillColor(headerBgColor);
   pdf.rect(element.x, currentY, tableWidth, headerHeight, 'F');
@@ -96,24 +201,20 @@ export function renderTrainingTable(
   pdf.setLineWidth(borderWidth);
   pdf.rect(element.x, currentY, tableWidth, headerHeight, 'S');
 
+  helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, headerBold ? 'bold' : 'normal', headerFontSize);
+  pdf.setTextColor(headerTextColor);
+
   let xPos = element.x;
-  for (const col of columns) {
-    const colWidth = (col.width ?? 60) * scale;
+  for (let c = 0; c < columns.length; c++) {
+    const colWidth = colWidths[c];
 
-    helpers.applyContentFont(
-      pdf,
-      col.label || col.id,
-      headerStyle.font ?? 'Helvetica',
-      headerBold ? 'bold' : 'normal',
-      headerFontSize,
-    );
-    pdf.setTextColor(headerTextColor);
-    pdf.text(
-      helpers.normalizePdfText(col.label || col.id),
-      xPos + cellPadding,
-      currentY + cellPadding + headerFontSize * 0.3528,
-      { maxWidth: colWidth - cellPadding * 2 },
-    );
+    // Wrapped lines, one per line — never jsPDF's own maxWidth wrapping,
+    // which cannot split Thai (no spaces between words).
+    let lineY = currentY + cellPadding + headerFontSize;
+    for (const line of headerLines[c]) {
+      pdf.text(line, xPos + cellPadding, lineY);
+      lineY += headerLineHeight;
+    }
 
     // Vertical separator
     pdf.setDrawColor(borderColor);
@@ -125,34 +226,15 @@ export function renderTrainingTable(
   pdf.line(xPos, currentY, xPos, currentY + headerHeight);
   currentY += headerHeight;
 
-  // â”€â”€ Data rows â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
+  // ── Data rows ───────────────────────────────────────────────────────────
   const rowBg       = cellStyle.backgroundColor || '#ffffff';
   const altBg       = '#f9fafb'; // gray-50
   const textColor   = cellStyle.color || '#111827';
-  const cellBold    = cellStyle.bold   ?? false;
 
-  for (let i = 0; i < records.length; i++) {
-    const record = records[i];
+  helpers.applyContentFont(pdf, layout.bodySample, layout.cellFont, cellBold ? 'bold' : 'normal', fontSize);
 
-    // Compute row height from wrapping
-    let maxLines = 1;
-    xPos = element.x;
-    for (const col of columns) {
-      const colWidth = (col.width ?? 60) * scale;
-      const text = getCellText(record, col.id);
-      const lines = helpers.wrapTextForCell(
-        helpers.normalizePdfText(text),
-        colWidth - cellPadding * 2,
-        fontSize,
-        pdf,
-      );
-      if (lines.length > maxLines) maxLines = lines.length;
-      xPos += colWidth;
-    }
-    const rowHeight = Math.max(
-      defaultRowHeight,
-      maxLines * lineHeight * fontSize * 0.3528 + cellPadding * 2,
-    );
+  for (let i = 0; i < records.length; i++) {
+    const rowHeight = rowHeights[i];
 
     // Row background
     const bg = i % 2 === 0 ? rowBg : altBg;
@@ -163,17 +245,10 @@ export function renderTrainingTable(
     pdf.rect(element.x, currentY, tableWidth, rowHeight, 'S');
 
     xPos = element.x;
-    for (const col of columns) {
-      const colWidth = (col.width ?? 60) * scale;
-      const text = helpers.normalizePdfText(getCellText(record, col.id));
+    for (let c = 0; c < columns.length; c++) {
+      const col = columns[c];
+      const colWidth = colWidths[c];
 
-      helpers.applyContentFont(
-        pdf,
-        text,
-        cellStyle.font ?? 'Helvetica',
-        cellBold ? 'bold' : 'normal',
-        fontSize,
-      );
       pdf.setTextColor(textColor);
       const align = col.align ?? 'left';
       const textX =
@@ -181,10 +256,11 @@ export function renderTrainingTable(
         align === 'center' ? xPos + colWidth / 2           :
         xPos + cellPadding;
 
-      pdf.text(text, textX, currentY + cellPadding + fontSize * 0.3528, {
-        maxWidth: colWidth - cellPadding * 2,
-        align,
-      });
+      let lineY = currentY + cellPadding + fontSize;
+      for (const line of rowLines[i][c]) {
+        pdf.text(line, textX, lineY, { align });
+        lineY += lineHeight;
+      }
 
       // Vertical separator
       pdf.setDrawColor(borderColor);
@@ -197,7 +273,7 @@ export function renderTrainingTable(
     currentY += rowHeight;
   }
 
-  // â”€â”€ Empty-state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
+  // ── Empty-state ─────────────────────────────────────────────────────────
   if (records.length === 0) {
     const emptyHeight = defaultRowHeight;
     pdf.setFillColor('#ffffff');
@@ -207,6 +283,6 @@ export function renderTrainingTable(
     pdf.rect(element.x, currentY, tableWidth, emptyHeight, 'S');
     helpers.applyContentFont(pdf, 'No training records.', 'Helvetica', 'normal', fontSize);
     pdf.setTextColor('#6b7280');
-    pdf.text('No training records.', element.x + cellPadding, currentY + cellPadding + fontSize * 0.3528);
+    pdf.text('No training records.', element.x + cellPadding, currentY + cellPadding + fontSize);
   }
 }
diff --git a/src/services/pdfFontManager.ts b/src/services/pdfFontManager.ts
index a361775..bd191d3 100644
--- a/src/services/pdfFontManager.ts
+++ b/src/services/pdfFontManager.ts
@@ -21,6 +21,17 @@ const SARABUN_URLS: Record<FontStyle, string> = {
   bolditalic: 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-BoldItalic.ttf',
 };
 
+/** Self-hosted copies (public/fonts/), tried before the GitHub URLs. */
+const SARABUN_LOCAL_URLS: Record<FontStyle, string> = {
+  normal: `/fonts/${SARABUN_FILES.normal}`,
+  bold: `/fonts/${SARABUN_FILES.bold}`,
+  italic: `/fonts/${SARABUN_FILES.italic}`,
+  bolditalic: `/fonts/${SARABUN_FILES.bolditalic}`,
+};
+
+export const THAI_FONT_UNAVAILABLE_MESSAGE =
+  'Thai font could not be loaded. Check the internet connection and try again.';
+
 export interface ApplyFontParams {
   textSample: string;
   requestedFamily?: string;
@@ -45,6 +56,11 @@ export class PdfFontManager {
     if (!res.ok) {
       throw new Error(`Failed font download: ${url}`);
     }
+    // An SPA fallback serves index.html (200) for a missing /fonts/ file.
+    const contentType = res.headers?.get?.('content-type') ?? '';
+    if (contentType.includes('text/html')) {
+      throw new Error(`Font URL returned HTML: ${url}`);
+    }
     const buffer = await res.arrayBuffer();
     const bytes = new Uint8Array(buffer);
     let binary = '';
@@ -54,17 +70,33 @@ export class PdfFontManager {
     return binary;
   }
 
+  /** Self-hosted file first, GitHub second; the first success wins. */
+  private async loadStyleBinary(style: FontStyle): Promise<string> {
+    try {
+      return await this.loadTtfBinary(SARABUN_LOCAL_URLS[style]);
+    } catch (error) {
+      debugLog('local font failed, trying GitHub', style, error);
+      return this.loadTtfBinary(SARABUN_URLS[style]);
+    }
+  }
+
   private async ensureUnicodeFontDataLoaded(): Promise<FontBinaryMap> {
     if (!this.fontBinaryPromise) {
-      this.fontBinaryPromise = (async () => {
+      const attempt = (async () => {
         const [normal, bold, italic, bolditalic] = await Promise.all([
-          this.loadTtfBinary(SARABUN_URLS.normal),
-          this.loadTtfBinary(SARABUN_URLS.bold),
-          this.loadTtfBinary(SARABUN_URLS.italic),
-          this.loadTtfBinary(SARABUN_URLS.bolditalic),
+          this.loadStyleBinary('normal'),
+          this.loadStyleBinary('bold'),
+          this.loadStyleBinary('italic'),
+          this.loadStyleBinary('bolditalic'),
         ]);
         return { normal, bold, italic, bolditalic };
       })();
+      // A failed load must not stick for the whole session: clear the cache
+      // so the NEXT PDF tries again.
+      attempt.catch(() => {
+        if (this.fontBinaryPromise === attempt) this.fontBinaryPromise = null;
+      });
+      this.fontBinaryPromise = attempt;
     }
     return this.fontBinaryPromise;
   }
@@ -104,11 +136,11 @@ export class PdfFontManager {
     const registeredForCurrentPdf = this.registeredPdfInstances.has(pdf as unknown as object);
 
     if (containsThai) {
-      if (registeredForCurrentPdf) {
-        family = 'Sarabun';
-      } else {
-        console.warn('[PdfFontManager] Thai text detected but Sarabun registration failed; using fallback font.');
+      if (!registeredForCurrentPdf) {
+        // Helvetica cannot draw Thai — it prints garbage. Fail loudly instead.
+        throw new Error(THAI_FONT_UNAVAILABLE_MESSAGE);
       }
+      family = 'Sarabun';
     }
 
     pdf.setFont(family, style);
diff --git a/src/services/pdfTemplateRenderer.ts b/src/services/pdfTemplateRenderer.ts
index 977d748..2dc9687 100644
--- a/src/services/pdfTemplateRenderer.ts
+++ b/src/services/pdfTemplateRenderer.ts
@@ -25,9 +25,9 @@ import type {
   RecordTableOverflowMode,
 } from '../modules/pdf-template-builder/types';
 import { assertNever } from '../modules/pdf-template-builder/types';
-import { renderEquipmentTable, resolveEquipmentCellText } from './pdf-renderers/renderEquipmentTable';
-import { renderDocumentsTable } from './pdf-renderers/renderDocumentsTable';
-import { renderTrainingTable } from './pdf-renderers/renderTrainingTable';
+import { renderEquipmentTable, computeEquipmentTableLayout, measureEquipmentTableRows } from './pdf-renderers/renderEquipmentTable';
+import { renderDocumentsTable, computeDocumentsTableLayout, measureDocumentsTableRows } from './pdf-renderers/renderDocumentsTable';
+import { renderTrainingTable, computeTrainingTableLayout, measureTrainingTableRows } from './pdf-renderers/renderTrainingTable';
 import { renderRecordTable, getRecordTableColumns, computeSectionSpans, formatRecordValueForPdf, computeRecordTableLayout, resolveRecordTableCellLines, clampRecordTableMaxWrapLines } from './pdf-renderers/renderRecordTable';
 import type { RendererHelpers } from './pdf-renderers/rendererHelpers';
 import { documentIndexService } from './documentIndexService';
@@ -326,11 +326,15 @@ export class PdfTemplateRenderer {
   private getPaginationMode(el: PdfElement): 'static' | 'dynamic' {
     if (el.paginationMode) return el.paginationMode;
     if (el.overflowRole) return el.overflowRole;
-    // Tables that render variable-length data default to dynamic so they paginate
-    // automatically. All other elements (text, line, rectangle, image, checkbox,
-    // chart, training-table) default to static — the user must opt in via the
+    // Tables that render variable-length data (equipment, documents, training,
+    // treb, record) default to dynamic so they paginate automatically — Phase
+    // 48B added training-table, so an older saved training table with no
+    // paginationMode no longer loses the rows past the page bottom. An explicit
+    // 'static' still wins above. All other elements (text, line, rectangle,
+    // image, checkbox, chart) default to static — the user must opt in via the
     // Overflow Pagination control in the properties panel.
-    return el.type === 'equipment-table' || el.type === 'documents-table' || el.type === 'treb-table' || el.type === 'record-table'
+    return el.type === 'equipment-table' || el.type === 'documents-table' || el.type === 'training-table'
+      || el.type === 'treb-table' || el.type === 'record-table'
       ? 'dynamic'
       : 'static';
   }
@@ -533,9 +537,8 @@ export class PdfTemplateRenderer {
         });
         return;
       }
-      if (this.shouldRepeatOnOverflowPages(element)) {
-        this.renderEquipmentTableElement(pdf, element as EquipmentTableElement, jobData);
-      }
+      // Phase 48B: a split table that has printed all its slices is finished —
+      // drawing it again in full here reprinted every row.
       return;
     }
 
@@ -553,9 +556,7 @@ export class PdfTemplateRenderer {
         });
         return;
       }
-      if (this.shouldRepeatOnOverflowPages(element)) {
-        this.renderDocumentsTableElement(pdf, element as DocumentsTableElement, jobData);
-      }
+      // Phase 48B: finished split table — nothing to draw on later sub-pages.
       return;
     }
 
@@ -573,9 +574,7 @@ export class PdfTemplateRenderer {
         });
         return;
       }
-      if (this.shouldRepeatOnOverflowPages(element)) {
-        this.renderTrainingTableElement(pdf, element as TrainingTableElement, jobData);
-      }
+      // Phase 48B: finished split table — nothing to draw on later sub-pages.
       return;
     }
 
@@ -1156,7 +1155,7 @@ export class PdfTemplateRenderer {
       pdf.setFontSize(fontSize);
       pdf.setTextColor('#000000');
       const fontStyle = element.labelBold ? 'bold' : 'normal';
-      pdf.setFont('Helvetica', fontStyle);
+      this.applyContentFont(pdf, element.label, 'Helvetica', fontStyle, fontSize);
 
       // Vertically centre the text baseline with the box
       const labelY = y + size * 0.78;
@@ -1221,60 +1220,17 @@ export class PdfTemplateRenderer {
     jobData: any
   ): { headerHeight: number; rowHeights: number[] } {
     const equipment: any[] = Array.isArray(jobData.equipment) ? jobData.equipment : [];
-    const columns = (element.columns || [])
-      .filter((c: any) => c.visible !== false)
-      .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
-    if (columns.length === 0) return { headerHeight: 0, rowHeights: [] };
-
-    const fontSize = element.fontSize ?? element.cellStyle?.fontSize ?? 9;
-    const headerFontSize = element.headerFontSize ?? element.headerStyle?.fontSize ?? 10;
-    const headerStyle = element.headerStyle || {};
-    const headerSample = columns.map((c: any) => String(c.label || c.id || '')).join(' ');
-    const bodySample = equipment
-      .map((eq: any, i: number) => columns.map((c: any) => resolveEquipmentCellText(eq, c, i, 0)).join(' '))
-      .join(' ');
-    const lineHeight = computeSafeLineHeight({ fontSize, text: bodySample });
-    const headerLineHeight = computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample });
-    const cellPadding = 4;
-    const defaultRowHeight = 18;
-
-    // Phase 30 Task 1: must match renderEquipmentTable.ts's own default
-    // (`totalWidth / columns.length`) — a fixed 60pt default here would
-    // measure against widths that don't match what's actually drawn
-    // whenever a column has no explicit `width`.
-    const totalWidth = element.width ?? 100;
-    const equalWidth = totalWidth / columns.length;
-    const colWidths = columns.map((c: any) => c.width ?? equalWidth);
-
-    this.applyContentFont(pdf, columns.map((c: any) => c.label || c.id).join(' '), undefined, headerStyle.bold ? 'bold' : 'normal', headerFontSize);
-    let headerHeight = defaultRowHeight;
-    for (let idx = 0; idx < columns.length; idx++) {
-      const col = columns[idx];
-      const cellWidth = colWidths[idx] - cellPadding * 2;
-      const lines = this.wrapTextForCell(col.label || col.id, cellWidth, headerFontSize, pdf);
-      const cellHeight =
-        lines.length > 0 ? lines.length * headerLineHeight + cellPadding * 2 : defaultRowHeight;
-      headerHeight = Math.max(headerHeight, cellHeight);
-    }
-
-    // Phase 30 Task 1: this function measures the FULL (unsliced) equipment
-    // list — like `measureRecordTableHeights`/`record.rows` (Phase 27) —
-    // so the `no` ordinal's offset here is always 0; the DRAW pass
-    // (renderEquipmentTable.ts) adds its slice's own `rowStart` on top of
-    // the same per-row index for the same absolute row number.
-    const rowHeights: number[] = [];
-    this.applyContentFont(pdf, bodySample, undefined, (element.cellStyle || {}).bold ? 'bold' : 'normal', fontSize);
-    equipment.forEach((eq: any, i: number) => {
-      const cellTexts: string[][] = columns.map((col: any, idx: number) => {
-        const val = resolveEquipmentCellText(eq, col, i, 0);
-        return this.wrapTextForCell(val, colWidths[idx] - cellPadding * 2, fontSize, pdf);
-      });
-      let rowHeight = defaultRowHeight;
-      for (const lines of cellTexts) {
-        rowHeight = Math.max(rowHeight, lines.length * lineHeight + cellPadding * 2);
-      }
-      rowHeights.push(rowHeight);
-    });
+    // Phase 48B: the SAME layout + measuring helpers renderEquipmentTable.ts
+    // draws with (fonts/line heights from the full list, draw defaults for
+    // header size and weight, widths fitted to the table) — so the slice plan
+    // matches what is drawn.
+    // Phase 30 Task 1: this measures the FULL (unsliced) list, so the `no`
+    // ordinal's offset here is always 0; the DRAW pass adds its slice's own
+    // `rowStart` on top of the same per-row index for the same absolute row.
+    const helpers = this.getRendererHelpers();
+    const layout = computeEquipmentTableLayout(element, equipment, helpers);
+    if (layout.columns.length === 0) return { headerHeight: 0, rowHeights: [] };
+    const { headerHeight, rowHeights } = measureEquipmentTableRows(pdf, layout, equipment, 0, helpers);
     return { headerHeight, rowHeights };
   }
 
@@ -1457,46 +1413,13 @@ export class PdfTemplateRenderer {
     const items: DocumentIndexItem[] = Array.isArray(jobData.documentIndexItems)
       ? (jobData.documentIndexItems as DocumentIndexItem[])
       : [];
-    const columns = (element.columns || [])
-      .filter((c: any) => c.visible !== false)
-      .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
-    if (columns.length === 0) return { headerHeight: 0, rowHeights: [] };
-
-    const fontSize = element.fontSize ?? element.cellStyle?.fontSize ?? 9;
-    const headerFontSize = element.headerFontSize ?? element.headerStyle?.fontSize ?? 10;
-    const headerStyle = element.headerStyle || {};
-    const headerSample = columns.map((c: any) => String(c.label || c.id || '')).join(' ');
-    const bodySample = items.map((it) => columns.map((c: any) => this.getDocumentsTableCellText(it, c.id)).join(' ')).join(' ');
-    const lineHeight = computeSafeLineHeight({ fontSize, text: bodySample });
-    const headerLineHeight = computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample });
-    const cellPadding = 4;
-    const defaultRowHeight = 18;
-    const colWidths = columns.map((c: any) => c.width ?? 60);
-
-    this.applyContentFont(pdf, columns.map((c: any) => c.label || c.id).join(' '), undefined, headerStyle.bold ? 'bold' : 'normal', headerFontSize);
-    let headerHeight = defaultRowHeight;
-    for (let idx = 0; idx < columns.length; idx++) {
-      const col = columns[idx];
-      const cellWidth = colWidths[idx] - cellPadding * 2;
-      const lines = this.wrapTextForCell(col.label || col.id, cellWidth, headerFontSize, pdf);
-      const cellHeight =
-        lines.length > 0 ? lines.length * headerLineHeight + cellPadding * 2 : defaultRowHeight;
-      headerHeight = Math.max(headerHeight, cellHeight);
-    }
-
-    const rowHeights: number[] = [];
-    this.applyContentFont(pdf, items.map((it) => columns.map((c: any) => this.getDocumentsTableCellText(it, c.id)).join(' ')).join(' '), undefined, (element.cellStyle || {}).bold ? 'bold' : 'normal', fontSize);
-    for (const item of items) {
-      const cellTexts: string[][] = columns.map((col: any) => {
-        const val = this.getDocumentsTableCellText(item, col.id);
-        return this.wrapTextForCell(val, colWidths[columns.indexOf(col)] - cellPadding * 2, fontSize, pdf);
-      });
-      let rowHeight = defaultRowHeight;
-      for (const lines of cellTexts) {
-        rowHeight = Math.max(rowHeight, lines.length * lineHeight + cellPadding * 2);
-      }
-      rowHeights.push(rowHeight);
-    }
+    // Phase 48B: the SAME layout + measuring helpers renderDocumentsTable.ts
+    // draws with (header bold by default, full-list font samples, the
+    // element's header/cell font, widths fitted to the table).
+    const helpers = this.getRendererHelpers();
+    const layout = computeDocumentsTableLayout(element, items, helpers);
+    if (layout.columns.length === 0) return { headerHeight: 0, rowHeights: [] };
+    const { headerHeight, rowHeights } = measureDocumentsTableRows(pdf, layout, items, helpers);
     return { headerHeight, rowHeights };
   }
 
@@ -1537,7 +1460,7 @@ export class PdfTemplateRenderer {
 
   /**
    * Measures header and per-row heights for a training-table element.
-   * Formula mirrors renderTrainingTable.ts exactly so slice boundaries align with rendering.
+   * Uses renderTrainingTable.ts's own layout + measuring helpers so slice boundaries align with rendering.
    */
   private measureTrainingTableHeights(
     pdf: jsPDF,
@@ -1547,43 +1470,13 @@ export class PdfTemplateRenderer {
     const records: any[] = Array.isArray((jobData as any).training?.records)
       ? (jobData as any).training!.records
       : [];
-    const columns = (element.columns || [])
-      .filter((c: any) => c.visible !== false)
-      .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
-    if (columns.length === 0) return { headerHeight: 0, rowHeights: [] };
-
-    const fontSize       = element.fontSize       ?? element.cellStyle?.fontSize   ?? 9;
-    const headerFontSize = element.headerFontSize  ?? element.headerStyle?.fontSize ?? 9;
-    const cellPadding    = 3;
-    const defaultRowHeight = 16;
-
-    const totalColWidth = columns.reduce((sum: number, c: any) => sum + (c.width ?? 60), 0);
-    const tableWidth    = element.width ?? totalColWidth;
-    const scale         = totalColWidth > 0 ? tableWidth / totalColWidth : 1;
-
-    const headerSample     = columns.map((c: any) => String(c.label || c.id || '')).join(' ');
-    const headerLineHeight = computeSafeLineHeight({ fontSize: headerFontSize, text: headerSample });
-    // Mirror renderTrainingTable.ts height formula exactly
-    const headerHeight     = headerLineHeight * headerFontSize * 0.3528 + cellPadding * 2;
-
-    const bodySample = records
-      .map((r) => columns.map((c: any) => this.getTrainingTableCellText(r, c.id)).join(' '))
-      .join(' ');
-    const lineHeight = computeSafeLineHeight({ fontSize, text: bodySample });
-
-    this.applyContentFont(pdf, bodySample, undefined, (element.cellStyle || {}).bold ? 'bold' : 'normal', fontSize);
-    const rowHeights: number[] = records.map((record) => {
-      let maxLines = 1;
-      for (const col of columns) {
-        const colWidth = (col.width ?? 60) * scale;
-        const text = this.getTrainingTableCellText(record, col.id);
-        const lines = this.wrapTextForCell(text, Math.max(1, colWidth - cellPadding * 2), fontSize, pdf);
-        if (lines.length > maxLines) maxLines = lines.length;
-      }
-      // Mirror renderTrainingTable.ts formula exactly
-      return Math.max(defaultRowHeight, maxLines * lineHeight * fontSize * 0.3528 + cellPadding * 2);
-    });
-
+    // Phase 48B: the SAME layout + measuring helpers renderTrainingTable.ts
+    // draws with — line heights are already in pt (no `* fontSize * 0.3528`),
+    // header labels wrap, and fonts come from the full record list.
+    const helpers = this.getRendererHelpers();
+    const layout = computeTrainingTableLayout(element, records, helpers);
+    if (layout.columns.length === 0) return { headerHeight: 0, rowHeights: [] };
+    const { headerHeight, rowHeights } = measureTrainingTableRows(pdf, layout, records, helpers);
     return { headerHeight, rowHeights };
   }
 
diff --git a/src/services/thaiPdfFontService.ts b/src/services/thaiPdfFontService.ts
index aef3796..12dd37f 100644
--- a/src/services/thaiPdfFontService.ts
+++ b/src/services/thaiPdfFontService.ts
@@ -8,9 +8,7 @@
  *   2. Google Fonts GitHub CDN      — online fallback if not self-hosted
  *   3. Helvetica                    — ASCII-only last resort (Thai will be garbled)
  *
- * To self-host (recommended):
- *   node scripts/downloadFonts.mjs
- * This places the TTF files in public/fonts/ and is done once.
+ * The TTF files (and their OFL.txt licence) are committed in public/fonts/.
  *
  * Usage:
  *   const fontName = await registerThaiFont(pdf);
@@ -74,10 +72,15 @@ async function tryFetchFontBase64(urls: string[]): Promise<string | null> {
 
 function getFontData(): Promise<{ normal: string | null; bold: string | null }> {
   if (!fetchPromise) {
-    fetchPromise = Promise.all([
+    const attempt: Promise<{ normal: string | null; bold: string | null }> = Promise.all([
       tryFetchFontBase64(SOURCES.normal),
       tryFetchFontBase64(SOURCES.bold),
-    ]).then(([normal, bold]) => ({ normal, bold }));
+    ]).then(([normal, bold]) => {
+      // Don't cache a failure for the whole session — the next call retries.
+      if ((!normal || !bold) && fetchPromise === attempt) fetchPromise = null;
+      return { normal, bold };
+    });
+    fetchPromise = attempt;
   }
   return fetchPromise;
 }
@@ -94,10 +97,7 @@ export async function registerThaiFont(pdf: jsPDF): Promise<string> {
   const { normal, bold } = await getFontData();
 
   if (!normal || !bold) {
-    console.warn(
-      '[thaiPdfFontService] Thai font unavailable — falling back to Helvetica.\n' +
-      '  Run `node scripts/downloadFonts.mjs` to self-host the font files.'
-    );
+    console.warn('[thaiPdfFontService] Thai font unavailable — falling back to Helvetica.');
     return 'helvetica';
   }
 
```
