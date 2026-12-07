# Phase 89B — Preview PDF: sample data [placeholders] + job list by job number

## Model and effort
**Claude Opus 5.5 · Effort: High**
One new helper builds a sample data context from the template itself; the 89A panel gets a "Fill with" choice and a
one-line sort fix. Nothing is saved and no certificate renderer changes, so a mistake shows on screen, not in an issued
certificate — but the helper has to match how six table renderers and the data resolver read their data, and every
gap must be reported, not papered over. High, not Sonnet.
STOP (do not work around) if:
- showing a placeholder anywhere needs a change to `pdfTemplateRenderer.ts`, `pdfDataResolver.ts`, any file in
  `src/services/pdf-renderers/`, `recordTemplatePrintService.ts`, `staffPdfService.ts`,
  `documentsTemplatePrintService.ts` or any other existing file not named in Constraints — instead give that element
  kind no data (the renderer's own empty behaviour) and list it;
- an existing test other than the ONE line named in Task 3 fails.

## Context for a fresh session
- Series status: `docs/PHASE_89B_STATUS.md`. Previous phase 89A, CLOSED 2026-12-07, RESULT
  `docs/completed/PHASE_89A_RESULT.md` — HEAD f78d7d6 (§1), uncommitted; final 336 files / 6179 tests, 0 failed,
  tsc 0, build 0 (§6); git status 202 lines (§7).
- Owner rulings for 89B (planner chat 2026-12-07):
  - B1 the job list is ordered by JOB NUMBER, highest first (SCS-CAL-26054 above 26053 …), not by creation date.
  - B2 a "Sample data [placeholders]" choice is ALWAYS offered, in every module, and is chosen automatically when
    there is nothing to pick.
  - B3 the text in brackets is the field's name as the builder's field list shows it, e.g. `[Customer Name]`;
    a key with no name there shows the key, e.g. `[job.foo]`.
  - B4 every table gets 3 sample rows; each cell is `[<column name>]`.
  - Planner decisions agreed by the owner: company data (name, address, logo …) stays REAL — it always exists;
    spreadsheet (treb-table) tables and charts get no sample data (their usual "no data" box); any field that cannot
    show its bracket without a renderer change shows the renderer's usual "-" and is listed; the automatic choice is
    made once, when the panel opens; the Document index offers Sample but never auto-selects it (it prints the
    current index); no watermark, no download / print.
- Verified by the planner (2026-12-07, read of the owner's folder):
  - Panel `src/components/PdfTemplateBuilderPreviewPanel.tsx` (505 lines): job sort by `createdAt` :163, default job
    :165; `EMPTY_TEXT` :93-97; `canPreview` :244-249; `handlePreview` :259-318; `jobPicker` :321; `pickers` :355;
    pickers row :460-465.
  - Job order defect (89A Chrome check): order 26028, 26025 … 26002, then 26044, 26042 …; default job changed
    between openings. Likely cause (unverified, no fix needed beyond B1): `firestoreToDate` returns `new Date()`
    (now) for a value it cannot read (`src/utils/dateUtils.ts:5-13`), so such jobs sort as "now".
  - Builder field names: the builder's field list is `getDataSourceDiscovery()` (`DataSourceBrowser.tsx:28-30`,
    label shown :140); `getDataSource(key)?.label` (`src/services/dataSourceDiscoveryService.ts:480`).
  - Generic render entry: `pdfTemplateRenderer.renderTemplateWithContext(template, context, options)`
    (`pdfTemplateRenderer.ts:249`), used today by the record, documents and staff paths. It drops pages / elements by
    direction rule (:265-270, `directionRule.ts:16-25` reads `context.record.directions`) and throws "No page of this
    PDF template applies to this record." when none is left (:271-273). It loads the live document index only when
    `documentIndexItems` is not an array (:649-660).
  - Text keys resolve through `pdfDataResolver.resolveDataSource(key, context, index)` (`pdfDataResolver.ts:120`);
    `getNestedValue` :277 has special cases, e.g. `equipment.<field>` reads `context.equipment[0]` with
    `serial → serialNumber`, `location → machineLocation` (:309-325). Unresolved text prints `MISSING_DATA_LABEL`
    '-' under `showMissingDataAsNA` (`pdfTemplateRenderer.ts:978-986`); a record signature / direction remark key
    prints nothing.
  - Where tables read their rows: equipment-table `jobData.equipment` (`renderEquipmentTable.ts:183`);
    documents-table `jobData.documentIndexItems` (`renderDocumentsTable.ts:176`); training-table
    `jobData.training.records` (`renderTrainingTable.ts:171`); record-table `jobData.record` +
    `jobData.recordTemplate` (`renderRecordTable.ts:1117-1119`, columns `getRecordTableColumns` :145, rows
    `recordTableSource` :207, by direction when the template has directions); standards-table record fields
    `environmentInstrument`, `standardSnapshots`, `recordStandardSnapshots` (`renderStandardsTable.ts:76`, :123,
    :178, :378); chart `jobData.record` / `recordTemplate` / `conversionRules` (`renderRecordChart.ts:223-226`);
    certificate text `certificateTextFor` (`certificateTextSource.ts:21-33`, reads `record` + `recordTemplate`).
  - A record-table element names its recorder template for authoring only: `RecordTableElement.recorderTemplateId`
    (`src/modules/pdf-template-builder/types.ts:433-445`); live read `recorderTemplateService.getTemplateById(id)`
    (`recorderTemplateService.ts:327`).
  - Company block as the record path builds it: `recordTemplatePrintService.ts:108-126` (getCompanyInfo,
    formatCompanyAddress, resolveCompanyLogo; conversion rules `unitConversionRuleService.getAll()` :110).
  - 89A test that contradicts ruling B2: `src/components/__tests__/phase89aBuilderPreview.test.tsx:407`
    `expect(previewButton().disabled).toBe(true);` (records list empty → Preview disabled). `waitFor` is already
    imported there (:19).
- Unverified — Claude Code must confirm before relying on it: every renderer path in the table above beyond the line
  given; whether a bracket string survives the text path's date / number / boolean formatting
  (`pdfTemplateRenderer.ts` text element, around :930-975); whether the record-table, standards-table and chart
  renderers throw on string cell values.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_89B_PROMPT_BUILDER_PREVIEW_PLACEHOLDERS.md — this file (its Context is the map; do not re-survey)
  - src/components/PdfTemplateBuilderPreviewPanel.tsx — the file you change
  - src/components/__tests__/phase89aBuilderPreview.test.tsx :120-210, :395-420 — mocks and the one line to change
  - src/services/pdfDataResolver.ts :120-160, :277-330 — how a key resolves
  - src/services/pdfTemplateRenderer.ts :249-300, :640-660, :900-990 — context entry, document index, text path
  - the renderer lines listed in Context, each only around the anchor given

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --porcelain > $env:TEMP\p89b_status_before.txt ; (Get-Content $env:TEMP\p89b_status_before.txt).Count
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at f78d7d6 (89A is uncommitted; 202 status lines expected
unless the owner has committed since — report, do not act).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_89A_RESULT.md — final 336 files / 6179 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_89A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals the expected value AND that list is empty: do NOT run the suite now.
The baseline is the previous RESULT's final counts; say so in the RESULT and show
the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — Gate (nothing else starts until this passes)
a. Confirm every anchor in Context; list any that is off (file:line found).
b. On UNCHANGED code run alone: phase89aBuilderPreview.test.tsx and the five builder files
   (PdfTemplateBuilderModal.test.tsx, .phase48d, .phase48e, .phase48f, .phase48h). Record files / tests / failed
   (89A RESULT: 20 and 70).
c. Write into the RESULT a table: element kind (text, image, checkbox, certificate text, direction rule,
   equipment-table, documents-table, training-table, record-table, standards-table, chart, treb-table) → the exact
   context path its renderer reads (file:line) → how a column / row cell gets its printed text (file:line).
   This table is the map for Task 2; read only what it needs.
d. Show by grep that recorderTemplateService.getTemplateById, getCompanyInfo, resolveCompanyLogo and
   unitConversionRuleService.getAll do not write (no setDoc / addDoc / updateDoc / runTransaction / writeBatch /
   deleteDoc in their bodies). If one does, STOP.

## Task 2 — Sample context helper (new file src/modules/pdf-template-builder/previewPlaceholders.ts)
export async function buildPlaceholderContext(template: PdfTemplate):
  Promise<{ context: PdfRenderJobData; notShown: string[] }>
Generic — it reads ONLY the template (every page's elements), never a per-template or per-type list, so a template
created later works with no new code (owner P5). Rules:
  - Bracket text: `[${getDataSourceDiscovery().getDataSource(key)?.label ?? key}]` (B3).
  - Company: build `context.company` exactly as recordTemplatePrintService.ts:115-126 does (real values). A
    `company.*` key that then does not resolve to a non-empty value gets its bracket like any other key.
  - Every other data key used by a text / image / checkbox element: set the value at the path the resolver reads,
    so resolveDataSource returns the bracket text. Image and boolean / checkbox keys: leave unset if a string would
    not print as text there (the renderer then shows its usual mark) and add them to notShown.
  - Tables (B4), 3 rows each, each cell `[<column label>]`: equipment-table and documents-table and training-table
    from the element's own column defs (`label`); record-table from the columns getRecordTableColumns gives for the
    recorder template named by the FIRST record-table element's recorderTemplateId (getTemplateById, read only;
    later elements naming a different id → list them in notShown; none / not found → no record table rows, listed).
    For a template with directions, put the rows in every direction a record-table element or a direction rule
    names, and mark those directions performed. Standards-table: 3 sample standards whose printed cells read
    `[<the column header the renderer prints>]`. Certificate text: `[Certificate text]`.
    If a table kind throws or prints garbage with string cells, give it no rows and list it in notShown.
  - Chart and treb-table: no data (owner decision); list them in notShown.
  - `documentIndexItems` is always an array here (3 sample rows, or [] when the template has no documents-table),
    so the renderer never loads the live index for a sample render.
  - Self-check at the end: every data key of the template (except signature / direction-remark keys and real
    company values) that resolveDataSource does not resolve to its exact bracket text is added to notShown.
  - Read only: no write of any kind.

## Task 3 — Panel (src/components/PdfTemplateBuilderPreviewPanel.tsx — targeted edits)
  - B1: replace the sort at :163 with job number, highest first:
    (b.jobId || b.id).localeCompare(a.jobId || a.id, undefined, { numeric: true, sensitivity: 'base' }).
    Default job = first in that order. `timeOf` may stay for records.
  - B2: a select `aria-label="Fill with"` before the pickers, options value 'existing' "Existing data" and value
    'sample' "Sample data [placeholders]", in every scope. 'existing' = 89A behaviour unchanged.
    'sample': the existing-data pickers are hidden; canPreview = !rendering; Preview calls
    buildPlaceholderContext(template) then pdfTemplateRenderer.renderTemplateWithContext(template, context,
    { showMissingDataAsNA: true, missingDataLabel: '-' }); "Preview of:" reads "Sample data [placeholders]";
    no draft-issues box. A render error is shown as text, as today.
  - Automatic choice, once, when the panel opens (a ref so it never flips again by itself):
    jobs → getAllJobs gave none; staff → getAllUsers gave none; records → no jobs, or the default job has no items,
    or its first item has no non-voided records. Documents → never automatic. When Sample was chosen automatically,
    the matching EMPTY_TEXT message stays shown next to the select (its own element, text unchanged).
  - Existing test, ONE authorised change: phase89aBuilderPreview.test.tsx:407 becomes
        expect((screen.getByLabelText('Fill with') as HTMLSelectElement).value).toBe('sample');
        await waitFor(() => expect(previewButton().disabled).toBe(false));
    No other line of that file changes. Show its diff in the RESULT.

## Task 4 — Tests (new file src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx)
At least:
  1. helper, per scope (jobs, staff, documents, calibrationRecords, calibrationDataRecords) with a fixture template
     holding text keys and that scope's table: every text key resolves to its `[label]`; a key unknown to discovery
     gives `[key]`; each table gets 3 rows of `[column label]`; notShown lists exactly the kinds that cannot show.
  2. a NEW key / column that no code names (invent one in the fixture) still gets its bracket (P5).
  3. company keys keep the real company values (getCompanyInfo mocked).
  4. real render: renderTemplateWithContext (Firestore-reading services mocked, jsPDF real; copy the pattern of an
     existing renderer test and name it) draws `[...]` texts for a plain, a date-formatted and a number-formatted
     text key, and 3 table rows; anything that does not is in notShown and in the RESULT.
  5. record scope: rows land in a direction named by a record-table element; a page with a 'performed' rule prints.
  6. panel: 'sample' calls buildPlaceholderContext + renderTemplateWithContext and none of the 89A render paths;
     auto-Sample for empty jobs / staff / records, never for documents; switching back to 'existing' restores
     89A behaviour; the choice does not flip when a different job is picked later.
  7. job list: 'SCS-CAL-26054', 'SCS-CAL-26028', 'SCS-CAL-26044' with mixed / unreadable createdAt → order
     26054, 26044, 26028 and the default is 26054 on two separate mounts.
  8. nothing writes: pdfTemplateService create / update / version functions and the layout services are never
     called (same spies as 89A).

## Task 5 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — an existing source file is edited and imports a new one)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 6 — Report
Write docs/PHASE_89B_RESULT.md containing: pre-work output with HEAD and the status line count; the baseline (run,
or carried from 89A with the empty change list); Task 1 a/b/d output and the c table; files created / changed with
line counts; the full diff of the panel and of the one 89A test line; the notShown list for each Task 4 fixture,
in words (what the owner will see as "-" or an empty box instead of a bracket); test counts before and after (new
tests listed by name); tsc and build exit codes; git status --porcelain after, compared with
$env:TEMP\p89b_status_before.txt line by line, every new line explained; anything in this prompt that was wrong.

## Constraints
  - Touch ONLY: src/modules/pdf-template-builder/previewPlaceholders.ts (new),
    src/components/PdfTemplateBuilderPreviewPanel.tsx (Task 3 edits only),
    src/components/__tests__/phase89aBuilderPreview.test.tsx (line 407 only, as written in Task 3),
    src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx (new), docs/PHASE_89B_RESULT.md (new).
    Anything else, stop and ask.
  - Do NOT modify any other existing test. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change any renderer, resolver or print service (see STOP list); a gap is reported, not fixed.
  - Do NOT write to Firestore or Storage; do NOT call the layout services; no download, print or watermark.
  - Do NOT change PdfTemplateBuilderModal.tsx.
  - Work only in the local folder C:\Users\seela\Desktop\LIMS-New. Do not commit, stash, reset, switch branch,
    push, or use any GitHub/cloud copy.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT verified by the planner: pre-work OK, Task 1 gate passed on unchanged code, new tests pass, whole suite
   0 failed (or only the known load timeouts, each passing alone), tsc 0, build 0, only the one authorised line of an
   existing test changed, git status difference = the files named in Constraints.
2. Planner Chrome check on the dev server (read-only; Save never clicked; tab closed without the builder's Close
   button):
   - one existing template per module, Fill with = Sample data: field boxes show `[field name]`, its tables show
     3 rows of `[column name]`, the company name / logo are real; anything else matches the RESULT's notShown list;
   - a certificate or data record template, default job whose first item has no record → the panel opens on Sample
     data by itself; switching to Existing data shows the 89A pickers;
   - the job list starts with the highest job number (SCS-CAL-26054 or newer) and the default job is the same on
     two openings;
   - the template's version count in the template list is unchanged after the checks.
