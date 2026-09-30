# Phase 44 correction — Result

Date: 2026-09-28 · Model: Sonnet 5

## Pre-work
- Branch: `feature/trace-ui` (expected).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]`.
- `git status`: Phase 44 files as before (3 modified tracked files, the new untracked files); earlier-phase uncommitted
  work untouched. No checkout / restore / stash / reset / clean run.
- Node processes (excluding the unrelated `@modelcontextprotocol/server-pdf` ones):
  PID 28272 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`;
  PID 18680 `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`, which owns port 5173.
  Nothing runs from `LIMS-New-Backup`.

## Tests and type-check
| | Test files | Tests |
|---|---|---|
| Before any edit | 93 | 1979 |
| After | 93 | 1982 (+3) |

`npx tsc --noEmit`: exit 0. `npm test`: exit 0. `tsc` and `npm test` were run one after the other, not in parallel.
Before the fix, tests a and b failed and c already passed (the empty code merged all unlinked jobs, which happens to
give c's expected answer); after the fix all three pass.

| Test | Result |
|---|---|
| a. `customerCode` undefined → `row.customerCode === ''` | PASS |
| b. two unlinked jobs, names `A Co` / `B Co`, same serial → two instruments | PASS |
| c. two unlinked jobs, ` a co ` / `A CO`, same serial, 2024/2025 → one instrument, older `recalibrated` | PASS |

No existing test case was edited; tests were added only.

## Files and lines
- `src/services/customerEquipmentHistory.ts`
  - 25: doc comment on `customerCode` in `CustomerEquipmentRow` (empty means unlinked).
  - 148–149: `customerCode = str(job.customerCode).trim()` and `customerName` hoisted per job.
  - 162–165: group key uses `customerCode`, or `NAME:<trimmed upper-case customerName>` when the code is empty.
  - 173–174: row uses those two values.
- `src/services/__tests__/customerEquipmentHistory.test.ts`: added block at 243–279 (`describe('jobs not linked…')`,
  tests a–c). Nothing else changed.
- `src/components/customers/CustomerCalibrationDashboard.tsx`: removed the "Calibration by customer" block, the
  `perCustomer` memo, `useNavigate`/`navigate` and the `summarizeByCustomer` import; the Follow-up Customer cell (~74–86)
  now renders a link only when `customerCode` is non-empty, otherwise the name (or `—`) plus a grey note
  "Not linked to a customer — open the job and choose the customer". Count cards and the Job link unchanged.
- `summarizeByCustomer` and its test were **not** removed from the service.

Not touched: `JobModal.tsx`, `CustomersPage.tsx`, `CustomerDetailPage.tsx`, any data. No Firestore writes, no
dependencies, no name-matching to fill in a code.

## Prompt facts checked
- The cause is real: `JobModal.tsx` `handleCompanyNameChange` is at lines 747–762 (prompt said 745–760) and clears
  `customerCode` when the typed name differs from the linked customer's name.
- Service line anchors (~155–157) and dashboard anchors (~56–94, ~117–120) matched by content.
- No fact was wrong enough to stop.

## Observations, not acted on
- `summarizeByCustomer` would put every unlinked row under the empty code as one "customer". It no longer feeds any UI,
  so I left it as specified; if it is ever used again it should skip empty codes.
- Unlinked instruments appear on no customer's page (the detail page filters by code, and the route param is never
  empty). The Follow-up list is the only place they show, and only while overdue or due within 60 days; a not-due
  unlinked instrument still counts in the four cards but is not listed anywhere.
- The "unlinked" name key relies on the typed name matching exactly (case and outer spaces aside). A misspelt name for
  the same instrument becomes a separate instrument, and its older row would not show as "Recalibrated". The intended
  fix is to link the job, as the owner decided.

## Could not verify
- No signed-in click-through: I did not confirm in a browser that the duplicate table is gone, that the CPPC row shows
  the note and is not clickable, or that the SCS-CAL-26034 Job link opens the job. I also did not do the relink test
  (Done-when item 3), which changes real job data and needs a signed-in session.
- Verified only by `tsc`, the unit tests, and by grepping the component (the note is present; `perCustomer`,
  `useNavigate` and `summarizeByCustomer` are gone).
