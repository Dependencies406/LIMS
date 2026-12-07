# Phase 89B — RESULT: Preview PDF sample data [placeholders] + job list by job number

Status: BUILT 2026-12-07, uncommitted, undeployed. STOPPED once at the gate (one existing test line the
prompt did not foresee). Owner rulings taken mid-phase (§3): **line 237 authorised** and **training-table
date per column**.

## 1. Pre-work

```
(Get-Location).Path      C:\Users\seela\Desktop\LIMS-New
git branch               * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                           feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                           recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD   f78d7d6
git worktree list        C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status --porcelain > $env:TEMP\p89b_status_before.txt → 203 lines
node.exe processes       40700 npm run dev; 43080 "node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js";
                         the rest are @modelcontextprotocol/server-pdf (not the app)
```

- Dev server: port 5173 is PID 43080. The command line cannot show vite's folder, so I probed it with a file that
  exists only in the main checkout: `src/components/PdfTemplateBuilderPreviewPanel.tsx` exists in
  `C:\Users\seela\Desktop\LIMS-New` (True), not in `LIMS-New\LIMS-New-Backup` (False) or the phase-75 worktree
  (False); `http://localhost:5173/src/components/PdfTemplateBuilderPreviewPanel.tsx` → HTTP 200 with the 89A code
  (`const EMPTY_TEXT = {`). Nothing runs from LIMS-New-Backup.
- **203 status lines, not the expected 202.** `Compare-Object` with 89A's `$env:TEMP\p89a_status_after.txt`
  (202 lines): docs only, all moves by the planner —
  `=> ?? docs/PHASE_89B_PROMPT_BUILDER_PREVIEW_PLACEHOLDERS.md`, `=> ?? docs/PHASE_89B_STATUS.md`,
  `=> ?? docs/completed/PHASE_89A_PROMPT_BUILDER_PDF_PREVIEW.md`, `=> ?? docs/completed/PHASE_89A_RESULT.md`;
  `<= ?? docs/PHASE_89A_PROMPT_BUILDER_PDF_PREVIEW.md`, `<= ?? docs/PHASE_89A_RESULT.md`, `<= ?? docs/PHASE_89A_STATUS.md`.
  No source line differs.
- ListAgents: one peer, "Phase 89A prompt builder PDF preview", idle. No collision.

## 2. Baseline

```
$since = (Get-Item docs\completed\PHASE_89A_RESULT.md).LastWriteTime   → 12/07/2026 11:18:12
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | ... newer than $since   → (empty)
```

HEAD = f78d7d6 as expected and the list is empty (the prompt doc itself is 11:38:00, also after it: nothing),
so the suite was not run at the start. **Baseline carried from 89A: 336 files / 6179 tests, 0 failed, tsc 0.**

## 3. Task 1 — Gate (on unchanged code)

### 1a. Anchors

All confirmed at the lines given, except these small differences (none changes the plan):

| Anchor in prompt | Found |
|---|---|
| `DataSourceBrowser.tsx:28-30`, label :140 | right lines, but the file is `src/modules/pdf-template-builder/components/DataSourceBrowser.tsx` |
| `resolveDataSource(key, context, index)` | `resolveDataSource(dataSource: string, job: Job, equipmentIndex?)` :120 — typed `Job`; the renderer passes its prepared context there (`pdfTemplateRenderer.ts:925`), so the context works |
| `getNestedValue` special cases `equipment.<field>` :309-325 | :307-326 (`keyMap` :318) |
| text path ~:930-975 | `resolveTextElementContent` :904-1004; unresolved "-" at :978-986 as stated |
| `renderDocumentsTable.ts:176`, `renderTrainingTable.ts:171` | :176-178 and :171-173 |

Panel anchors (:93-97, :163, :165, :244-249, :259-318, :321, :355, :460-465), renderer :249 / :265-273 / :649-660,
`recordTemplatePrintService.ts:108-126` (:110 conversion rules), `types.ts:433-445`, `recorderTemplateService.ts:327`,
`dataSourceDiscoveryService.ts:480`, `dateUtils.ts:5-13`, test :19 (`waitFor`) and :407 — all as stated.

**The prompt error (STOP).** Ruling B2 + Task 3 put a `<select aria-label="Fill with">` in every scope, the
document index included. But `phase89aBuilderPreview.test.tsx:237` ("'documents' → … no picker") is
`expect(screen.queryByRole('combobox')).toBeNull();`. testing-library 10.4.1 with aria-query 5.3.0 gives a
`<select>` the role combobox (checked with a node script on the project's own node_modules:
`queryByRole(combobox) -> <select aria-label="Fill with"…`), so that line would fail, and it is not the one
line the prompt authorises. Asked the owner:

- **Ruling (owner, 2026-12-07): authorise line 237**, changed to
  `expect(screen.getAllByRole('combobox').map((c) => c.getAttribute('aria-label'))).toEqual(['Fill with']);`
  (still proves the document index has no data picker).
- **Ruling (owner, 2026-12-07): training-table Completion Date per column.** A bracket in that column prints
  "Invalid Date": `renderTrainingTable.fmtDate` does `new Date(iso + 'T00:00:00').toLocaleDateString(…)`, which
  does not throw (checked in node). The prompt's rule would give the whole table no rows. Ruling: only that cell
  stays empty (the renderer's "—") and is listed; the rest of the table gets its 3 rows.

### 1b. Builder + 89A tests on unchanged code

```
npx vitest run phase89aBuilderPreview + PdfTemplateBuilderModal(.test, .phase48d, .phase48e, .phase48f, .phase48h)
 Test Files  6 passed (6)      Tests  90 passed (90)      (20 + 70, as 89A)      exit 0
```

### 1c. Map: element kind → what its renderer reads → how a cell gets its text

| Kind | Context path read (file:line) | Printed text (file:line) | Sample given |
|---|---|---|---|
| text | `pdfDataResolver.resolveDataSource(key, jobData)` (`pdfTemplateRenderer.ts:925`); dot path, special cases `pdfDataResolver.ts:120-272`, `getNestedValue` :277-369 | `String(value)`; date when the value is a Date / Timestamp / ISO string or (`type` date + `dateFormat`) → `formatDate`, which returns a non-date string as is (:728); number + `numberFormat` → `formatNumber`, NaN → as is (:769); unresolved → "-" (:978-986), not for signature / direction-remark keys | bracket at the read path |
| image | `resolveDataSource` (:1034); a string that is not a data URL is fetched as a URL (:1078) | image, or "-" when unresolved (:1045) or on a failed load (:1138) | none (listed), real company logo |
| checkbox | `resolveNestedPath(jobData, key)` plain dot path (:1184, :1239) | box, ticked when truthy and not 'false'/'0'/'' (:1187) — a string would tick it | none (listed) |
| certificate text | `certificateTextFor(source, jobData)` → `record.reportText[blockId]`, or per performed direction `record.directions[id].reportText` (`certificateTextSource.ts:21-60`) | the sentence; missing → "-" (`pdfTemplateRenderer.ts:922-923`) | `[Certificate text]` |
| direction rule | `context.record.directions` has the id (`directionRule.ts:16-21`) | page / element kept or dropped (`pdfTemplateRenderer.ts:265-273`) | named directions performed |
| equipment-table | `jobData.equipment` (`renderEquipmentTable.ts:183`) | `eq[col.id]`; `no` = row number (`renderEquipmentTable.ts:21-29`); header `col.label ?? col.id` (:95) | 3 rows |
| documents-table | `jobData.documentIndexItems` (`renderDocumentsTable.ts:176`) | switch on col id (`renderDocumentsTable.ts:30-50`): text fields; `effectiveDate` → formatDate; `source`/`darSource` objects → url; other id → "-" | 3 rows |
| training-table | `jobData.training.records` (`renderTrainingTable.ts:171`) | switch on col id (`renderTrainingTable.ts:30-42`): text fields; `completionDate` → fmtDate ("Invalid Date" for a non-date); `certificateUrl` → "Yes"; other → "—" | 3 rows, 2 columns listed |
| record-table | `jobData.record` + `jobData.recordTemplate` (`renderRecordTable.ts:1117-1119`); columns `getRecordTableColumns` :145; rows `recordTableSource` :207 (by direction when the template has directions) | `formatRecordValueForPdf(row[col.key], …)` :289-353 → a string prints as is | 3 rows |
| standards-table | `jobData.record` (`renderStandardsTable.ts:487`): `certificateStandardsEntries` reads `environmentInstrument`, `recordStandardSnapshots`, `standardSnapshots` (`certificateStandards.ts`) | fixed headers (:42, :106, :149); cells `standardsTableCells` :75 / `…ManufacturerCells` :122 / `dataRecordStandardsTableCells` :207 (data record: composite cells) | 3 `recordStandardSnapshots` |
| chart | `jobData.record` / `recordTemplate` / `conversionRules` (`renderRecordChart.ts:223-226`); a string cell is not a point (:58-69) | record chart: no line → nothing drawn (:228); old chart: its box | none (owner) |
| treb-table | `jobData.trebDataRegistry[sourceTabId]` (`pdfTemplateRenderer.ts:1661`) | no data → dashed box, "N/A - Data Not Found" when the registry exists, else "Not available in this template scope" (:1869-1884) | `{}` (owner: no data) |

### 1d. The four read functions do not write

grep of `setDoc|addDoc|updateDoc|runTransaction|writeBatch|deleteDoc|uploadBytes|deleteObject` in each body:

```
recorderTemplateService.getTemplateById :327-338     no write call  (getDoc only)
  documentToTemplate :123-171                        no write call
companyInfoService.getCompanyInfo :43-63             no write call  (getDoc only)
companyInfoService.formatCompanyAddress :239-251     no write call
companyLogo.resolveCompanyLogo :48-61                no write call  (downloadImageAsDataUrl / logoBase64)
unitConversionRuleService.getAll :88-92              no write call  (getDocs only)
```

(`companyInfoService.ts` imports setDoc / updateDoc / uploadBytes / deleteObject for OTHER functions, :85-150.)
The helper does not call `unitConversionRuleService.getAll`: string cells are never converted
(`formatRecordValueForPdf` converts numbers only), so it passes `conversionRules: []`.

## 4. Files

| File | Lines | Change |
|---|---|---|
| `src/modules/pdf-template-builder/previewPlaceholders.ts` | 527 (new) | `buildPlaceholderContext(template)` → `{ context, notShown }` |
| `src/components/PdfTemplateBuilderPreviewPanel.tsx` | 505 → 585 | Task 3 edits (+87 / −7), diff §5 |
| `src/components/__tests__/phase89aBuilderPreview.test.tsx` | 509 → 510 | lines 237 and 407 only, diff §5 |
| `src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx` | 631 (new) | 20 tests |
| `docs/PHASE_89B_RESULT.md` | new | this report |

How the helper works (generic: it reads only the template's pages / elements):

- Bracket = `[${getDataSourceDiscovery().getDataSource(key)?.label ?? key}]`.
- Company: built exactly as `recordTemplatePrintService.ts:108-126` (real). A `company.*` key that does not
  resolve to a non-empty value gets its bracket.
- Text keys: the bracket at the path the resolver reads — its own dot path; `equipment.<rest>` on
  `equipment[0][<rest>]`; the resolver's own redirections (`certificate.number`, `certificate.date`,
  `workAuthorization.technicalReviewerName`, `signature.date`, `company.logoBase64`) — a resolver rule list,
  not a template or module list. A key under `record.directions.<id>` is placed only for a performed direction
  (placing it would mark the direction performed). Never overwrites a table cell already placed.
- Page counters (`footer.page_number`, `footer.total_pages`, `page.*`) are never placed: the renderer writes
  `footer.page_number` / `total_pages` on every page (`pdfTemplateRenderer.ts:304, 318-319`), so a bracket
  there would be overwritten — found by a failing test of my own, see §9.
- Record table: recorder template of the first record-table that names one (`getTemplateById`, read only);
  a table naming another id is listed; none / not found → no rows, listed. With directions: rows go into
  every direction a record-table names; every direction a record-table or a direction rule names is performed.
  Columns and labels from `getRecordTableColumns(element, recorderTemplate, {})`.
- Standards: 3 `recordStandardSnapshots` whose fields print the renderer's own headers.
- Certificate text: `[Certificate text]` in `record.reportText`, or in the named direction; with no direction
  named, in the first performed direction and '' in the others (the renderer joins them with "; ").
- `documentIndexItems` is always an array; treb-table gets `trebDataRegistry: {}`.
- Self-check: every text key (except signature / direction-remark keys and real company values) is resolved
  with `pdfDataResolver.resolveDataSource`; anything not exactly its bracket, or that a date / number format
  would turn into a date / number, is listed. Tables are checked with the renderers' own exported cell
  functions (`resolveEquipmentCellText`, `formatRecordValueForPdf`, `recordTableSource`, `standardsTableCells` …,
  `certificateTextFor`); documents / training cell functions are not exported, so the helper mirrors their
  column switch (commented).
- Panel loads the helper with `await import(…)` on first Sample preview, so the 89A module graph (and its
  test mocks) is unchanged when Sample is not used.

## 5. Diffs

### Panel (`diff -u` before → after)

```diff
--- a/src/components/PdfTemplateBuilderPreviewPanel.tsx (before)	2026-12-07 11:59:55.969260400 +0700
+++ src/components/PdfTemplateBuilderPreviewPanel.tsx	2026-12-07 12:00:37.442540000 +0700
@@ -15,6 +15,12 @@
  * Owner ruling A (2026-12-07): a Draft record is first evaluated the way Commit would
  * evaluate it (calibrationRecordService.buildDraftPreview — reads only), as the record
  * print screen does, so its calculated values are filled in.
+ *
+ * Phase 89B: "Fill with" offers Sample data [placeholders] in every module (owner B2): the
+ * template is rendered with buildPlaceholderContext (fields print `[field name]`, tables
+ * 3 rows of `[column name]`) through pdfTemplateRenderer.renderTemplateWithContext. It is
+ * chosen automatically, once, when the panel opens with nothing to pick (never for the
+ * document index). Jobs are listed by job number, highest first (owner B1).
  */
 
 import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
@@ -98,6 +104,11 @@
 
 const selectClass = 'h-8 max-w-xs rounded border border-gray-300 bg-white px-2 text-sm text-gray-900';
 
+type FillWith = 'existing' | 'sample';
+
+/** "Preview of:" for a sample render; also the Fill with option's text. */
+const SAMPLE_LABEL = 'Sample data [placeholders]';
+
 export const PdfTemplateBuilderPreviewPanel: React.FC<PdfTemplateBuilderPreviewPanelProps> = ({ template, onClose }) => {
   const scope = template.scope as TemplateModuleScope;
   const isRecordScope = scope === 'calibrationRecords' || scope === 'calibrationDataRecords';
@@ -125,6 +136,23 @@
   const renderEpochRef = useRef(0);
   const mountedRef = useRef(true);
 
+  // Phase 89B: existing data or sample data [placeholders]. The automatic choice is made
+  // once, when the pick lists first show there is nothing to pick; after that (or once the
+  // user changes the select) it never flips by itself. The document index never auto-selects.
+  const [fillWith, setFillWith] = useState<FillWith>('existing');
+  const [autoMessage, setAutoMessage] = useState<string | null>(null);
+  const autoChoiceRef = useRef<'pending' | 'done'>(scope === 'documents' ? 'done' : 'pending');
+  /** Records: "<default job id>|<its first item id>", the records that decide the automatic choice. */
+  const defaultRecordKeyRef = useRef('');
+  const chooseAutomatically = (sample: boolean, message?: string) => {
+    if (autoChoiceRef.current !== 'pending') return;
+    autoChoiceRef.current = 'done';
+    if (sample) {
+      setFillWith('sample');
+      setAutoMessage(message ?? null);
+    }
+  };
+
   // Revoke the last PDF on close.
   useEffect(() => {
     mountedRef.current = true;
@@ -160,11 +188,22 @@
         .getAllJobs(false)
         .then((all) => {
           if (cancelled) return;
-          const items = [...all].sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
+          // Owner B1: by job number, highest first (SCS-CAL-26054 above 26053 …).
+          const items = [...all].sort((a, b) =>
+            (b.jobId || b.id).localeCompare(a.jobId || a.id, undefined, { numeric: true, sensitivity: 'base' }));
           setJobs({ state: 'ready', items });
           if (items[0]) setJobId(items[0].id);
+          const firstItem = items[0]?.equipment?.[0];
+          if (items.length === 0) chooseAutomatically(true, EMPTY_TEXT.jobs);
+          else if (scope === 'jobs') chooseAutomatically(false);
+          else if (!firstItem?.id) chooseAutomatically(true, EMPTY_TEXT.records);
+          else defaultRecordKeyRef.current = `${items[0].id}|${firstItem.id}`;
         })
-        .catch((err) => !cancelled && setJobs({ state: 'error', message: messageOf(err, 'Failed to load jobs.') }));
+        .catch((err) => {
+          if (cancelled) return;
+          setJobs({ state: 'error', message: messageOf(err, 'Failed to load jobs.') });
+          chooseAutomatically(false);
+        });
     }
     if (scope === 'staff') {
       setUsers({ state: 'loading' });
@@ -175,8 +214,13 @@
           const items = [...all].sort((a, b) => userLabel(a).localeCompare(userLabel(b)));
           setUsers({ state: 'ready', items });
           if (items[0]) setUserUid(items[0].uid);
+          chooseAutomatically(items.length === 0, EMPTY_TEXT.staff);
         })
-        .catch((err) => !cancelled && setUsers({ state: 'error', message: messageOf(err, 'Failed to load staff.') }));
+        .catch((err) => {
+          if (cancelled) return;
+          setUsers({ state: 'error', message: messageOf(err, 'Failed to load staff.') });
+          chooseAutomatically(false);
+        });
     }
     return () => {
       cancelled = true;
@@ -228,8 +272,18 @@
           .sort((a, b) => timeOf(recordDate(b)) - timeOf(recordDate(a)));
         setRecords({ state: 'ready', items });
         if (items[0]) setRecordId(items[0].id);
+        // Only the default job's first item decides; any other means the user already chose.
+        if (`${job.id}|${itemId}` === defaultRecordKeyRef.current) {
+          chooseAutomatically(items.length === 0, EMPTY_TEXT.records);
+        } else {
+          chooseAutomatically(false);
+        }
       })
-      .catch((err) => !cancelled && setRecords({ state: 'error', message: messageOf(err, 'Failed to load records.') }));
+      .catch((err) => {
+        if (cancelled) return;
+        setRecords({ state: 'error', message: messageOf(err, 'Failed to load records.') });
+        chooseAutomatically(false);
+      });
     return () => {
       cancelled = true;
     };
@@ -243,7 +297,8 @@
 
   const canPreview =
     !rendering &&
-    (scope === 'documents' ||
+    (fillWith === 'sample' ||
+      scope === 'documents' ||
       (scope === 'jobs' && !!job) ||
       (scope === 'staff' && !!user) ||
       (isRecordScope && !!record));
@@ -266,7 +321,17 @@
       let blob: Blob;
       let label: string;
       let issues: string[] = [];
-      if (scope === 'jobs' && job) {
+      if (fillWith === 'sample') {
+        // Loaded on first use: the sample context reads the template only (and the real company).
+        const { buildPlaceholderContext } = await import('../modules/pdf-template-builder/previewPlaceholders');
+        const { context } = await buildPlaceholderContext(template);
+        const result = await pdfTemplateRenderer.renderTemplateWithContext(template, context, {
+          showMissingDataAsNA: true,
+          missingDataLabel: '-',
+        });
+        blob = result.pdf.output('blob') as Blob;
+        label = SAMPLE_LABEL;
+      } else if (scope === 'jobs' && job) {
         const result = await pdfTemplateRenderer.renderTemplate(template, job, {
           showMissingDataAsNA: true,
           missingDataLabel: '-',
@@ -458,7 +523,22 @@
         </div>
 
         <div className="px-4 py-2 border-b border-gray-200 flex flex-wrap items-center gap-3">
-          {pickers()}
+          <label className="flex items-center gap-1 text-sm text-gray-700">
+            Fill with
+            <select
+              aria-label="Fill with"
+              className={selectClass}
+              value={fillWith}
+              onChange={(e) => {
+                autoChoiceRef.current = 'done';
+                setFillWith(e.target.value as FillWith);
+              }}
+            >
+              <option value="existing">Existing data</option>
+              <option value="sample">{SAMPLE_LABEL}</option>
+            </select>
+          </label>
+          {fillWith === 'existing' ? pickers() : autoMessage && emptyText(autoMessage)}
           <Button variant="primary" size="sm" onClick={() => void handlePreview()} disabled={!canPreview} loading={rendering}>
             Preview
           </Button>
```

### `phase89aBuilderPreview.test.tsx` — the two authorised lines (237 by owner ruling, 407 by the prompt)

```diff
--- a/src/components/__tests__/phase89aBuilderPreview.test.tsx (before)	2026-12-07 11:59:56.035170400 +0700
+++ src/components/__tests__/phase89aBuilderPreview.test.tsx	2026-12-07 12:00:44.234890500 +0700
@@ -234,7 +234,7 @@
   it("'documents' → documentsTemplatePrintService.generatePdfBlob, no picker", async () => {
     const t = tpl('documents');
     render(<PdfTemplateBuilderPreviewPanel template={t} onClose={vi.fn()} />);
-    expect(screen.queryByRole('combobox')).toBeNull();
+    expect(screen.getAllByRole('combobox').map((c) => c.getAttribute('aria-label'))).toEqual(['Fill with']);
     await clickPreview();
     expect(mocks.getAllJobs).not.toHaveBeenCalled();
     expect(renderPaths()).toEqual({ jobs: 0, staff: 0, documents: 1, records: 0 });
@@ -404,7 +404,8 @@
     mocks.getRecordsForItem.mockResolvedValue([]);
     render(<PdfTemplateBuilderPreviewPanel template={tpl('calibrationRecords')} onClose={vi.fn()} />);
     expect(await screen.findByText('No records to preview with yet.')).toBeTruthy();
-    expect(previewButton().disabled).toBe(true);
+    expect((screen.getByLabelText('Fill with') as HTMLSelectElement).value).toBe('sample');
+    await waitFor(() => expect(previewButton().disabled).toBe(false));
     cleanup();
 
     mocks.getAllJobs.mockResolvedValue([]);
```

No other line of that file changed (diff above is the whole `diff -u`).

## 6. notShown per Task 4 fixture, in words

What the owner will see instead of a bracket:

- **jobs** fixture: "Statement of Conformity: Required" text prints **No** (the resolver computes it from
  another field); the company logo image prints **-** when the company has no logo; the "Item Condition: Good"
  checkbox prints an **empty box**; the equipment table's **No.** column prints **1, 2, 3**.
- **staff** fixture: training table **Completion Date** and **Certificate** columns print **—** (owner ruling).
- **documents** fixture: a **Page Number** text prints the real page number; a documents-table column the
  renderer does not know (`tags`) prints **-**.
- **calibrationRecords** fixture: nothing — record table (direction T, 3 rows), certificate text, standards
  table (certificate layout, 3 lines) and record keys all show brackets; the direction-C page prints.
- **calibrationDataRecords** fixture: the data-record standards table's **Name / Serial No. / Capacity** cell
  prints `[Standard Name] / S/N [Serial Number] / [Calibrated Range]`, **Conversion Equation…** prints **n/a**,
  **Unit Conversion Used** prints **None**; the record **chart** draws nothing; the **treb-table** prints its
  "N/A - Data Not Found" box.
- record table with a recorder template that is not found: **no rows** (prints nothing).
- P5 fixture and company fixture: nothing.
- Real render (Task 4 test 4): plain, date-formatted (`DD/MM/YYYY`) and number-formatted (`#,##0.00`) keys and
  3 equipment-table rows all print their brackets; nothing listed. A narrow column (60 pt) wraps a bracket onto
  two lines (`[Serial ` / `Number]`), as it wraps the header — checked with a temporary probe, then removed.

Other gaps the helper reports when a template has them (not in a fixture): a text key on a synthetic resolver
field (e.g. `workAuthorization.itemConditionGood` as text → Yes / No), `measurements.data*`, a text key whose
equipment field is also an equipment-table column with another label (prints the column's bracket), a
certificate text for a direction that is not performed, a record table with no direction chosen, a recorder
template other than the first.

## 7. Tests

New (`phase89bBuilderPreviewPlaceholders.test.tsx`, 20 tests, all pass):

1. 'jobs': field names, [key] for an unknown key, an equipment table of 3 rows
2. 'staff': staff fields and a training table of 3 rows; Completion Date and Certificate are listed
3. 'documents': a documents table of 3 rows from its own columns; never the live index
4. 'calibrationRecords': record table in its direction, standards, certificate text, record keys
5. 'calibrationDataRecords': rows without directions; data-record standards, chart and treb are listed
6. a record table whose recorder template is not found gets no rows and is listed
7. P5: a key and a column no code names still get their brackets
8. company keys keep the real company values; an empty one gets its bracket
9. real render: prints the brackets of a plain, a date-formatted and a number-formatted key, and 3 table rows
10. real render, records: the rows print in the direction the table names; a page for a performed direction prints
    (and a 'notPerformed' page for a named direction does not)
11. panel: 'sample' renders through buildPlaceholderContext + renderTemplateWithContext and no 89A path
12-13. panel: 'calibrationRecords' / 'calibrationDataRecords': sample in every record module too
14. panel: automatic Sample: empty jobs, empty staff; the empty-list message stays next to the select
15. panel: automatic Sample for records: no jobs; default job without items; first item with only voided records
16. panel: the document index is never chosen automatically
17. panel: switching back to Existing data restores the 89A pickers and render path
18. panel: the choice does not flip when another job is picked later
19. job list: 26054, 26044, 26028 whatever createdAt holds; the default is 26054 on two separate mounts
20. nothing writes: sample previews in all five modules call no save / version function, no layout service,
    and never the live document index

Real-render harness: the service mocks of `src/services/pdf-renderers/__tests__/phase50d2bCertificateTextRender.test.ts`
WITHOUT its jsPDF mock (jsPDF is real); printed text is read back from the PDF's `(text) Tj` operators. No existing
test renders through `renderTemplateWithContext` with a real jsPDF (checked: every one mocks `jspdf` or mocks the renderer).

Builder + 89A files after the change: 6 files / 90 tests passed (same as on unchanged code).

Counts: before 336 files / 6179 tests (89A RESULT, carried). After: **337 files / 6199 tests, 0 failed** (vitest exit 0) = 336 + 1 files, 6179 + 20 tests. No load timeout this run.

Note: my first whole-suite run was cut off by my own output filter (`Select-Object -First 40` stopped the pipeline
on 40 stderr noise lines of the existing ItemSearchPopup test, exit -1, no summary printed). Re-run with all output
to `$env:TEMP\p89b_suite.txt`: the counts above.

## 8. tsc, build, git status

```
npx tsc --noEmit   → exit 0, no output
npm run build      → exit 0, "✓ built in 26.20s"; new chunk dist/assets/previewPlaceholders-Czm7jwRe.js 10.27 kB
                     (the "dynamic import will not move module" warnings name only other, existing files)
```

`git status --porcelain`: 203 lines before, 210 after (HEAD f78d7d6, branch feature/trace-ui, nothing committed).
`Compare-Object` before / after — 7 new lines, nothing removed:

```
=> ?? docs/PHASE_89B_RESULT.md                                              this report
=> ?? src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx  new tests (Task 4)
=> ?? src/modules/pdf-template-builder/previewPlaceholders.ts               new helper (Task 2)
=> ?? docs/PHASE_90_PROMPT_PULSE_MATCH_REPORT.md                            NOT mine: peer session "Phase 90 prompt
=> ?? docs/PHASE_90_PULSE_MACHINES.csv                                        pulse match report" (ListAgents, idle),
=> ?? docs/PHASE_90_PULSE_MATCH_REPORT.xlsx                                   which ran during this phase; docs only,
=> ?? docs/PHASE_90_RESULT.md                                                 no source file changed by it
```

`PdfTemplateBuilderPreviewPanel.tsx` and `phase89aBuilderPreview.test.tsx` were already untracked (`??`, 89A is
uncommitted), so their edits add no status line; their diffs are in §5.

## 9. What in the prompt was wrong (or not foreseen)

1. **Line 237 of the 89A test** (the STOP, §3): "a select in every scope" breaks
   `expect(screen.queryByRole('combobox')).toBeNull()` for the document index. Only line 407 was authorised.
2. **Training-table Completion Date** does not throw with a string: it prints "Invalid Date". The prompt's rule
   (whole table kind → no rows) would have emptied training tables; ruled per column.
3. `footer.page_number` / `footer.total_pages`: placing the bracket at "the path the resolver reads" is not
   enough — the renderer overwrites the footer object on every page. My first self-check passed it; a test
   caught it. They are now never placed and are listed as "prints the real page number".
4. Small anchor differences in §3 1a (DataSourceBrowser path, `resolveDataSource`'s second parameter is typed
   `Job`).
5. Status line count 203, not 202 — planner's docs moves only (§1).
6. Not a prompt error, a choice: the recorder template is the one named by the first record-table **that
   names one** (a record-table with no id is skipped, not treated as "none").
