# Phase 71 — One customer-number counter for every way of adding a customer

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
One file and one new test, fully specified. The risk is silent: today the Customers page can overwrite an
existing customer's record with no error. High effort so the overwrite path is proved closed by test,
not assumed. STOP (do not work around) if the existing test `CustomerModalDeleteGate.test.tsx` fails
after your change.

## Context for a fresh session
Owner's ruling (2026-11-05): when the offered number is already taken, **show the error and stop** (same
as the Job form today). No auto-skip to the next free number.

Verified facts (read 2026-11-05 from C:\Users\seela\Desktop\LIMS-New; locate each block by its content and
report the line numbers you actually find):
- `src/components/CustomerModal.tsx` (12,786 bytes) — the Customers page "add customer" modal uses its OWN
  counter: `generateCustomerCode` (~58-81) reads `settings/customerCounter` and hard-codes `CM-`; the create
  branch of `handleSubmit` (~113-127) writes the customer with a raw `setDoc(doc(db,'customers',code))`
  (full overwrite, no existence check) and then writes `settings/customerCounter`. The catch (~139-143)
  shows only a generic message.
- `src/components/JobModal.tsx` `handleSaveCustomerToDb` (~955-976) and `src/components/ServiceRequestModal.tsx`
  (~655-667) use the OTHER counter: `getNextCustomerId()` → `customerService.createCustomer(...)` →
  `incrementCustomerIdSequence()` from `src/services/customerIdService.ts` (~88-128, ~135-144), which is
  `system/customerIdSettings` — the counter shown as "Next: …" in Settings.
- `customerService.createCustomer` (`src/services/customerService.ts` ~119-143) refuses an existing code:
  throws `Customer code <code> already exists` (~121-125).
- `firestore.rules` `/customers` `allow update` permits any signed-in user to replace a customer doc unless
  portal-code fields change — so the raw `setDoc` above really can overwrite.

The bug: adding a customer on the Customers page never moves the Settings counter, so the Job form later
offers a number already in use and fails with "already exists". The reverse is worse: if the Customers-page
counter lags, it offers a number the Job form already used and **silently overwrites that customer**.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_71_PROMPT_CUSTOMER_NUMBER_COUNTER.md — this file
  - src/components/CustomerModal.tsx — the only file you change
  - src/components/JobModal.tsx — read ONLY handleSaveCustomerToDb (the pattern to copy)
  - src/services/customerIdService.ts — getNextCustomerId, incrementCustomerIdSequence
  - src/services/customerService.ts — read ONLY createCustomer
  - src/components/__tests__/CustomerModalDeleteGate.test.tsx — existing test that must stay green, untouched
Do not survey other files. The map above is complete.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub or a cloud copy.
Do not commit and do not ask the owner to commit.

## Task 1 — Baseline (gate)
Run `npm test` and `npx tsc --noEmit`. Record pass/fail counts. Confirm the facts in "Context" by content;
if any is wrong, STOP and report before editing.

## Task 2 — CustomerModal uses the Settings counter and cannot overwrite
In src/components/CustomerModal.tsx only:
  a. New-customer number: replace the body of generateCustomerCode so it sets form.customerCode from
     `await getNextCustomerId()` (customerIdService). No reads of settings/customerCounter, no hard-coded "CM-".
  b. Create branch of handleSubmit: replace the raw setDoc + settings/customerCounter write with
     `await customerService.createCustomer({ customerCode: form.customerCode, name, contact, address, email, phone })`
     then `await incrementCustomerIdSequence()` — the same order as JobModal.handleSaveCustomerToDb.
     Increment only after createCustomer succeeds.
  c. catch: show the thrown message when there is one (so "Customer code X already exists" reaches the user),
     else keep 'Failed to save customer. Please try again.'
  d. Edit branch (existing customer, updateDoc) unchanged. Delete unchanged. Customer-code input stays editable.
  e. Remove imports that become unused; nothing else.

## Task 3 — New test
Create src/components/__tests__/phase71CustomerModalNumbering.test.tsx (mock customerIdService,
customerService and services/firebase). Prove:
  1. Opening the modal with customer=null shows the code returned by getNextCustomerId.
  2. Save on a new customer calls createCustomer with that code, THEN incrementCustomerIdSequence once;
     no setDoc to customers/* and no write to settings/customerCounter.
  3. createCustomer rejecting with "Customer code X already exists": the message is shown,
     incrementCustomerIdSequence is NOT called, no setDoc is called, onSuccess is NOT called.
  4. Editing an existing customer still uses updateDoc and never calls incrementCustomerIdSequence.

## Task 4 — Verify
Run `npm test` and `npx tsc --noEmit` again. CustomerModalDeleteGate.test.tsx must pass unmodified.

## Task 5 — Report
Write docs/PHASE_71_RESULT.md containing: pre-work output; test and type-check counts before and after;
the diff of CustomerModal.tsx; line numbers actually found for each Context fact; anything in this prompt
found to be wrong.

## Constraints
  - Touch ONLY src/components/CustomerModal.tsx and the new test file (plus the RESULT file). Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change JobModal, ServiceRequestModal, customerService or customerIdService.
  - Do NOT delete customerService.generateCustomerCode / updateCustomerCounter or the settings/customerCounter
    document, even though nothing will use them — out of scope.
  - Do NOT add auto-skip to the next free number (owner ruled: error and stop).
  - Do NOT change the number format, Settings screen, firestore.rules, or any Firestore data.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner can check, in the running app:
1. Settings shows "Next: CM-26xxx". Add a customer on the Customers page → it gets exactly that number, and
   Settings "Next" moves up by one.
2. Then add a new customer from a Job → it gets the following number, no "already exists" error.
3. On the Customers page, type a customer number that already exists and Save → the message
   "Customer code … already exists" appears, and that existing customer's name/address are unchanged.
   (If this happens because someone else took the number while the form was open, close and reopen the
   form to get the next number.)
