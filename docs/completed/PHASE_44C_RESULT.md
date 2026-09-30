# Phase 44C — Result: Customers page cleanup

Date: 2026-09-28 · Model: Sonnet 5

## Pre-work
- Branch `feature/trace-ui` (expected). `git worktree list`: one worktree,
  `C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]`.
- Node processes (excluding the unrelated `@modelcontextprotocol/server-pdf` ones):
  PID 28272 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`;
  PID 18680 `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`, which owns port 5173.
  Nothing runs from `LIMS-New-Backup`.
- No checkout / restore / stash / reset / clean run.

## Tests and type-check
| | Test files | Tests |
|---|---|---|
| Before | 93 | 1986 |
| After | 93 | 1986 (equal, as required) |

`npx tsc --noEmit`: exit 0. `npm test`: exit 0. Run one after the other.

## Files and lines (post-edit)
- `src/components/customers/CustomerCalibrationDashboard.tsx` (rewritten, 43 lines): one "Instruments" card —
  heading, then Total · Overdue · Due ≤ 60 days · Not due in a `flex gap-8` row. Still `summarize(rows)`; no outer
  `mb-6`/grid.
- `src/pages/CustomersPage.tsx`, Stats block (~214–251): one `md:grid-cols-2` row; left cell the "Customers" card
  (Total · Active · New this month, same three calculations), right cell the dashboard card, with the same
  loading / error messages moved into that cell. The separate dashboard block is gone.
- `src/components/customers/CustomerListView.tsx` (125 lines): 7 columns
  (Code | Name | Instruments | Due ≤ 60 days | Overdue | Contact | Created); Contact cell = name over
  `phone · email` (empty parts omitted, `—` if all empty); count headers/cells `whitespace-nowrap` and `text-center`;
  zero counts are `—` in `text-gray-300`; Name cell `min-w-[14rem]`; `px-4 py-3` padding; wrapper `overflow-x-auto`.
  `calibrationCounts` / `calibrationLoading` props, the `…` loading state and row click are unchanged.

Not touched: Card and Grid views, Follow-up page, customer page, any service or test. No calculation, dependency or
Firestore change.

## Values
Nothing shown before was removed: Contact, Email and Phone all still appear (merged into the Contact cell); all six
stat values still appear (in two cards). Visible wording changed slightly as specified ("New this month",
"Due ≤ 60 days").

## Prompt facts checked
Anchors matched by content and line: Stats block `CustomersPage.tsx:214-236`, dashboard block `:238-246`, dashboard cards
`:22-39`, list `:45`, `:61`. No fact was wrong.

## Could not verify
- **No visual check** (no signed-in session). Not confirmed: that no header wraps and nothing is cut off at your
  screen width, how the two cards look side by side, or the faint-dash appearance.
- Note for your check: `min-w-[14rem]` and the seven columns can still exceed a narrow window; that case now scrolls
  horizontally instead of being cut off.
- Verified: `tsc` clean, 1986 tests pass, and the dev server (PID 18680, project directory) compiled all three files
  with HTTP 200.
- A non-zero **Instruments** count keeps today's grey (`text-gray-500`) as the prompt says ("non-zero keeps today's
  colouring"); it is fainter than the coloured Due/Overdue numbers.
