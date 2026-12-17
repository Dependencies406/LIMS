# Phase 97A — RESULT: Excel export for Customers and Jobs (shared list-workbook builder)

Date: 2026-12-11 · Model: Claude Opus 5.5 · Effort: High · Nothing committed (owner commits). No deploy.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` (as expected) |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  53b74df [feature/trace-ui]` and `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)`. Left alone (RULE 6). |
| `git status --short` | 56 lines before any edit (the planner's 55 + this prompt). 59 after: + `src/pages/JobsPage.tsx` (M), `src/services/__tests__/phase97aListExport.test.ts`, `src/services/listExport/` (and this RESULT). |
| node processes | PID 31728 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 32296 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| port 5173 | `TCP [::1]:5173 LISTENING 32296` → the vite process above, whose script path is `C:\Users\seela\Desktop\LIMS-New\node_modules\...` (the main project folder). Nothing runs from `LIMS-New-Backup` (the folder exists inside the project; no process command line names it). |
| Peer sessions (ListAgents) | One: "Phase 96 prompt calibrated instruments tab", idle. No collision. |

Edits went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`, the folder the dev server serves.

## 2. Baseline

`$since` = `docs\completed\PHASE_96_RESULT.md` LastWriteTime **11-Dec-26 14:20:38** (CreationTime is the same, 14:20:38).
The move into `docs/completed/` kept the time: the STATUS file says Phase 96 closed at 14:29, and the newest
changed source file (`src/pages/__tests__/phase96FollowUpTabs.test.tsx`, 14:11:54) is older than 14:20:38, so this
is the Phase 96 finish time, not the move time.

    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | ...LastWriteTime -gt $since
    (empty)

HEAD = 53b74df and the list is empty → the suite was **not** run at the start. Baseline carried:
**355 files / 6498 tests / 0 failed, tsc exit 0** (Phase 96 RESULT §6).

## 3. Task 1 gate — pure builders + tests

Files (new, LF, no CR bytes):

| File | Lines | Content |
|---|---|---|
| `src/services/listExport/listWorkbook.ts` | 1-177 | `addListSheet`, `toExcelDate`, `cellValueFor`, `writeTitleLines`, `styleHeaderCell`, `writeDataCell`, `buildTitleLines`, `formatLocalDateTime`, `exportFileName` |
| `src/services/listExport/customersWorkbook.ts` | 1-78 | `buildCustomersWorkbook`, `customerColumns`, `COUNTS_NOT_AVAILABLE` |
| `src/services/listExport/jobsWorkbook.ts` | 1-341 | `buildJobsWorkbook`, `JOB_COLUMNS`, `ITEM_COLUMNS`, `resolveAssignedStaff`, `equipmentTypeLabel`, `summaryBlocks`, `SUMMARY_SCOPE_LINE`, `SUMMARY_HEADINGS` |
| `src/services/__tests__/phase97aListExport.test.ts` | 1-687 | 12 tests |

Gate run (only this file):

    npx vitest run src/services/__tests__/phase97aListExport.test.ts --reporter=dot
     Test Files  1 passed (1)
          Tests  12 passed (12)
       Start at  15:09:54
       Duration  2.85s
    exit 0

Two earlier runs of the same file failed, both on the test itself, not the builders:
1. 15:08:15 — the worker ran out of memory: my Summary reader looped to `sheet.rowCount + 1`, and ExcelJS
   `getCell()` on a row past the end adds that row, so the loop never ended. Fixed by fixing the last row before the loop.
2. 15:09:36 — 11 passed, 1 failed: the fixture had no staff row with a null average / percent (the check I added
   for "null → empty cell" said so). Added one Completed job (`SCS-CAL-26002`, staff "Visitor Tech", no received
   or expected-finish date) and updated the fixture count check (counted jobs 6 → 7).

Order on disk (LastWriteTime, all 2026-12-11): listWorkbook.ts 15:05:15, customersWorkbook.ts 15:06:25,
jobsWorkbook.ts 15:06:26, test file 15:09:50 → **gate pass 15:09:54** → downloadWorkbook.ts 15:10:04 →
CustomersPage.tsx 15:10:23 → JobsPage.tsx 15:11:00 (touched again later only to remove one unused import, see §6).
No Task 2 / Task 3 file was written before the gate passed.

What the tests check (each on a workbook written with `writeBuffer()` and loaded into a new `ExcelJS.Workbook`):
- sheet names and order (`Customers`; `Jobs`, `Items`, `Summary`); title lines 1-5 (line 1 bold), blank row,
  header texts and order, header style (bold, white, fill FF4472C4, thin border), frozen at the header row,
  autoFilter present; row counts; rows in the given order (not the fixture order).
- Thai text `บริษัท ทดสอบ จำกัด` (also Thai contact, address, title, comments) reads back unchanged.
- `'2026-01-31'` → a Date equal to `Date.UTC(2026, 0, 31)` with numFmt `dd/mm/yyyy`; a Date at local
  31/01/2026 23:30 → the same UTC day; `'not a date'` stays text (no date format); `'2026-02-30'`, `'31/01/2026'`, `''` are not dates.
- counts undefined → the three count columns empty, the note line `Instrument counts not available`, header one row down;
  a customer missing from the counts map → 0 / 0 / 0 (as the list shows).
- equipment type: known id (active or not) → name; `T9` → `Unknown type (T9)`; no id → `Type not set`.
- assigned staff: uid → `Somchai Dee`, email → `Nida Kaew`, full name → `Somchai Dee`, `'  Legacy Person  '` → `Legacy Person`, blank → empty.
- Summary: every table compared to a table the TEST builds field by field from `computeJobDashboardStats` /
  `computeJobTatStats` run on the same fixture (Void, Superseded and Halt jobs included; excluded = 2, Halt = 1);
  headings and header rows compared; 12 month rows; null average / percent → empty cell; and the number of
  numeric cells in the whole Summary sheet equals the number of numbers expected, so no unchecked number exists.

## 4. Task 2 — download helper

`src/services/listExport/downloadWorkbook.ts` (1-18, new): `downloadWorkbook(workbook, fileName)` — `writeBuffer` → Blob
(`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) → anchor click → `revokeObjectURL`. Nothing else.

## 5. Task 3 — the two pages

### 3a. `src/pages/CustomersPage.tsx` (line numbers in the current file)
- :14-26 imports: `exportService` import removed; `DUE_SOON_DAYS` added to the customerEquipmentHistory import;
  `useAuth`, `getCompanyInfo`, `staffDisplayName`, `buildTitleLines`, `exportFileName`, `buildCustomersWorkbook`, `downloadWorkbook`.
- :35-36 `currentUser` from `useAuth()`; `exporting` state.
- :117-152 `handleExportCustomers` is async: `getCompanyInfo()` (failure → companyName '' and continue), workbook from
  `filteredCustomers`, `dueSoonDays = DUE_SOON_DAYS`, `exportedBy = staffDisplayName(currentUser)` (else ''),
  filter `Search "<term>"` when the search box is not empty, file `LIMS_Customers_<yyyy-mm-dd>.xlsx`,
  toast `Customers exported to Excel`; on error `Failed to export customers`.
- :257-263 button `📥 Export Excel`, `disabled={exporting}`.

**Customers order finding:** `CustomerListView.tsx`, `CustomerCardView.tsx` and `CustomerGridView.tsx` contain no
`sort` (grep); the list view maps `customers` in the order given (`customers.map(...)`, :79). The page passes
`filteredCustomers`, which is `customers` (Firestore `orderBy('createdAt', 'desc')`) filtered, never re-sorted.
So the export uses `filteredCustomers` in that same order.

**Counts while jobs are loading (deviation; owner ruled 2026-12-11: keep it):** the prompt says counts = `calibrationCounts`
(undefined when `jobsError`). While jobs are still loading the list shows `…`, but `countsByCustomer` is then
built from no jobs, so exporting in that moment would write 0 / 0 / 0 for everyone. I pass `undefined` while
`jobsLoading` too (→ empty count cells + "Instrument counts not available"), the same "no misleading zeros"
rule as the jobs-error case. One line (:130); easy to revert if you prefer the literal rule.

### 3b. `src/pages/JobsPage.tsx` (line numbers in the current file)
- :1 `useCallback` added. :14-25 imports: `exportService` import removed; `staffDisplayName`, `useAuth`,
  `getCompanyInfo`, `exportFileName`, `buildJobsWorkbook`, `downloadWorkbook`; `type DashboardType`.
- :41 `currentUser`; :50 `exporting` state replaces `showExportMenu` (no other use of it existed).
- :59-62 `dashboardTypes` typed with `DashboardType`; new ref `dashboardLoad` holding the two load promises.
- :73-94 the users / equipment-types load moved into `startDashboardLoad()` (same services, same
  `dashboardLoadStarted` guard, same `setDashboardUsers` / `setDashboardTypes`, same console messages);
  the Overview effect calls it and keeps its two error toasts.
- :147-205 `handleExport()` (the `'csv' | 'summary'` branches removed).
- :378-385 the Export dropdown replaced by one button `📥 Export Excel`, `disabled={exporting}`.
- Tabs, filters and list views unchanged.

**How the export waits for users / types:** `startDashboardLoad()` starts the load once and keeps the two
promises in `dashboardLoad`. If the Overview was opened first, the export gets the SAME promises (already
settled or still in flight) and awaits them with `Promise.all`; if not, the export starts the load itself (the
guard is then set, so opening the Overview later does not load again and gets the state the load set). If either
promise rejects: console error, toast `Export failed: could not load staff names or equipment types`, no file.
The numbers are computed from the awaited values (not from React state, which may not have re-rendered yet) with
the same calls and inputs as the Overview: `computeJobDashboardStats({ jobs, customers, users, equipmentTypes,
today: new Date() })` and `computeJobTatStats({ jobs, users })`, where `jobs` / `customers` are the page's full
lists (ALL jobs, as the Overview). Jobs and Items sheets get `filteredJobs`. Filter text: `Search "<term>"` and
`Status <status>` joined with ` · ` (`none` when neither is set). File `LIMS_Jobs_<yyyy-mm-dd>.xlsx`, toast
`Jobs exported to Excel`; other errors → `Failed to export jobs`.
Known limits (not asked, left as is): a failed load is not retried until the page is reloaded (same as the
Overview today); when the export started the load and it fails, opening the Overview afterwards shows no
Overview error toast (the export already showed one).

`exportService.ts` not edited; its customer / job / summary functions are no longer called from these pages.

## 6. Final checks (Task 4)

    npx vitest run --reporter=dot      (15:11:45, 389.53 s)
     Test Files  356 passed (356)
          Tests  6510 passed (6510)
    exit 0
    356 / 6510 = baseline 355 / 6498 + 1 new file and 12 new tests. 0 failed.
    (The log also prints two "Could not load the pop-up list ... No \"getDocs\" export is defined on the
    firebase mock" messages from useJobPopupNames in some test file; they are console output, not failures.)

    npx tsc --noEmit   -> exit 0   (run twice: after Task 3, and again after removing the unused
                                    `buildTitleLines` import from JobsPage.tsx, which was the only edit
                                    made after the suite started; JobsPage.tsx is not imported by any test)
    npm run build      -> "✓ built in 51.51s", exit 0 (the usual "Some chunks are larger than 500 kB" warning)

Files left untouched (git status shows no change): exportService.ts, documentIndexExcelExportService.ts,
jobDashboardStats.ts, jobTatStats.ts, JobDashboardView.tsx, CustomerListView.tsx; no existing test edited;
no rules, no deploy, no file deleted, no window.alert / confirm / prompt added.

## 7. Things in the prompt found to be wrong or worth noting

No stated fact was wrong in a way that blocked the work, so I did not stop. Found:

1. **"Totals" is not an Overview section title.** The prompt asks for a heading "equal to the Overview section
   title (JobDashboardView.tsx :98, :195-208)" for each block, Totals included. On the Overview the totals are
   three cards ("Jobs counted", "Instrument items", "Unique instruments") and the line "Void / Superseded jobs not
   counted: n" — no section title. I used the heading `Totals` and the card / line wording as the row labels.
2. **"Later" in the month table.** The Overview shows the Later row only when it is above 0
   (JobDashboardView.tsx :165-167); the prompt lists Earlier, Later, No received date without that condition.
   The Summary always writes the Later row (0 when none), so the 12 + 3 rows are always there.
3. **Items "Equipment type" differs from the Summary's "Items per equipment type" for some items (as specified).**
   The prompt's Items rule goes by `equipmentTypeId` only (no id → `Type not set`). The Overview / Summary grouping
   also matches an item with no id by its name against an ACTIVE type, and puts other named items in
   "<name> (name only)" rows (jobDashboardStats.ts :18-24, :301-330). So an item with no type id appears as
   `Type not set` in the Items sheet but under a type (or a "(name only)" row) in the Summary. Built as the prompt
   says (test: the third item of SCS-CAL-26010). The owner may want the Items column to use the Overview rule.
4. **Jobs sheet / Items sheet "Rows" line.** `buildJobsWorkbook` takes `title` / `summaryTitle` as the title INPUT
   (company, list name, time, by, filter) rather than finished lines, because the Jobs and Items sheets need
   different "Rows" counts (jobs vs items). The Summary title has no "Rows" line (`buildTitleLines` got an optional
   `rowCount`; when left out the line is not written) and its filter line reads `Filter: none`, followed by the
   scope line. `buildCustomersWorkbook` takes finished lines, as the prompt says.
5. **Customers counts while jobs are loading** — see §5 3a (deviation; owner ruled "Keep it", 2026-12-11).
6. **Line references:** `downloadFile` is at exportService.ts :44-53, not :45-53. The others I used were correct
   (CustomersPage :45-59, :109-125, :220-226; JobsPage :43, :64-81, :134-147, :150-167, :193-212, :320-344;
   jobDashboardStats.ts :62-75, :86-97, :100, :121-125, :184-200; jobTatStats.ts :25-56; types :104-133, :138-160,
   :231-268; userService.ts :52; companyInfoService.ts :43; excelRecorderWorkbook.ts :545; customerService.ts :51/:79;
   AuthContext :18-25; package.json :31; customerEquipmentHistory.ts :11).
7. **`Job` also has a `receivedDate?` field** (types :245) besides `startDate`. The export uses `startDate` for
   "Received date", as the Overview does and as JobModal stores it ("Received Date (Phase 50H3: stored as
   startDate)", JobModal.tsx :2705). JobModal's own Excel uses `receivedDate || startDate` (:914); jobs with only
   `receivedDate` set would show no received date here (and none in the Overview either).
8. **Not checked in a browser.** The Chrome check (Done-when 3) and the owner's Excel check (Done-when 4) are
   still to do; I did not click the buttons (a click downloads a file from the live data).
