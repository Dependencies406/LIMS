# Phase 44 — Customer equipment history and recalibration dashboard

## Model and effort
**Claude Sonnet 5 · Effort: High**

The shape is settled and every rule is stated below; the work is one pure module, two
small UI pieces and three one-line wiring edits. The only silent-failure risk is the
date arithmetic (a wrong due date looks perfectly plausible on screen), so it is a
pure function proven by fixed-date tests in Task 1 before any UI is built.
STOP rather than work around it if: the branch is not the expected one, `Equipment`
no longer carries `serialNumber` / `calibrationDate` / `certificateNumber`, or a job's
`customerCode` is not the customer document id.

## Context for a fresh session
Previous phase: `docs/PHASE_43_RESULT.md` (read-only audit; nothing to carry over).

Verified facts (read 2026-09-28 from `C:\Users\seela\Desktop\LIMS-New`; locate each by
its content and report the line you actually find):
- `src/types/index.ts:103-133` — `Equipment` (one item inside a job) has `name`,
  `manufacturer`, `model`, `serialNumber`, `assetTag?`, `calibrationDate?`,
  `certificateNumber?`, `id`.
- `src/types/index.ts:207` — `JobStatus` includes `'Superseded'` and `'Void'`.
- `src/types/index.ts:209-246` — `Job` has `customerCode`, `customerName?`,
  `equipment: Equipment[]`, job-level `certificateNumber?`, `isDeleted?`.
- `src/components/JobModal.tsx:2968-2972` — item `calibrationDate` comes from
  `<input type="date">`, i.e. a `YYYY-MM-DD` string.
- `src/services/customerService.ts:47` — the customer document id IS the customer code;
  jobs join to customers by `job.customerCode`.
- `src/services/jobService.ts:65-100` — `subscribeToJobs` streams all jobs, already
  excluding `isDeleted`. `src/hooks/useJobs.tsx` wraps it.
- `src/utils/dateUtils.ts` — `parseDateStringAsLocal()` (returns `Invalid Date` for
  anything not `YYYY-MM-DD`) and `toDateOnlyString()`. Use these; do NOT use
  `new Date('YYYY-MM-DD')` (UTC off-by-one).
- `src/App.tsx:104` — route `jobs/:jobId` (the Firestore document id) opens a job.
  `src/App.tsx:111` — route `customers`.
- `src/pages/CustomersPage.tsx:179` — `{/* Stats */}` block (3 cards);
  `:203` `{/* Customers List */}`; `:217,224,231` every view's `onCustomerClick` opens
  the edit modal. The card/grid/list views ignore `onEdit`, so today clicking a
  customer can only edit it.
- `src/utils/pageHeaderFromRoute.ts:32` — only the exact path `/customers` gets the
  "Customers" top-bar label; `/customers/<code>` would fall through to "LIMS".
- `firestore.rules` — jobs readable by any signed-in user; customers public-read.
  No rules change is needed.
- Branch last reported as `feature/trace-ui` with uncommitted work
  (`docs/PHASE_43_RESULT.md:7`). Unverified today — pre-work confirms it.

The problem: the lab cannot see, per customer, which instruments it has calibrated,
nor which are coming due for their 12-month recalibration. Everything needed is
already stored on job items; nothing is shown. This phase derives it live from jobs —
no new collection, no copy of the data, no migration.

## Owner's decisions (2026-09-28)
- D1 Same instrument = same **serial number** within the same customer
  (trimmed, case-insensitive). An item with an empty serial is its own instrument.
- D2 Interval is 12 calendar months for every instrument. Due date = calibration
  date + 12 months (29 Feb → 28 Feb).
- D3 "Due soon" = 0 to 60 days before the due date, inclusive. Past due = overdue.
- D4 An item with no valid calibration date is shown in the customer's table with
  status "No calibration date" and is NOT counted anywhere in the dashboard.
- D5 Void and Superseded jobs are excluded (the replacement job counts instead).
- D6 Dashboard: 4 count cards, a per-customer summary, a follow-up list.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_44_PROMPT_CUSTOMER_EQUIPMENT_DASHBOARD.md — this file (facts and decisions)
  - src/types/index.ts lines ~103-246 — Equipment, JobStatus, Job, Customer
  - src/utils/dateUtils.ts — the two date helpers you must use
  - src/pages/CustomersPage.tsx — the page you edit
  - src/pages/JobDetailPage.tsx — pattern for loading customers + a page by route param
  - src/components/CustomerModal.tsx — props only (customer, onClose, onSuccess); reused, not edited
Do not survey anything else. This file is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui — if different, STOP and report.
NEVER run git checkout, restore, stash, reset or clean: uncommitted work is in the tree.
Run `npm test` and record the file and test counts BEFORE any edit.

## Task 1 — The gate: pure derivation module + tests (nothing else starts until green)
Create src/services/customerEquipmentHistory.ts — pure, no Firebase, no React.
`today` is always a parameter; never read the clock inside this module.

  Constants: CALIBRATION_INTERVAL_MONTHS = 12, DUE_SOON_DAYS = 60.

  addMonthsClamped(dateStr, months) -> 'YYYY-MM-DD' | ''
    Local-date arithmetic via parseDateStringAsLocal / toDateOnlyString.
    Day clamps to month end (2024-02-29 + 12 -> 2025-02-28; 2025-01-31 + 1 -> 2025-02-28).
    Invalid input -> ''.

  buildEquipmentRows(jobs, today) -> row[]  — one row per job item that qualifies:
    - skip jobs with isDeleted, status 'Void' or 'Superseded'
    - an item qualifies if its calibrationDate parses as a valid YYYY-MM-DD,
      OR the job status is 'Completed' (it then gets status 'no-date')
    - row fields: jobDocId (job.id, for the /jobs/:jobId link), jobId (display),
      customerCode, customerName (job.customerName ?? ''), equipmentName (item.name),
      certificateNumber (item.certificateNumber, else job.certificateNumber, else ''),
      manufacturer, model, serialNumber, calibrationDate ('' if invalid),
      dueDate, daysUntilDue (number | null), status, isLatest
    - daysUntilDue = whole days from today's local midnight to dueDate's local midnight
    - status: 'no-date' | 'overdue' (days < 0) | 'due-soon' (0..60) | 'not-due' (> 60)
      | 'recalibrated' (see isLatest)
    - isLatest: group rows by customerCode + serialNumber.trim().toUpperCase();
      empty serial -> the row is its own group. In each group the row with the latest
      calibrationDate is isLatest = true (tie: later job.createdAt). Every other row in
      the group is isLatest = false and its status becomes 'recalibrated'.
      'no-date' rows are never the latest of a group that has a dated row.

  summarize(rows) -> { total, overdue, dueSoon, notDue }
    Counts only isLatest rows whose status is overdue / due-soon / not-due (D4).

  summarizeByCustomer(rows) -> [{ customerCode, customerName, total, overdue, dueSoon }]
    Same counting rule, one entry per customer with total > 0,
    sorted overdue desc, then dueSoon desc, then customerCode asc.

Create src/services/__tests__/customerEquipmentHistory.test.ts with today = 2026-09-28
(local) and AT LEAST these exact cases:
  1. cal 2025-09-28 -> due 2026-09-28, days 0, 'due-soon'
  2. cal 2025-09-27 -> due 2026-09-27, days -1, 'overdue'
  3. cal 2025-11-27 -> due 2026-11-27, days 60, 'due-soon'
  4. cal 2025-11-28 -> due 2026-11-28, days 61, 'not-due'
  5. cal 2024-02-29 -> due 2025-02-28
  6. Void job and Superseded job -> no rows; isDeleted job -> no rows
  7. Pending job, item without date -> no row; Completed job, item without date ->
     one 'no-date' row, excluded from summarize()
  8. same customer, serials ' ab123 ' (cal 2024-10-01) and 'AB123' (cal 2025-10-01)
     -> the 2025 row isLatest, the 2024 row 'recalibrated'; summarize().total === 1
  9. same serial under two different customerCodes -> two instruments
  10. two items with empty serial at one customer -> two instruments
  11. item certificateNumber empty, job certificateNumber 'X-001' -> row shows 'X-001'
  12. calibrationDate '28/09/2025' (not YYYY-MM-DD) in a Completed job -> 'no-date'
  13. summarizeByCustomer ordering
Run `npm test`. All pre-existing tests must still pass unmodified. Report counts.
If any case cannot be satisfied as written, STOP and report — do not bend the case.

## Task 2 — Customer detail page
Create src/pages/CustomerDetailPage.tsx, route param `customerCode`.
  - Loads the customer (customerService.getCustomerByCode) and jobs (useJobs), then
    buildEquipmentRows(jobs, new Date()) filtered to this customerCode.
  - Header: customer code, name, contact/phone/email as present; "← Customers" link;
    an "Edit customer" button that opens the existing CustomerModal.
  - Table, newest calibration first, columns in this order:
      Equipment type | Certificate No. | Manufacturer / Model | Serial No. |
      Calibration date | Due date | Status | Job
    Dates shown DD/MM/YYYY ('—' if empty). Job cell = link to /jobs/<jobDocId>
    showing jobId. Status badge: Overdue (red), Due within 60 days (amber),
    Not due (green), Recalibrated (grey), No calibration date (grey).
  - Customer not found -> plain message + link back. No equipment -> plain message.
Edit src/App.tsx: add `<Route path="customers/:customerCode" element={<CustomerDetailPage />} />`
directly after the `customers` route (App.tsx:111).
Edit src/utils/pageHeaderFromRoute.ts: make '/customers' and anything under
'/customers/' return the existing Customers label/icon (one targeted edit at :32).

## Task 3 — Dashboard on the Customers page
Create src/components/customers/CustomerCalibrationDashboard.tsx (props: rows).
Render it in CustomersPage.tsx directly BELOW the existing Stats block (:179) — keep
the three existing cards as they are. Load jobs with useJobs and build rows once.
  a. Four cards: Instruments (total) | Overdue | Due within 60 days | Not due.
  b. Per-customer summary table (summarizeByCustomer): Customer code, Name,
     Instruments, Overdue, Due within 60 days. Row click -> /customers/<code>.
  c. Follow-up list: every isLatest row with status overdue or due-soon, all
     customers, sorted by dueDate ascending: Customer, Equipment type, Serial No.,
     Certificate No., Due date, Days (negative = overdue, e.g. "12 days overdue"),
     Job link. Empty -> "Nothing due in the next 60 days".
The dashboard does NOT react to the customer search box.
In CustomersPage.tsx change only the three `onCustomerClick={handleEditCustomer}`
props (:217, :224, :231) to navigate to `/customers/${encodeURIComponent(code)}`.
Leave handleEditCustomer, the modal, export and create buttons untouched.

## Task 4 — Report
Run `npm test` and `npx tsc --noEmit`. Write docs/PHASE_44_RESULT.md containing:
  - pre-work output (branch, worktree list, node processes with full paths)
  - test files/tests BEFORE and AFTER, and tsc exit code
  - every file created or edited, with the line ranges changed
  - each Task 1 case number with pass/fail
  - any fact in this prompt you found to be wrong, and what you did instead
  - anything you could not verify (a signed-in click-through is expected to be
    unverifiable in your session — say so plainly, do not claim it works)

## Constraints
  - Touch ONLY: the 4 new files named above, src/App.tsx, src/pages/CustomersPage.tsx,
    src/utils/pageHeaderFromRoute.ts, docs/PHASE_44_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT touch firestore.rules, jobService.ts, JobModal.tsx,
    CustomerModal.tsx or any customer view component.
  - Do NOT write to Firestore anywhere in this phase — this feature is read-only.
  - Do NOT add settings, per-instrument intervals, charts, export, notifications or
    emails. The interval (12) and window (60) are constants, not settings.
  - Plain Tailwind classes already used on CustomersPage (card, btn, input). No new
    UI library.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_44_RESULT.md` shows all 13 Task 1 cases passing, the test count higher
   than before with no existing test changed, and `tsc` exit code 0.
2. On the Customers page (`npm run dev`, signed in): below the existing three cards you
   see four cards, a per-customer summary and a follow-up list.
3. Clicking a customer opens its page, showing every calibrated instrument with the
   8 columns; clicking a Job number opens that job; "Edit customer" still edits.
4. Spot-check one instrument you know: its due date is exactly 12 months after its
   calibration date, and a re-calibrated instrument shows its older certificate as
   "Recalibrated", not "Overdue".
