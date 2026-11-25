# Phase 72 — Customer: Office Phone, Tax ID, Phone renamed Contact Phone

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
Small, fully specified edits to settled code. High because `customerService.createCustomer`
is shared by three callers (Customers page, Job form, Service Request conversion) and a
mistake there silently drops customer data. STOP (do not work around) if any anchor below
does not match the file, or if an existing test fails before you start.

## Context for a fresh session
- Previous phase: docs/completed/PHASE_71_RESULT.md (customer-number counter). Its changes
  to `src/components/CustomerModal.tsx` are UNCOMMITTED in the working tree — keep them,
  do not revert or reformat them.
- Verified by the planner on 2026-11-05 (re-locate each block by its content, report the
  line numbers you actually find):
  - `src/types/index.ts:137-156` — `interface Customer` has `phone?: string`; no office
    phone, no tax ID.
  - `src/services/customerService.ts:18-25` — `CustomerInput`; `:128-134` — `createCustomer`
    builds `customerData` field by field (`phone: data.phone || ''`), so a new field not
    listed there is never saved on create.
  - `src/components/CustomerModal.tsx:35-42` form state, `:44-53` load from customer,
    `:70-106` submit (UPDATE uses `updateDoc` directly with its own `customerData`; CREATE
    calls `customerService.createCustomer`), `:255-279` the Email/Phone input row
    (label text `Phone`).
  - `src/pages/CustomerDetailPage.tsx:177` — `Phone: {customer.phone}`.
  - `src/components/customers/CustomerCardView.tsx:64-68` — label `Phone:`.
  - `firestore.rules` `match /customers` has no field whitelist — no rules change needed.
- Owner's rulings: existing `phone` holds the CONTACT PERSON's phone → keep the stored
  field name `phone`, change only its on-screen label to "Contact Phone". New fields are
  optional. Tax ID must be 13 digits (no foreign customers). New fields appear on the
  Customers screens only — not in Job, not in PDF templates, not in CSV export.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_72_PROMPT_CUSTOMER_OFFICE_PHONE_TAX_ID.md — this file
  - src/types/index.ts (Customer interface only)
  - src/services/customerService.ts
  - src/components/CustomerModal.tsx
  - src/pages/CustomerDetailPage.tsx (header block only)
  - src/components/customers/CustomerCardView.tsx
  - src/components/__tests__/phase71CustomerModalNumbering.test.tsx — pattern for the new test

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub/cloud.
Do not commit; do not ask the owner to commit.

## Task 1 — Baseline
Run `npm test` and `npx tsc --noEmit`. Record pass/fail counts. If anything fails, STOP
and report — do not start Task 2.

## Task 2 — Data
  - `Customer` (src/types/index.ts): add `officePhone?: string;` and `taxId?: string;`
    next to `phone`. Do not rename `phone`.
  - `CustomerInput` (customerService.ts): add the same two optional fields.
  - `createCustomer`: add `officePhone: data.officePhone || ''` and
    `taxId: data.taxId || ''` to `customerData`, same style as `phone`.
    The Job form and Service Request callers are NOT edited — they simply save blanks.

## Task 3 — Customer form (CustomerModal.tsx)
  - Add `officePhone` and `taxId` to form state, to the load-from-customer block, to the
    UPDATE `customerData`, and to the CREATE `createCustomer({...})` call.
  - Inputs (both optional, same styling as existing ones):
      Office Phone  — type="tel"
      Tax ID        — type="text", inputMode="numeric"
    Change the existing label `Phone` to `Contact Phone`. Place Office Phone beside
    Contact Phone; Tax ID on its own row below. Keep the code plain and readable.
  - Tax ID check in handleSubmit, before setLoading(true):
      cleaned = taxId with spaces and dashes removed
      if cleaned is not empty and not exactly 13 digits →
        setError('Tax ID must be 13 digits') and return (nothing saved)
      save `cleaned` (digits only, or '' when blank)

## Task 4 — Display
  - CustomerDetailPage.tsx header: label `Phone:` → `Contact Phone:`; add
    `Office Phone:` and `Tax ID:` lines, each shown only when it has a value.
  - CustomerCardView.tsx: label `Phone:` → `Contact Phone:`; add `Office Phone:` and
    `Tax ID:` the same way.

## Task 5 — Test
New file src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx, following the
phase71 test's mocking pattern. Three cases only:
  1. Tax ID "123456789012" (12 digits) → error "Tax ID must be 13 digits", nothing saved.
  2. Tax ID "0-1055-12345-67-8" → saved as "0105512345678".
  3. Office Phone and Tax ID left blank on an existing customer → save succeeds.
Then run `npm test` and `npx tsc --noEmit` again.

## Task 6 — Report
Write docs/PHASE_72_RESULT.md containing: pre-work output; test and tsc counts before and
after; every file changed with the line ranges touched; the three new test results; any
fact in this prompt found to be wrong.
Then move PHASE_72_PROMPT_CUSTOMER_OFFICE_PHONE_TAX_ID.md and PHASE_72_RESULT.md into
docs/completed/.

## Constraints
  - Touch ONLY: src/types/index.ts, src/services/customerService.ts,
    src/components/CustomerModal.tsx, src/pages/CustomerDetailPage.tsx,
    src/components/customers/CustomerCardView.tsx, the new test file, and the RESULT file.
    Anything else, stop and ask.
  - Do NOT touch JobModal.tsx, ServiceRequestModal.tsx, CustomerListView.tsx,
    CustomerGridView.tsx, exportService.ts, firestore.rules, or any PDF template code.
  - Do NOT rename or migrate the stored `phone` field. No data migration of any kind.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner checks in the browser:
1. Open an existing customer → Contact Phone still shows the old number; Office Phone and
   Tax ID are empty; Save works without filling them.
2. Enter a 12-digit Tax ID → "Tax ID must be 13 digits", nothing saved.
3. Enter a 13-digit Tax ID with dashes → after saving, it shows 13 digits only.
4. The customer page shows Office Phone and Tax ID.
