# Phase 44B — Split instruments by equipment type, counts in the customer list, Follow-up page, address

## Model and effort
**Claude Sonnet 5 · Effort: High**

Mechanical UI work over Phase 44 code, plus one change to how instruments are
grouped. The grouping change is the risky part (a wrong key silently marks
instruments "Overdue" or hides them as "Recalibrated"), so it goes first as a
test-proven gate. STOP if an existing test fails after the key change — do not
edit it.

## Context for a fresh session
Read `docs/PHASE_44_RESULT.md` and `docs/PHASE_44_CORRECTION_RESULT.md`.
State after the correction: 93 files / 1982 tests, tsc exit 0, branch `feature/trace-ui`.

Owner's findings after testing signed in (2026-09-28), and his decisions:

1. **Different calibration types merged.** One customer instrument (same serial) can
   be calibrated as more than one equipment type — e.g. a UTM's Force and its
   Extensometer, each with its own certificate series. Today they merge into one
   instrument, so one hides the other as "Recalibrated".
   Cause: `src/services/customerEquipmentHistory.ts:162-165` — the key is
   owner + serial only.
   **Decision:** an instrument = customer + serial number + equipment type.
   Equipment type key = the item's `name`, trimmed, upper-cased, inner whitespace
   collapsed to one space. (Use `name`, not `equipmentTypeId`: the id is optional and
   missing on older items — `src/types/index.ts:125-130` — so mixing them would split
   one instrument's history across years.) Empty serial stays its own instrument.

2. **Customer list needs counts.** In every view (List, Card, Grid) each customer shows
   Instruments · Due in 60 days · Overdue. `summarizeByCustomer`
   (`customerEquipmentHistory.ts:245`) already computes these but puts every unlinked
   row under the empty code; it must skip rows whose `customerCode` is empty.

3. **Follow-up becomes its own page**, opened by a "Follow-up" button next to Export
   (`src/pages/CustomersPage.tsx:175`). Its table must carry the customer's
   Contact person, Phone and Email. The Follow-up table leaves the Customers page;
   the four count cards stay there.

4. **Customer page must show the address.** `src/pages/CustomerDetailPage.tsx:95-99`
   shows contact/phone/email but not `customer.address` (`src/types/index.ts:142`).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_44B_PROMPT_CUSTOMER_DASHBOARD_FIXES.md — this file
  - docs/PHASE_44_RESULT.md, docs/PHASE_44_CORRECTION_RESULT.md
  - src/services/customerEquipmentHistory.ts and its test file
  - src/components/customers/CustomerCalibrationDashboard.tsx
  - src/pages/CustomersPage.tsx, src/pages/CustomerDetailPage.tsx
  - src/components/customers/CustomerListView.tsx, CustomerCardView.tsx, CustomerGridView.tsx
Do not survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.
Expected branch: feature/trace-ui. NEVER run git checkout, restore, stash, reset or clean.
Run `npm test`; record counts before any edit (expected 93 files / 1982 tests).

## Task 1 — The gate: instrument key and summary (nothing else starts until green)
In src/services/customerEquipmentHistory.ts:
  a. Group key (~:162-165): serial present ->
       ownerKey + '\u0000' + serialKey + '\u0000' + typeKey
     where typeKey = str(item.name).trim().toUpperCase().replace(/\s+/g, ' ').
     Empty serial: unchanged (own instrument).
  b. Add to CustomerEquipmentRow, filled from the JOB: jobCustomerContact
     (job.customerContact), jobCustomerPhone, jobCustomerEmail — '' when missing.
  c. summarizeByCustomer (~:245): skip rows whose customerCode is ''.
Add tests (additions only, do not edit existing cases):
  d. same customer, serial 'S1', names 'Force Gauge' (2025-10-01) and 'Torque Wrench'
     (2024-10-01) -> two instruments, both isLatest, neither 'recalibrated'
  e. same customer, serial 'S1', names ' force  gauge ' (2024-10-01) and 'FORCE GAUGE'
     (2025-10-01) -> one instrument, the 2024 row 'recalibrated'
  f. summarizeByCustomer ignores a row with customerCode ''
  g. row carries the job's contact/phone/email; '' when the job has none
Run `npm test`. If any EXISTING test now fails (e.g. its fixture gives two different
names to what it treats as one instrument), STOP and report which one and why.

## Task 2 — Counts in the customer list (all three views)
CustomersPage.tsx: build `const countsByCustomer = useMemo(() => new Map(
summarizeByCustomer(equipmentRows).map(s => [s.customerCode, s])), [equipmentRows])`
and pass it as a new optional prop `calibrationCounts?: Map<string, CustomerEquipmentSummary>`
to CustomerListView, CustomerCardView and CustomerGridView.
A customer with no entry shows 0 / 0 / 0. Colouring: Overdue > 0 red, Due > 0 amber,
zeros grey.
  - List view: three new columns directly after Name, headed
    "Instruments", "Due in 60 days", "Overdue".
  - Card and Grid views: one extra line at the bottom of each card:
    "Instruments N · Due in 60 days N · Overdue N".
While jobs are loading show '…' in place of the numbers, not 0.

## Task 3 — Follow-up page
  - Create src/pages/CustomerFollowUpPage.tsx. Loads jobs (useJobs) and customers
    (same onSnapshot pattern as the customer loader in CustomersPage.tsx). Rows = buildEquipmentRows
    filtered to isLatest && (overdue || due-soon), sorted by dueDate ascending.
  - Header: "← Customers" link, title "Follow-up", subtitle
    "Overdue or due within 60 days".
  - Columns, in order:
      Customer | Contact person | Phone | Email | Equipment type | Serial No. |
      Certificate No. | Due date | Days | Job
    Contact/Phone/Email: take the customer document's contact/phone/email; where that
    is empty or the row has no customer code, use the row's jobCustomer* value;
    else '—'. Email as a mailto: link, phone as a tel: link.
    Customer cell, Days cell and Job link: move exactly as they are today from
    CustomerCalibrationDashboard.tsx (~:71-100), including the "Not linked to a
    customer" note.
    Empty -> "Nothing overdue or due in the next 60 days".
  - src/App.tsx: add `<Route path="customers/follow-up" element={<CustomerFollowUpPage />} />`
    directly BEFORE the `customers/:customerCode` route (App.tsx:113).
  - CustomersPage.tsx: add a "Follow-up" button (btn btn-secondary) immediately to
    the left of the Export button (:175), navigating to /customers/follow-up.
  - CustomerCalibrationDashboard.tsx: delete the Follow-up block and its memo/imports;
    the four count cards stay exactly as they are.

## Task 4 — Address on the customer page
CustomerDetailPage.tsx (~:95-99): add `Address: {customer.address}` when present,
as the first line of that block, with `whitespace-pre-line` so multi-line addresses
keep their breaks.

## Task 5 — Report
Run `npm test` and `npx tsc --noEmit` one after the other (not in parallel).
Write docs/PHASE_44B_RESULT.md: pre-work output, test counts before/after, tsc exit
code, files and line ranges changed, pass/fail for d-g, anything in this prompt found
to be wrong, and what you could not verify.

## Constraints
  - Touch ONLY: customerEquipmentHistory.ts, its test file (additions only),
    CustomerCalibrationDashboard.tsx, CustomerFollowUpPage.tsx (new), App.tsx,
    CustomersPage.tsx, CustomerDetailPage.tsx, CustomerListView.tsx,
    CustomerCardView.tsx, CustomerGridView.tsx, docs/PHASE_44B_RESULT.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. Do NOT add dependencies. Do NOT write to Firestore.
  - Do NOT match customers by name to fill in a missing code.
  - Do NOT change the date rules (12 months, 60 days) or the status labels.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. A customer instrument with one serial calibrated as two equipment types shows as two
   instruments on that customer's page, each with its own status; neither is
   "Recalibrated" because of the other.
2. The customer list (List, Card and Grid) shows Instruments / Due in 60 days / Overdue
   for every customer.
3. A "Follow-up" button beside Export opens a separate page listing overdue and
   due-within-60-days instruments with Contact person, Phone and Email; the Customers
   page no longer carries that table.
4. The customer page shows the address.
5. `PHASE_44B_RESULT.md`: tests d-g pass, test count up by 4, no existing test changed,
   tsc exit 0.
