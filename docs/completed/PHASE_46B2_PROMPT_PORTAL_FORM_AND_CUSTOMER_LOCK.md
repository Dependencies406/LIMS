# Phase 46B-2 — Public form uses the company code; customers become private

## Model and effort
**Claude Opus 5.5 · Effort: Max**
This phase closes a live data leak and changes the form customers use, so getting the
order wrong breaks the form or leaves the leak open. STOP if any unauthenticated code
path still needs to READ `customers` after the change.

## Context for a fresh session
Previous: `docs/completed/PHASE_46B1_RESULT.md`. The lookup function
`lookupCustomerByPortalCode` and the staff code card exist. **Until this phase's rules
are deployed, a code that exists is publicly readable** (46B-1 result, top warning), so
the owner is holding off on issuing codes.

Owner decisions (2026-10-05):
- The public form gets a "Company code" box. A valid code fills the company name and
  address (**locked**, because they belong to the customer record) and the contact,
  phone and email (**editable**). It also shows the customer's instruments (name /
  model / S/N, last calibration, due date). The customer can add any of them to the
  request with one click.
- Without a code, a customer can still fill everything in by hand, as today.
- Staff (signed-in) mode of the same modal is unchanged, including its name autocomplete.

Verified facts (read 2026-10-05; locate by CONTENT, report actual lines):
1. `firestore.rules:53-74` customers block: comment "PUBLIC READ IS DELIBERATE AND MUST
   STAY" + `allow read: if true;` (~:71); create/update any signed-in user; delete needs
   `customers.delete`. The block already defines `callerRole()` / `callerHasPermission()`.
2. `ServiceRequestModal.tsx`:
   - `standalone` prop = public page (:41, :49). `PublicServiceRequestPage.tsx` renders it
     with `isOpen={true}` (:111) and `standalone`.
   - `loadData` (:133-150) calls `customerService.getAllCustomers()` FIRST, inside the same
     try as the manufacturer/model/method lists. Once reads are locked, that call throws
     for a public visitor, and the lists after it never load.
   - Customer UI: company name input + suggestions (:540-590). Handlers
     `handleCustomerCompanyNameChange` (:158) and `handleSelectCustomer` (:184).
   - Submit (:385-420) matches the typed name against the loaded customers and, if there
     is no match, tries to auto-create a customer. A public visitor cannot create a
     customer (rule needs sign-in), so that try/catch already fails quietly today.
   - Default equipment row shape at :75-90 (`ServiceRequestEquipment`,
     `types/index.ts:349-371`).
3. `customerPortalService.lookupCustomerByPortalCode(input)` → `{ customer, rows }`.
   Rows are `CustomerEquipmentRow` (equipmentName, manufacturer, model, serialNumber,
   calibrationDate, dueDate). Not-found rejects with the callable `not-found` error.
   `formatDateDMY` is in `customerEquipmentHistory.ts`.
4. 46B-1 observation: the card's `customers.edit` gate is UI-only. Any signed-in user can
   write any `portalCode`.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46B2_PROMPT_PORTAL_FORM_AND_CUSTOMER_LOCK.md — this file
  - docs/completed/PHASE_46B1_RESULT.md — top warning and "What proved wrong"
  - firestore.rules — ONLY the customers block
  - src/components/ServiceRequestModal.tsx — whole file
  - src/services/customerPortalService.ts

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Uncommitted earlier work is
expected. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline + unauthenticated-read gate
  a. `npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`. Expected 101 files /
     2096 tests, both clean. Else STOP.
  b. List every place in src/ that reads `customers` (customerService and direct
     queries) and say which can run WITHOUT sign-in. Expected: only ServiceRequestModal
     in standalone mode. Anything else -> STOP and report.

## Task 2 — Pure helpers, with proof (gate)
NEW src/utils/portalForm.ts:
  - applyPortalCustomer(form, customer): sets customerCompanyName = name,
    address = address, customerCode = customerCode; contactName/phoneNumber/email take
    the customer's value only when it is non-empty, otherwise keep what was typed.
  - equipmentFromPortalRow(row): a ServiceRequestEquipment with name, manufacturer, model,
    serialNumber from the row, and every other field '' exactly as the default row at
    ServiceRequestModal.tsx:75-90.
  - addPortalRow(equipmentList, row): if the list is exactly one row that is entirely
    empty, replace it; otherwise append. Do not add the same instrument twice (same
    serialNumber + name, case-insensitive, non-empty serial).
NEW src/utils/__tests__/portalForm.test.ts covering each rule above.

## Task 3 — The public form
In ServiceRequestModal.tsx, standalone mode ONLY:
  a. loadData: do NOT call getAllCustomers when standalone. Load the master lists
     regardless (their own try, so one failure cannot block the others).
  b. Above the company name, add a "Company code (if you have one)" field with a
     "Look up" button. Help text: "Your company code is provided by the laboratory."
     - Success: applyPortalCustomer. Company name and address become read-only (grey)
       with a small "Use a different code" link, which clears the lock and customerCode
       and keeps what was typed. Show a card "Your instruments in our system" listing
       rows (name, model, S/N, last calibration and due date as dd/mm/yyyy, or '—') each
       with an "Add to request" button (becomes "Added"), using addPortalRow.
     - Not found: show "Company code not recognised. Check the code, or fill in your
       details below." Nothing else changes.
     - Disable the button while looking up. Ignore empty input.
  c. In standalone mode the company-name autocomplete is gone (there is no list). The
     input stays a plain text box when no code is applied.
  d. Submit in standalone mode: when a code was applied, use that customerCode and skip
     the name match and the auto-create attempt. Without a code, behave exactly as
     today.
Staff (non-standalone) mode: no behaviour change at all.

## Task 4 — Rules
In the customers block:
  - Replace the public-read comment and `allow read: if true;` with
    `allow read: if request.auth != null;` and a comment explaining that the public form
    now uses lookupCustomerByPortalCode (Phase 46B).
  - create: as today, AND `!('portalCode' in request.resource.data)` (codes are only
    issued by update).
  - update: as today, AND if the update touches portalCode or portalCodeIssuedAt
    (`request.resource.data.diff(resource.data).affectedKeys().hasAny([...])`) then
    `callerHasPermission('customers.edit')` AND (portalCode absent from the new data,
    OR `request.resource.data.portalCode.matches('^[A-HJ-NP-Z2-9]{10}$')`).
    Check by hand that this regex is exactly the 46B-1 alphabet.
Change nothing else in the file.

## Task 5 — Checks
`npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`, and `npm run build`.
All clean.

## Task 6 — Report
docs/PHASE_46B2_RESULT.md: pre-work, the Task 1b list, test counts before/after, all
builds, full diff of changed files, anything in this prompt that proved wrong, and the
**owner deploy order** (the order matters):
  1. Deploy the function if not yet done (46B-1 steps 1-3).
  2. Deploy HOSTING first (`firebase deploy --only hosting`, or the owner's usual way). The
     new form does not need to read customers.
  3. THEN deploy rules (`firebase deploy --only firestore:rules`).
  4. Checks: (a) unauthenticated REST list of customers → 403;
     (b) public form → wrong code → not-recognised message, master lists still load;
     (c) staff issue a code → public form with that code → details + instruments appear;
     (d) a signed-in user WITHOUT customers.edit cannot issue a code (the console shows
         permission-denied).
  If rules go out before hosting, the old public form loses its equipment/manufacturer
  lists until hosting is deployed.

## Constraints
  - Touch ONLY: firestore.rules (customers block), src/components/ServiceRequestModal.tsx,
    src/utils/portalForm.ts (new), src/utils/__tests__/portalForm.test.ts (new),
    docs/PHASE_46B2_RESULT.md.
  - Do NOT change the function, customerPortalService, CustomerDetailPage, staff-mode
    behaviour, or any other rule.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46B2_RESULT.md` shows all tests and builds clean, none modified, and only
   the listed files changed.
2. After the deploy order above: checks a-d pass. Staff mode still autocompletes customer
   names as before.
