# Phase 96 — RESULT: Follow-up "All calibrated" tab, and Completed-only due counts

Date: 2026-12-11 · Model: Claude Opus 5.5 · Effort: High · Nothing committed (owner commits).

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` (as expected) |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  53b74df [feature/trace-ui]` and `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)`. Left alone (RULE 6). |
| `git status --short` | 43 lines, as expected (41 + the prompt + docs/PHASE_96_STATUS.md) |
| `node.exe` processes | **none**. Nothing listening on :5173. No dev server was running, so nothing ran from LIMS-New-Backup or anywhere else. All edits went to `C:\Users\seela\Desktop\LIMS-New`, the folder the dev server normally runs from. |

## 2. Baseline (carried, not re-run)

    $since = 10 December 2026 10:58:35 (docs\completed\PHASE_95E_CORRECTION_RESULT.md)
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | (newer than $since)
    -> (empty list)

HEAD = 53b74df and the list was empty, so the baseline was carried from
docs/completed/PHASE_95D2_RESULT.md:442: **353 files / 6456 tests, 0 failed; tsc exit 0.**

## 3. Task 1 gate (run before any Task 2 file existed)

At 14:07:58 `Test-Path src\services\calibratedInstrumentsView.ts` returned `False`. Then:

    npx vitest run src/services/__tests__/customerEquipmentHistory.test.ts src/services/__tests__/phase96CalibratedInstruments.test.ts
     ✓ src/services/__tests__/phase96CalibratedInstruments.test.ts (21 tests)
     ✓ src/services/__tests__/customerEquipmentHistory.test.ts (28 tests)
     Test Files  2 passed (2)
          Tests  49 passed (49)
       Start at  14:08:05
    exit 0

`git diff --stat -- src/services/__tests__/customerEquipmentHistory.test.ts` → empty (unmodified).
**Gate passed.**

What Task 1 changed in `src/services/customerEquipmentHistory.ts`:
- `buildEquipmentRows(jobs, today, options?: { completedOnly?: boolean })`. One added line right after the
  Void/Superseded/deleted skip: `if (options?.completedOnly && job.status !== 'Completed') continue;`.
  Without the option nothing else changes.
- `instrumentKeyOf(customerCode, customerName, serialNumber, itemName): string | null` is exported. It
  returns `null` for an empty or blank serial. It builds the same string the old inline code built:
  owner key + `\u0000` + serial key + `\u0000` + type key. `buildEquipmentRows` uses it for every row
  with a serial. An empty serial keeps the old unique key (`ownerKey\u0000\u0001<index>`), via a small
  private `ownerKeyOf`.
- `openJobsByInstrument(jobs): Map<string, OpenJobRef>` (`OpenJobRef = { jobDocId, jobId, status }`):
  - counts only Pending, Proceeding, In Progress and Halt jobs that are not deleted;
  - skips items with no serial;
  - when several open jobs hold one instrument, keeps the latest `createdAtMs` (on a tie, the first one met).

## 4. Files created or edited

| File | Status | Lines now |
|---|---|---|
| src/services/customerEquipmentHistory.ts | edited (Task 1) | 423 (was 361) |
| src/services/__tests__/phase96CalibratedInstruments.test.ts | new (Tasks 1+2, 36 tests) | 409 |
| src/services/calibratedInstrumentsView.ts | new (Task 2) | 211 |
| src/components/customers/OpenJobBadge.tsx | new (Task 2) | 19 |
| src/components/customers/CalibratedInstrumentsTab.tsx | new (Task 3) | 244 |
| src/pages/CustomerFollowUpPage.tsx | edited (Task 3) | 233 (was 166) |
| src/pages/CustomersPage.tsx | edited (Task 4, 1 line) | — |
| src/pages/CustomerDetailPage.tsx | edited (Task 4, 1 line) | — |
| src/pages/CustomerInstrumentPage.tsx | edited (Task 4, 1 line) | — |
| src/services/customerPortalService.ts | edited (Task 4, 1 line) | — |
| src/pages/__tests__/phase96FollowUpTabs.test.tsx | new (Task 4 page test, 6 tests) | 205 |
| docs/PHASE_96_RESULT.md | new | this file |

`git diff --stat` of the edited tracked files: 6 files changed, 159 insertions(+), 30 deletions(-).
All new and edited files use LF line endings and have no BOM (checked byte counts).
`git status --short` is now 55 lines: 43 + 6 modified + 5 new source/test files + this RESULT.

### Task 4 diffs (exactly one line each)

    src/pages/CustomersPage.tsx @@ -30 +30 @@
    -  const equipmentRows = useMemo(() => buildEquipmentRows(jobs, new Date()), [jobs]);
    +  const equipmentRows = useMemo(() => buildEquipmentRows(jobs, new Date(), { completedOnly: true }), [jobs]);

    src/pages/CustomerDetailPage.tsx @@ -112 +112 @@
    -      buildEquipmentRows(jobs, new Date())
    +      buildEquipmentRows(jobs, new Date(), { completedOnly: true })

    src/pages/CustomerInstrumentPage.tsx @@ -115 +115 @@
    -    const rows = buildEquipmentRows(jobs, new Date());
    +    const rows = buildEquipmentRows(jobs, new Date(), { completedOnly: true });

    src/services/customerPortalService.ts @@ -103 +103 @@
    -  const rows = buildEquipmentRows(data.jobs.map(toJob), new Date()).filter(
    +  const rows = buildEquipmentRows(data.jobs.map(toJob), new Date(), { completedOnly: true }).filter(

The portal doc comment was **not** changed. The file header says the list is built "with the same
`buildEquipmentRows` the staff customer page uses", which is still true, and it does not state the old
rule. The portal change does have an effect: the Cloud Function sends every job except deleted, Void
and Superseded ones (functions/src/customerPortal.ts:211), so open jobs reach the portal.

### Unchanged files (proof)

    git diff --stat -- src/utils/instrumentPick.ts src/components/MasterListsManagementModal.tsx
    -> (empty)
    git diff --stat -- '*.test.ts' '*.test.tsx'
    -> (empty: no tracked test file changed)

The only test files written since the baseline time are the two new Phase 96 files
(`find src -name '*.test.ts*' -newer docs/completed/PHASE_95E_CORRECTION_RESULT.md`).

## 5. What the screens do now

- **Follow-up page** (`/customers/follow-up`):
  - Two tabs, "Due / overdue (N)" and "All calibrated (M)". The page always opens on Due / overdue
    (tab state starts at 'due' on every mount). Counts show once loading has finished.
  - Rows come from `buildEquipmentRows(jobs, new Date(), { completedOnly: true })`.
  - Tab 1 keeps its columns and wording. OpenJobBadge sits under the Job link.
  - The subtitle line changes with the tab.
- **All calibrated tab** (`CalibratedInstrumentsTab`):
  - Filter bar: Search, Customer (linked customers in the rows), Calibration type, Due from and Due to
    (month inputs), Clear. A "Showing X of M" line.
  - The 14 O5 columns in order. Dates are DD/MM/YYYY.
  - Calibration date and Next due are header buttons with ▲/▼ and `aria-sort`.
  - Phone opens tel:, email opens mailto:. The Job cell has the link plus the badge.
  - Unlinked rows: Customer code "—", and the existing note under the name.
  - No-date rows: always last, tinted amber, with "No calibration date — open the job to fix it".
  - No results: "No instruments match the filters".
  - If the register fails to load: Machine name "—" and a one-line note above the table.
  - No Export button.
- **Customers page** (Instruments card and per-customer counts), **customer detail page**, **customer
  instrument page** and **customer portal**: only items of Completed jobs.
- **Not changed:** the Job-form instrument pick and Popup Lists.

## 6. Final checks

    npx vitest run --reporter=dot
     Test Files  355 passed (355)
          Tests  6498 passed (6498)
     Duration  373.75s
    vitest exit 0

355 / 6498 = baseline 353 / 6456 + 2 new files and 42 new tests (36 + 6). 0 failed.

    npx tsc --noEmit   -> exit 0
    npm run build      -> "✓ built in 28.73s", exit 0
                          (the usual "Some chunks are larger than 500 kB" warning)

## 7. Things in the prompt found to be wrong or worth noting

1. **Worktree "(prunable)".** Git does not mark phase-75-email-code-login as prunable.
   `git worktree list --porcelain` shows it as `detached` with no `prunable` line, and its folder
   `.claude\worktrees\phase-75-email-code-login-5aad3b` exists. It was left alone either way.
2. **Minor line reference.** The Follow-up `<button>` in CustomersPage.tsx runs from line 213 to line 218.
   The prompt says 212-217; line 212 is the `{/* Follow-up Button */}` comment.
   Every other cited line and fact checked out: callers, JobStatus :229, Customer :138-162, route :143,
   contact fallback :102-104, note :116, register fields, the portal tests using only Completed jobs,
   and phase68e using `jobs: []`.
3. **Done-when item 2 asks to "compare with the counts recorded before the phase".** No dev server was
   running, so no before-counts were recorded in this session. The live hosting still runs the old
   code and can serve as the "before" for the planner's comparison.
4. **Stale line reference left in place.** customerPortalService.ts `toJob` comment cites
   "customerEquipmentHistory.ts:149-198". Those lines moved with Task 1, but Task 4 allows only the
   one-line change in that file, so the comment was left as is. Worth fixing in a later phase.
5. **Behaviour note on unchanged grouping.** The owner key now reads the customer name through `str()`.
   For every string value the key is byte-for-byte the same as before; the 28 existing grouping tests
   pass unmodified. The only difference: a job whose `customerName` is a non-string (malformed data)
   no longer throws a TypeError.
6. **Behaviour note on counts.** On the Customers page, an instrument that is in the register and whose
   only calibration is in an open job still counts, now as a register-only instrument (Phase 68E rule).
   It no longer counts as overdue or due.
7. **Choices made where the prompt was silent:**
   - First click on "Next due" sorts ascending (soonest due first); first click on "Calibration date"
     sorts descending. A second click on either reverses.
   - Customer name falls back to the customer document's name when the job has none.
   - The calibration-type filter compares trimmed text exactly. Its options are the distinct trimmed types.
   - Ties within a date sort by customer code then serial, always ascending.

## 8. Not done here

- The planner's Chrome check on http://localhost:5173 (Done-when item 2). The dev server was not
  running and this session did not start it.
- No deploy is needed (no rules or functions changed).
