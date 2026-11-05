# Phase 68E — Register an instrument from the customer page

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to the customer page and the Customers list counts, both in daily use and covered by existing tests. The hard part is
the count: a register-only instrument must add exactly 1 to Instruments, never be counted twice when it also has jobs, and
never touch Due / Overdue. A wrong count is silent. STOP and report, rather than work around it, if Task 1 finds:
- that the customer page does NOT already list a stored instrument that has no job rows (68 test 3 says it does);
- that `CustomerEquipmentSummary` has a field a register-only customer cannot fill (e.g. a name only jobs carry);
- that the Customers stat card is not computed from the same summary the three views use, in a way this design cannot cover.

## Context for a fresh session
Governing files: `docs/PHASE_68C_STATUS.md` (rulings R1–R28), `docs/completed/PHASE_68_PROMPT_CUSTOMER_INSTRUMENT_REGISTER.md`,
`docs/completed/PHASE_68_RESULT.md`, `docs/completed/PHASE_68C_RESULT.md`.
Facts below come from those files. Line numbers may have moved since; **Task 1 confirms every one by name.**
- `src/pages/CustomerDetailPage.tsx`: rows = `buildEquipmentRows(...)` filtered by customerCode, newest first :105-112;
  instruments subscription :114-125; `buildInstrumentList` :127-130 (68C RESULT §2); instruments table + "Equipment without
  Serial No." + empty message :225-327 (68 RESULT §5). "Edit customer" is not permission-gated (68 RESULT §2).
- `buildInstrumentList` lists a stored instrument that has no rows, status no-date (68 prompt Task 2, test 3).
- `src/services/customerInstrumentList.ts`: `INSTRUMENT_FIELDS` :46-57, `REQUIRED_INSTRUMENT_FIELDS` :59, `dossierKeyOf` :62-64,
  `missingRequiredFields(display): string[]` :67-69, `buildInstrumentList` :128-191 (68C RESULT §2–3).
- `src/services/customerInstrumentService.ts`: `subscribeToCustomerInstruments(customerCode, cb, onError?): () => void` :68-85;
  `findInstrumentByDossierKey(key, exceptId = null)` :91-101; `saveCustomerInstrument(input, existingId): Promise<string>`
  :112-145, input = 10 fields + customerCode (68C RESULT §3).
- `src/services/customerEquipmentHistory.ts`: `serialKeyOf` :137-140; `summarizeMachines` / `summarizeMachinesByCustomer`
  :292-361. A machine = owner key + serialKey over isLatest rows; a machine whose rows are all 'no-date' is not counted
  (68 prompt Task 2a).
- `src/pages/CustomersPage.tsx:30` → `summarizeMachinesByCustomer`; `src/components/customers/CustomerCalibrationDashboard.tsx:18`
  → `summarizeMachines` (68 RESULT §5).
- `src/components/InstrumentPickPopup.tsx` (68C): register mode with the 10 fields, checks a → b → c, messages
  `Please fill in: <labels>.` and the instrument page's Dossier message (`CustomerInstrumentPage.tsx:161`).
- `src/utils/instrumentPick.ts` (68C): `storedSerialClash` (stored instrument with same serialKey → clash; job-only → allowed).
- `firestore.rules:110-121` customerInstruments: read = any signed-in user; create = signed-in + non-empty customerCode.
  **No rule change in this phase** (a query over the whole collection is allowed by the read rule).
- Instrument page route: `customers/:customerCode/instruments/:serialKey`, URL value = `encodeURIComponent(serialKey)` (68 prompt Task 4).
- Last suite: 271 files / 4848 tests passed, exit 1 from the known worker RPC timeout only (68C RESULT §8).

**Problem:** the register only grows from jobs or from the Job form's popup. Staff cannot add a customer's instrument from
the customer page, and an instrument registered without a job is not counted on the Customers list.

**Owner rulings for this phase (2026-11-04):**
- **R29** The customer page's instrument list gets a "+ Register instrument" button. Same form and checks as
  "+ Register new instrument" in the Job form (10 fields of R2, required fields, Dossier No. unique across all customers,
  Serial No. not already stored for this customer). Same authority as editing the customer (R6).
- **R30** After a successful save, the new instrument's page opens.
- **R31** An instrument in the register with no calibration yet IS counted in Instruments (Customers list: all three views
  and the stat card; and the customer page summary). It is NOT counted in Due / Overdue.

**Planner design decisions (yours to implement, not to re-decide):**
- New `src/components/customers/RegisterInstrumentModal.tsx`: the 10 inputs (labels from `INSTRUMENT_FIELDS`), all empty,
  title `Register instrument — <customer name>`. Save refuses, in this order:
  (a) `missingRequiredFields` non-empty → `Please fill in: <labels>.`;
  (b) `storedSerialClash` → `Serial No. "<value>" is already in this customer's register.`;
  (c) `findInstrumentByDossierKey(dossierKeyOf(value))` returns a document → the instrument page's Dossier message.
  Success → `saveCustomerInstrument({...form, customerCode}, null)`, then
  `navigate('/customers/<code>/instruments/' + encodeURIComponent(serialKeyOf(serial)))`. Failure → `Could not save the instrument.`
  Save disabled while saving; while saving, Cancel and overlay click do nothing. Copy the layout of the register mode in
  `InstrumentPickPopup.tsx`; do NOT edit that file.
- CustomerDetailPage: button directly above the instruments table, shown also when the list is empty; not permission-gated;
  disabled with title `Instrument list is still loading` until the instruments subscription has answered (check (b) needs it).
  Pass the page's instruments to `CustomerCalibrationDashboard` as a new prop.
- Count (pure, additions only in `customerInstrumentList.ts`):
  `summarizeInstruments(rows, instruments)` = `summarizeMachines(rows)` with total + N, where N = stored instruments for
  which NO isLatest row with the same customerCode and serialKey has a status other than 'no-date'. Overdue / due-soon /
  not-due unchanged.
  `summarizeInstrumentsByCustomer(rows, instruments)` = the same per customerCode; a customer with only register-only
  instruments gets an entry with total N and zeros. Keep `summarizeMachinesByCustomer`'s sort. Rows with an empty
  customerCode stay out, as today.
- `customerInstrumentService.ts` (addition only): `subscribeToAllCustomerInstruments(cb, onError?): () => void`
  (onSnapshot on the whole collection). CustomersPage subscribes on mount, unsubscribes on unmount. If it errors, the counts
  fall back to `summarizeMachinesByCustomer(rows)` exactly as today.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_68E_PROMPT_CUSTOMER_PAGE_REGISTER.md — this file (rulings and design are binding)
  - src/pages/CustomerDetailPage.tsx — the page you change
  - src/pages/CustomersPage.tsx — the counts: the three views and the stat card
  - src/components/customers/CustomerCalibrationDashboard.tsx — the customer page summary
  - src/services/customerInstrumentList.ts, src/services/customerInstrumentService.ts — additions only
  - src/services/customerEquipmentHistory.ts — summarizeMachines, summarizeMachinesByCustomer and their types (do not edit)
  - src/components/InstrumentPickPopup.tsx, src/utils/instrumentPick.ts — register-mode pattern and storedSerialClash (do not edit)
Do NOT survey other files. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui. Work ONLY in C:\Users\seela\Desktop\LIMS-New.
Never move work to GitHub or any cloud copy. Do not commit. A dirty tree is normal. Save `git status --short` to a
scratch file for the end comparison.

## Task 1 — Gate (nothing else starts until this is reported)
1. Table: every fact in "Context" → real file:line → match yes/no.
2. Answer with evidence: does the customer page list a stored instrument with no job rows today? (No → STOP.)
3. Exact types of `EquipmentSummary` and `CustomerEquipmentSummary`; how CustomersPage turns the by-customer result into
   the three views and the stat card (file:line for each). Any blocker named under "Model and effort" → STOP.
4. Every existing test file that renders CustomerDetailPage, CustomersPage or CustomerCalibrationDashboard, or mocks
   customerInstrumentService (search by these names only). Run those files and the full suite
   (`npx.cmd vitest run --testTimeout=30000`) as the baseline. Record files/tests/exit.

## Task 2 — Tests first
New `src/components/__tests__/phase68eCustomerRegister.test.tsx`. Write it before the code, run it alone, record the failure.
Pure:
  1 summarizeInstruments: one dated machine + one stored instrument with no rows → total 2; overdue/dueSoon/notDue = summarizeMachines'
  2 stored instrument whose serial ('ab1 ' vs 'AB1') has a dated row → not added (total unchanged)
  3 stored instrument whose rows are all 'no-date' → added once
  4 stored instrument of customer C2 with rows only under C1 → counted for C2 only
  5 summarizeInstrumentsByCustomer: a customer with only register-only instruments gets {total N, zeros}; sort as summarizeMachinesByCustomer
  6 no instruments → results equal summarizeMachines / summarizeMachinesByCustomer exactly
Modal (services mocked):
  7 missing required fields → `Please fill in: …`, save not called
  8 serial already stored for this customer → serial message, save not called
  9 duplicate Dossier (mock returns a doc) → the instrument-page message, save not called
 10 success → saveCustomerInstrument(…customerCode…, null) called, then navigate to the instrument URL
 11 save fails → `Could not save the instrument.`
Page wiring:
 12 CustomerDetailPage shows "+ Register instrument" when the list is empty, disabled until instruments have loaded

## Task 3 — Code
- `src/services/customerInstrumentList.ts`: add `summarizeInstruments`, `summarizeInstrumentsByCustomer`. Nothing else changes.
- `src/services/customerInstrumentService.ts`: add `subscribeToAllCustomerInstruments`. Nothing else changes.
- `src/components/customers/RegisterInstrumentModal.tsx` (new): as in "Planner design decisions".
- `src/pages/CustomerDetailPage.tsx`: the button, modal state, the modal render, the new prop to the dashboard. Nothing else.
- `src/components/customers/CustomerCalibrationDashboard.tsx`: accept instruments; `summarizeMachines(rows)` →
  `summarizeInstruments(rows, instruments)`. Nothing else.
- `src/pages/CustomersPage.tsx`: the subscription and `summarizeMachinesByCustomer(rows)` →
  `summarizeInstrumentsByCustomer(rows, instruments)` with the fallback. Stat card from the same result. Views otherwise untouched.

## Task 4 — Checks
Run in this order and record each one: the new test file; the Task 1.4 files; the full suite; then
`npx.cmd tsc --noEmit -p tsconfig.json`; then `npm.cmd run build`. A failure that is not the known worker RPC timeout → fix
your code, never the test.

## Task 5 — Report
Write docs/PHASE_68E_RESULT.md containing:
  - pre-work output (branch, worktree, node processes with full paths)
  - the Task 1 gate table and the answers to 1.2–1.4
  - test-first failure output, then the pass result
  - baseline vs final: files / tests / exit for the suite, the Task 1.4 files, tsc, build
  - every file changed with post-edit line ranges
  - `git status --short` compared with the saved baseline (only the allowed files may differ)
  - every fact in this prompt that turned out wrong
  - judgement calls the owner should check
  - the owner's browser checks from "Done when" below, in Thai
In docs/PHASE_68C_STATUS.md: add a 68E row "built, not verified"; add R29–R31 under a heading
"Owner rulings (2026-11-04, Phase 68E)"; mark open request 5 as "→ 68E". Change nothing else. Do not rename or move it.

## Constraints
  - Touch ONLY: src/services/customerInstrumentList.ts (additions), src/services/customerInstrumentService.ts (addition),
    src/components/customers/RegisterInstrumentModal.tsx (new), src/pages/CustomerDetailPage.tsx,
    src/components/customers/CustomerCalibrationDashboard.tsx, src/pages/CustomersPage.tsx,
    src/components/__tests__/phase68eCustomerRegister.test.tsx (new), docs/PHASE_68E_RESULT.md (new),
    docs/PHASE_68C_STATUS.md (as stated). Anything else, stop and ask.
  - Do NOT edit customerEquipmentHistory.ts, InstrumentPickPopup.tsx, instrumentPick.ts, JobModal.tsx,
    CustomerInstrumentPage.tsx, any rules file.
  - Do NOT change Due / Overdue / due-soon counts, the Follow-up page, the portal, certificates or PDFs.
  - Do NOT add a delete for instruments.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. Do NOT deploy. Do NOT commit. Do NOT write to Firestore/Storage.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
RESULT shows: pre-work correct, test failed first then passed, suite and the Task 1.4 files still green, tsc and build
exit 0, only the allowed files changed. Then the owner checks in the browser (no rules deploy needed):
1. Open a customer. "+ Register instrument" is above the instrument list (also for a customer with no instruments).
2. Leave a required field empty → refused. Use a Serial No. this customer already has in the register → refused.
   Use a Dossier No. that already exists → refused with the same message as the instrument page.
3. Fill everything correctly and Save → the new instrument's page opens; photos and History can be added.
4. Back on the customer page: the instrument is in the list, and the summary's Instruments count went up by 1.
5. Customers list: that customer's Instruments count went up by 1 in all three views and the stat card; Due and Overdue unchanged.
6. The Job form's "Register" popup still works as before.
