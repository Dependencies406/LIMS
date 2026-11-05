# Phase 68 — Customer instrument register: one row per instrument, history inside it

## Model and effort
**Claude Opus 5.5 · Effort: High**
New pure module + service + one new page, targeted edits to the customer page, the Customers counts, App routes and
firestore.rules. The hard part is silent: a wrong grouping or status rule still renders, only with wrong instruments or
wrong due dates. The proof is a pure test written first (Task 2) — nothing in the UI starts until it is green.
**STOP rather than work around it** if:
- any anchor below does not match by content;
- an existing test would have to change for your code to pass;
- the serial normalisation you find in `buildEquipmentRows` is not `trim().toUpperCase()`.

## Context for a fresh session
Previous work on this page: `docs/completed/PHASE_44_RESULT.md`, `PHASE_44B_RESULT.md`, `PHASE_44C_RESULT.md`.
Last closed phase: 67H (`docs/completed/PHASE_67H_STATUS.md`, 264 files / 4784 tests, exit 0).

Verified facts (planner read the real repo 2026-11-03; locate every block by CONTENT and report the lines you find):
- `src/pages/CustomerDetailPage.tsx` (10,895 bytes): `STATUS_BADGE_CLASS` :18, `TH` :26, `rows = useMemo(` :112
  (`buildEquipmentRows(jobs, new Date()).filter(r => r.customerCode === customerCode)`), the per-calibration table
  `{rows.length === 0 ? (` :214 to the end of that ternary before `{showEditModal && (` :261. The "Edit customer" button
  is NOT permission-gated.
- `src/services/customerEquipmentHistory.ts` (10,159 bytes): `CustomerEquipmentRow` :20 (has no asset tag / location
  field); `buildEquipmentRows` :140 — serial key `str(item.serialNumber).trim().toUpperCase()`, owner key
  `customerCode || NAME:<customerName upper>`, group key owner + serial + item name; `summarize` :244;
  `summarizeByCustomer` :260 (skips empty customerCode, sorts overdue desc, dueSoon desc, code asc).
- `buildEquipmentRows` is also used by `src/services/customerPortalService.ts:103` and `src/pages/CustomerFollowUpPage.tsx:57`.
  No test compares whole row objects (checked: all `toEqual` in `customerEquipmentHistory.test.ts` and
  `customerPortalService.test.ts` compare `[]`, summaries or keys) — re-check before adding row fields.
- `Equipment` (job item) `src/types/index.ts:103-133`: `name, manufacturer, model, serialNumber, assetTag?, machineLocation`.
- `src/pages/CustomersPage.tsx:26-38`: `equipmentRows`, `countsByCustomer` from `summarizeByCustomer` (:30).
  `src/components/customers/CustomerCalibrationDashboard.tsx:18` uses `summarize(rows)`.
- `src/App.tsx:112-114`: routes `customers`, `customers/follow-up`, `customers/:customerCode`.
- `firestore.rules`: `match /customers/{customerId}` :53, block closes :103 (after `allow delete ... customers.delete` :102).
  Customer create/update is open to any signed-in user except the portal code.
- `src/services/firebase.ts` re-exports `db`, `collection`, `doc`, `query`, `where`, `addDoc`, `getDocs`, `onSnapshot`,
  `serverTimestamp` etc. (:67-90 export block — confirm the names you use are there).

### The problem
The customer page lists one row per calibration event. The owner wants one row per instrument (keyed on Serial No.),
a stored record of each instrument's data, and the calibrations moved inside the instrument as its History.

### Owner rulings (2026-11-03)
- R1 One instrument = one Serial No. per customer. A UTM calibrated for Force and Crosshead is ONE row; the row shows
  every calibration type and the most urgent status; inside, due dates are shown per calibration type.
- R2 Stored fields: Machine/Equipment Name*, Dossier No.*, Serial No.*, Asset Tag/ID, Manufacturer*, Model*, Type,
  Location*, Software name, Software version (* required). Type = manufacturer's code type (e.g. BT-2TXM), optional.
- R3 Dossier No. is unique across ALL customers (one number per machine for life).
- R4 Existing data: every serial already in a customer's jobs appears as an instrument at once, filled from its newest
  calibration; fields the jobs lack stay empty and the row shows an "Incomplete" badge until completed.
- R5 Rows without a Serial No. are shown separately under "Equipment without Serial No."
- R6 Editing instrument data is at the same level as editing the customer (any signed-in user; no delete).
- R7 The Customers list counts (Instruments / Due ≤ 60 days / Overdue, all three views and the stat card) count
  INSTRUMENTS by R1, not calibration types. The Follow-up page is unchanged (it lists calibrations due).
- R8 Certificates and job items are untouched: they keep the data as typed in the job.
- Later phases (NOT this one): 68A manual log entries with attachments in History; 68B Job form picks instruments from
  the register.

### Planner design decisions (yours to implement, not to re-decide)
- Storage: top-level collection `customerInstruments` (auto id). Fields: `customerCode, serialNumber, serialKey,
  name, dossierNo, dossierKey, assetTag, manufacturer, model, type, location, softwareName, softwareVersion,
  createdAt, createdBy, updatedAt, updatedBy` (uid from `auth.currentUser`). `serialKey` = same normalisation as
  `buildEquipmentRows`; `dossierKey` = `trim().toUpperCase()`. Only single-field equality queries
  (`customerCode ==`, `dossierKey ==`) so no index file changes.
- R4 is met WITHOUT a migration: an instrument with job rows but no stored document is listed from its rows
  (`instrument: null`); saving it creates the document. Serial No. is read-only in this phase.
- Stored values win over job values once a document exists.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68_PROMPT_CUSTOMER_INSTRUMENT_REGISTER.md — this file (rulings and design are binding)
  - src/services/customerEquipmentHistory.ts — rows, grouping, status, summaries
  - src/services/__tests__/customerEquipmentHistory.test.ts — fixture style only; do not edit
  - src/pages/CustomerDetailPage.tsx — the page you change
  - src/pages/CustomersPage.tsx :1-40 and src/components/customers/CustomerCalibrationDashboard.tsx — the counts
  - src/App.tsx :1-20 and :108-116 — imports and customer routes
  - firestore.rules :53-104 — the customers block, as the pattern for the new block
Do NOT survey anything else; this file is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Uncommitted work is normal. Save `git status --short` before and after.
Baseline: `npx.cmd vitest run --testTimeout=30000` (not `npm test`). Expected 264 files / 4784 tests.
Keep the FULL output of every suite run in a scratch file and name any failing test. Run suite, tsc and build one
after another, never at the same time. Work on this local folder only — never GitHub or any cloud copy.

## Task 1 — Gate (report before writing code)
With file:line evidence: every anchor in "Verified facts" (report the real lines); the serial normalisation in
buildEquipmentRows; that no existing test compares whole CustomerEquipmentRow objects; the firebase.ts export names
you will use. Any mismatch → STOP and report.

## Task 2 — Pure logic + test first
Write src/services/__tests__/phase68CustomerInstruments.test.ts FIRST, run it (must fail: module not found), then:
a) customerEquipmentHistory.ts (additions only, existing behaviour unchanged):
   - export `serialKeyOf(value: unknown): string` and use it at the existing serial-key line;
   - add `assetTag` and `machineLocation` to CustomerEquipmentRow, filled with str(...) from the item;
   - export `summarizeMachines(rows): EquipmentSummary` and `summarizeMachinesByCustomer(rows):
     CustomerEquipmentSummary[]` — same shapes as summarize / summarizeByCustomer. A machine = owner key + serialKey
     over isLatest rows; an empty serial makes each row its own machine. Machine status = most urgent of its latest
     rows: overdue > due-soon > not-due; a machine whose rows are all 'no-date' is not counted.
     ByCustomer skips empty customerCode and keeps summarizeByCustomer's sort.
b) new src/services/customerInstrumentList.ts (pure, no Firebase/React):
   - type `CustomerInstrument` (stored fields above + `id`), `REQUIRED_INSTRUMENT_FIELDS` with display labels;
   - `missingRequiredFields(display): string[]` (labels of empty/whitespace required fields);
   - `buildInstrumentList(customerCode, rows, instruments)` → `{ items, noSerialRows }`.
     rows = this customer's rows (customerCode match only — never name matching). One item per serialKey found in
     rows ∪ stored instruments. Item: `serialKey, instrument | null, display` (stored values; else from the row with
     the newest calibration date: name←equipmentName, manufacturer, model, serialNumber, assetTag,
     location←machineLocation, other fields ''), `calibrationTypes` (distinct equipmentName of latest rows, sorted),
     `latestRows`, `historyRows` (all rows of the serial, newest calibration date first, undated last),
     `status` (overdue > due-soon > not-due > no-date over latest rows; 'no-date' when none), `nextDueDate`
     (earliest dueDate of latest dated rows, '' if none), `missing`. Items sorted by display name, then serial.
     noSerialRows = rows with empty serialKey, newest first.
Required test cases (each a named test):
  1 Force overdue + Crosshead Speed not-due, same serial → 1 item, status overdue, nextDueDate = Force due,
    calibrationTypes both, historyRows include the recalibrated older Force row
  2 ' ab123 ' and 'AB123' → one item; serialKeyOf equals buildEquipmentRows' key
  3 stored instrument overrides job values in display; stored instrument with no rows is listed, status no-date
  4 unsaved item: Dossier No. missing → missing contains its label; a fully filled stored one → []
  5 empty-serial rows go to noSerialRows only
  6 another customer's rows and an unlinked job with the same name are excluded
  7 summarizeMachines: UTM (overdue Force + not-due Speed) + one other not-due serial → total 2, overdue 1, notDue 1
  8 summarizeMachines: two empty-serial rows → 2 machines; all-'no-date' machine not counted
  9 summarizeMachinesByCustomer: counts machines, skips empty code, same sort as summarizeByCustomer
 10 existing summarize / summarizeByCustomer results unchanged on the case-7 rows (rows counted, not machines)

## Task 3 — Service + rules
- new src/services/customerInstrumentService.ts: `subscribeToCustomerInstruments(customerCode, cb)` (onSnapshot,
  where customerCode ==), `findInstrumentByDossierKey(key)`, `saveCustomerInstrument(input, existingId | null)` —
  computes serialKey/dossierKey, sets createdAt/createdBy on create, updatedAt/updatedBy always (serverTimestamp).
  The Dossier check (reject when another document has the key) is done by the page before calling save.
- firestore.rules: insert directly after the customers block (:103):
      match /customerInstruments/{instrumentId} {
        allow read: if request.auth != null;
        allow create: if request.auth != null &&
          request.resource.data.customerCode is string &&
          request.resource.data.customerCode.size() > 0;
        allow update: if request.auth != null &&
          request.resource.data.customerCode == resource.data.customerCode &&
          request.resource.data.serialKey == resource.data.serialKey;
        allow delete: if false;
      }
  Do NOT deploy. Do not change any other rule.

## Task 4 — Pages
- new src/components/customers/EquipmentStatusBadge.tsx: the badge (classes and labels exactly as
  CustomerDetailPage.tsx:18-24 + STATUS_LABELS). CustomerDetailPage uses it instead of its own constant.
- CustomerDetailPage.tsx: replace only the table block (:214 ternary) with
  1) instruments table — Machine/Equipment Name (with a small "Incomplete" badge when `missing` is non-empty) |
     Dossier No. | Serial No. | Manufacturer / Model | Location | Calibrations (calibrationTypes, comma-joined) |
     Next due (DD/MM/YYYY) | Status. Whole row clickable → instrument page;
  2) if noSerialRows: heading "Equipment without Serial No." and the old per-calibration table for those rows
     (same columns as today);
  3) the existing empty message when both are empty.
  Subscribe to the customer's instruments; header card, portal card and modal untouched.
- new src/pages/CustomerInstrumentPage.tsx, route `customers/:customerCode/instruments/:serialKey`
  (URL value = encodeURIComponent(serialKey)), added in App.tsx after the customerCode route:
  1) "← <customer name>" link; "Instrument not found" + link when the serial has neither rows nor a document;
  2) data card: the 10 fields with the labels of R2, "Incomplete" badge listing missing labels, "Edit" button
     (not permission-gated, like "Edit customer");
  3) edit form in that card: 10 inputs, Serial No. read-only, Save disabled while saving, Cancel. Save refuses with a
     message naming the missing required labels; refuses when findInstrumentByDossierKey returns a document other
     than this one: `Dossier No. "<value>" is already used by serial <serial> of customer <code>.`;
  4) "Calibration status": one row per latestRows — Calibration | Certificate No. | Calibration date | Due date | Status;
  5) "History": historyRows — Calibration date | Calibration | Certificate No. | Due date | Status | Job (link
     /jobs/<jobDocId>, as today).
- CustomersPage.tsx:30 → summarizeMachinesByCustomer; CustomerCalibrationDashboard.tsx:18 → summarizeMachines.
  No other change in either file. List / Card / Grid views untouched.

## Task 5 — Report
Write docs/PHASE_68_RESULT.md: pre-work output; Task 1 answers with lines; test failing first then green; suite
before/after (files/tests, full output kept, failures named); tsc and build exit codes; every file changed with
post-edit line ranges; `git status --short` before/after diff; any prompt fact found wrong; what could not be
verified (no signed-in session).
Create docs/PHASE_68_STATUS.md: series table (68 / 68A / 68B, this row filled), the owner rulings R1–R8.

## Constraints
  - Touch ONLY:
      src/services/customerEquipmentHistory.ts (additions in Task 2a only)
      src/services/customerInstrumentList.ts (new)
      src/services/customerInstrumentService.ts (new)
      src/services/__tests__/phase68CustomerInstruments.test.ts (new)
      src/components/customers/EquipmentStatusBadge.tsx (new)
      src/pages/CustomerDetailPage.tsx
      src/pages/CustomerInstrumentPage.tsx (new)
      src/pages/CustomersPage.tsx (line 30 area only)
      src/components/customers/CustomerCalibrationDashboard.tsx (line 18 area only)
      src/App.tsx (one import, one route)
      firestore.rules (the new block only)
      docs/PHASE_68_RESULT.md, docs/PHASE_68_STATUS.md (new)
    Anything else: stop and ask.
  - Do NOT modify existing tests. Do NOT change buildEquipmentRows' grouping, statuses or the portal / Follow-up code.
  - Do NOT add dependencies. Do NOT deploy rules, write to Firestore, run scripts against Firestore or commit.
  - Do NOT add attachments, manual log entries, delete buttons, or anything in the Job form (68A / 68B).
  - Keep the code plain and readable (owner edits HTML/CSS/JS himself): no new abstractions beyond the files named.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_68_RESULT.md` shows the new test failing first then green, the suite above 264 files / 4784 tests with
   nothing failing, tsc and build at exit 0, and only the allowed files changed.
2. You deploy the rules: `firebase deploy --only firestore:rules`.
3. A customer with a UTM calibrated for Force and Crosshead shows ONE row for it, Calibrations lists both, an
   "Incomplete" badge, and the most urgent status.
4. Clicking it: "Calibration status" shows each type with the same dates the old page showed; "History" lists every
   calibration with working Job links.
5. Edit: leave Dossier No. empty → refused naming it; fill all required → saved, badge gone, list shows the Dossier No.
6. Another instrument with the same Dossier No. → refused with the message naming the first one.
7. The Customers list counts that UTM once; the Follow-up page looks as before.
