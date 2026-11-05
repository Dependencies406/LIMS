# Phase 65A2 — date format for certificate and data-record dates (Builder)

## Model and effort
**Claude Opus 5.5 · Effort: High**
Small edits to four files that have existing callers and tests (the Builder properties panel, the standards-table
renderer, its element type, the data resolver). The risk is silent: a default that moves would change the printed
Due Date on every certificate already approved (the standards table is drawn by live code, not by the locked template
version). So the hard rule of this phase is **nothing prints differently until the owner sets a format himself**.
STOP (do not work around it) if:
- any existing test needs editing to pass;
- the 'MMMM D, YYYY' format prints anything other than "<Month> <day>, <year>" for any of the 12 months;
- a value under one of the record date keys reaches `formatDate` as something other than a Date, a Firestore
  Timestamp or a `yyyy-mm-dd` string (then the format would not be applied, or would read the day wrongly).

## Context for a fresh session
- Series status: `docs/PHASE_65A_STATUS.md`. Previous result: `docs/completed/PHASE_65A_RESULT.md` (after: 249 files /
  4306 tests; the known worker RPC timeout `Timeout calling "onTaskUpdate"` makes vitest exit 1 with no failing test;
  run with `--testTimeout=30000`).
- Owner rulings 2026-10-26 (changes the earlier "PDF dates DD/MM/YYYY" default, for Recorder PDFs only):
  1. every Recorder PDF (Force and Crosshead, certificate and data record) may print dates as "October 5, 2026";
  2. single-digit day without a leading zero → the existing format string `'MMMM D, YYYY'` (builder option
     "Long date (e.g., February 24, 2026)");
  3. the reviewer/approver signed dates too.
  The owner changes the existing templates HIMSELF in the Builder after this phase; this phase only makes that possible.
  Approved certificates stay locked to their old template version (50G2), so their reprints keep DD/MM/YYYY.
- Verified by the planner (files read 2026-10-26, repo HEAD b0a48b8 + uncommitted work):
  - `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` (152,327 B):
    - `dataSourceType` memo :394-405 — type from `getDataSourceDiscovery().getDataSource(key)`, else `'text'`;
    - the Date Format `<select>` :863-888 shows only when `dataSourceType === 'date'`; its options :872-886 include
      `'MMMM D, YYYY'` ("Long date") and `''` ("Default (ISO format)") last;
    - standards-table panel from :2660 (`standardsEl`); its Style section holds "Column layout" (:2728-2742) and the
      61B Manufacturer checkbox (:2743-2757).
  - Record keys (`record.…`) are NOT in the discovery catalogue, so the Date Format box never shows for the date boxes
    the Recorder PDF scripts create. Those scripts write `dataSource: { type: 'text', key }, dateFormat: 'DD/MM/YYYY'`
    on every value element (`scripts/createForceCertificatePdfTemplate.ts:288`,
    `scripts/createForceDataRecordPdfTemplate.ts:412`, `scripts/createCrossheadCertificatePdfTemplate.ts:311`).
    The date keys they use: `record.contextSnapshot.job.receivedDate`, `record.contextSnapshot.item.calibrationDate`,
    `record.approvedAt`, `record.reviewerSignature.signedDate`, `record.approverSignature.signedDate`
    (Crosshead :362, :382-384; Force data record :350, :360, :362).
  - `src/services/pdfTemplateRenderer.ts` (163,978 B): `formatDate` :717-760 (token replace, longer tokens first;
    `\bD\b` = day without zero); text branch :932-949 applies `element.dateFormat || 'DD/MM/YYYY'` whenever the value
    is a Date, a Timestamp or an exact ISO date string — so the renderer already honours a format on these keys. **No
    renderer change is needed for text elements.** Job item `calibrationDate` and Job Start Date are `<input type="date">`
    values, i.e. `yyyy-mm-dd` (JobModal.tsx :3381-3382, :3505 — unverified for startDate, confirm).
  - `src/services/pdf-renderers/renderStandardsTable.ts` (20,159 B): `DUE_DATE_FORMAT = 'DD/MM/YYYY'` :60, used by
    `standardsTableCells` :75 (:88), `standardsTableManufacturerCells` :121 (:135), `dataRecordStandardsTableCells` :204
    (:241); callers `renderDataRecordStandardsTable` :369 (:376) and `renderStandardsTable` :475 (:494-495).
  - `src/modules/pdf-template-builder/types.ts` (32,388 B): `StandardsTableElement` :563-586 (`columnsLayout` :578,
    `showManufacturer` :585).
  - `src/services/pdfDataResolver.ts` (28,581 B): `isRecordSignatureKey` :45, `isRecordDirectionRemarkKey` :58 — the
    pattern for a small exported key helper.

The problem: the owner cannot set the date format of any certificate or data-record date, and the standards table's
Due Date format is fixed in code.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_65A2_PROMPT_RECORD_DATE_FORMAT.md — this file
  - src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx :380-410, :855-895, :2655-2765
  - src/services/pdf-renderers/renderStandardsTable.ts :55-140, :195-245, :365-380, :470-500
  - src/modules/pdf-template-builder/types.ts :545-590
  - src/services/pdfDataResolver.ts :25-62
  - src/services/pdfTemplateRenderer.ts :715-760 and :925-950 (read only — do not edit)
  - test patterns to copy (copy, do not import): src/services/pdf-renderers/__tests__/phase50eSignaturePrint.test.ts
    (full render with fake jsPDF), src/modules/pdf-template-builder/components/__tests__/phase61bManufacturerControl.test.tsx
    (panel), src/services/pdf-renderers/__tests__/phase61bStandardsManufacturer.test.ts (cells)
Do not survey anything else. Work only in the local folder C:\Users\seela\Desktop\LIMS-New; never GitHub or a cloud copy.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal; do not commit, do not ask the owner to commit.
Run `npx.cmd vitest run --testTimeout=30000` once and record the baseline (65A RESULT: 249 files / 4306 tests).
Re-locate every anchor above by its CONTENT and report the line numbers you actually find.

## Task 1 — the gate (nothing else starts until this passes)
Write the two new test files of Task 4 FIRST and run them: every test that depends on new code must fail (report
the run). In the same run, prove the "nothing moves" baseline holds on the CURRENT code:
  - a text element on each of the five record date keys with `dateFormat: 'DD/MM/YYYY'`, and one with no dateFormat,
    prints `05/10/2026` for 5 Oct 2026 given as a Date, as a Firestore-Timestamp-like `{ toDate() }` and as
    '2026-10-05' (calibrationDate / receivedDate are strings);
  - each of the three standards-table cell functions prints Due Date `dd/mm/yyyy`.
Confirm from the code (quote the lines) what type each of the five keys holds in the print context; if any is not
a Date / Timestamp / yyyy-mm-dd string, STOP.

## Task 2 — Builder: Date Format box for record dates
a. pdfDataResolver.ts: export `RECORD_DATE_KEYS` (exactly the five keys above, in that order) and
   `isRecordDateKey(key)` (true only for those five, exact match), with a short comment (Phase 65A2, owner 2026-10-26).
b. ElementPropertiesPanel.tsx, the `dataSourceType` memo only: discovery type first as now; if the discovery has no
   entry and `isRecordDateKey(key)`, return 'date'; otherwise 'text' as now. Nothing else about text elements changes.
   Selecting a format writes `dateFormat` exactly as the existing select does.
c. Move the option list of the Date Format select into one constant in the same file (same values, labels and order;
   the '' "Default (ISO format)" option stays last in THIS select) so Task 3 reuses it. The rendered select must be
   identical to today's.

## Task 3 — Reference Standards: Due Date format
a. types.ts `StandardsTableElement`: add `dueDateFormat?: string` with a comment: absent = 'DD/MM/YYYY' (as before),
   both layouts, Phase 65A2.
b. renderStandardsTable.ts: the three cell functions take an optional last parameter `dueDateFormat`
   (default DUE_DATE_FORMAT); the two render paths pass `element.dueDateFormat`. Existing calls without it are
   unchanged. No other change in this file.
c. ElementPropertiesPanel.tsx, standards-table Style section, after the Manufacturer checkbox, shown for BOTH layouts:
   a select labelled "Due Date format" (id `standards-due-date-format-<element id>`), options = the Task 2c list
   WITHOUT the '' entry; value `dueDateFormat ?? 'DD/MM/YYYY'`; choosing 'DD/MM/YYYY' writes `undefined`
   (absent = default, as showManufacturer does).

## Task 4 — tests (two new files)
src/services/pdf-renderers/__tests__/phase65a2RecordDateFormat.test.ts:
  - isRecordDateKey: true for the five; false for signerName, signerPosition, `record.approvedAtX`,
    `record.contextSnapshot.item.calibrationDateText`, `job.startDate`, '' and undefined.
  - full render (fake jsPDF): each of the five keys with 'MMMM D, YYYY' prints `October 5, 2026` from a Date, a
    Timestamp-like and '2026-10-05'; with 'DD/MM/YYYY' and with no dateFormat prints `05/10/2026` (unchanged).
  - 'MMMM D, YYYY' for the 1st of every month of 2026 prints `January 1, 2026` … `December 1, 2026` (all 12),
    and 25 Dec 2026 prints `December 25, 2026`.
  - the three cell functions: no format → `05/10/2026`; 'MMMM D, YYYY' → `October 5, 2026`; other cells of each row
    identical with and without the format.
  - renderStandardsTable, both layouts, `dueDateFormat` absent → the Due Date drawn is `05/10/2026`; set → `October 5, 2026`.
src/modules/pdf-template-builder/components/__tests__/phase65a2DateFormatControls.test.tsx:
  - a text element on `record.approvedAt` shows the Date Format select; choosing "Long date" calls onUpdate with
    `dateFormat: 'MMMM D, YYYY'`; the same on `record.reviewerSignature.signedDate`;
  - a text element on `record.reviewerSignature.signerName` shows NO Date Format select;
  - a text element on a discovery 'date' source still shows it, with the same option values and order as before
    (list them literally in the test, '' last);
  - standards table, certificate layout and data-record layout: the Due Date format select is present, shows
    DD/MM/YYYY when absent, choosing Long date writes 'MMMM D, YYYY', choosing DD/MM/YYYY writes undefined; it has
    no '' option.

## Task 5 — Report
Run the whole suite, `npx.cmd tsc --noEmit` and `npm.cmd run build` (one after another). Write
docs/PHASE_65A2_RESULT.md:
  1. pre-work output; test counts before and after (files / tests / failures, with the known RPC timeout named);
  2. the gate run (failing first) and the Task 1 type evidence with quoted lines;
  3. every file changed, with a one-line reason; `git status --short` before/after diff (only the 4 source files and
     the 2 new tests, plus this RESULT and the status row);
  4. confirmation that no existing test was edited;
  5. owner steps in Thai (see Done when) — exact Builder clicks, which option to choose ("Long date"), and that each
     Save makes a new template version while approved certificates keep their locked version;
  6. anything in this prompt that proved wrong.
Update docs/PHASE_65A_STATUS.md: row 65A2 → "Built, RESULT written" (nothing else in that file).

## Constraints
  - Touch ONLY: ElementPropertiesPanel.tsx, renderStandardsTable.ts, types.ts, pdfDataResolver.ts, the two new tests,
    the RESULT and the one status row. Anything else, stop and ask.
  - Do NOT edit pdfTemplateRenderer.ts, any script under scripts/, PdfTemplateBuilderCanvas.tsx, or any Job PDF path.
  - Do NOT change any default: absent dateFormat / dueDateFormat must print exactly as today.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch Firestore. Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- RESULT shows: gate failed first, then suite = baseline + the new tests only, no existing test edited, tsc 0, build 0,
  only the named files changed.
- Owner, on the dev server (`npm.cmd run dev`), PDF Templates → open "Crosshead Displacement ASTM E2309 Certificate"
  (do not Save during this check):
  1. click the Calibration Date value box → a **Date Format** box appears; the Request No. box shows none;
  2. click the Reference Standards table → a **Due Date format** box shows DD/MM/YYYY;
  3. close without saving; preview an existing record's certificate → it looks exactly as before.
  Then, when he chooses, he sets "Long date" on the date boxes and the Due Date format in the three templates
  (Force Certificate, Force Data Record, Crosshead Certificate) and Saves; a Draft preview shows "October 5, 2026"
  style dates.
