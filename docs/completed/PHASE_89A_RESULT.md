# Phase 89A — RESULT: PDF Template Builder, Preview PDF from an existing job / record

Status: BUILT 2026-12-07, uncommitted, undeployed. Owner ruling A taken mid-phase (draft records, see §3).
Prompt: `docs/PHASE_89A_PROMPT_BUILDER_PDF_PREVIEW.md` (Opus 5.5, High).

## 1. Pre-work

```
git branch            → * feature/trace-ui   (other local branches: claude/phase-75-email-code-login-5aad3b,
                         feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                         feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD → f78d7d6
git worktree list
  C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status --porcelain > $env:TEMP\p89a_status_before.txt → 198 lines
node.exe processes: only @modelcontextprotocol/server-pdf (PIDs 28636, 31140, 38752, 13336, 17440, 11528),
  all from C:\Program Files\nodejs\... and C:\Users\seela\AppData\Local\npm-cache\_npx\...
port 5173: nothing listening — no dev server is running.
```

- Expected branch / HEAD: feature/trace-ui at f78d7d6 — matches.
- Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no process command line names it).
- The leftover Phase 75 worktree (detached 0a77e73) was already there; not touched.
- ListAgents: one peer session, "Phase 88C3 prompt grid size monitor", idle (started 2 min before this
  session's check). It was not editing anything during this phase that I could see; reported, not acted on.
- Files changed after this prompt doc's own write time (09:28:31): only `docs/PHASE_89A_STATUS.md` (planner's).

## 2. Baseline

```
$since = (Get-Item docs\completed\PHASE_88F_RESULT.md).LastWriteTime   → 12/06/2026 11:37:19
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | newer than $since  → (empty, count 0)
```

HEAD = f78d7d6 (expected) and the list is empty, so the suite was NOT run for a baseline. Baseline = 88F's final
counts: **335 files / 6159 tests, 0 failed, tsc 0, build 0** (`docs/completed/PHASE_88F_RESULT.md`).

## 3. Task 1 — Gate (on unchanged code)

### 1a. Anchors

| Context claim | Found | |
|---|---|---|
| `PdfTemplateBuilderModal.tsx` 1489 lines, no "preview" | 1489 lines at HEAD (`git show HEAD:… \| wc -l`); no preview | OK |
| `getCurrentTemplate()` :80, used by Save :329 | :80 (destructured from useUndoRedo), :329 `const snapshot = getCurrentTemplate()` | OK |
| `isReady` guards Save :318 | comment :318, guard `if (!isReady)` :319 (`isReady` defined :89) | OK (±1) |
| header buttons Scan / Save / Close :1015-1027, Save :1021 | :1015-1027, Save :1021 | OK |
| Scope select :948-949 | :948-949 | OK |
| `isAssigned` / `TEMPLATE_MODULES` in templateModules.ts :10-36 | scopes :8-11, TEMPLATE_MODULES :14-20, isAssigned :30-32 | OK |
| `renderTemplate(template, job, options)` pdfTemplateRenderer.ts:133 | :133 | OK |
| Job render call TemplateBasedPdfPreviewModal.tsx:273-277 | :273-277 | OK |
| `templateUsesSingleEquipmentFields` exported :37; instrument choice :128-139 | :37; :128-139 | OK |
| `jobService.getAllJobs(includeDeleted = false)` :140 | :140 | OK |
| `staffPdfService.generatePdfBlob` :127, called StaffPage.tsx:674 | :127; :674 (called with no options) | OK |
| `userService.getAllUsers()` :151 | :151 | OK |
| `trainingRecordService.getRecordsForStaff(staffUid)` :52 | :52 | OK |
| `documentsTemplatePrintService.generatePdfBlob` :74; loads `documentIndexService.list()` :30 | :74; :30 | OK |
| `recordTemplatePrintService.generatePdfBlob` :139-166; `assertPrintable` :67; watermarks :44-56 | :139-166; :67; :44-56 | OK |
| `document: 'dataRecord'` useTemplatePdfWorkflow.ts:64-67 | :64-67 | OK |
| `getRecordsForItem(jobId, itemId)` calibrationRecordService.ts:1461 | :1461 — it ALREADY drops voided records (`excludeVoided`, :1469) | OK (+ note) |
| Lock in TemplateBasedRecordPdfGenerator.tsx:191-202 / certificateLayoutService.ts:108 | effect :190-226, `lockOnFirstFinalPrint` call :202; service :108 | OK |
| Existing iframes TemplateBasedPdfPreviewModal.tsx:513, TemplateBasedRecordPdfGenerator.tsx:411 | :513; :411 | OK |
| Builder tests: 5 files | `PdfTemplateBuilderModal.test.tsx`, `.phase48d`, `.phase48e`, `.phase48f`, `.phase48h` | OK |

Found while checking (not in the Context):

- **Draft records (STOP-and-ask, answered).** The record print screen never prints a draft as stored: for a draft it
  first runs `calibrationRecordService.buildDraftPreview` (TemplateBasedRecordPdfGenerator.tsx:255-261, service
  :1877-1939), which evaluates the draft the way Commit would. A stored draft has `summary: {}` and no evaluated rows
  (types/index.ts:1521-1522), so Task 2 as written would preview a draft with its results blank. I read
  `buildDraftPreview` (:1877-1939) and `readCommitInputs` (:660-856): no `setDoc / addDoc / updateDoc /
  runTransaction / writeBatch / deleteDoc / .set( / .update( / .delete(` in either. Asked the owner;
  **ruling A: evaluate a draft first with `buildDraftPreview`, render what it returns; other statuses render as
  stored.** Its `issues` (what Commit would still refuse) are listed in an amber box above the PDF, as on the
  record screen.
- **Builder shortcuts would edit the template behind the panel.** The builder listens on `window` for Ctrl+Z / Y /
  C / V / D / A / G (PdfTemplateBuilderModal.tsx:804-852) and the canvas for Delete / Backspace
  (PdfTemplateBuilderCanvas.tsx:541-559). Both skip only when focus is in an input. With focus on a panel button,
  Ctrl+Z or Delete would change the template while the panel shows the old one. The panel stops keydown events
  on `window` in the capture phase while it is open (Escape closes it). Done inside the new file; no other file
  changed.
- **Import cycle.** `TemplateBasedPdfPreviewModal.tsx:12` imports `PdfTemplateBuilderModal`. Importing its
  `templateUsesSingleEquipmentFields` into the panel (allowed by the prompt) makes the cycle
  builder → panel → TemplateBasedPdfPreviewModal → builder. It is safe: the helper is a hoisted `export function`
  and the components are used only at render time. tsc, the build and all builder tests pass.

### 1b. The five builder test files, alone, unchanged code

```
npx vitest run --reporter=dot <the 5 files>
 Test Files  5 passed (5)
      Tests  70 passed (70)
```

### 1c. No layout service, no Firestore write in the four render services

`grep "certificateLayoutService|dataRecordLayoutService|setDoc|addDoc|updateDoc|runTransaction|writeBatch|deleteDoc|^import"`
over the four files gives only `import` lines (none from certificateLayoutService, none from firebase/firestore):

```
documentsTemplatePrintService.ts:1-7   types, pdfTemplateRenderer, pdfDataResolver, documentIndexService, types,
                                       companyInfoService, companyLogo
pdfTemplateRenderer.ts:9-54            jspdf, types, pdf-renderers/*, documentIndexService, pdfDataResolver,
                                       recordStandardLabel, companyInfoService, companyLogo, customerService,
                                       userService, dataSourceDiscoveryService, spreadsheetTemplateService,
                                       pdfTextLayoutService, pdfFontManager, directionRule, certificateTextSource,
                                       dateDisplayFormatter, spreadsheetEngine, @trebco/treb (type), trebDocumentUtils,
                                       SpreadsheetModel
recordTemplatePrintService.ts:30-38    types, pdfTemplateRenderer, pdfDataResolver, recorderTemplateService,
                                       companyInfoService, companyLogo, documentPdfService (addWatermark),
                                       unitConversionRuleService
staffPdfService.ts:18-24               types, pdfTemplateRenderer, pdfDataResolver, companyInfoService, companyLogo,
                                       pdfTemplateService, types
```

No write call and no layout-service import in any of them. The other services they call are reads only:
`documentIndexService.list()`, `spreadsheetTemplateService.getByIdFromServer()`, `customerService.getCustomerByCode()`,
`userService.getUserById()`, `recorderTemplateService.getVersion()`, `unitConversionRuleService.getAll()`;
staffPdfService uses `pdfTemplateService.getAllTemplates()` only in its picker helper (:195), not in
`generatePdfBlob`. **Gate passed.**

## 4. Files created / changed

| File | Lines | |
|---|---|---|
| `src/components/PdfTemplateBuilderPreviewPanel.tsx` | 505 | new |
| `src/components/__tests__/phase89aBuilderPreview.test.tsx` | 509 | new |
| `src/components/PdfTemplateBuilderModal.tsx` | 1489 → 1505 (+16, −0) | Task 3 edit |
| `docs/PHASE_89A_RESULT.md` | — | this file |

### Diff of PdfTemplateBuilderModal.tsx (full)

```diff
@@ -23,6 +23,7 @@ import { useUndoRedo } from '../modules/pdf-template-builder/hooks/useUndoRedo';
 import { useClipboard } from '../modules/pdf-template-builder/hooks/useClipboard';
 import type { PdfTemplate, PdfElement, PdfElementType, PdfPage, PdfTemplateScope } from '../modules/pdf-template-builder/types';
 import { PdfComponentScannerModal } from './PdfComponentScannerModal';
+import { PdfTemplateBuilderPreviewPanel } from './PdfTemplateBuilderPreviewPanel';
 import { Button } from './common';
 
 export interface PdfTemplateBuilderModalProps {
@@ -100,6 +101,8 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
   const [saving, setSaving] = useState(false);
   const [showSaveSuccess, setShowSaveSuccess] = useState(false);
   const [showComponentScanner, setShowComponentScanner] = useState(false);
+  /** Phase 89A: the template as it was on screen when Preview PDF was clicked (null = panel closed). */
+  const [previewTemplate, setPreviewTemplate] = useState<PdfTemplate | null>(null);
   const [activePageId, setActivePageId] = useState<string>('');
   const [activeLeftSidebarTab, setActiveLeftSidebarTab] = useState<'add' | 'layers' | 'pages'>('layers');
   /** The element just added from the Add tab: its selection must not switch to Layers. */
@@ -1018,6 +1021,16 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
               <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
               <span>Scan</span>
             </button>
+            <button
+              type="button"
+              onClick={() => setPreviewTemplate(getCurrentTemplate())}
+              disabled={!isReady || !isAssigned(template)}
+              className="px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
+              style={{ backgroundColor: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}
+              title={isAssigned(template) ? 'Preview this template, as on screen, filled with existing data' : 'Choose the module (Used for) first'}
+            >
+              Preview PDF
+            </button>
             <Button variant="primary" size="sm" loading={saving} disabled={saving || !isReady || !templateName.trim()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSave(); }}>
               Save
             </Button>
@@ -1483,6 +1496,9 @@ export const PdfTemplateBuilderModal: React.FC<PdfTemplateBuilderModalProps> = (
       </div>
     )}
     <PdfComponentScannerModal isOpen={showComponentScanner} onClose={() => setShowComponentScanner(false)} />
+    {previewTemplate && (
+      <PdfTemplateBuilderPreviewPanel template={previewTemplate} onClose={() => setPreviewTemplate(null)} />
+    )}
     </>
   );
 };
```

Opening / closing the panel touches only `previewTemplate`: no `updateTemplate`, no save, no change to the undo
history or the "unsaved changes" baseline.

### What the panel does (`PdfTemplateBuilderPreviewPanel.tsx`)

- Props: `template` (the builder passes `getCurrentTemplate()` taken at the click) and `onClose`.
- `jobs`: `jobService.getAllJobs(false)`, newest first by `createdAt`, search box filters job number / customer
  name / customer code (the chosen job always stays offered). Instrument select when
  `templateUsesSingleEquipmentFields(template)` and the job has 2+ items (default item 1). Render:
  `pdfTemplateRenderer.renderTemplate(template, job, { showMissingDataAsNA: true, missingDataLabel: '-',
  selectedEquipmentIndex })`, with `selectedEquipmentIndex` = the choice when offered, else `undefined`.
- `staff`: `userService.getAllUsers()` (sorted by name), then `trainingRecordService.getRecordsForStaff(uid)` at
  Preview; render `staffPdfService.generatePdfBlob(template, staff, records, { continueWithNA: true })`.
- `documents`: no picker; `documentsTemplatePrintService.generatePdfBlob(template, { continueWithNA: true })`.
- `calibrationRecords` / `calibrationDataRecords`: job → item → record (`getRecordsForItem(job.id, item.id)`, voided
  filtered out again, newest first by committed-else-created date). Draft → `buildDraftPreview` first (ruling A).
  Render `recordTemplatePrintService.generatePdfBlob(template, record, { continueWithNA: true, document:
  'dataRecord' | 'certificate' })`. No layout service is imported.
- Empty lists: "No jobs to preview with yet." / "No staff to preview with yet." / "No records to preview with yet."
  (also shown for a job with no items in the record modules).
- PDF in `<iframe src="<blob url>#toolbar=0&navpanes=0" title="PDF template preview">`. No Download / Print.
  The old blob URL is revoked when a new PDF replaces it and on close. A render error is shown as text
  (`role="alert"`) and logged. Picks stay while the panel is open; "Preview of: …" names what the PDF shows.

### Field names used for the picker labels

| Label part | Field | Defined at |
|---|---|---|
| job number | `Job.jobId` | src/types/index.ts:233 |
| customer | `Job.customerName`, fallback `Job.customerCode` | :237, :236 |
| job order | `Job.createdAt` | :265 |
| item name / serial / value | `Equipment.name`, `.serialNumber`, `.id` | :106, :109, :124 |
| staff name | `User.firstName`, `.lastName`, fallback `.displayName`, `.email`; `(inactive)` from `.isActive` | :52, :53, :51, :50, :66 |
| record certificate number | `CalibrationRecord.contextSnapshot.item.certificateNumber` (RecordContextSnapshot :1351), fallback `recordNumber` | :1433, :1421 |
| record status | `CalibrationRecord.status` | :1532 |
| record date | `CalibrationRecord.committedAt`, else `.createdAt` (DD/MM/YYYY) | :1541, :1539 |
| record → job link | `getRecordsForItem(job.id, item.id)`: the record's `jobId` is the Job DOCUMENT id (RecordEntryPage.tsx:197/280/284 uses the route id for both `getJobById` and `resolveRecordForItem`) | |

`getAllJobs` speed: no lighter job query exists. The Jobs list uses `subscribeToJobs` with the same full
`orderBy('createdAt','desc')` query (jobService.ts:107), and `JobSelector.tsx:52` also calls `getAllJobs()`.
Not changed.

## 5. Task 4 — Tests (`phase89aBuilderPreview.test.tsx`, 20 tests)

1. 'jobs' → pdfTemplateRenderer.renderTemplate with the preview modal's options
2. 'staff' → staffPdfService.generatePdfBlob with the user's training records
3. 'documents' → documentsTemplatePrintService.generatePdfBlob, no picker
4. 'calibrationRecords' → recordTemplatePrintService.generatePdfBlob with document 'certificate'
5. 'calibrationDataRecords' → recordTemplatePrintService.generatePdfBlob with document 'dataRecord'
6. a box moved without saving reaches the render call at its new place; no save / version call
7. while the panel is open, builder shortcuts (Ctrl+Z, Delete) change nothing behind it
8. Escape closes the panel without closing the builder
9. a not-assigned template → Preview PDF disabled with "Choose the module (Used for) first" (then: a new, never-saved
   template previews once its module is chosen — P5)
10. calibrationRecords: approved, reviewed and superseded records — no layout-service call
11. calibrationDataRecords: approved, reviewed and superseded records — no layout-service call
12. voided records are not offered; the rest are newest first, labelled number · status · date
13. owner ruling A: a draft is evaluated with buildDraftPreview and that record is rendered
14. empty lists say so
15. jobs are newest first and searchable by job number and customer
16. the iframe src ends with "#toolbar=0&navpanes=0"; there is no Download or Print button
17. a new PDF revokes the old blob URL; closing revokes the last one
18. a render error is shown as text in the panel
19. a 2-item job offers the instrument (default item 1); selectedEquipmentIndex follows the choice
20. a whole-job template on the same job offers no instrument choice

Each of the five scope tests asserts the other three render paths were called 0 times. The layout services are mocked
with a Proxy that records ANY method call; the list must stay empty. pdfTemplateService is mocked with
create / update / resetVersions / duplicate / delete / archive / restore spies, none called.

Mutation check (scratchpad vitest config, Vite `load` hook serving an in-memory changed copy of the panel; no
file in `src/` touched):

| Mutant | Failing tests |
|---|---|
| 1: key-blocking listener not added | 7 (shortcuts), 8 (Escape) |
| 2: draft not evaluated | 13 |
| 3: voided not filtered | 12 |

New file alone: 1 file / 20 tests passed.

## 6. Task 5 — Final checks

| Check | Result |
|---|---|
| `npx vitest run --reporter=dot` (whole suite) | **336 files / 6179 tests passed, 0 failed**, exit 0 (613 s) |
| `npx tsc --noEmit` | exit **0** |
| `npm run build` | exit **0** (`✓ built in 50.77s`) |

Before → after: 335 / 6159 → 336 / 6179 (+1 file, +20 tests = the new file). No load timeouts this run.
The five existing builder files ran again after the edit: 5 files / 70 tests passed (same as the gate).
No existing test was changed.

The build prints no circular-import warning. It does print an existing warning that `userService.ts` is imported
both dynamically (`roleService.ts`) and statically, so the dynamic import does not split a chunk. The new panel is
one more static importer in that list, so nothing changes. It also prints the usual "chunks larger than 500 kB"
note.

## 7. git status, before and after

`git status --porcelain`: 198 lines before, 202 after.
`Compare-Object` of `$env:TEMP\p89a_status_before.txt` and `$env:TEMP\p89a_status_after.txt`:

```
 M src/components/PdfTemplateBuilderModal.tsx               =>   Task 3 edit (was clean at HEAD before)
?? docs/PHASE_89A_RESULT.md                                 =>   this report
?? src/components/PdfTemplateBuilderPreviewPanel.tsx        =>   Task 2, new
?? src/components/__tests__/phase89aBuilderPreview.test.tsx =>   Task 4, new
```

No line was removed and no other line changed. `dist/` is git-ignored. The mutation config is in the session
scratchpad, outside the project. Nothing was committed, stashed, reset or pushed.

## 8. What in the prompt was wrong or missing

1. **Draft records** (§3): Task 2 renders the stored record, but a draft must be evaluated first or its results are
   blank; the existing record screen always does this. Owner ruling A applied.
2. **Title text**: the prompt's title "Choose the module (Used by) first" names a label that does not exist; the
   builder's select is labelled **"Used for"** (PdfTemplateBuilderModal.tsx:949 now; :946 before the edit).
   The title says "Used for" so it points at the field on screen. Test 9 asserts that text. The "Done when"
   step "set Used by" means the same "Used for" select.
3. **Builder shortcuts** behind the panel (§3) were not foreseen. Handled inside the new file.
4. **Import cycle** created by the allowed helper import (§3). Harmless, reported.
5. Minor: `getRecordsForItem` already drops voided records (:1469); the panel filters again so the rule holds if
   that changes. The `isReady` guard is at :319 (the prompt said :318, which is the comment above it).
