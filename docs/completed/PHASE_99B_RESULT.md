# Phase 99B — RESULT: PDF Template Builder, the three Equipment forms

Status: **built 2026-12-16, uncommitted.** Whole suite 369 files / 6,808 tests, 0 failed; tsc exit 0;
build exit 0. Only the five named tests changed (names, order, counts). No template created or saved,
nothing written to the live database, no Equipment page or button touched.

## 1. Pre-work (2026-12-16 ~17:05)

```
git branch               * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                           feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                           recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD   53b74df
git worktree list        C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status               185 changed / untracked entries (expected, uncommitted series work)
node processes           28444  npm run dev
                         28492  C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js
                         (+3 × @modelcontextprotocol/server-pdf, not the app)
```

Nothing runs from LIMS-New-Backup. The phase-75 worktree was left alone. ListAgents: one peer session
("Phase 99A equipment PDF engine"), idle.

**Stopped at pre-work, then resumed on the owner's "Go ahead".** The prompt states "no src file changed since
the 99A RESULT". False: the baseline list was not empty. The two app-fixes runs of 2026-12-16
(`docs/APP_FIXES_2026-12-16_STATUS.md`, finished, last write 16:30) changed 79 files after the 99A RESULT
(14:40 on 12-15), and after this prompt was written (15:24 on 12-15). Two of them are in this phase's scope (see §9).

## 2. Baseline (run, because the list was not empty)

The list (`git ls-files -m -o --exclude-standard` newer than the 99A RESULT) had 79 entries, all 2026-12-16
09:57–16:30. Among them: equipmentControlService.ts, PdfTemplateBuilderModal.tsx, equipmentExportService.ts,
equipmentStatus.ts, types/index.ts, firestore.rules, storage.rules, functions/src/*, plus customer, staff,
record, template-verification and recycle-bin files and their tests.

| Run | Result |
|---|---|
| `npx vitest run` (before any 99B edit) | **367 files / 6,703 tests passed, 0 failed**, exit 0 |
| `npx tsc --noEmit` | exit 0 |

This matches the app-fixes status's own final check (367 / 6,703).

## 3. The gate (Task 1d)

Run: `npx vitest run src/modules/pdf-template-builder src/components` after Task 1a-c.
Failing list **before** editing any test: exactly the five named files, 6 tests.

```
src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx   "an existing template with no scope shows "— Not assigned —" and the amber note"
src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx   "the "Show" filter defaults to All and shows only matching cards"
src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts   "categories are in the owner order"
src/modules/pdf-template-builder/__tests__/templateModules.test.ts   "lists the four modules in order with their labels"
src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx  'typing "serial" shows …' and 'every component item … (65)'
Test Files  5 failed | 65 passed (70)     Tests  6 failed | 782 passed (788)
```

After the updates: **70 files / 791 tests, 0 failed** (+3 = the three new `it.each` rows in templateModules).

### Full diff of the five existing test files

```diff
--- a/src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx
+++ b/src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx
@@ -103,6 +103,10 @@ describe('PdfTemplateBuilderModal — Phase 48F "Used for"', () => {
       'Calibration certificate (Record)',
       // Phase 54B (owner pre-approval 2026-10-20)
       'Calibration data record (Record)',
+      // Phase 99B (owner approval 2026-12-15)
+      'Equipment register',
+      'Equipment control record',
+      'Equipment usage log',
     ]);
   });

--- a/src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx
+++ b/src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx
@@ -79,6 +79,10 @@ describe('PdfTemplateManagerModal — Phase 48F', () => {
       'Calibration certificate (Record)',
       // Phase 54B (owner pre-approval 2026-10-20)
       'Calibration data record (Record)',
+      // Phase 99B (owner approval 2026-12-15)
+      'Equipment register',
+      'Equipment control record',
+      'Equipment usage log',
       'Not assigned',
     ]);

--- a/src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts
+++ b/src/modules/pdf-template-builder/__tests__/addPanelCatalog.test.ts
@@ -79,6 +79,7 @@ describe('Add panel catalogue — coverage', () => {
       'Instruments',
       'Signatures & Approval',
       'Staff & Training',
+      'Lab Equipment', // Phase 99B (owner approval 2026-12-15)
       'Documents',
       'Calibration Record',
       'Page & Footer',

--- a/src/modules/pdf-template-builder/__tests__/templateModules.test.ts
+++ b/src/modules/pdf-template-builder/__tests__/templateModules.test.ts
@@ -6,7 +6,8 @@ import { TEMPLATE_MODULES, isAssigned, moduleLabel } from '../templateModules';
 describe('templateModules', () => {
-  it('lists the four modules in order with their labels', () => {
+  // Phase 99B (owner approval 2026-12-15): name "four" -> "eight".
+  it('lists the eight modules in order with their labels', () => {
     expect(TEMPLATE_MODULES).toEqual([
@@ -14,6 +15,10 @@ describe('templateModules', () => {
       { value: 'calibrationDataRecords', label: 'Calibration data record (Record)' },
+      // Phase 99B (owner approval 2026-12-15)
+      { value: 'equipmentRegister', label: 'Equipment register' },
+      { value: 'equipmentControlRecord', label: 'Equipment control record' },
+      { value: 'equipmentUsageLog', label: 'Equipment usage log' },
     ]);
@@ -24,6 +29,10 @@ describe('templateModules', () => {
     ['calibrationDataRecords', 'Calibration data record (Record)'],
+    // Phase 99B (owner approval 2026-12-15)
+    ['equipmentRegister', 'Equipment register'],
+    ['equipmentControlRecord', 'Equipment control record'],
+    ['equipmentUsageLog', 'Equipment usage log'],
   ] as [PdfTemplateScope, string][])('%s is assigned, labelled "%s"', (scope, label) => {

--- a/src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx
+++ b/src/modules/pdf-template-builder/components/__tests__/AddElementPanel.test.tsx
@@ -43,7 +43,8 @@ describe('AddElementPanel', () => {
-    expect(shown).toEqual(['instruments']);
+    // Phase 99B (owner approval 2026-12-15): "Serial Number (lab equipment)" matches too.
+    expect(shown).toEqual(['instruments', 'lab-equipment']);
@@ -87,7 +88,8 @@ describe('AddElementPanel', () => {
-    expect(checked).toBe(65);
+    // Phase 99B (owner approval 2026-12-15): 65 -> 97 (+32 Lab Equipment items).
+    expect(checked).toBe(97);
```

No assertion was removed.

## 4. Files touched

| File | Why |
|---|---|
| `src/modules/pdf-template-builder/types.ts` | `PdfTemplateScope` + `'equipmentRegister' \| 'equipmentControlRecord' \| 'equipmentUsageLog'` (the old `'equipment'` left as it is). Nothing else. |
| `src/modules/pdf-template-builder/templateModules.ts` | The three in `TemplateModuleScope` and, last, in `TEMPLATE_MODULES`; the comments that said "five" now say "eight" / "the modules". |
| `src/modules/pdf-template-builder/components/sections/LabEquipmentSection.ts` (new) | Section `lab-equipment`: 32 components (3 tables with type + source only, 29 text fields) and 29 data sources, category "Lab Equipment"; exports the field/table lists the Add panel reuses. |
| `src/modules/pdf-template-builder/components/sections/index.ts` | Import + one `registerSection` block after staff, with `withUniversalDocumentsTable` as staff. Additions only (11 lines); the broken-character comments are untouched (checked with `git diff`). |
| `src/modules/pdf-template-builder/addPanelCatalog.ts` | Category `lab-equipment` "Lab Equipment" between "Staff & Training" and "Documents": the 3 tables, the 22 labEquipment fields shown with " (lab equipment)", then the 7 form fields. |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | A `lab-equipment-table` panel modelled on the training one (Position & Size; Columns; Style + Header alignment + Date format; pagination). The table's name as heading; "Used for" module as text; the renderer's defaults when unset. |
| `src/components/PdfTemplateBuilderModal.tsx` | Layers table icon also for `'lab-equipment-table'` (one condition added). Nothing else. |
| `src/modules/pdf-template-builder/previewPlaceholders.ts` | Sample rows for the three sources at the renderer's paths and the self-check (Task 3); one header-comment paragraph. |
| `src/components/PdfTemplateBuilderPreviewPanel.tsx` | Equipment list load, register line / Equipment select, render through `equipmentTemplatePrintService.generatePdfBlob`, header comment (Task 4). Static imports: no existing test broke, so no dynamic import was needed. |
| `src/services/pdf-renderers/renderLabEquipmentTable.ts` | Heads follow `headerStyle.align` (Task 2a). Nothing else. |
| the five tests in §3 | Names, order, counts only. |
| `src/modules/pdf-template-builder/__tests__/phase99bEquipmentBuilder.test.tsx` (new) | Tasks 5a-5d, 55 tests. |
| `src/components/__tests__/phase99bEquipmentPreview.test.tsx` (new) | Tasks 5e-5f, 15 tests. |
| `docs/PHASE_99B_RESULT.md` (new) | This report. |

Note: `types.ts` and `PdfTemplateBuilderModal.tsx` also carry earlier uncommitted work (99A; app fix 43). Their
`git diff` shows that too. 99B's part of each is only what is listed above.

## 5. Diff of renderLabEquipmentTable.ts

The file is untracked (new in 99A, never committed), so `git diff` shows nothing. This diff is against its copy in
`LIMS-New-Backup/2026-12-16_before_ruling_fixes/worktree_snapshot.tar.gz` (the 99A version, dated 2026-12-15 14:22):

```diff
@@ -360,6 +360,10 @@
   helpers.applyContentFont(pdf, layout.headerSample, layout.headerFont, headerBold ? 'bold' : 'normal', headerFontSize);
   pdf.setTextColor(headerTextColor);
 
+  // Phase 99B (owner ruling B1): heads follow headerStyle.align with the body
+  // cells' x rule; absent or 'left' makes exactly the call it always made.
+  const headerAlign = headerStyle.align === 'center' || headerStyle.align === 'right' ? headerStyle.align : 'left';
+
   let xPos = element.x;
   for (let c = 0; c < columns.length; c++) {
     const colWidth = colWidths[c];
@@ -367,7 +371,12 @@
     // cannot split Thai (no spaces between words).
     let lineY = currentY + cellPadding + headerFontSize;
     for (const line of headerLines[c]) {
-      pdf.text(line, xPos + cellPadding, lineY);
+      if (headerAlign === 'left') {
+        pdf.text(line, xPos + cellPadding, lineY);
+      } else {
+        const headX = headerAlign === 'right' ? xPos + colWidth - cellPadding : xPos + colWidth / 2;
+        pdf.text(line, headX, lineY, { align: headerAlign });
+      }
       lineY += headerLineHeight;
     }
```

## 6. What each sample table prints (Preview → Sample data)

There are 3 rows of each. "[x]" is the column's own label. Hidden-by-default columns print the same way once shown.
All of these are pinned in phase99bEquipmentBuilder.test.tsx (d).

| Source (path) | Column → printed |
|---|---|
| register (`equipmentRegister.list`) | No. → 1, 2, 3 · Equipment ID → [Equipment ID] · Name → [Name] · Capacity → [Capacity] · Category → [Category] · Serial No. → [Serial No.] · Status → [Status] (getStatusLabel returns it as is) · Custodian → [Custodian] (row.custodianName) · Last Cal. → — · Next Cal. → — · Manufacturer / Model / Location → [label] |
| calibrationHistory (`labEquipment.calibrationEvents`) | Sent Date → — · Received → — · Lab / Provider → [Lab / Provider] · Certificate No. → [Certificate No.] · Result → PASS (green) · Notes → [Notes] · Calibration Date → — · Condition Before Send / After Receive → [label] |
| usageLogs (`usageLogs.list`) | Date → — · Operator → [Operator] (operatorName) · Linked Job → [Linked Job] (linkedJobRef, one line) · Visual → Pass · Functional → Pass · Cal. Docs → Valid · Ref. Values → Yes · Condition → Normal · Overall → PASS (the coloured ones green) · Abnormal Details / Action → [Abnormal Details / Action] (abnormalDetails) · Notes → [Notes] |

A drawn render of all three (every column shown) has **no red text**. The green texts are exactly Normal, PASS, Pass
and Valid. `notShown` names every date column, every fixed-word column and the register's "No.". It names no text
column. A template without the element gives the same context: the keys are company, conversionRules,
documentIndexItems, record, staff and training (for a staff + training template), with no equipment key and no lab-equipment
note. The lab-equipment text fields print `[<field name>]`, e.g. `[Equipment ID]` and `[Usage Log Pass Rate]`.

## 7. Final checks (Task 6)

| Run | Result |
|---|---|
| `npx vitest run` | **369 files / 6,808 tests passed, 0 failed**, exit 0 |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 ("built in 31.62s"; only the usual chunk-size warning) |

The counts against the baseline: +2 files; tests +105 = 55 (builder test) + 15 (preview test) + 3 (templateModules
`it.each` rows) + 32 (addPanelCatalog's existing per-component `it.each`, one per new Add panel item).

## 8. Files read outside the prompt's list, and why

- `docs/APP_FIXES_2026-12-16_STATUS.md` (and `git diff` of the in-scope files): pre-work found the baseline list
  non-empty. I read it to see whether that run was finished and what it changed in this phase's files.
- `src/modules/pdf-template-builder/models/PdfElement.ts` (lab-equipment-table case): to see what the factory gives
  a table built from `{ type, source }` (columns, width, height, style defaults).
- `src/modules/pdf-template-builder/components/sections/types.ts`: ComponentDefinition / data source types.
- `src/services/equipmentTemplatePrintService.ts` (named in Context): `EquipmentPrintData` and `generatePdfBlob`.
- `src/services/pdfTemplateRenderer.ts` `resolveTextElementContent`: how a Date / "—" field prints, to choose the
  date fields' type.
- `src/utils/usageLogJob.ts`: the linked-job cell, for the sample row (linkedJobRef alone → one line).
- `src/services/dataSourceDiscoveryService.ts` (grep): that section data sources reach the field names used in brackets.
- `src/services/pdf-renderers/rendererHelpers.ts` (interface), `src/services/__tests__/phase99aEquipmentPdf.test.ts`
  (mocks and fixtures), `…/components/__tests__/phase50eStandardsTableBuilder.test.tsx` (panel mocks): test setup.
- The five gate tests: to update them.

## 9. What in this prompt was wrong

1. **"no src file changed since the 99A RESULT" — false.** The app-fixes runs of 2026-12-16 changed 79 files
   (see §2). I stopped and reported, and the owner said "Go ahead". The changes that touch this phase:
   - `equipmentControlService.ts`: `getAllEquipment` :231 → **:234**, `getUsageLogs` :427 → **:538**,
     `getCalibrationEvents` :477 → **:598**. All three still only read, newest first. `getStatusLabel` still
     returns an unknown status as it is.
   - `PdfTemplateBuilderModal.tsx`: app fix 43 (toolbar) moved the Layers table-icon line :1227 → **:1229**.
   - The baseline is 367 / 6,703, not 365 / 6,669.
2. **"the diff of renderLabEquipmentTable.ts"**: the file is untracked, so git has no diff. §5 is against the
   99A safety copy instead.
3. **"It declares 32 components"**: true of the file. Registered "the same way as staff", the section holds 33,
   because `withUniversalDocumentsTable` adds the Documents Index Table, as for every section. The Add panel
   lists 32 (65 → 97 as the prompt says).
4. **Not wrong, but worth knowing.** A table added from the Add panel gets the factory's style: header
   `#f0f0f0`, bold, border 1 pt, header 10 pt. That is not the renderer's fallback (header `#e5e7eb`, border
   0.5 pt, 9 pt), which applies only when a value is absent. The Properties panel shows the element's value when
   it is set, and the renderer's fallback only when it is not. Its note lists the fallbacks.

All other anchors and facts in Context were checked and are as stated.

## 10. Not done here (planner)

Done-when 2 and 3 are the planner's Chrome checks (dev server, nothing saved). I did not run them. The dev server
(PID 28492) serves this folder.
