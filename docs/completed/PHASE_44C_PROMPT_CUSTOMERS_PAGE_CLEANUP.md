# Phase 44C — Tidy the Customers page (stats and list table)

## Model and effort
**Claude Sonnet 5 · Effort: Medium**

Layout only, three files, no logic or data changes, no test changes. Fully specified below.

## Context for a fresh session
Read `docs/PHASE_44B_RESULT.md`. State: 93 files / 1986 tests, tsc exit 0, branch `feature/trace-ui`.

The owner finds the Customers page cluttered (screenshot, 2026-09-28):
- Seven stat boxes in two rows: `src/pages/CustomersPage.tsx:214-236` (Total / Active /
  New this month) and `src/components/customers/CustomerCalibrationDashboard.tsx:22-39`
  (Instruments / Overdue / Due within 60 days / Not due).
- The List table (`src/components/customers/CustomerListView.tsx`) has 10 columns: the
  "Due in 60 days" header wraps onto four lines (`:61`), names wrap onto three lines,
  Phone and Created are pushed off the right edge (`:45` uses `overflow-hidden`), and
  zeros in the count columns are as loud as real numbers.

Target layout, decided:
1. **Stats: one row, two cards** side by side (`grid grid-cols-1 md:grid-cols-2 gap-4 mb-6`).
   - Card "Customers": Total · Active · New this month
   - Card "Instruments": Total · Overdue · Due ≤ 60 days · Not due
   Inside each card: a small heading (`text-sm font-medium text-gray-700 mb-3`), then the
   numbers in a row (`flex gap-8`), each as a small grey label (`text-xs text-gray-500`)
   above the number (`text-xl font-semibold`). Keep today's colours: Active green,
   New blue, Overdue red, Due amber, Not due green, totals gray-900.
2. **List table: 7 columns** —
   Code | Name | Instruments | Due ≤ 60 days | Overdue | Contact | Created
   - Contact merges today's Contact, Email and Phone: line 1 the contact name
     (`text-sm text-gray-900`), line 2 `phone · email` (`text-xs text-gray-500`), omitting
     whichever is empty; all empty -> '—'.
   - Count columns: headers `whitespace-nowrap`, header and cells `text-center`.
     A zero shows as '—' in `text-gray-300`; non-zero keeps today's colouring.
   - Name cell `min-w-[14rem]` so names wrap at most once.
   - Cell padding `px-6 py-4` -> `px-4 py-3`, headers `px-6 py-3` -> `px-4 py-3`.
   - Wrapper `overflow-hidden` -> `overflow-x-auto` so nothing is ever cut off.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1
  - docs/PHASE_44C_PROMPT_CUSTOMERS_PAGE_CLEANUP.md — this file (the target layout)
  - src/pages/CustomersPage.tsx, src/components/customers/CustomerCalibrationDashboard.tsx,
    src/components/customers/CustomerListView.tsx
Do not survey anything else.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup.
Expected branch: feature/trace-ui. NEVER run git checkout, restore, stash, reset or clean.
Run `npm test`; record counts before any edit (expected 93 files / 1986 tests).

## Task 1 — Stats row
  - CustomerCalibrationDashboard.tsx: render ONE card, "Instruments", as specified
    (no outer mb-6 / grid of its own). Numbers still come from summarize(rows).
  - CustomersPage.tsx: replace the Stats block (~:214-236) and the dashboard block
    (~:238-246) with one `md:grid-cols-2` row: the "Customers" card (same three values
    and same calculations as today) and, beside it, the dashboard card. The existing
    loading and error messages for jobs move inside that second cell, same text.

## Task 2 — List table
CustomerListView.tsx only, as specified above. Keep the `calibrationCounts` /
`calibrationLoading` props and the '…' loading behaviour exactly as they are.
Row click behaviour unchanged.

## Task 3 — Report
Run `npm test` and `npx tsc --noEmit` one after the other. Write
docs/PHASE_44C_RESULT.md: pre-work output, test counts before/after (must be equal),
tsc exit code, files and line ranges changed, anything in this prompt found wrong.

## Constraints
  - Touch ONLY the three files above and docs/PHASE_44C_RESULT.md.
  - Do NOT change Card or Grid views, the Follow-up page, the customer page, or any
    service/test. No calculation changes. No new dependencies. No Firestore writes.
  - Do NOT remove any value that is shown today — only rearrange it.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
On the Customers page (List view): one row with two stat cards instead of seven boxes;
the table has 7 columns, no header wraps, nothing is cut off at the right, zero counts
are faint dashes, and phone/email sit under the contact name. Test count unchanged, tsc 0.
