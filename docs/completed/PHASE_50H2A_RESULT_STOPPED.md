# Phase 50H2A — STOPPED at the Task 1 gate

**Date:** 2026-10-19 · **Branch:** feature/trace-ui · **No source file changed.**

## Why it stopped

The prompt's new field is `headerRows?: RecordTableHeaderCell[][]`, an array **directly inside an array**. Firestore does not store that.

- Web SDK (firebase 12.18.0), `node_modules/@firebase/firestore/dist/common-BiV89iPa.cjs.js:9864`: when an array element is itself an array, the parser throws `"Nested arrays are not supported"`.
- So the builder's Save of a template whose record table holds `headerRows` would **fail completely**. This is not just a dropped field. Both writes would fail: `pdfTemplateService.updateTemplate` (transaction `update` at `pdfTemplateService.ts:281`, version document at :268-278) and `createTemplate` (`setDoc` at :197).
- The 50H2 script would write through `firebase-admin` (as `scripts/createDirectionTestPdfTemplate.ts:39-40` does). The admin SDK's own check (`@google-cloud/firestore/build/src/serializer.js:404-409`) does not test for this. But the Firestore data model does not allow an array directly in an array, so the server should refuse it too. **I did not test this locally.**

The builder code itself would keep the field (Task 1c below), but the field could never be saved. That triggers two of the prompt's STOP rules: the gate (c), and "a stated fact turns out to be wrong".

## Options (owner ruling needed)

- **A (recommended).** `headerRows?: RecordTableHeaderRow[]` with `interface RecordTableHeaderRow { cells: RecordTableHeaderCell[] }` and `RecordTableHeaderCell { text: string; colSpan?: number; rowSpan?: number }`. This is an array of maps that hold arrays, which Firestore allows. Every other rule in Task 3 stays the same (grid fill, `{DIR_UNIT}`, `\n`, row heights, one shared layout function). The 50H2 script writes `{ cells: [...] }` for each row.
- **B.** A flat list `headerCells?: Array<RecordTableHeaderCell & { row: number }>`. Also Firestore-safe, but harder to read and write by hand in the script.
- **C.** Store the header as a JSON string. Not recommended: nothing checks it and it is unreadable in the console.

## Pre-work

- `git branch`: `* feature/trace-ui` (also analysis-module, calculation-trace, ci-test-gate, data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]`.
- `git status --short`: 300 lines, the same uncommitted 48A–50H1 work the snapshot shows. After this phase the only change is this new file.
- node processes: the dev server is `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 30564, via `npm run dev` PID 12480). The others are `@modelcontextprotocol/server-pdf` (npx cache). **Nothing runs from LIMS-New-Backup.**
- Baseline: `npm.cmd test` gave **203 files / 3555 tests passed**. `npx tsc --noEmit` exited **0**.

## Task 1 answers

### a. Does each text path go through `normalizePdfText`?
Yes, every path listed in the prompt does.
- **Text element** (`pdfTemplateRenderer.ts`). `resolveTextElementContent` handles three branches: certificateText (:906-909), dataSource (:910-966) and staticText (:967-968). All three reach `text = this.normalizePdfText(text)` at :972. The one early return (:955) is the checkbox-shaped boolean: its text is `' '` and it is drawn as vector lines (:822-824). Draw path: `renderTextElement` :815. Plan path: `planTextElement` :496. Both use the same resolver.
- **Record-table header**:
  - layout `renderRecordTable.ts:619`, :653, :664
  - measure :781, :795
  - draw :843, :883
  - `measureRecordTableHeights` `pdfTemplateRenderer.ts:1356`, :1369
- **Record-table data cell**:
  - layout `renderRecordTable.ts:603`
  - measure :810
  - draw :917
  - `pdfTemplateRenderer.ts:1383`
- **Standards-table cell** (headers and lines): `renderStandardsTable.ts:104`.

Outside the prompt's list, but relevant to "the whole certificate in Sarabun":
- checkbox-element label (`pdfTemplateRenderer.ts:1203`): not normalised, always `'Helvetica'`;
- chart title (:1238): no `applyContentFont` and no normalising;
- TREB table (:1872-2031): family `undefined`, which falls back to helvetica.

### b. Every `applyFont` call and the family it passes
The only non-test caller of `pdfFontManager.applyFont` is `pdfTemplateRenderer.applyContentFont` (:333). Its callers:

| Call site | Family passed |
|---|---|
| `pdfTemplateRenderer.ts:507` (planTextElement), `:819` (renderTextElement) | `resolved.font` = `element.font \|\| 'Helvetica'` (:975) |
| `:1203` checkbox label | `'Helvetica'` |
| `:1872, :1991, :1999, :2023, :2031` TREB table | `undefined` → `'helvetica'` (`pdfFontManager.ts:133`) |
| via helpers (:3623) `renderRecordTable.ts:557` `applyRecordTableFont`, used at :615, :782, :796, :817, :844, :884, :927 and `pdfTemplateRenderer.ts:1357, :1370, :1390` | `'Helvetica'` |
| `renderStandardsTable.ts:111, :114` | `'Helvetica'` |
| `renderEquipmentTable.ts:132, :146, :204, :237, :270` | `'Helvetica'` |
| `renderDocumentsTable.ts:137, :151, :229, :262` / `:198` | `layout.headerFont` / `layout.cellFont` / `'Helvetica'` |
| `renderTrainingTable.ts:134, :147, :204, :234` / `:284` | `layout.headerFont` / `layout.cellFont` / `'Helvetica'` |

### c. Does the builder keep a field it does not know?
**In the code: yes. In Firestore: no** (see "Why it stopped").

How an edit reaches the template:
- Panel: `ElementPropertiesPanel.tsx:581-583` `handleUpdate` passes a partial update.
- Then `PdfTemplateBuilderModal.tsx:744-753` `handleElementUpdate`.
- Then `models/PdfElement.ts:309-330` `updateElement`, which spreads `{ ...element, ...updates }`.

How Save writes it:
- `PdfTemplateBuilderModal.tsx:312-356` `handleSave` takes `getCurrentTemplate()` (`useUndoRedo.ts:129`).
- It calls `pdfTemplateService.updateTemplate` (:238) → `updateDataFor` (:290-308). That copies `elements` and `pages` whole. `removeUndefined` (:77-95) only drops `undefined`.
- The version content goes through `versionContentOf` (:50-56).
- A new template goes through `createTemplate` (:181-198) via `templateToDocument` (:143-166).

Load: `templateFromData` (:101-127) and `withPaginationDefaults` (:61-71) spread the element. Copy/paste: `useClipboard.ts:15, :49` spread it.

### d. Is `"\n"` a line break today?
Partly.
- `wrapTextForCell` (`pdfTemplateRenderer.ts:1245-1260`) splits on `/\r?\n/` (:1250). But it **inserts a blank line between paragraphs** (:1257), so `"Run 3\n(Decreasing)"` gives three lines: `"Run 3"`, `""`, `"(Decreasing)"`.
- In `resolveRecordTableCellLines`:
  - `'ellipsis'` first tests the whole string on one line (`resolveDegradedText`, `renderRecordTable.ts:536`), so it may truncate, then calls `wrapTextForCell`;
  - `'wrap'` calls `wrapTextForCell` (:521);
  - `'shrink-only'` returns the raw string unsplit (:517). jsPDF would then draw the `\n` at one baseline (comment at `pdfTemplateRenderer.ts:1247-1249`).

So the new header layout must split on `\n` itself and wrap each part. That was the plan. It is not a stop on its own.

### e. Does a draft-preview direction carry `reportUnit`?
Yes, the same way commit does. `buildDraftPreview` (`calibrationRecordService.ts:1611`) calls `evaluateForCommit` (:1628, defined :760). That calls `evaluateDirectionsForCommit` (:453, called :855), which writes `reportUnit` when the draft's direction has one (:571-573). The preview record takes `directions: evaluation.directions` (:1641). A ticked direction with no points is skipped (:527-529), the same as at commit, which refuses it with an issue.

## Other things in the prompt that proved wrong or unverified
- The prompt lists `src/services/__tests__/renderRecordTable.test.ts` and `phase50bDirectionRecordTable.test.ts`. Both are actually in `src/services/pdf-renderers/__tests__/`. The fixtures (`forceIso7500Template.ts`, `forceIso7500Excel.ts`) are in `src/services/__tests__/fixtures/`, as stated.
- Verified: the printed column keys `M_PT, M_F1, M_F2, M_F3, M_F3R, M_K, M_REPU, M_QM, M_B, M_V, M_A, M_CLS` all exist in `forceIso7500Template.ts` (:164, :178-213).
- The Sarabun glyph list was **not re-checked**: fontTools is not installed, and the prompt forbids adding dependencies.
- Every other line number in "Verified facts" matched: :364/:420, :66/:80, :579/:618-622/:651, :681/:775-801/:830-898, :550-558, :1291, `pdfFontManager.ts:3`/:131-158, `ensureFontsReadyForPdf` at :149/:273, :795, ~:906/:975, `renderStandardsTable.ts:104/:111/:114`, `types/index.ts:725/:1269/:1348`.

## Files
- Added: `docs/PHASE_50H2A_RESULT_STOPPED.md` (this file). No other file changed, and no test file was added.
