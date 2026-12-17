# Phase 99A — RESULT: PDF templates can print Equipment data (engine only)

Date: 2026-12-15 · Model: Claude Opus 5.5 · Prompt: `docs/PHASE_99A_PROMPT_EQUIPMENT_PDF_ENGINE.md`
Nothing committed, pushed or deployed. The old buttons (`equipmentExportService.ts`) are untouched (R1).

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD → 53b74df
git worktree list     → C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status            → 114 lines of uncommitted changes (expected; earlier phases)
node.exe processes    → 25300 "C:\Program Files\nodejs\node.exe" ".../npm-cli.js" run dev
                         3648  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                         28908, 20292, 20912, 30264  @modelcontextprotocol/server-pdf (the PDF viewer tool, not the app)
```

The dev server (vite, PID 3648) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from LIMS-New-Backup.
The phase-75 worktree was left alone. No other Claude session was running (ListAgents).

## 2. Baseline

HEAD = 53b74df and the "changed since 98B2B RESULT" list was empty:

```
since: 12/14/2026 15:36:42
---end of list---
```

So the suite was not run before work; the baseline is the 98B2B result: **364 files / 6632 tests, 0 failed, tsc exit 0**.

## 3. Task 1 (GATE) — values pinned from today's code

Test: `src/services/__tests__/phase99aEquipmentPdf.test.ts`, describe "Phase 99A Task 1 (GATE)" — 5 tests, passed before
any other task started. jspdf and jspdf-autotable are mocked; the head/body rows given to autoTable and every string
given to `pdf.text` are captured. Fixture: equipment A (complete, Thai custodian `สมชาย ใจดี`, status `due_soon`),
equipment B (every optional field blank; manufacturer/model/serialNumber/location/registrationDate `''`), events
EV_PASS (all dates) and EV_SENT (sent only), logs LOG_PASS (linked job, Thai title), LOG_FAIL (abnormal + action,
blank operatorName), LOG_OLD (no job, no notes, no refValues).

Equipment Register (`generateEquipmentRegisterBytes([A, B])`):

| No. | Equipment ID | Name | Capacity | Category | Serial No. | Status | Custodian | Last Cal. | Next Cal. |
|---|---|---|---|---|---|---|---|---|---|
| 1 | CAL-FRC-003 | Load cell 50 kN | 50 kN | FRC | SN-12345 | Due Soon | สมชาย ใจดี | 10/01/2025 | 10/01/2027 |
| 2 | CAL-TMP-001 | Thermometer | — | TMP | — | Active | lab@lab.test | — | — |

Equipment Control Record, section 4 (`generateEquipmentDatasheetBytes(A, [EV_PASS, EV_SENT])`):

| Sent Date | Received | Lab / Provider | Certificate No. | Result | Notes |
|---|---|---|---|---|---|
| 20/12/2024 | 08/01/2025 | NIMT | C-2025-001 | PASS | Adjusted |
| 01/12/2026 | — | TISI Lab | — | — | *(empty string)* |

Equipment Usage Log (`generateUsageLogReportBytes(A, [PASS, FAIL, OLD])`):

| Date | Operator | Linked Job | Visual | Functional | Cal. Docs | Ref. Values | Condition | Overall | Abnormal Details / Action | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| 02/11/2026 | Operator One | J2026-0123⏎สอบเทียบเครื่องทดสอบแรงดึง⏎ACME Co | Pass | Pass | Valid | Yes | Normal | PASS | — | ok |
| 15/11/2026 | op2@lab.test | — | Fail | Pass | Expired | — | Abnormal | FAIL | Zero drift · Action: Sent for repair | Tagged out |
| 30/06/2023 | Old Op | — | Pass | Fail | N/A | — | Normal | PASS | — | — |

Control Record fields ([label, value] as drawn), equipment A / equipment B:

| Label | A | B |
|---|---|---|
| Equipment Name | Load cell 50 kN | Thermometer |
| Category | FRC | TMP |
| Manufacturer | HBM | — |
| Model | U10M | — |
| Serial Number | SN-12345 | — |
| Status | Due Soon | Active |
| Capacity | 50 kN | — |
| Usage Range | 1-50 kN | — |
| Usage Criteria | Class 1 | — |
| Location | Lab 1 | — |
| Registration Date | 05 Mar 2024 | — |
| Custodian | สมชาย ใจดี | lab@lab.test |
| External Provider | Yes | No |
| Authorized Users | 2 user(s) | — |
| Requires Cal. | Yes | No |
| Interval | 24 months | — |
| Procedure | WI-CAL-01 | — |
| Ext. Provider | Yes | No |
| Last Calibrated | 10 Jan 2025 | — |
| Next Due | 10 Jan 2027 | — |

Also pinned: A's notes print "Keep dry" under "5. NOTES"; B has no "5. NOTES" and prints "No calibration events
recorded."; Usage Log summary Serial No. SN-12345 / Category FRC / Location Lab 1 / Custodian สมชาย ใจดี; stats
Total 3, Pass 2, Fail 1, Pass Rate 67%, Period "All dates"; with dateFrom 2026-11-01 only: "01/11/2026 – —", 0 logs →
"0%" and an empty body.

The table dates are already DD/MM/YYYY today; only the Control Record's field dates ("05 Mar 2024") change under R3.

## 4. Files touched

| File | Why |
|---|---|
| `src/modules/pdf-template-builder/types.ts` | `'lab-equipment-table'` in `PdfElementType`; `LabEquipmentTableSource`, `LabEquipmentTableColumnDef`, `LabEquipmentTableElement`; `LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS` |
| `src/modules/pdf-template-builder/models/PdfElement.ts` | `createPdfElement` and `getElementLabel` cases for the new type |
| `src/services/pdfTemplateRenderer.ts` | the new type at every training-table place: imports, `getPaginationMode`, slice plans, sub-page draw, `renderElement`, measure/plan/draw methods (additions only — 0 lines removed) |
| `src/services/pdfDataResolver.ts` | `getElementName`: "Lab Equipment Table" (nothing else) |
| `src/services/pdf-renderers/renderLabEquipmentTable.ts` | NEW — rows, cell texts, colours, one layout + one measure function, draw |
| `src/services/equipmentTemplatePrintService.ts` | NEW — `buildContext`, `validateTemplate`, `generatePdfBlob` |
| `src/services/__tests__/phase99aEquipmentPdf.test.ts` | NEW — Task 1 gate + Task 5 tests (37 tests) |
| `docs/PHASE_99A_RESULT.md` | this report |

No existing test was changed. No dependency added. equipmentExportService.ts, pages, Builder screens,
templateModules.ts, addPanelCatalog.ts, previewPlaceholders.ts, PdfTemplateScope, CSV exports and firestore.rules
were not touched.

## 5. Diff of pdfTemplateRenderer.ts and pdfDataResolver.ts

```diff
diff --git a/src/services/pdfDataResolver.ts b/src/services/pdfDataResolver.ts
index be71840..177b891 100644
--- a/src/services/pdfDataResolver.ts
+++ b/src/services/pdfDataResolver.ts
@@ -650,6 +650,9 @@ export class PdfDataResolver {
     if (element.type === 'documents-table') {
       return 'Documents Index Table';
     }
+    if (element.type === 'lab-equipment-table') {
+      return 'Lab Equipment Table';
+    }
     return element.type.charAt(0).toUpperCase() + element.type.slice(1);
   }
 
diff --git a/src/services/pdfTemplateRenderer.ts b/src/services/pdfTemplateRenderer.ts
index 9897aeb..6484cc2 100644
--- a/src/services/pdfTemplateRenderer.ts
+++ b/src/services/pdfTemplateRenderer.ts
@@ -22,6 +22,7 @@ import type {
   DocumentsTableElement,
   TrebTableElement,
   TrainingTableElement,
+  LabEquipmentTableElement,
   RecordTableElement,
   StandardsTableElement,
   RecordTableOverflowMode,
@@ -30,6 +31,7 @@ import { assertNever } from '../modules/pdf-template-builder/types';
 import { renderEquipmentTable, computeEquipmentTableLayout, measureEquipmentTableRows } from './pdf-renderers/renderEquipmentTable';
 import { renderDocumentsTable, computeDocumentsTableLayout, measureDocumentsTableRows } from './pdf-renderers/renderDocumentsTable';
 import { renderTrainingTable, computeTrainingTableLayout, measureTrainingTableRows } from './pdf-renderers/renderTrainingTable';
+import { renderLabEquipmentTable, computeLabEquipmentTableLayout, measureLabEquipmentTableRows, labEquipmentRows } from './pdf-renderers/renderLabEquipmentTable';
 import { renderStandardsTable } from './pdf-renderers/renderStandardsTable';
 import { renderRecordChart } from './pdf-renderers/renderRecordChart';
 import { renderRecordTable, getRecordTableColumns, computeSectionSpans, formatRecordValueForPdf, computeRecordTableLayout, resolveRecordTableCellLines, clampRecordTableMaxWrapLines, recordTableSource, recordTableResolutionDecimals, applyRecordTableFont, recordTableFonts, hasRecordTableHeaderRows, placeRecordTableHeaderGrid, layoutRecordTableHeader } from './pdf-renderers/renderRecordTable';
@@ -351,6 +353,9 @@ export class PdfTemplateRenderer {
   private getPaginationMode(el: PdfElement): 'static' | 'dynamic' {
     if (el.paginationMode) return el.paginationMode;
     if (el.overflowRole) return el.overflowRole;
+    // Phase 99A: the lab equipment table is dynamic by default, like the
+    // other variable-length tables below.
+    if (el.type === 'lab-equipment-table') return 'dynamic';
     // Tables that render variable-length data (equipment, documents, training,
     // treb, record) default to dynamic so they paginate automatically — Phase
     // 48B added training-table, so an older saved training table with no
@@ -441,6 +446,8 @@ export class PdfTemplateRenderer {
         map.set(el.id, this.planDocumentsTableElement(el as DocumentsTableElement, jobData, pageDimensions, pdf));
       } else if (el.type === 'training-table') {
         map.set(el.id, this.planTrainingTableElement(el as TrainingTableElement, jobData, pageDimensions, pdf));
+      } else if (el.type === 'lab-equipment-table') {
+        map.set(el.id, this.planLabEquipmentTableElement(el as LabEquipmentTableElement, jobData, pageDimensions, pdf));
       } else if (el.type === 'record-table') {
         map.set(el.id, this.planRecordTableElement(el as RecordTableElement, jobData, pageDimensions, pdf));
       }
@@ -603,6 +610,24 @@ export class PdfTemplateRenderer {
       return;
     }
 
+    if (element.type === 'lab-equipment-table') {
+      const plan = plans.get(element.id);
+      if (!plan || plan.splitCount <= 1) {
+        this.renderLabEquipmentTableElement(pdf, element as LabEquipmentTableElement, jobData);
+        return;
+      }
+      if (k < plan.slices.length) {
+        const sl = plan.slices[k];
+        this.renderLabEquipmentTableElement(pdf, element as LabEquipmentTableElement, jobData, {
+          rowStart: sl.start,
+          rowEnd: sl.end,
+        });
+        return;
+      }
+      // Phase 99A: a finished split table draws nothing on later sub-pages.
+      return;
+    }
+
     if (element.type === 'record-table') {
       const plan = plans.get(element.id);
       if (!plan || plan.splitCount <= 1) {
@@ -696,6 +721,9 @@ export class PdfTemplateRenderer {
       case 'training-table':
         this.renderTrainingTableElement(pdf, element as TrainingTableElement, jobData);
         break;
+      case 'lab-equipment-table':
+        this.renderLabEquipmentTableElement(pdf, element as LabEquipmentTableElement, jobData);
+        break;
       case 'treb-table':
         await this.renderTrebTableElement(pdf, element as TrebTableElement, jobData, options);
         break;
@@ -1614,6 +1642,55 @@ export class PdfTemplateRenderer {
     renderTrainingTable(pdf, element, jobData as any, slice, this.getRendererHelpers());
   }
 
+  // ── Lab equipment table (Phase 99A) ─────────────────────────────────────────
+
+  /**
+   * Measures header and per-row heights for a lab-equipment-table element with
+   * renderLabEquipmentTable.ts's own layout + measuring helpers, so slice
+   * boundaries align with what is drawn.
+   */
+  private measureLabEquipmentTableHeights(
+    pdf: jsPDF,
+    element: LabEquipmentTableElement,
+    jobData: PdfRenderJobData
+  ): { headerHeight: number; rowHeights: number[] } {
+    const rows = labEquipmentRows(element, jobData);
+    const helpers = this.getRendererHelpers();
+    const layout = computeLabEquipmentTableLayout(element, rows, helpers);
+    if (layout.columns.length === 0) return { headerHeight: 0, rowHeights: [] };
+    const { headerHeight, rowHeights } = measureLabEquipmentTableRows(pdf, layout, 0, rows.length, helpers);
+    return { headerHeight, rowHeights };
+  }
+
+  private planLabEquipmentTableElement(
+    element: LabEquipmentTableElement,
+    jobData: PdfRenderJobData,
+    pageDimensions: { width: number; height: number },
+    pdf: jsPDF
+  ): ElementSlicePlan {
+    const { headerHeight, rowHeights } = this.measureLabEquipmentTableHeights(pdf, element, jobData);
+    const viewport = this.getTableViewportHeight(element, pageDimensions);
+    const slices   = this.computeTableRowSlices(headerHeight, rowHeights, viewport);
+    return {
+      elementId:  element.id,
+      slices,
+      splitCount: Math.max(1, slices.length),
+    };
+  }
+
+  /**
+   * Lab equipment table (Equipment Register / calibration history / usage logs).
+   * Logic lives in: src/services/pdf-renderers/renderLabEquipmentTable.ts
+   */
+  private renderLabEquipmentTableElement(
+    pdf: jsPDF,
+    element: LabEquipmentTableElement,
+    jobData: PdfRenderJobData,
+    slice?: { rowStart: number; rowEnd: number }
+  ): void {
+    renderLabEquipmentTable(pdf, element, jobData as any, slice, this.getRendererHelpers());
+  }
+
   /**
    * Parse A1-style column letters to 0-based index (A=0, B=1, ..., Z=25, AA=26, ...).
    */
```

## 6. Context keys (for 99B's Builder field list)

Built by `equipmentTemplatePrintService.buildContext(data)`. No key starts with `equipment.` or `measurements.`.

| Key | Type | Present for | Notes |
|---|---|---|---|
| `company.name` | string | all | as documentsTemplatePrintService |
| `company.address` | string | all | `formatCompanyAddress` |
| `company.phone` | string | all | |
| `company.email` | string | all | |
| `company.website` | string | all | |
| `company.fax` | string | all | |
| `company.logo` | string (data URL or '') | all | `resolveCompanyLogo`; '' when the download fails → reported missing |
| `company.taxId` | string | all | |
| `company.registrationNumber` | string | all | |
| `company.businessLicense` | string | all | |
| `footer.text` | string ('') | all | |
| `footer.page_number` | number | all | set by the renderer per page |
| `footer.total_pages` | number | all | set by the renderer |
| `equipmentForm.printDate` | Date | all | now |
| `documentIndexItems` | [] | all | internal: stops the renderer reading the Document index (see §9.1); not a field to offer |
| `equipmentRegister.list` | EquipmentRecord[] | register | rows of a `register` table, order as received |
| `equipmentRegister.count` | string | register | e.g. "2", "0" |
| `labEquipment.id` | string | record, usageLog | "—" when blank (every labEquipment string below too) |
| `labEquipment.name` | string | record, usageLog | |
| `labEquipment.category` | string | record, usageLog | |
| `labEquipment.manufacturer` | string | record, usageLog | |
| `labEquipment.model` | string | record, usageLog | |
| `labEquipment.serialNumber` | string | record, usageLog | |
| `labEquipment.status` | string | record, usageLog | label, e.g. "Due Soon" |
| `labEquipment.capacity` | string | record, usageLog | |
| `labEquipment.traceability` | string | record, usageLog | |
| `labEquipment.usageRange` | string | record, usageLog | |
| `labEquipment.usageCriteria` | string | record, usageLog | |
| `labEquipment.location` | string | record, usageLog | |
| `labEquipment.registrationDate` | Date \| "—" | record, usageLog | local date; prints DD/MM/YYYY |
| `labEquipment.custodian` | string | record, usageLog | name, else e-mail |
| `labEquipment.externalProvider` | string | record, usageLog | "Yes" / "No" |
| `labEquipment.authorizedUsers` | string | record, usageLog | "2 user(s)" or "—" |
| `labEquipment.requiresCalibration` | string | record, usageLog | "Yes" / "No" |
| `labEquipment.calibrationInterval` | string | record, usageLog | "24 months" or "—" |
| `labEquipment.calibrationProcedure` | string | record, usageLog | |
| `labEquipment.lastCalibrationDate` | Date \| "—" | record, usageLog | |
| `labEquipment.nextCalibrationDate` | Date \| "—" | record, usageLog | |
| `labEquipment.notes` | string | record, usageLog | |
| `labEquipment.calibrationEvents` | CalibrationEvent[] | record | rows of a `calibrationHistory` table |
| `usageLogs.list` | UsageLog[] | usageLog | rows of a `usageLogs` table |
| `usageLogs.total` | string | usageLog | |
| `usageLogs.pass` | string | usageLog | |
| `usageLogs.fail` | string | usageLog | total − pass, as today |
| `usageLogs.passRate` | string | usageLog | "67%", "0%" for no logs |
| `usageLogs.period` | string | usageLog | "All dates" or "01/11/2026 – —" |

Table columns (ids for 99B), `LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS` (* = hidden by default), widths in pt:
- register: no 23 (centre), id 74, name 136, capacity 68, category 45, serialNumber 79, status 68, custodian 102,
  lastCalibrationDate 62, nextCalibrationDate 62, *manufacturer 70, *model 70, *location 70
- calibrationHistory: sentDate 62, receivedDate 62, calibrationLab 113, certificateNumber 91, result 51, notes 136
  (auto: 182 − 134 mm), *calibrationDate 62, *conditionBeforeSend 90, *conditionAfterReceive 90
- usageLogs: date 57 (c), operator 79, linkedJob 62 (c), visual 48 (c), functional 57 (c), calDocs 48 (c),
  refValues 51 (c), condition 57 (c), overall 48 (c), abnormal 181 (auto: 269 − 205 mm), notes 74

## 7. Tests

`src/services/__tests__/phase99aEquipmentPdf.test.ts` — 37 tests:
- Task 1 gate (5): §3.
- 5a (8): each source draws the pinned head + cells, in draw order, one string per line (table 3000 pt wide so nothing
  wraps); a linked job is 3 lines with no blank line between; element `dateFormat` honoured; hidden columns print;
  unknown column → "—"; every Control Record field and the Usage Log summary/stats equal the pinned values, dates
  DD/MM/YYYY (05/03/2024 for "05 Mar 2024").
- 5b (5): 60 usage logs with Thai titles on landscape A4 (no paginationMode → dynamic): every row drawn once, header on
  every page, Thai in Sarabun, nothing below the box; measured heights = drawn heights header and every row, rows of
  different heights; 60 register rows: `no` 1..60 across pages; Thai only on row 56: every page's rows in the same font
  and measured = drawn; explicit 'static' does not paginate.
- 5c (7): colours exactly in the columns coloured today (a "FAIL" note keeps cellStyle.color; register uncoloured);
  each empty list prints its line; a context without the list prints the empty line.
- 5d (4): equipment B — nothing reported for labEquipment.* (record and usageLog); dates are local Dates, unreadable →
  "—"; a logo download that fails (HTTP 404) is reported as `company.logo`; context keys; the Document index is not
  read by `generatePdfBlob`.
- 5e (6): `createPdfElement` per source gives that source's columns; no source → register; visible labels = today's
  heads; `getElementLabel` names the table.
- 5f (2): a template with a training table, an equipment table and a text calls none of the six exports of
  renderLabEquipmentTable.ts (each wrapped in a spy); the same spies do see a template with the new element.

Mutation check (scratchpad vitest config whose Vite `load` hook serves an in-memory changed file; nothing in `src/`
written). Every mutant was caught:

| # | Change | Tests that failed |
|---|---|---|
| 1 | wrap a cell as one text (wrapTextForCell's blank line between "\n" lines) | 5a usageLogs |
| 2 | measure pass uses a different line height than the draw pass | 5b ×3 (rows once / measured = drawn / Thai late) |
| 3 | colour every column, not only today's | 5c calibration history |
| 4 | drop the "dynamic by default" line in getPaginationMode | 5b ×4 |
| 5 | drop `documentIndexItems: []` from the context | 5d R2 test |
| 6 | draw pass samples its font from the page's slice | 5b Thai-only-late |

## 8. Final checks

```
npx vitest run     → Test Files 365 passed (365) · Tests 6669 passed (6669) · 0 failed · exit 0
                     (baseline 364 / 6632 + the new file's 37 tests)
npx tsc --noEmit   → exit 0
npm run build      → exit 0 (✓ built in 32.16s; the usual >500 kB chunk warning only)
```

No test failed, so no file had to be run alone.

## 9. Findings — things the prompt did not say, or said differently

1. **The renderer reads the Document index unless the context stops it.** `renderTemplateWithContext` calls
   `ensureDocumentIndexItems` (pdfTemplateRenderer.ts :649-660), which calls `documentIndexService.list()` when the
   context has no `documentIndexItems`. The prompt says the service "reads nothing but company info and the logo" and
   R2 says no Document index. So `buildContext` puts `documentIndexItems: []` in the context (as documentsTemplatePrintService
   also puts its own list there). Test 5d checks `documentIndexService.list` is not called; mutant 5 proves it.
2. **Time zone.** Today's `fmtDateShort` reads "YYYY-MM-DD" with `new Date(s)` (UTC midnight) and prints it in local
   time: the stored day in Bangkok (UTC+7, this computer), the day before west of UTC. The new code reads it with
   `parseDateStringAsLocal`, so it prints the stored day everywhere. The pinned Task 1 dates therefore hold in UTC and
   east of it only.
3. **Blank required fields.** Today Name, Category, Equipment ID (register) and Lab / Provider (history) print the raw
   value with no "—". The new table prints "—" when they are blank (the prompt's rule). The fixture cannot show it (the
   fields are required); real data would differ only if such a field were "".
4. **Header alignment, bold, Courier.** Today's Usage Log head is centred, its Overall column bold, and a one-line Linked
   Job is drawn in Courier. The new table draws heads left (as the training table; there is no head-align setting),
   uses one cell font/weight, and the template's font. Texts are identical; only look differs.
5. **Register widths.** Today's register columns are all fixed (254 mm of 269 mm), so no column is 'auto' there.
6. **getElementLabel.** Follows the other tables: "🔧 Equipment Register Table (10 columns)" (likewise Calibration
   History / Usage Log). The Layers panel drops the emoji.
7. **New import.** renderLabEquipmentTable.ts imports `equipmentService` from equipmentControlService.ts (for
   `getStatusLabel`), so the renderer module now also loads that service (it already loads customer/user/document
   services). It has no import-time Firebase calls (only `EQUIPMENT_CATEGORIES` and the service object at module level).
8. **"equipment." keys.** Confirmed: pdfDataResolver :297-326 handles `equipment.list`, `equipment.count` and
   `equipment.<field>` from the context's `equipment` array. `equipment.count` (:303) answers even without that array.
9. The anchors and facts listed in the prompt's Context were checked and match HEAD 53b74df (line numbers ±3);
   `tsc` found no other exhaustive switch over `PdfElementType`.

Files read beyond the prompt's list, and why: `src/types/index.ts` :1665-1775 (EquipmentRecord / UsageLog /
CalibrationEvent, for the fixture); `src/utils/usageLogJob.ts`, `src/utils/dateUtils.ts` (named in Context, used by the
new code); `equipmentControlService.ts` (imports, module-level code, `getStatusLabel`, how dates are stored) and a grep
of `src/pages/equipment` (dates come from `<input type="date">` / `toISOString().split('T')[0]`); `companyLogo.ts` and
a grep of `phase52aCompanyLogo.test.ts` (how a failed logo is reported, for 5d); `vite.config.ts` (test environment);
`rendererHelpers.ts`; more of pdfTemplateRenderer.ts (`renderTemplateWithContext` — found §9.1 —, `formatDate`,
`normalizePdfText`, text-element date formatting, `getRendererHelpers`) and of pdfDataResolver.ts (`validateTemplate`);
phase48b test lines 140-180 and 350-394 (its training-table measure test, the model for 5b).

## 10. Done-when items not covered here

- Done-when 2 (old buttons still open the same PDFs): `equipmentExportService.ts` is unchanged and the Task 1 gate
  passes against it; the buttons were not clicked in a browser.
- Done-when 3 (planner Chrome check with real data, CAL-FRC-003 and its 12 usage logs) is the planner's, not run here.
