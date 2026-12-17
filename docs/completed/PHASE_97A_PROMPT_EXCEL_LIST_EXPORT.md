# Phase 97A — Excel export for Customers and Jobs (shared list-workbook builder)

## Model and effort
**Claude Opus 5.5 · Effort: High**
New pure code plus targeted edits to two pages that already have callers and tests. The hard part is not
the workbook itself but keeping it honest: the Summary sheet must show exactly the numbers the Jobs
Overview tab shows, and date-only values must not shift by a day in Excel. Stop and report (do not work
around) if the Summary cannot be fed from the same `computeJobDashboardStats` / `computeJobTatStats`
output the Overview uses, or if any fact below is wrong.

## Context for a fresh session
Series STATUS: docs/PHASE_96_STATUS.md (Phase 96 closed 2026-12-11; this is the "Export review" next phase).
Previous RESULT: docs/completed/PHASE_96_RESULT.md — final 355 files / 6498 tests / 0 failed, tsc 0, build 0,
HEAD 53b74df on feature/trace-ui (RESULT :133-141).

Verified facts (planner read, 2026-12-11):
- `src/services/exportService.ts` writes Customers and Jobs as CSV with NO byte-order mark
  (`downloadFile` :45-53, `exportJobsToCSV` :57-91, `exportCustomersToCSV` :96-120), headers are code names
  (`customerCode`, `jobId`), and `generateSummaryReport` :244-302 counts only Pending / In Progress /
  Completed while its total includes Void / Superseded.
- CustomersPage: `handleExportCustomers` :109-116 calls `exportService.exportCustomersToCSV(filteredCustomers)`;
  `filteredCustomers` :119-124 (search on name / code / contact); Export button :220-226; per-customer
  counts `countsByCustomer` :45-53 (Map customerCode -> CustomerEquipmentSummary), passed as
  `calibrationCounts` only when `jobsError` is falsy :56-59; list headers in
  src/components/customers/CustomerListView.tsx :51-76 (Code, Name, Instruments, Due ≤ {DUE_SOON_DAYS} days,
  Overdue, Contact, Created); cells read `.total`, `.dueSoon`, `.overdue` :93-99.
  `DUE_SOON_DAYS = 60` at src/services/customerEquipmentHistory.ts:11.
- JobsPage: `handleExport` :134-147 ('csv' | 'summary'); Export dropdown :320-345 (`showExportMenu` :43);
  `filteredJobs` :150-167 (search on jobId / title / customerCode / customerName, status filter, sorted by
  the number at the end of jobId, newest first); Overview stats from ALL jobs :193-212
  (`computeJobDashboardStats({ jobs, customers, users: dashboardUsers, equipmentTypes: dashboardTypes,
  today })`, `computeJobTatStats({ jobs, users: dashboardUsers })`).
  `dashboardUsers` / `dashboardTypes` are loaded ONLY when the Overview tab is opened (useEffect around
  :64-80: `userService.getAllUsers()` -> setDashboardUsers :69, `certificateNumberConfigService.getAllConfigs()`
  -> setDashboardTypes :76, guarded by `dashboardLoadStarted`).
- src/utils/jobDashboardStats.ts: `JobDashboardStats` :62-75 (totals, byStatus, byStaff, byMonth,
  byCustomer, byEquipmentType); `DASHBOARD_LABELS` :86-97; Void / Superseded excluded :100;
  received date = `startDate` (:15, :208-217); staff resolved with `matchUserFromAssignedStaffValue`
  (src/services/userService.ts:52) + `staffDisplayName` :121-125 (fallback: the raw value) :184-200.
  src/utils/jobTatStats.ts: `JobTatStats` :53-56 (overall + byStaff), figures :25-51.
  Overview section titles: src/components/jobs/JobDashboardView.tsx :98, :195-208.
- Job fields: src/types/index.ts :231-268 (title, status, customerCode, customerName?, assignedStaff?,
  equipment[], startDate?, appointmentDate?, completedDate?, poNumber?, comments?, createdAt).
  Job item (Equipment) fields :105-133 (no?, name, manufacturer, model, serialNumber, assetTag?,
  calibrationPoint, calibrationMethods, accessories, machineLocation, remark, calibrationDate?, unit?,
  resolution?, certificateNumber?, equipmentTypeId?). Customer :138-160 (customerCode, name, contact,
  address, email?, phone? = contact phone, officePhone?, taxId?, isActive?, createdAt — converted with
  `firestoreToDate` in customerService.ts :51/:79).
- Company name: `getCompanyInfo()` src/services/companyInfoService.ts:43 (returns CompanyInfo | null;
  `.companyName` is used the same way in src/services/excelRecorder/excelRecorderWorkbook.ts:545).
- Current user: `useAuth().currentUser` (src/contexts/AuthContext.tsx:18-25).
- ExcelJS ^4.4.0 is already a dependency (package.json:31); the formatted pattern to follow is
  src/services/documentIndexExcelExportService.ts (header fill, frozen header, autoFilter, borders).
  Existing ExcelJS round-trip tests: src/services/__tests__/phase95bExcelRecorderWorkbook.test.ts.

The problem: the two list exports are CSV without a BOM (Thai text is expected to be garbled when the file
is double-clicked into Excel — not tested by the planner), with code-name headers and missing columns, and
the Summary report counts statuses differently from the Overview tab.

## Owner rulings for 97A (2026-12-11, choices)
- P1 List exports become formatted Excel (.xlsx), like Document Index.
- P2 Equipment Control CSV/PDF, Usage log CSV/PDF, Equipment datasheet PDF and Document Index Excel: not touched.
- P3 Jobs Summary is rebuilt as an Excel sheet with the same rules and numbers as the Overview tab.
- P4 Staff logs become a readable Excel file — in 97B, not here.
- P5 Split: 97A = shared builder + Customers + Jobs (Jobs, Items, Summary); 97B = Follow-up "All calibrated" tab + Staff logs.
- P6 One Jobs file with three sheets: Jobs, Items, Summary.
- P7 Rows exported = what is on screen (current search / filter / order). Summary = all jobs, as the Overview.
- P8 English headers named as on screen, plus a title block saying where the data came from.
- P9 The five statements (goal, acceptance, scope, blast radius, not doing) agreed, including the column lists below.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_97A_PROMPT_EXCEL_LIST_EXPORT.md — this file
  - src/services/documentIndexExcelExportService.ts — styling pattern to follow (do not edit)
  - src/utils/jobDashboardStats.ts, src/utils/jobTatStats.ts — types and labels the Summary must use (do not edit)
  - src/pages/CustomersPage.tsx :25-60, :100-130, :215-230 — to edit
  - src/pages/JobsPage.tsx :36-80, :130-215, :315-350 — to edit
  - src/services/__tests__/phase95bExcelRecorderWorkbook.test.ts — how existing tests read an ExcelJS buffer back

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df (uncommitted work of series 95 and phase 96 is present; leave it).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_96_RESULT.md — final 355 files / 6498 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_96_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is 355 / 6498 / 0;
say so in the RESULT and show the empty list. Otherwise report the list, then run
npx vitest run --reporter=dot and npx tsc --noEmit once and record those counts as the baseline.
(Note: the RESULT file was moved into docs/completed/ at closing; if its LastWriteTime looks like the move
time rather than the phase-96 finish time, say so and use the earlier of the two times you can justify.)

## Task 1 — GATE: pure workbook builders + tests (nothing else starts until this passes)
Create a new folder src/services/listExport/ with pure code (no React, no Firestore, no clock, no DOM):

1a. listWorkbook.ts — shared helpers:
  - addListSheet(workbook, { sheetName, titleLines: string[], columns: {header, key, width, kind}[],
    rows: Record<string, unknown>[] }) where kind is 'text' | 'number' | 'date'.
    Layout: titleLines on rows 1..n (first line bold), one blank row, then the header row, then data.
    Header row styled like documentIndexExcelExportService.ts (bold white on FF4472C4, centered, wrap),
    frozen at the header row, autoFilter over the header row, thin borders on table cells.
  - Date cells: input is either a 'yyyy-mm-dd' string or a Date. Write a JS Date built with
    Date.UTC(y, m - 1, d) and numFmt 'dd/mm/yyyy', so Excel shows the same calendar day on any PC.
    A Date input uses its LOCAL calendar day (getFullYear / getMonth / getDate). Anything else that is
    not a valid date (e.g. free text, '') is written as plain text unchanged, never dropped, never guessed.
  - number: written as a number; null / undefined -> empty cell.
  - text: written as a string ('' for null / undefined); values are not trimmed or reformatted.
  - buildTitleLines({ companyName, listName, exportedAt: Date, exportedBy, filterText, rowCount }):
      line 1: companyName ('' when null)
      line 2: `${listName} — exported ${dd/mm/yyyy HH:mm}` (local time)
      line 3: `Exported by: ${exportedBy}`
      line 4: `Filter: ${filterText}` ('none' when nothing is applied)
      line 5: `Rows: ${rowCount}`
  - exportFileName(listName, date) -> `LIMS_${listName}_${yyyy-mm-dd}.xlsx` (local date).

1b. customersWorkbook.ts — buildCustomersWorkbook({ customers, counts?: Map<code, {total, dueSoon, overdue}>,
    dueSoonDays, title }) -> ExcelJS.Workbook, one sheet "Customers", rows in the given order, columns:
    Code, Name, Instruments, Due ≤ {dueSoonDays} days, Overdue, Contact, Contact phone, Email, Office phone,
    Tax ID, Address, Active (Yes / No; blank when isActive is undefined), Created (date).
    When counts is undefined, the three count columns are empty and one extra title line says
    'Instrument counts not available'.

1c. jobsWorkbook.ts — buildJobsWorkbook({ jobs, customers, users, equipmentTypes, dashboard: JobDashboardStats,
    tat: JobTatStats, title, summaryTitle }) -> three sheets, in this order:
    - "Jobs": one row per job in the given order. Columns: Job ID, Title, Customer code, Customer name
      (job.customerName, else the name from `customers`, else ''), Status, Items (equipment length),
      Assigned staff (resolved exactly as jobDashboardStats.ts :184-200 does: matchUserFromAssignedStaffValue
      + staffDisplayName, else the raw value, '' when blank), PO No., Received date (startDate), Appointment
      date, Completed date, Created (createdAt), Comments.
    - "Items": one row per equipment item of those jobs, same job order, item order as stored. Columns:
      Job ID, Customer code, Job status, No. (item.no, else its 1-based position), Equipment type (name from
      equipmentTypes by equipmentTypeId; DASHBOARD_LABELS.typeNotSet when unset;
      DASHBOARD_LABELS.unknownType(id) when not found), Name, Manufacturer, Model, Serial No., Asset tag,
      Calibration point, Calibration method, Calibration date, Certificate No., Resolution, Unit, Location
      (machineLocation), Remark.
    - "Summary": built ONLY from the `dashboard` and `tat` objects passed in (do not recompute anything).
      Its title block uses summaryTitle and adds the line
      'From all jobs; ignores the search box and the status filter; Void and Superseded are not counted
      (same as the Overview tab).' Then blocks, each with a bold heading row equal to the Overview section
      title (JobDashboardView.tsx :98, :195-208) and a small table:
        Totals (counted jobs, excluded, items, instruments) · Jobs by status (label, count) ·
        Jobs per staff member (label, jobs, open) · Turnaround time (overall figures, then per staff:
        label, jobs, avg TAT days, on time, late, on-time %) · Jobs per month (received date) (12 rows, then
        Earlier, Later, No received date) · Jobs per customer (label, count) ·
        Items per equipment type (label, items, instruments).
      null averages / percents -> empty cell (not 0).

1d. Tests: src/services/__tests__/phase97aListExport.test.ts. Write the workbook to a buffer, load it back
    with ExcelJS, and assert: sheet names and order; title lines; header texts and order; row counts;
    a Thai string survives unchanged (e.g. 'บริษัท ทดสอบ จำกัด'); '2026-01-31' reads back as a date that
    displays 31/01/2026 (check the stored UTC date and numFmt); 'not a date' stays text; counts undefined ->
    empty cells + the note line; unknown / unset equipment type labels; assigned staff resolution
    (matched user -> display name, unmatched -> raw); and that EVERY number in the Summary sheet equals
    the corresponding field of a JobDashboardStats / JobTatStats built by calling computeJobDashboardStats
    and computeJobTatStats on the same fixture jobs (include Void, Superseded and Halt jobs in the fixture).
Run only this test file. Record the pass and the time in the RESULT. Do not start Task 2 until it passes.

## Task 2 — browser download helper
src/services/listExport/downloadWorkbook.ts: downloadWorkbook(workbook, fileName) — writeBuffer -> Blob
(type application/vnd.openxmlformats-officedocument.spreadsheetml.sheet) -> anchor click -> revokeObjectURL,
as documentIndexExcelExportService.ts does. No other logic here.

## Task 3 — wire the two pages (targeted edits only)
3a. CustomersPage.tsx: handleExportCustomers becomes async: getCompanyInfo() (a failure -> companyName ''
    and continue), build with filteredCustomers in the order the list shows them (confirm the list view does
    not re-sort; if it does, use that same order and say how in the RESULT), counts = calibrationCounts
    (undefined when jobsError), dueSoonDays = DUE_SOON_DAYS, exportedBy = staffDisplayName(currentUser)
    (else ''), filterText = `Search "${searchTerm}"` when the search box is not empty. Toast text
    'Customers exported to Excel'. Button label '📥 Export Excel'; disabled while exporting.
3b. JobsPage.tsx: replace the Export dropdown with one button '📥 Export Excel' (disabled while exporting).
    On click: make sure users and equipment types are loaded — reuse the existing load (same services, same
    `dashboardLoadStarted` guard) if the Overview has not loaded them yet, and wait for them; if either load
    fails, show an error toast and do NOT produce a file. Then compute dashboard / tat with the SAME calls
    and inputs as :193-212 (all jobs, customers, today = new Date()) and pass them in. Jobs and Items come
    from filteredJobs. filterText: search term and status filter when set (e.g. `Search "abc" · Status Halt`).
    Remove handleExport's 'csv' | 'summary' branches and the showExportMenu state only if nothing else uses
    them. Do not change the tabs, filters or list views.
Do not edit exportService.ts — its customer / job / summary functions simply stop being called.

## Task 4 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — two existing pages are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_97A_RESULT.md containing: pre-work output with HEAD and full paths; the baseline (run, or
carried with the empty change list shown); the Task 1 gate run (file, counts, time) and that it ran before
Task 2/3 files existed (mtimes); every file created / edited with line ranges; the Customers order finding
(3a); how the Jobs export waits for users / types (3b); final counts for vitest, tsc, build with exit codes;
anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: new files under src/services/listExport/, the new test file, CustomersPage.tsx,
    JobsPage.tsx, and docs/PHASE_97A_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT edit exportService.ts, documentIndexExcelExportService.ts,
    jobDashboardStats.ts, jobTatStats.ts, JobDashboardView.tsx, CustomerListView.tsx or any equipment /
    usage-log / document-index export.
  - Do NOT delete any file. Do NOT touch Firestore / Storage rules. No deploy.
  - No window.alert / confirm / prompt. LF line endings in new files.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. Claude Code's RESULT shows the Task 1 gate passed before the pages were edited, and the final run is
   0 failed with tsc 0 and build 0.
2. Planner VERIFY on disk: only the named files changed; exportService.ts and the other listed files untouched.
3. Planner Chrome check (dev server http://localhost:5173, read only): Customers -> "Export Excel" and
   Jobs -> "Export Excel" each give the success toast and no console error; the Jobs Overview numbers are
   noted for the owner's comparison.
4. Owner opens both downloaded files in Excel once: Thai text reads correctly; Customers has one sheet;
   Jobs has Jobs, Items and Summary; the Summary numbers match the Jobs Overview tab.
