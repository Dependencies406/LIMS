# Phase 97B — RESULT: Excel export for "All calibrated" and Staff logs

Date: 2026-12-11 · Branch `feature/trace-ui` · HEAD `53b74df` · Nothing committed, nothing deployed.
Status: **built; final run 357 files / 6522 tests / 0 failed, tsc 0, build 0.** One prompt error found and ruled by the
owner (§7.1). Chrome check (Done-when 3) and the owner's Excel check (Done-when 4) are still to do.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

    git branch            -> * feature/trace-ui (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                             feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                             recovery-before-20251128-113145, recovery/20251128-115142)
    git rev-parse --short HEAD -> 53b74df
    git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                             C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
    git status --short    -> 61 lines before any edit (series 95, phase 96, 97A work + docs; left as is)
    working folder        -> C:\Users\seela\Desktop\LIMS-New

node.exe processes (full command lines):

    31728  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
    32296  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
    25384, 10616  npx -y @modelcontextprotocol/server-pdf --stdio   (PDF viewer tool, not the app)
    6384, 30600   ...\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio

The dev server (vite, PID 32296) runs from `C:\Users\seela\Desktop\LIMS-New\node_modules` — the main project.
`C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists, and no process runs from it. No other Claude session
was running (ListAgents: none).

## 2. Baseline

    $since = 2026-12-11 15:28:43 (docs\completed\PHASE_97A_RESULT.md)
    changed files (code, outside docs) newer than $since: count 0 — empty list

HEAD equals 53b74df and the list is empty, so the suite was **not** run; the baseline is carried from 97A:
**356 files / 6510 tests / 0 failed, tsc exit 0.** (The prompt file itself was written at 15:44:08; no code file
was newer than that either.)

## 3. Task 1 — GATE (pure builders + tests)

    npx vitest run src/services/__tests__/phase97bListExport.test.ts
     ✓ src/services/__tests__/phase97bListExport.test.ts (12 tests) 387ms
     Test Files  1 passed (1)
          Tests  12 passed (12)
       Start at  15:59:48   Duration 5.42s

It ran before any component was edited (file times):

    15:58:33  src/services/listExport/calibratedWorkbook.ts      (new)
    15:58:33  src/services/listExport/staffLogsWorkbook.ts       (new)
    15:59:37  src/services/__tests__/phase97bListExport.test.ts  (new)
    15:59:48  gate run starts — passed
    16:00:26  src/components/customers/CalibratedInstrumentsTab.tsx  (Task 2)
    16:01:12  src/services/listExport/exportStaffLogs.ts             (Task 3, new)
    16:01:13  src/pages/StaffPage.tsx                                (Task 3)
    16:01:22  src/pages/StaffPerformanceDashboard.tsx                (Task 3)

The 12 tests write each workbook with `writeBuffer()` and read it back with a new ExcelJS workbook (as 97A does).
They check: sheet names; every title line, including the order line and the register note; header texts and order;
row count and order equal to the input; Thai text unchanged (`บริษัท ทดสอบ จำกัด`); `2027-01-31` reads back as
`Date.UTC(2027,0,31)` with numFmt `dd/mm/yyyy` (shown 31/01/2027); unlinked row → `Not linked to a customer`;
no-date row → `No calibration date` as text (not date-formatted) with an empty Next due; registerFailed → empty
Machine name on every row; open job `SCS-CAL-26099 (Halt)`; `calibratedFilterText` for none, blank search, all
five parts and two parts; `calibratedOrderLine` for all four cases. Staff logs: the three labels and an unknown
action unchanged; Job ID and customer from the job doc id, raw id when not found; a found job without
customerName → empty Customer name; jobs = null and users = null → raw values plus both note lines; reassignedTo →
`Wilai Suk`; unknown uid left raw; Other details `{"note":"ด่วน","count":2}` for extra keys and empty for the known
keys only; userName '' → performedByName; Date/Time from `new Date(2026, 11, 11, 9, 5)` → 11/12/2026 and `09:05`;
`staffLogsFileName` with Thai names (with and without marks), a name with `/`, and an empty name.

## 4. Files created / edited

Created (LF line endings, checked: 0 CR bytes):

- `src/services/listExport/calibratedWorkbook.ts` (1-119): constants `CALIBRATED_SHEET_NAME`,
  `CALIBRATED_LIST_NAME`, `NOT_LINKED_TEXT`, `NO_CALIBRATION_DATE_TEXT`, `REGISTER_NOT_AVAILABLE_LINE` (:19-24);
  `CALIBRATED_COLUMNS` (15 columns, :27-43); `calibratedFilterText` (:52-65); `calibratedOrderLine` (:68-74);
  `buildCalibratedWorkbook` (:88-119).
- `src/services/listExport/staffLogsWorkbook.ts` (1-147): `STAFF_LOG_ACTION_LABELS` + `staffLogActionLabel`
  (:24-35), `STAFF_LOG_COLUMNS` (:37-49), `buildStaffLogsWorkbook` (:79-128), `staffLogsNotes` (:131-136),
  `staffLogsFileName` (:138-147, with its comment).
- `src/services/listExport/exportStaffLogs.ts` (1-65): `exportStaffLogs({ staffId, staffName, exportedBy })` —
  logs must load (a failure throws → the page's error toast, no file); `getAllJobs(true)` and `getAllUsers()`
  failures → null; company name failure → ''; title = buildTitleLines + `Order: newest first` + staffLogsNotes.
- `src/services/__tests__/phase97bListExport.test.ts` (1-434): 12 tests.
- `docs/PHASE_97B_RESULT.md` (this file).

Edited:

- `src/components/customers/CalibratedInstrumentsTab.tsx` (now 327 lines): imports :16-29; `signedInUserName()`
  and `companyNameForTitle()` :41-64; doc comment :72-76 (the "No export (O8)" note now names the 97B export);
  `useToast` + `exporting` state :78-79; `handleExport` :93-124; button `📥 Export Excel` after Clear :216-223
  (disabled while exporting and when no row is shown). Filtering, sorting, the table and the props are unchanged.
- `src/pages/StaffPage.tsx`: import :18 (`exportStaffLogs` replaces `jobLoggingService`, which had no other use
  in the file); `PerformanceTab` props gain `currentUser` :570; `handleExport` :588-600 (Blob code removed, calls
  `exportStaffLogs`; toast `Logs exported to Excel`; the catch still shows `Export failed.`); button label
  `Export Logs (Excel)` :626; `StaffDetailView` passes `currentUser` :762. (diff: 11 insertions, 12 deletions)
- `src/pages/StaffPerformanceDashboard.tsx`: imports :7-8 (`exportStaffLogs`, `staffDisplayName`; the
  `jobLoggingService` import removed, no other use); `useAuth()` now also gives `currentUser` :11;
  `handleExportLogs(staffId, staffName)` :37-53 (Blob code removed; toast `Staff logs exported to Excel`; the
  catch still shows `Failed to export staff logs`); deps `[currentUser, showError, success]` :53; button passes
  `item.staffName ?? ''` :189 (the handler falls back to the staffId when the name is empty).

`git status --short`: 64 lines after (61 + `M StaffPage.tsx`, `M StaffPerformanceDashboard.tsx`,
`?? phase97bListExport.test.ts`; the other new files sit in the already-untracked `src/services/listExport/`;
CalibratedInstrumentsTab.tsx was already untracked). Code files changed since the prompt was written are exactly
the seven named above.

Not touched (times before this session): listWorkbook.ts 15:05:15, customersWorkbook.ts 15:06:25,
jobsWorkbook.ts 15:06:26, downloadWorkbook.ts 15:10:04, calibratedInstrumentsView.ts 14:08:52,
CustomerFollowUpPage.tsx 14:11:00, OpenJobBadge.tsx 14:08:56, jobLoggingService.ts 2026-05-27, AuthContext.tsx
2026-11-09, JobAssignmentModal.tsx 2026-10-06, phase96FollowUpTabs.test.tsx 14:11:54, phase97aListExport.test.ts
15:09:50. No existing test edited, no dependency added, no rules touched, no deploy, no window.alert/confirm/prompt.

## 5. Who is "Exported by"

**Task 2 — the "All calibrated" tab (no useAuth).** AuthContext.tsx :46-65: on sign-in,
`userService.ensureUserDocument(firebaseUser.uid, ...)` reads `users/{firebaseUser.uid}` (userService.ts :517-518)
and that becomes `currentUser`. So the app's current user is the users/{uid} document of the Firebase auth uid,
and the tab looks it up the same way at click time: `auth.currentUser?.uid` (firebase.ts :54) →
`userService.getUserById(uid)` (reads `users/{uid}`, :197-215) → `staffDisplayName` (jobDashboardStats.ts
:121-125); no uid or any failure → ''. One small difference: when the users document has no names and no email,
ensureUserDocument falls back to the auth email, while getUserById gives '' (the line then reads `Exported by: `).

`phase96FollowUpTabs.test.tsx` is **unchanged** (SHA-256 `07206F96…5DD1` before and after; time 14:11:54) and
**passed** after the edit (6/6, 16:00:34) and in the final run. The test's firebase mock has no `auth` export;
that is fine because the tab reads `auth` only inside the click handler, and the test never clicks Export.

**Task 3.**
- Staff page: `currentUser` is **passed down** from `StaffDetailView` (which gets it from `StaffPage`'s
  `useAuth()`, now :851) as a new `PerformanceTab` prop; `exportedBy = staffDisplayName(currentUser)` and
  `staffName = staffDisplayName(staff)` use **StaffPage's own local `staffDisplayName`** (:55-57,
  first + last, else email — the name that page shows in its header).
- /staff-performance: `useAuth().currentUser` → `staffDisplayName` from jobDashboardStats.ts (first + last, else
  displayName, else email), '' when there is no user; `staffName = item.staffName`, else the staffId.

## 6. Final checks (Task 4)

    npx vitest run --reporter=dot   (started 16:01:38, 455.59 s)
     Test Files  357 passed (357)
          Tests  6522 passed (6522)
    exit 0
    357 / 6522 = baseline 356 / 6510 + 1 new file and 12 new tests. 0 failed.
    (stderr lines in the log come from tests that log on purpose, e.g. ItemSearchPopup "a failed load"; no failure.)

    npx tsc --noEmit        (16:01:34 → 16:03:08)   exit 0
    npm run build           (16:03:20 → 16:04:51)   exit 0, "built in 1m 26s"
                            (only the existing "Some chunks are larger than 500 kB" warning)

`exportStaffLogsToText` has no callers left:

    $ grep -rn "exportStaffLogsToText" src
    src/services/jobLoggingService.ts:120:  async exportStaffLogsToText(staffId: string): Promise<string> {

(Only its definition. jobLoggingService.ts was not edited.)

## 7. Things in the prompt found to be wrong or worth noting

1. **The file-name regex broke Thai names (stopped and asked; owner ruled).** Task 1b says the name keeps
   "a letter (any language)" and gives `/[^\p{L}\p{N}_-]/gu`. Thai vowel and tone marks are Unicode marks (Mn),
   not letters, so that regex gives `สมศักดิ์ ใจดี` → `สมศ_กด___ใจด_` and `วิไล` → `ว_ไล` (checked with node). Owner
   ruling 2026-12-11: **"Keep Thai marks"** — the regex is `/[^\p{L}\p{M}\p{N}_-]/gu`, giving
   `LIMS_StaffLogs_สมศักดิ์_ใจดี_2026-12-11.xlsx`. The test covers both names.
2. **Three different "staff name" formulas.** StaffPage.tsx has its own `staffDisplayName` (:55-57: first + last,
   else email); jobDashboardStats.ts's is first + last, else displayName, else email; the /staff-performance
   names come from staffPerformanceService `formatName` (displayName first, then first + last, then email, then
   the id). So, for the same person, the two buttons can put a different name in the title and the file name
   when the users document's displayName differs from first + last. The rows inside the file are the same (R2
   holds for the data). Not changed (outside this phase's scope); the owner may want one formula.
3. **`userService.getAllUsers()` does not throw on `permission-denied`** — it returns `[]` (userService.ts
   :183-186). In that case `users` is `[]`, not null, so the "Staff names not available" line is NOT written and
   Reassigned to shows the stored uid. Any other failure throws and gives the note as specified.
4. **The /staff-performance staffId may not be a uid.** staffPerformanceService groups jobs by
   `job.assignedStaff`; when that value matches no user it keeps the raw value (a legacy name) as `staffId`
   (staffPerformanceService.ts :34-39). Logs are stored under the uid, so such a row's export reads an empty
   (or wrong) `staffLogs/{value}/actions` and gives a file with 0 rows. This was true of the .txt export too.
5. **The Staff page "Export Logs (Excel)" button shows only when performance metrics exist** — PerformanceTab
   returns early while loading and when there are no metrics (now :602-609), as before. Not changed.
6. **Line references off by a few lines:** CalibratedInstrumentsTab.tsx headers are :160-173 (prompt :156-171),
   cell rules :177-235 (prompt :174-235); `CalibratedInstrumentRow` is :17-42 (prompt :17-41); `CalibratedFilter`
   :104-113 (prompt :104-114). The other references I used were correct (Props :27-31, filter/sort state :38-40,
   visible :44-47, filter bar :83-141, Clear :138-140, register note :143-147, Showing :150; listWorkbook.ts
   :16, :18-23, :64-79, :111, :147, :151-172, :175; customerEquipmentHistory.ts :277-281; AuthContext :29-35;
   phase96 test :26-35, :108, :110-111, :112-118; jobLoggingService :97-118, :120-139; types :248, :295-307;
   JobAssignmentModal :139-161; StaffPage :570-650, :588-601, :625-629, :851-852; StaffPerformanceDashboard
   :10, :36-56, :162, :190-197; jobService :140-163; userService :151, :197-215; jobDashboardStats :121-125;
   companyInfoService :43; firebase.ts :54; App.tsx :155). Line numbers here are the files before this
   phase's edits.
7. **Small choices.** `calibratedFilterText` writes a part only when `filterCalibratedRows` would apply it (text
   trimmed; a month only when `YYYY-MM`). A non-string stored detail (in Expected finish date / Reassigned to) is
   written as JSON, not dropped. `exportStaffLogs` loads jobs, users and the company name in parallel after the
   logs. The Staff page catch block was kept as it was (no console.error added).
8. **A slip, cleaned up:** my first background vitest command also wrote a 15-byte marker file
   `C:\Users\seela\Desktop\vitest97b.marker` (outside the project). I removed it straight away (16:03); nothing
   else outside the named files was written apart from logs in the session scratchpad.
9. **Not checked in a browser.** Done-when 3 (Chrome) and 4 (owner opens the files in Excel) are still to do; I
   did not click the buttons (a click downloads a file from the live data).
