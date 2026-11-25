# Phase 72 — RESULT: Customer Office Phone, Tax ID, "Contact Phone"

Built 2026-11-05 on `feature/trace-ui`. Nothing committed, nothing deployed.

## Pre-work (CLAUDE.md RULE 3/4/8)
- Branch: `* feature/trace-ui` (other local branches exist but none is checked out).
- `git worktree list`: one worktree only — `C:/Users/seela/Desktop/LIMS-New  4cf4cb4 [feature/trace-ui]`.
- Dev server: `npm run dev` (PID 15272) and vite (PID 27664) run from
  `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`, i.e. the main project
  directory. No node process runs from LIMS-New-Backup. The other node processes are the PDF
  viewer MCP server, unrelated.
- `git status` before edits: `M src/components/CustomerModal.tsx` (Phase 71, kept as is) plus the untracked
  Phase 71/72 docs, a validation report, a serial-bracket backup JSON and the Phase 71 test.

## Test and tsc counts
| | Test files | Tests | `tsc --noEmit` |
|---|---|---|---|
| Before (baseline) | 277 passed | 4916 passed | clean |
| After | 278 passed | 4919 passed | clean |

The difference is the new test file (+1 file, +3 tests). No existing test was changed.

## Files changed (line numbers as found after the edit)
| File | Lines |
|---|---|
| `src/types/index.ts` | 144-149 — `Customer`: `phone` comment, new `officePhone?`, `taxId?` |
| `src/services/customerService.ts` | 25-26 `CustomerInput`; 135-136 `createCustomer` writes both (blank → `''`) |
| `src/components/CustomerModal.tsx` | 42-43 state; 55-56 load; 84-89 Tax ID check; 101-102 update data; 120-121 create call; 270-319 JSX |
| `src/pages/CustomerDetailPage.tsx` | 177-179 |
| `src/components/customers/CustomerCardView.tsx` | 66-78 |
| `src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx` | new, 3 tests |

Not touched: JobModal, ServiceRequestModal, CustomerListView, CustomerGridView, exportService,
firestore.rules, PDF template code. The stored field is still `phone`; no migration.

## Behaviour
- Form: Email on its own row; Contact Phone and Office Phone side by side; Tax ID on its own row below.
- Tax ID: spaces and dashes are removed, then it must be empty or exactly 13 ASCII digits. Otherwise
  "Tax ID must be 13 digits" is shown and nothing is saved (the check runs before `setLoading(true)`).
  The cleaned digits (or `''`) are saved on both create and update.
- Detail page header and card view: "Contact Phone:", and "Office Phone:" / "Tax ID:" only when they have a value.
- Job form and Service Request conversion call `createCustomer` unchanged, so they save blank
  Office Phone and Tax ID.

## The three new tests
1. Tax ID `123456789012` (12 digits) → error shown; `createCustomer`, increment, `updateDoc`, `setDoc` all not called. PASS
2. Tax ID `0-1055-12345-67-8` + Office Phone `02-123-4567` → `createCustomer` called with `taxId: '0105512345678'`
   and `officePhone: '02-123-4567'`; no error. PASS
3. Existing customer with Office Phone and Tax ID blank → "Contact Phone" still holds the old number;
   save calls `updateDoc` with `officePhone: ''`, `taxId: ''`, `phone` unchanged; no error. PASS

## Facts in the prompt that were wrong or off
- Line numbers in the modal were off by one for the Email/Phone row (found at 254-278, prompt said 255-279). Harmless.
- `src/types/index.ts` already has a `taxId?: string` at line 1554, but in `CompanyInfo.additionalInfo`
  (the company's own tax ID). It is unrelated to the customer field.
- `firestore.rules` confirmed: `match /customers` has no field whitelist, so no rules change.
- Layout: the prompt says "Office Phone beside Contact Phone" while Email already shared that row.
  Email now has its own full-width row. This is the one visible layout change beyond the new fields.
- `src/types/index.ts` is CRLF in the working tree (HEAD stores LF); the edit kept CRLF. The other four files are LF.

## Not verified
- Browser checks (the owner's "Done when" list) were not run here.

## Owner checks
1. Open an existing customer → Contact Phone keeps the old number; Office Phone and Tax ID are empty; Save works.
2. 12-digit Tax ID → "Tax ID must be 13 digits", nothing saved.
3. 13-digit Tax ID with dashes → after saving, shows 13 digits only.
4. The customer page and card view show Office Phone and Tax ID.
