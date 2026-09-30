# Phase 44 correction — one customer list, and jobs not linked to a customer

## Model and effort
**Claude Sonnet 5 · Effort: Medium**

Two small, fully specified fixes to Phase 44 code: delete one table, and handle
rows whose job has no customer code. No date logic changes.
STOP if the files below no longer match the anchors given.

## Context for a fresh session
Read `docs/PHASE_44_RESULT.md` first. Phase 44 is built and passing (93 files / 1979 tests).

The owner tested it signed in (2026-09-28) and found two faults:

1. **Duplicate list.** `src/components/customers/CustomerCalibrationDashboard.tsx:56-94`
   ("Calibration by customer" table: code, name, counts) sits directly above the
   existing customer list, so the page shows two customer lists. Owner decision:
   one customer list only. The summary table goes; the follow-up list stays.

2. **Broken customer link.** The follow-up list showed
   `CPPC POLY MATERIAL COMPANY LIMITED ()` for job SCS-CAL-26034, and clicking it
   goes nowhere. The empty `()` is the customer code: that job was saved with an
   empty `customerCode`. Cause, verified in code: `src/components/JobModal.tsx:745-760`
   `handleCompanyNameChange` — the company name is free text, and the job is linked
   to a customer only if a name is picked from the suggestion list; typing it (or
   editing it afterwards) clears `customerCode` to `''`. So the link
   `/customers/` (`CustomerCalibrationDashboard.tsx:118`) points at nothing, and the
   instrument appears on no customer's page.

   Owner decision (QMS: the job record is what must be corrected; the system must
   not guess a customer by name — near-identical names exist, e.g.
   "Pandora production Lamphun" CM-26036 and "PANDORA PRODUCTION CO., LTD." CM-26038):
   - such rows are shown, never linked to a customer page, and clearly marked
     "Not linked to a customer";
   - staff fix it by opening the job and picking the customer from the list.
   - Also: `src/services/customerEquipmentHistory.ts:155-157` builds the instrument
     key from `job.customerCode`, so two different unlinked customers with the same
     serial would merge into one instrument. For an empty code, key on the job's
     customer name instead.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_44_CORRECTION_DASHBOARD_DUPLICATE_AND_UNLINKED.md — this file
  - docs/PHASE_44_RESULT.md — what Phase 44 built
  - src/services/customerEquipmentHistory.ts and its test file
  - src/components/customers/CustomerCalibrationDashboard.tsx
Do not survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.
Expected branch: feature/trace-ui. NEVER run git checkout, restore, stash, reset or clean.
Run `npm test`; record counts before any edit (expected 93 files / 1979 tests).

## Task 1 — Unlinked customer in the derivation (test first)
In src/services/customerEquipmentHistory.ts:
  - row.customerCode is always a string: (job.customerCode ?? '').trim().
  - Instrument group key (~:155-157): when the trimmed customerCode is empty, use
    'NAME:' + customerName.trim().toUpperCase() in place of the code. Nothing else
    about grouping changes.
Add tests to src/services/__tests__/customerEquipmentHistory.test.ts (add only;
do not edit existing cases):
  a. job with customerCode undefined -> row.customerCode === ''
  b. two jobs, both customerCode '', names 'A Co' and 'B Co', same serial 'S1'
     -> two instruments (summarize().total === 2)
  c. two jobs, both customerCode '', same name ' a co ' / 'A CO', serial 'S1',
     dates 2024-10-01 / 2025-10-01 -> one instrument, older row 'recalibrated'
Run `npm test`; all must pass.

## Task 2 — Dashboard component
In src/components/customers/CustomerCalibrationDashboard.tsx:
  - Delete the whole "Calibration by customer" block (~:56-94) and the now-unused
    `perCustomer` memo, `useNavigate`/`navigate` and the `summarizeByCustomer` import.
    Do NOT delete summarizeByCustomer from the service or its tests.
  - Follow-up list, Customer cell (~:117-120):
      customerCode non-empty -> unchanged link, text "Name (CODE)" (or CODE if no name).
      customerCode empty    -> NO link. Show the name (or '—'), then on a second line
                               a small grey note "Not linked to a customer — open the
                               job and choose the customer". The Job link in the same
                               row stays, so staff can go straight to the job.
Leave the four count cards and everything else unchanged.

## Task 3 — Report
Run `npm test` and `npx tsc --noEmit`. Write docs/PHASE_44_CORRECTION_RESULT.md with:
pre-work output, test counts before/after, tsc exit code, files and line ranges
changed, pass/fail for tests a-c, and anything in this prompt found to be wrong.

## Constraints
  - Touch ONLY: src/services/customerEquipmentHistory.ts,
    src/services/__tests__/customerEquipmentHistory.test.ts (additions only),
    src/components/customers/CustomerCalibrationDashboard.tsx,
    docs/PHASE_44_CORRECTION_RESULT.md. Anything else, stop and ask.
  - Do NOT change JobModal.tsx, CustomersPage.tsx, CustomerDetailPage.tsx or any data.
  - Do NOT match customers by name to fill in a missing code, anywhere.
  - Do NOT write to Firestore. Do NOT add dependencies.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. The Customers page shows the three original cards, the four calibration cards,
   the Follow-up list, then the one customer list — no "Calibration by customer" table.
2. The CPPC row in Follow-up shows "Not linked to a customer…", is not clickable as a
   customer, and its SCS-CAL-26034 Job link opens the job.
3. After you open SCS-CAL-26034, pick CPPC from the customer suggestion list and save,
   the row shows "CPPC … (CM-xxxxx)" and clicking it opens CPPC's page with that
   instrument listed. (If CPPC is not in the customer list, create it first.)
4. Test count went up by 3; no existing test changed; tsc exit 0.
