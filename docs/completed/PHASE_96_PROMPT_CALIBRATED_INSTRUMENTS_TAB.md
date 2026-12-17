# Phase 96 — Follow-up: "All calibrated" tab, and Completed-only due counts

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase edits `buildEquipmentRows`, which seven places call, and changes which jobs feed the due-date
counts on five screens. A wrong due count fails silently: the lab simply never calls a customer. The hard part
is keeping the two callers that must NOT change (Job-form instrument pick, Popup Lists) exactly as they are,
and extracting the instrument key without changing how rows are grouped. Stop and report, rather than work
around, if any existing test in `customerEquipmentHistory.test.ts` fails after Task 1.

## Context for a fresh session
Previous phase: docs/completed/PHASE_95E_CORRECTION_RESULT.md (docs only). Last phase that changed code:
docs/completed/PHASE_95D2_RESULT.md:442-444 — 353 files / 6456 tests, 0 failed; tsc 0; build 0.
No ADR governs this screen. Owner rulings were taken in the planner chat on 2026-12-11 (listed below).

Verified facts (planner read, 2026-12-11, HEAD 53b74df, branch feature/trace-ui):
- `src/pages/CustomerFollowUpPage.tsx` (166 lines) is one table: rows from `buildEquipmentRows(jobs, new Date())`
  filtered to `isLatest && (overdue || due-soon)` (:55-61). Contact fallback: customer document first, then the
  job's typed value (:102-104). Unlinked-customer note text (:116). Route `customers/follow-up` (src/App.tsx:143);
  opened from the Follow-up button (src/pages/CustomersPage.tsx:212-217).
- `src/services/customerEquipmentHistory.ts`: `CALIBRATION_INTERVAL_MONTHS = 12` (:10), `DUE_SOON_DAYS = 60` (:11);
  `buildEquipmentRows(jobs, today)` (:148) skips deleted / Void / Superseded jobs (:158) and keeps an item when it
  has a valid date, or when its job is Completed (no-date row) (:164-165). Group key = owner key + serial key +
  type key (:171-182); newest wins via `isNewer` (:238). `createdAtMs` (:128).
- Callers of `buildEquipmentRows` (grep, non-test):
  CustomerFollowUpPage.tsx:57, CustomersPage.tsx:30 (Instruments card + per-customer counts, :44-53),
  CustomerDetailPage.tsx:112, CustomerInstrumentPage.tsx:115, customerPortalService.ts:103,
  utils/instrumentPick.ts:38 (Job form instrument pick), components/MasterListsManagementModal.tsx:64 (Popup Lists).
- `Job.status` values: 'Pending' | 'Proceeding' | 'In Progress' | 'Completed' | 'Halt' | 'Superseded' | 'Void'
  (src/types/index.ts:229). `Customer` has `customerCode, name, contact, email?, phone?` (types/index.ts:138-162).
- Register: `CustomerInstrument` has `customerCode`, `serialKey`, and `name` = "Machine/Equipment Name"
  (src/services/customerInstrumentList.ts:34-61). All customers' register: `subscribeToAllCustomerInstruments`
  (src/services/customerInstrumentService.ts:91).
- Portal: the Cloud Function returns jobs with `status` (customerPortalService.ts toJob, ~:84); its existing tests
  use only Completed jobs (customerPortalService.test.ts:174-241).
- phase68eCustomerRegister.test.tsx renders CustomerDetailPage with `jobs: []` (:62-64), so the detail-page change
  does not touch its fixtures.

Owner rulings (2026-12-11):
- O1. New tab on the Follow-up page; the existing "due / overdue" tab opens first.
- O2. One row per instrument: its latest calibration (`isLatest`).
- O3. "Calibrated" = item in a **Completed** job only. Applies to: Follow-up (both tabs), Customers page
  (Instruments card and per-customer counts), Customer detail page, Customer instrument page, Customer portal.
  NOT to: Job-form instrument pick (instrumentPick.ts) and Popup Lists (MasterListsManagementModal.tsx).
- O4. Next due stays +12 calendar months (no change to the interval).
- O5. Columns: Customer code, Customer name, Calibration type (job item name), Machine name (register),
  Manufacturer, Model, Serial No., Certificate No., Calibration date, Next due, Contact person, Contact phone,
  Email, Job (link).
- O6. Default sort: calibration date, newest first; clicking the "Calibration date" or "Next due" header sorts
  by it and clicking again reverses.
- O7. Filters: search box, customer list, due-month range, calibration type.
- O8. No Export button in this phase (the Export review is the next phase).
- O9. Instrument in an open job (Pending, Proceeding, In Progress or Halt) shows a badge
  "Being recalibrated — <jobId> (<status>)", linking to that job.
- O10. Completed items with no calibration date: shown at the bottom of the new tab with a warning.
- O11. Jobs not linked to a customer: shown, with the existing note.

The problem: there is no screen that lists every calibrated instrument with its next due date, and the due counts
currently include items whose job is not finished (no certificate issued yet).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_96_PROMPT_CALIBRATED_INSTRUMENTS_TAB.md — this file
  - src/services/customerEquipmentHistory.ts — whole file (361 lines); Task 1 edits it
  - src/services/__tests__/customerEquipmentHistory.test.ts — read only; it guards grouping and must stay green
  - src/pages/CustomerFollowUpPage.tsx — whole file; Task 3 edits it
  - src/services/customerInstrumentList.ts:34-61 — the register fields
  - src/services/customerInstrumentService.ts:85-100 — subscribeToAllCustomerInstruments
  - src/components/__tests__/phase68eCustomerRegister.test.tsx — only its vi.mock block at the top, as the
    pattern for mocking useJobs and Firebase in a page test

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at 53b74df. Project root and dev
server folder: C:\Users\seela\Desktop\LIMS-New. Expected `git status --short`: 43
lines (41 + this prompt + docs/PHASE_96_STATUS.md). Worktrees: main + phase-75-email-code-login (prunable) —
leave it alone (CLAUDE.md RULE 6).

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_95E_CORRECTION_RESULT.md (docs only); counts carried
from docs/completed/PHASE_95D2_RESULT.md:442 — final 353 files / 6456 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_95E_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

(Planner ran the same check on 2026-12-11: empty.) If HEAD equals 53b74df AND that list is
empty: do NOT run the suite now; the baseline is 353 / 6456 / 0, tsc 0; say so in the RESULT
and show the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot
and npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — GATE: Completed-only option and the open-job lookup (nothing else starts until this passes)
Edit src/services/customerEquipmentHistory.ts only:
  a. Add an optional third parameter:
       buildEquipmentRows(jobs, today, options?: { completedOnly?: boolean })
     With completedOnly true, skip every job whose status is not 'Completed' (in the same
     place as the Void/Superseded skip, :158). Without it, behaviour is byte-for-byte unchanged.
  b. Extract the instrument identity used at :171-182 into one exported pure function, e.g.
       instrumentKeyOf(customerCode, customerName, serialNumber, itemName): string | null
     returning null when the serial key is empty (an item with no Serial No. is never matched).
     buildEquipmentRows must use it for every row with a serial; keep the existing unique key for
     empty serials. Grouping must not change.
  c. Add an exported pure function
       openJobsByInstrument(jobs): Map<string, { jobDocId: string; jobId: string; status: JobStatus }>
     keyed by instrumentKeyOf. Counts jobs with status Pending, Proceeding, In Progress or Halt,
     not isDeleted. Items with no serial are skipped. When several open jobs hold the same
     instrument, keep the one with the latest createdAt (use createdAtMs, :128).
New test file src/services/__tests__/phase96CalibratedInstruments.test.ts covering at least:
  - default call still returns a dated item from an 'In Progress' job (unchanged behaviour);
  - completedOnly drops it, for each of Pending / Proceeding / In Progress / Halt;
  - completedOnly: an older Completed calibration becomes isLatest when the newer one sits in an
    open job; Completed no-date rows are still returned;
  - instrumentKeyOf: same customer + serial + type -> same key; different type (Force vs Speed)
    -> different key; serial case/space differences -> same key; empty serial -> null;
  - openJobsByInstrument: ignores Completed, Void, Superseded and deleted jobs; picks the newest
    open job; empty serial not matched.
Run: npx vitest run src/services/__tests__/customerEquipmentHistory.test.ts src/services/__tests__/phase96CalibratedInstruments.test.ts
Both must pass, with customerEquipmentHistory.test.ts unmodified. Record the time and counts.

## Task 2 — The view builder (pure) and the badge
  a. New file src/services/calibratedInstrumentsView.ts (pure: no Firebase, no React, no clock).
     Input: rows from buildEquipmentRows(..., { completedOnly: true }), customers, register
     instruments, the openJobsByInstrument map. Output: one view row per `isLatest` row with:
     customerCode, customerName, calibrationType (row.equipmentName), machineName (register
     `name` matched on customerCode + serialKeyOf(serialNumber); '' when no match or unlinked),
     manufacturer, model, serialNumber, certificateNumber, calibrationDate, dueDate, contact /
     phone / email (customer document first, else the job's typed value — the same rule as
     CustomerFollowUpPage.tsx:102-104), jobDocId, jobId, openJob (or null), noDate flag.
     Also pure helpers for:
       - filter: search text (case-insensitive contains over customer code, customer name,
         machine name, calibration type, manufacturer, model, serial, certificate no.);
         customer code ('' = all); calibration type ('' = all); due month from / to as 'YYYY-MM',
         inclusive, either end optional — when either is set, no-date rows are excluded;
       - sort: key 'calibrationDate' | 'dueDate', direction 'asc' | 'desc'; default
         calibrationDate desc; ties by customer code then serial; no-date rows ALWAYS last.
     Add its tests to phase96CalibratedInstruments.test.ts.
  b. New file src/components/customers/OpenJobBadge.tsx: renders nothing for null, otherwise
     "Being recalibrated — <jobId> (<status>)" as a link to /jobs/<jobDocId>.

## Task 3 — The Follow-up page with two tabs
Edit src/pages/CustomerFollowUpPage.tsx:
  - Rows: buildEquipmentRows(jobs, new Date(), { completedOnly: true }); open jobs from
    openJobsByInstrument(jobs). Load the register with subscribeToAllCustomerInstruments.
  - Two tabs: "Due / overdue (N)" (opens first, every visit) and "All calibrated (M)".
  - Tab 1 keeps its current columns and wording; add OpenJobBadge under the Job link.
  - Tab 2 = new component src/components/customers/CalibratedInstrumentsTab.tsx: the filter bar
    (search box; customer select listing linked customers present in the rows; calibration type
    select from the distinct types in the rows; Due from / Due to month inputs; a Clear button),
    then the table with the O5 columns in that order, dates DD/MM/YYYY (formatDateDMY), clickable
    sort headers on Calibration date and Next due with an arrow showing the current direction,
    OpenJobBadge in the Job cell, phone as tel: and email as mailto: links (as tab 1 does),
    unlinked rows with the existing note text (CustomerFollowUpPage.tsx:116), no-date rows at the
    bottom with "No calibration date — open the job to fix it". Empty result: "No instruments
    match the filters". If the register fails to load, Machine name shows "—" and a one-line
    note above the table; the rest still works.
  - No Export button.

## Task 4 — Completed-only on the other agreed screens (one-line edits)
Pass { completedOnly: true } at exactly these calls, nothing else in those files:
  src/pages/CustomersPage.tsx:30, src/pages/CustomerDetailPage.tsx:112,
  src/pages/CustomerInstrumentPage.tsx:115, src/services/customerPortalService.ts:103.
Do NOT touch src/utils/instrumentPick.ts or src/components/MasterListsManagementModal.tsx.
Update the doc comment of customerPortalService.ts only if it states the old rule.
Page test: new file src/pages/__tests__/phase96FollowUpTabs.test.tsx (mock as in
phase68eCustomerRegister.test.tsx) proving: tab 1 is selected on load; an In Progress job's dated
item is in neither tab; tab 2 shows a Completed instrument with its register machine name; the
badge appears on a Completed instrument that also sits in a Halt job; no-date row is last;
clicking the Calibration date header reverses the order.

## Task 5 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 6 — Report
Write docs/PHASE_96_RESULT.md containing: pre-work output with HEAD, worktrees and the dev
server command line; the baseline (carried, with the empty change list, or run); the Task 1 gate
run (time, counts) before any Task 2 file existed; every file created or edited with line counts;
for each Task 4 file the exact diff (one line each expected); confirmation that instrumentPick.ts,
MasterListsManagementModal.tsx and every existing test file are unchanged (git diff --stat);
final vitest / tsc / build results; anything in this prompt found to be wrong.

## Constraints
  - Touch ONLY the files named above. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. No new chart or table library.
  - Do NOT change CALIBRATION_INTERVAL_MONTHS, DUE_SOON_DAYS, STATUS_LABELS or how rows group.
  - Do NOT change Firestore or Storage rules, Cloud Functions, or the route list in App.tsx.
  - Do NOT add any Export button or export code.
  - No window.alert / confirm / prompt.
  - Do not commit; the owner commits on his own timing.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. docs/PHASE_96_RESULT.md shows: gate passed before Task 2; final whole suite 0 failed, tsc 0, build 0;
   instrumentPick.ts, MasterListsManagementModal.tsx and all existing tests unchanged.
2. Planner Chrome check on the dev server (http://localhost:5173, read only): Customers → Follow-up opens on
   "Due / overdue"; "All calibrated" lists one row per instrument with the 14 columns, newest calibration first;
   both sort headers reverse the order; each filter narrows the list and Clear restores it; a job that is not
   Completed adds no row; any instrument in an open job carries the badge; the Customers page Instruments card
   and the customer detail page no longer count items from jobs that are not Completed (compare with the counts
   recorded before the phase).
3. No deploy needed to close (agreement 5): no rules change. Hosting waits for the end of the series.
