# Phase 44B — Result

Date: 2026-09-28 · Model: Sonnet 5

## Pre-work
- Branch `feature/trace-ui` (expected). `git worktree list`: one worktree,
  `C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]`.
- `git status`: Phase 44 files present as before; earlier-phase uncommitted work untouched.
  No checkout / restore / stash / reset / clean run.
- Node processes (excluding the unrelated `@modelcontextprotocol/server-pdf` ones):
  PID 28272 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`;
  PID 18680 `node "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`, which owns port 5173.
  Nothing runs from `LIMS-New-Backup`.

## Tests and type-check
| | Test files | Tests |
|---|---|---|
| Before any edit | 93 | 1982 |
| After Task 1 (the gate) | 93 | 1986 |
| Final | 93 | 1986 (+4) |

- Gate: after the key change all 1982 existing tests still passed, so nothing needed to be reported or edited.
- `npx tsc --noEmit`: exit 0. `npm test`: exit 0. Run one after the other, not in parallel.
- Before the fix, d, f and g failed and e already passed (whitespace/case already normalised by the old key, which
  had no type part); after it all four pass.

| Test | Result |
|---|---|
| d. same serial, `Force Gauge` / `Torque Wrench` → two instruments, both latest, neither recalibrated | PASS |
| e. `' force  gauge '` (2024) / `'FORCE GAUGE'` (2025) → one instrument, 2024 row recalibrated | PASS |
| f. `summarizeByCustomer` ignores a row with `customerCode ''` | PASS |
| g. row carries job contact / phone / email; `''` when missing | PASS |

No existing test was modified (additions only).

## Files and lines (post-edit line numbers)
- `src/services/customerEquipmentHistory.ts`: 29–31 (new row fields `jobCustomerContact/Phone/Email`),
  ~166–173 (`typeKey` and the new group key), 184–186 (fields filled from the job, trimmed), 263
  (`summarizeByCustomer` skips empty codes; doc comment updated above it).
- `src/services/__tests__/customerEquipmentHistory.test.ts`: added block 281–344 (tests d–g).
- `src/components/customers/CustomerListView.tsx`: new optional props `calibrationCounts`, `calibrationLoading` (~10–25);
  three columns after Name — header (~55) and cells (~93).
- `src/components/customers/CustomerCardView.tsx` and `CustomerGridView.tsx`: same two props (~11–26) and the extra
  counts line at the bottom of each card (Card ~69–74, Grid ~60).
- `src/pages/CustomersPage.tsx`: imports (15–20), `countsByCustomer` + `calibrationProps` (24–39), Follow-up button
  (191–198), props spread into the three views (261–279 hunks; the other `+` lines in the diff are Phase 44 code).
- `src/pages/CustomerFollowUpPage.tsx` (new, 166 lines).
- `src/App.tsx`: import (line 15); route `customers/follow-up` at line 114, directly before `customers/:customerCode`.
- `src/components/customers/CustomerCalibrationDashboard.tsx`: Follow-up block, its memo and the unused imports/`TH`
  removed; now 43 lines with only the four count cards.
- `src/pages/CustomerDetailPage.tsx`: line 96, `Address` first line with `whitespace-pre-line`.

Not touched: any other file. No Firestore writes, no dependencies, no date rules or status labels changed, no name-based
customer matching.

## Behaviour notes
- **Loading / error:** the views show `…` while jobs load. If jobs fail to load the page passes no counts at all, so the
  list shows no calibration columns/lines rather than misleading zeros (the dashboard already shows the error).
- **Contact fallback (Follow-up):** customer document's contact / phone / email first; if empty, or the row has no
  customer code, the job's own value; else `—`. Phone → `tel:` (spaces/dashes stripped from the href only), email →
  `mailto:`.
- **Route:** a customer whose code is literally `follow-up` would be shadowed by the new route. Customer codes are
  `CM-YYNNN`, so this is theoretical.
- The four cards on the Customers page still count unlinked rows (test f pins that); the per-customer counts do not
  (they have no customer to belong to).

## Prompt facts checked
All anchors matched by content (`customerEquipmentHistory.ts:245`, `types/index.ts:125-130`, `CustomersPage.tsx:175`,
`CustomerDetailPage.tsx:95-99`); `Job` has `customerContact`, `customerPhone?`, `customerEmail?`. No fact was wrong
enough to stop.

## Consequences of the grouping change worth knowing
- Equipment type is keyed on the item **name**. Two names for the same type (a rename, a typo, `UTM` vs
  `Universal Testing Machine`) become two instruments, so the older one keeps showing as its own status (possibly
  "Overdue") instead of "Recalibrated". Fixing that means normalising names or using `equipmentTypeId`, which the prompt
  ruled out.
- Existing data grouped before this change may now show more instruments than it did.

## Could not verify
- **No signed-in click-through.** Not confirmed in a browser: the counts in List / Card / Grid, the Follow-up button and
  page, the contact/phone/email columns against real customers, the address line, and that the real UTM
  Force/Extensometer case now shows as two instruments. Visual layout of the card/grid counts line (wrapping in the
  narrow grid cards) is unchecked.
- What was verified: `tsc` clean; 1986 unit tests pass; the dev server (PID 18680, project directory) compiled all eight
  changed/new modules with HTTP 200.
- No component/render tests exist for the new UI pieces (not requested).
