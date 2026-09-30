# Phase 44 — Result: customer equipment history and recalibration dashboard

Date: 2026-09-28 · Model: Sonnet 5

## Pre-work (CLAUDE.md RULE 3/4/8)

- `git branch`: current branch `feature/trace-ui` (also present: `feature/analysis-module`,
  `feature/calculation-trace`, `feature/ci-test-gate`, `feature/data-recorder`, `master`,
  `recovery-before-20251128-113145`, `recovery/20251128-115142`). Matches the expected branch.
- `git worktree list`: exactly one worktree — `C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]`.
- `git status`: uncommitted work from earlier phases present (untouched). No git checkout / restore / stash /
  reset / clean was run by me.
- Dev server: port 5173 is owned by PID 18680,
  `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`, started by PID 28272
  `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`.
  It serves the project directory I edited. The other `node.exe` processes are `@modelcontextprotocol/server-pdf`
  (from `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...`), unrelated.
- `LIMS-New-Backup` exists as a directory inside the project root; **no process runs from it**.

## Tests and type-check

| | Test files | Tests |
|---|---|---|
| Before any edit | 92 | 1958 |
| After | 93 | 1979 (+21, all in the new file) |

- `npx tsc --noEmit`: exit code **0** (run twice, second time after the final code change).
- `npm test` after the final change: 93 files / 1979 tests passed, exit 0 — confirmed on two consecutive serial runs.
- No existing test was modified or touched.

### Flaky-looking failure I saw and did not fully explain
My first post-change `npm test` (run in parallel with `tsc`) reported 4 failures: 1 in my own new file (a real bug,
below) and 3 in `src/services/__tests__/pdfTemplateRenderer.test.ts` (treb-table tests). Two later serial full runs
passed everything, and `git diff` shows I did not touch `pdfTemplateRenderer.ts` or its test. I believe machine load
from the parallel `tsc` was the cause, but I did not reproduce or diagnose it, so treat that as unconfirmed.

## Task 1 cases (`src/services/__tests__/customerEquipmentHistory.test.ts`, today = 2026-09-28 local)

| # | Case | Result |
|---|---|---|
| 1 | cal 2025-09-28 → due 2026-09-28, 0 days, due-soon | PASS |
| 2 | cal 2025-09-27 → due 2026-09-27, −1, overdue | PASS |
| 3 | cal 2025-11-27 → due 2026-11-27, 60, due-soon | PASS |
| 4 | cal 2025-11-28 → due 2026-11-28, 61, not-due | PASS |
| 5 | cal 2024-02-29 → due 2025-02-28 | PASS |
| 6 | Void / Superseded / isDeleted → no rows | PASS |
| 7 | Pending undated → no row; Completed undated → `no-date`, not counted | PASS |
| 8 | `' ab123 '` (2024) vs `'AB123'` (2025) → 2025 latest, 2024 recalibrated, total 1 | PASS |
| 9 | same serial, two customerCodes → two instruments | PASS |
| 10 | two empty-serial items → two instruments | PASS |
| 11 | empty item cert, job cert `X-001` → row shows `X-001` | PASS |
| 12 | `28/09/2025` in Completed job → `no-date` | PASS |
| 13 | `summarizeByCustomer` ordering | PASS |

Plus 8 extra tests: display helpers (2), createdAt tie-break, no-date never beats dated, recalibrated-not-overdue,
blank/whitespace date, calendar-invalid date (`2025-02-31`), job with no `equipment` array.

## Bug found in my own code while testing (fixed)
`isValidDateOnly('')` initially returned **true** (an invalid `Date` formats to `''`, which equalled the empty input).
Effect: an item saved with `calibrationDate: ''` — the normal value from the job form — would have been treated as
dated and produced a garbage row. Case 7 did not catch it (that fixture has no `calibrationDate` field at all); the
`formatDateDMY('')` test did. Fixed by rejecting empty strings and NaN dates explicitly, with a regression test
(`empty or whitespace calibrationDate...`).

## Files

Created (4 named in the prompt, plus this report):
- `src/services/customerEquipmentHistory.ts` (259 lines) — pure derivation + `STATUS_LABELS`, `formatDateDMY`,
  `describeDaysUntilDue`.
- `src/services/__tests__/customerEquipmentHistory.test.ts` (311 lines)
- `src/pages/CustomerDetailPage.tsx` (169 lines)
- `src/components/customers/CustomerCalibrationDashboard.tsx` (147 lines)
- `docs/PHASE_44_RESULT.md`

Edited (line numbers in the post-edit file):
- `src/App.tsx`: line 14 (import), line 113 (route, directly after `customers`).
- `src/pages/CustomersPage.tsx`: 1 (`useMemo`), 2 (`useNavigate` — the `@@ -1 +1,2` hunk), 13 and 15–16 (imports),
  20–23 (`navigate`, `useJobs`, `equipmentRows`), 68–71 (`handleOpenCustomer`), 214–222 (dashboard render below
  Stats, with loading/error states), 237 / 244 / 251 (the three `onCustomerClick` props).
  `handleEditCustomer`, the modal, export and create buttons untouched.
- `src/utils/pageHeaderFromRoute.ts`: 31–34 added; the `case '/customers'` line removed (subsumed by the new check).

Not touched: firestore.rules, jobService.ts, JobModal.tsx, CustomerModal.tsx, customer view components, any test,
package.json. No Firestore writes anywhere; no new dependencies.

Deviation from "touch only the named files": none in file count. I placed the three shared display helpers in the
pure module instead of adding a fifth file, since both UI pieces need them.

## Prompt facts checked
All facts I checked matched by content, at the line numbers given: `Equipment` (`types/index.ts:103-133`),
`JobStatus` (`:207`), `Job` (`:209-246`), customer id = code (`customerService.ts:47`), `subscribeToJobs` excluding
`isDeleted` (`jobService.ts:71-101`, not `65-100` — off by a few lines), route lines `App.tsx:104` / `:111`,
CustomersPage `:179` / `:217,224,231`, `pageHeaderFromRoute.ts:32`. `JobModal` sets `job.customerCode` from the customer
id (`JobModal.tsx:729`), and `getJobById` reads `doc(db,'jobs',id)`, so `/jobs/<job.id>` is right. No fact was wrong
enough to stop.

## Judgement calls and rule interactions worth the owner's attention
- **Not-found vs. load error:** `getCustomerByCode` throws for both a missing customer and a network/permission
  failure, so the detail page shows "not found" for either. I did not change `customerService`.
- **Extra date validation:** "valid YYYY-MM-DD" is implemented as a real calendar day, so `2025-02-31` is treated as
  no date (the given helper `parseDateStringAsLocal` would roll it to 3 March).
- **Undated Completed row of a dated instrument** becomes "Recalibrated" (per the prompt's isLatest rule), because
  same serial = same instrument. That label can look odd for a no-date row.
- **Job status is not checked for dated items** (per D5, only Void/Superseded are excluded). A dated item in a
  Pending / In Progress job counts as calibrated and, if newer, hides the older certificate as "Recalibrated" before
  its own certificate is issued.
- **Customer name in the summary** comes from `job.customerName` (first non-empty), not the customer document, so a
  renamed customer can show an older name in the dashboard. The detail page header uses the customer document.
- The repository has 3 pre-existing git stashes (`git stash list`); I neither created nor touched them.

## Could not verify
- **A signed-in click-through was not done** (the app needs a login I do not have). Not verified in a browser: how the
  dashboard and detail page look, the row-click navigation, the Job links, "Edit customer" saving, and the
  card/grid/list customer clicks.
- What I did verify: `tsc` clean; the running dev server (PID 18680, project directory) compiled
  `CustomerDetailPage.tsx`, `CustomerCalibrationDashboard.tsx`, `CustomersPage.tsx`,
  `customerEquipmentHistory.ts` and `App.tsx` with HTTP 200; all derivation logic is covered by unit tests.
- No component/render tests were written for the two UI pieces (not requested).
- "Done when" item 4 (spot-check a real instrument's due date) needs real data and a signed-in session.
