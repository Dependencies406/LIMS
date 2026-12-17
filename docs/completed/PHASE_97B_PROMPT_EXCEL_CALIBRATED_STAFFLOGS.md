# Phase 97B — Excel export for the "All calibrated" tab and Staff logs

## Model and effort
**Claude Opus 5.5 · Effort: High**
New pure builders plus targeted edits to three components that already have callers and tests. The hard
part is not the workbooks but two traps: (1) the existing test src/pages/__tests__/phase96FollowUpTabs.test.tsx
renders the Follow-up page WITHOUT an AuthProvider, and `useAuth()` throws outside one, so the "All calibrated"
tab must not call `useAuth`; (2) a staff log stores the job's Firestore document id, not the readable Job ID,
so it must be looked up, and nothing in a log may be silently dropped. Stop and report (do not work around) if
phase96FollowUpTabs.test.tsx cannot pass unchanged, or if any fact below is wrong.

## Context for a fresh session
Series STATUS: docs/PHASE_97A_STATUS.md (97A closed 2026-12-11; this is the next phase of the Export review).
Previous RESULT: docs/completed/PHASE_97A_RESULT.md — final 356 files / 6510 tests / 0 failed, tsc 0, build 0,
HEAD 53b74df on feature/trace-ui (RESULT :139-143). 97A recorded that `npx vitest run --reporter=dot` prints
the summary (RESULT :139-141).

Verified facts (planner read, 2026-12-11):
- Shared helpers from 97A, src/services/listExport/listWorkbook.ts: `ListColumn` {header, key, width, kind}
  :18-23 with kind 'text' | 'number' | 'date' :16; `addListSheet` :111; `buildTitleLines(TitleLinesInput)`
  :151-172 (companyName, listName, exportedAt, exportedBy, filterText, rowCount; returns string[]);
  `exportFileName(listName, date)` :175 -> `LIMS_${listName}_${yyyy-mm-dd}.xlsx`; `formatLocalDateTime` :147.
  A 'date' cell takes a 'yyyy-mm-dd' string or a Date (local calendar day) and writes any other value as
  text unchanged (`cellValueFor` :64-79). src/services/listExport/downloadWorkbook.ts — `downloadWorkbook`.
  Usage pattern to copy: src/pages/CustomersPage.tsx handleExportCustomers (:117-152), imports :21-26.
- "All calibrated" tab: src/components/customers/CalibratedInstrumentsTab.tsx. Props {rows, registerFailed}
  :27-31; filter state :38, sort state :39-40; `visible` = sortCalibratedRows(filterCalibratedRows(...)) :44-47;
  filter bar :83-141 (Clear button :138-140); register note :143-147; "Showing X of Y" :150; table headers
  (14) :156-171; cell rules :174-235 (unlinked row: code '—' + note "Not linked to a customer — open the job
  and choose the customer"; no-date row: "No calibration date — open the job to fix it"; Machine name '—'
  when registerFailed; badge via OpenJobBadge). It does NOT import useAuth or useToast today.
  Row type `CalibratedInstrumentRow` src/services/calibratedInstrumentsView.ts:17-41 (calibrationDate /
  dueDate are 'YYYY-MM-DD' or ''; openJob: OpenJobRef | null; noDate). `CalibratedFilter` {search,
  customerCode, calibrationType, dueFrom, dueTo} :104-114, EMPTY_CALIBRATED_FILTER :115-121 (month values 'YYYY-MM'); `CalibratedSortKey`
  'calibrationDate' | 'dueDate' :189, `SortDirection` 'asc' | 'desc' :190 (calibratedInstrumentsView.ts).
  `OpenJobRef` {jobDocId, jobId, status} src/services/customerEquipmentHistory.ts:277-281.
  The tab is rendered by src/pages/CustomerFollowUpPage.tsx:137 (`rows={calibrated}`).
- Existing tests that touch this tab: src/pages/__tests__/phase96FollowUpTabs.test.tsx renders
  `<MemoryRouter><CustomerFollowUpPage /></MemoryRouter>` (:112-118) with NO AuthProvider, mocks
  '../../services/firebase' with only db / collection / query / orderBy / onSnapshot (:26-35), mocks useJobs
  :108 and useToast :110-111 (STABLE_TOAST = { success, error }). src/services/__tests__/phase96CalibratedInstruments.test.ts (pure).
  `useAuth` throws "useAuth must be used within an AuthProvider" (src/contexts/AuthContext.tsx:29-35).
- Staff logs today: src/services/jobLoggingService.ts — `getStaffLogs(staffId)` :97-118 reads
  staffLogs/{staffId}/actions ordered by timestamp desc and returns JobActionLog {id, jobId, action,
  performedBy, performedByName, userName, userEmail, timestamp: Date, details?}; `exportStaffLogsToText`
  :120-139 (plain text). JobActionLog type src/types/index.ts:295-307.
  Writers: src/components/JobAssignmentModal.tsx :139-161 — action 'assigned' {expectedFinishDate},
  'expected_finish_date_set' {expectedFinishDate}, 'unassigned' {reassignedTo: <uid>}; the jobId argument
  is `job.id` (the Firestore document id), and userName / userEmail are the person who did it (buildActor
  :13-17). `Job.expectedFinishDate?: string` src/types/index.ts:248.
- Export buttons: src/pages/StaffPage.tsx PerformanceTab :570-650 — handleExport :588-601 (.txt download),
  button "Export Logs" :625-629 shown when `isAdmin || canExportLogs`; StaffPage (:851) has useAuth
  (currentUser, isAdmin) :852. src/pages/StaffPerformanceDashboard.tsx (route /staff-performance, App.tsx:155;
  no menu link) — handleExportLogs(staffId) :36-56, per-row button "Export" :190-197 with item.staffName
  :162; it already calls useAuth() for isAdmin :10. Both pages are only stubbed in other tests
  (phase77WorkEntryPage.test.tsx:55, phase80i1TemplateVerificationPage.test.tsx:107).
- Lookups: `jobService.getAllJobs(includeDeleted = false)` src/services/jobService.ts:140-163 (Job.id = doc id,
  Job.jobId = readable id); `userService.getAllUsers()` src/services/userService.ts:151;
  `userService.getUserById(uid)` :197-215; `staffDisplayName(u)` src/utils/jobDashboardStats.ts:121-125;
  `getCompanyInfo()` src/services/companyInfoService.ts:43; `auth` exported by src/services/firebase.ts:54.

The problem: the "All calibrated" tab has no export (Phase 96 ruling O8 deferred it), and Staff logs download
as a .txt dump with internal ids and raw JSON.

## Owner rulings for 97B (2026-12-11, choices)
- R1 "All calibrated" export = the rows on screen (current filters and order), the 14 on-screen columns plus
  an "Open job" column; no-date rows say "No calibration date".
- R2 Staff logs: BOTH buttons (Staff page > Performance tab "Export Logs", and /staff-performance "Export")
  produce the same Excel file instead of .txt.
- R3 Staff logs are readable: date, time, action in words, the real Job ID and customer, expected finish date,
  reassigned-to name, who did it; nothing dropped.
- R4 One staff member per file, as today (no all-staff file).
- R5 The five statements (goal, acceptance, scope, blast radius, not doing) agreed, including: "Exported by"
  on the tab is looked up at click time (not useAuth); if jobs / users cannot be loaded the log file is still
  made with the stored values and a title line saying so; no Due / overdue export; jobLoggingService.ts and
  the 97A files are not edited.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_97B_PROMPT_EXCEL_CALIBRATED_STAFFLOGS.md — this file
  - src/services/listExport/listWorkbook.ts and customersWorkbook.ts — helpers and pattern to reuse (do not edit)
  - src/services/calibratedInstrumentsView.ts :17-41 and the CalibratedFilter / sort types — row and filter shapes (do not edit)
  - src/components/customers/CalibratedInstrumentsTab.tsx — to edit
  - src/pages/__tests__/phase96FollowUpTabs.test.tsx :20-120 — what the tab must keep working with (do not edit)
  - src/services/jobLoggingService.ts :97-118 — log shape (do not edit)
  - src/pages/StaffPage.tsx :570-630 and src/pages/StaffPerformanceDashboard.tsx :1-60, :185-200 — to edit
  - src/services/__tests__/phase97aListExport.test.ts — how 97A reads a workbook back (do not edit)

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df (uncommitted work of series 95, phase 96 and 97A is present; leave it).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_97A_RESULT.md — final 356 files / 6510 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_97A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is 356 / 6510 / 0;
say so in the RESULT and show the empty list. Otherwise report the list, then run
npx vitest run --reporter=dot and npx tsc --noEmit once and record those counts as the baseline.
(The planner saw that file's time as 15:28:43 local on 2026-12-11, i.e. after the 97A gate/final runs.)

## Task 1 — GATE: pure workbook builders + tests (nothing else starts until this passes)
Pure code only (no React, no Firestore, no clock, no DOM). Reuse listWorkbook.ts; do not edit it.

1a. src/services/listExport/calibratedWorkbook.ts
  - CALIBRATED_COLUMNS, in this order (header -> value; '' replaces the screen's '—'):
      Customer code   -> row.customerCode, or 'Not linked to a customer' when it is ''
      Customer name   -> row.customerName
      Calibration type, Machine name (registerFailed -> ''), Manufacturer, Model, Serial No., Certificate No.
      Calibration date (date) -> row.calibrationDate, or 'No calibration date' when row.noDate
      Next due (date) -> row.dueDate
      Contact person, Contact phone, Email
      Job             -> row.jobId
      Open job        -> `${openJob.jobId} (${openJob.status})`, '' when null
  - calibratedFilterText(filter): the applied parts joined with ' · ' — `Search "<search>"` (search trimmed,
    non-empty), `Customer <code>`, `Type <type>`, `Due from <YYYY-MM>`, `Due to <YYYY-MM>`; '' when none.
  - calibratedOrderLine(sortKey, direction): 'Order: Calibration date, newest first' | '... oldest first' |
    'Order: Next due, soonest first' | '... latest first', then '; rows with no calibration date last'.
  - buildCalibratedWorkbook({ rows, registerFailed, title: string[] }) -> one sheet "All calibrated", rows in
    the given order. The caller builds `title` = buildTitleLines(...) + [orderLine] + (registerFailed ?
    ['Machine name not available (the instrument register could not be loaded)'] : []).

1b. src/services/listExport/staffLogsWorkbook.ts
  - STAFF_LOG_ACTION_LABELS: assigned -> 'Assigned'; expected_finish_date_set -> 'Expected finish date set';
    unassigned -> 'Unassigned (moved to another person)'. Any other action: the stored text unchanged.
  - buildStaffLogsWorkbook({ logs: JobActionLog[], jobs: Job[] | null, users: User[] | null, title: string[] })
    -> one sheet "Staff logs", one row per log in the given order, columns:
      Date (date)       -> log.timestamp (its local calendar day)
      Time              -> 'HH:mm' of log.timestamp, local time
      Action            -> label as above
      Job ID            -> the job whose `id` equals log.jobId -> job.jobId; else the stored log.jobId
      Customer code, Customer name -> from that job (customerName '' when absent); '' when not found
      Expected finish date (date) -> details.expectedFinishDate ('' when absent)
      Reassigned to     -> details.reassignedTo matched to users by uid -> staffDisplayName; else the stored value; '' when absent
      Done by           -> log.userName, else log.performedByName, else ''
      Done by email     -> log.userEmail ?? ''
      Other details     -> JSON.stringify of details WITHOUT the keys expectedFinishDate and reassignedTo;
                           '' when nothing is left (so no stored detail is ever dropped)
  - staffLogsNotes(jobs, users): title lines to add — 'Job details not available (stored job ids shown)'
    when jobs is null; 'Staff names not available (stored ids shown)' when users is null.
  - staffLogsFileName(staffName, uid, date): exportFileName(`StaffLogs_${safe}`, date) where safe = staffName
    with every character that is not a letter (any language), digit, '-' or '_' replaced by '_' (use a Unicode
    regex /[^\p{L}\p{N}_-]/gu); when that is empty, use the uid.

1c. Tests: src/services/__tests__/phase97bListExport.test.ts. Write each workbook to a buffer, load it back with
    ExcelJS, and assert: sheet name; title lines (including the order line and the register note); header texts
    and order; row count and row order equal to the input; Thai text unchanged (e.g. 'บริษัท ทดสอบ จำกัด');
    '2027-01-31' reads back as a date shown 31/01/2027; unlinked row -> 'Not linked to a customer'; no-date row
    -> 'No calibration date' as text and an empty Next due; registerFailed -> empty Machine name; open job text;
    calibratedFilterText for none / all five parts; calibratedOrderLine for all four cases. Staff logs: the three
    labels and an unknown action unchanged; Job ID resolved from a job doc id and left raw when not found;
    jobs = null and users = null -> raw values + both note lines; reassignedTo resolved to a name; Other
    details keeps an extra key and is '' for the known keys only; Date / Time from a Date built with local
    components (e.g. new Date(2026, 11, 11, 9, 5)) -> 11/12/2026 and '09:05'; staffLogsFileName with a Thai
    name, a name with '/' and an empty name.
Run only this test file. Record the pass and the time in the RESULT. Do not start Task 2 until it passes.

## Task 2 — wire the "All calibrated" tab (targeted edit of CalibratedInstrumentsTab.tsx only)
  - Add a button '📥 Export Excel' in the filter bar after Clear (:138-140); disabled while exporting and when
    `visible` is empty.
  - Do NOT call useAuth (see the trap in "Model and effort"). On click: exportedBy = look up the signed-in user
    at click time: `auth.currentUser?.uid` (src/services/firebase.ts:54) -> userService.getUserById(uid) ->
    staffDisplayName; any failure or no uid -> ''. Confirm in AuthContext.tsx:42-70 that the app's current user
    is the users/{uid} document of the Firebase auth uid before relying on this; if it is not, STOP and report.
  - companyName = (await getCompanyInfo())?.companyName ?? '' (a failure -> '' and continue).
  - title = buildTitleLines({ companyName, listName: 'All calibrated instruments', exportedAt, exportedBy,
    filterText: calibratedFilterText(filter), rowCount: visible.length }) + order line + register note (1a).
  - Build from `visible` (exactly what the table shows), download with
    exportFileName('AllCalibrated', exportedAt). Toasts via useToast: success 'All calibrated exported to Excel';
    failure 'Failed to export' (console.error the cause).
  - Do not change filtering, sorting, the table, the props or CustomerFollowUpPage.tsx.
  - phase96FollowUpTabs.test.tsx must pass UNCHANGED. If it cannot, STOP and report why; do not edit it.

## Task 3 — wire both Staff logs buttons (targeted edits)
  - Shared click logic (write it once, e.g. src/services/listExport/exportStaffLogs.ts — not pure, may call
    services): exportStaffLogs({ staffId, staffName, exportedBy }):
      logs = await jobLoggingService.getStaffLogs(staffId)  (failure -> throw; the page shows its error toast, no file)
      jobs = await jobService.getAllJobs(true) (deleted jobs included so old logs resolve), failure -> null
      users = await userService.getAllUsers(), failure -> null
      companyName as in Task 2
      title = buildTitleLines({ companyName, listName: `Staff logs — ${staffName}`, exportedAt, exportedBy,
              filterText: '', rowCount: logs.length }) + ['Order: newest first'] + staffLogsNotes(jobs, users)
      download with staffLogsFileName(staffName, staffId, exportedAt)
  - StaffPage.tsx PerformanceTab handleExport (:588-601): call exportStaffLogs with staff.uid,
    staffDisplayName(staff), exportedBy = the current user's staffDisplayName (pass currentUser down from
    StaffDetailView / StaffPage, which already have it, or call useAuth in PerformanceTab — StaffPage is
    always inside the AuthProvider; say which in the RESULT). Button label 'Export Logs (Excel)'.
    Toasts: 'Logs exported to Excel' / keep 'Export failed.'.
  - StaffPerformanceDashboard.tsx handleExportLogs (:36-56): same call with item.staffName (pass it from the
    button :192, falling back to the staffId when empty) and exportedBy from useAuth().currentUser
    (staffDisplayName, else ''). Toasts: 'Staff logs exported to Excel' / keep 'Failed to export staff logs'.
  - Remove only the .txt Blob code in those two handlers. Do NOT edit jobLoggingService.ts —
    exportStaffLogsToText simply stops being called; report that it now has no callers.

## Task 4 — Final checks
    npx vitest run --reporter=dot      (whole suite — always)
    npx tsc --noEmit                   (always)
    npm run build                      (required — three existing components are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_97B_RESULT.md containing: pre-work output with HEAD and full paths; the baseline (run, or
carried with the empty change list shown); the Task 1 gate run (file, counts, time) and that it ran before the
Task 2/3 files were edited (mtimes); every file created / edited with line ranges; the AuthContext finding
(Task 2) and how exportedBy is obtained on each page (Task 3); that phase96FollowUpTabs.test.tsx is unchanged
and passed; that exportStaffLogsToText has no callers left (show the grep); final counts for vitest, tsc,
build with exit codes; anything in this prompt that turned out to be wrong.

## Constraints
  - Touch ONLY: the new files under src/services/listExport/ (calibratedWorkbook.ts, staffLogsWorkbook.ts,
    exportStaffLogs.ts), the new test file, CalibratedInstrumentsTab.tsx, StaffPage.tsx,
    StaffPerformanceDashboard.tsx, and docs/PHASE_97B_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT edit listWorkbook.ts, customersWorkbook.ts, jobsWorkbook.ts,
    downloadWorkbook.ts, calibratedInstrumentsView.ts, CustomerFollowUpPage.tsx, OpenJobBadge.tsx,
    jobLoggingService.ts, AuthContext.tsx, JobAssignmentModal.tsx, or any other export.
  - No Export on the "Due / overdue" tab. No all-staff log file.
  - Do NOT delete any file. Do NOT touch Firestore / Storage rules. No deploy.
  - No window.alert / confirm / prompt. LF line endings in new files.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. Claude Code's RESULT shows the Task 1 gate passed before the components were edited,
   phase96FollowUpTabs.test.tsx unchanged and passing, and the final run 0 failed with tsc 0 and build 0.
2. Planner VERIFY on disk: only the named files changed; jobLoggingService.ts, the 97A files,
   CustomerFollowUpPage.tsx and every existing test untouched.
3. Planner Chrome check (dev server http://localhost:5173, read only): Customers > Follow-up > "All calibrated"
   -> with one filter set -> "Export Excel" gives the success toast and no console error; Staff > a staff member
   > Performance > "Export Logs (Excel)" and /staff-performance > "Export" each give the success toast and no
   console error.
4. Owner opens the downloaded files in Excel once: Thai text reads correctly; the All calibrated rows match the
   filtered screen (count and first rows); the Staff logs show real Job IDs and readable actions.
