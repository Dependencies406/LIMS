# Phase 93 — RESULT: Jobs page "Overview" tab

**Outcome: BUILT.** Pre-work first stopped at the Phase 92 gate (section 2). The owner ruled **"B: proceed
uncommitted"**, so the 7 closed-but-uncommitted Phase 92 files stay as they are. After that: baseline green, Task 1
gate passed, stats module + view + tab built, final checks in section 9.

Run by Claude Opus 5.5, 2026-12-07, about 20:30–21:15 +07. Nothing committed, stashed, reset or deployed. No
Firestore / Storage writes. The live-data check is left to the planner's Chrome check (the in-app browser pane was not
signed in, and Claude does not sign in).

---

## 1. Pre-work

    git branch                 -> * feature/trace-ui  (others: claude/phase-75-email-code-login-5aad3b,
                                  feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                                  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
    git rev-parse --short HEAD -> f158219
    git worktree list          -> C:/Users/seela/Desktop/LIMS-New                                                    f158219 [feature/trace-ui]
                                  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)
                                  (matches the expected two; phase-75 worktree not touched)

git status --short BEFORE (pre-work):

     M src/components/PdfTemplateBuilderPreviewPanel.tsx
     M src/components/__tests__/phase89aBuilderPreview.test.tsx
     M src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx
     M src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
     M src/pages/__tests__/phase80i2bPreparerSection.test.tsx
     M src/pages/__tests__/phase80i3bReviewApprove.test.tsx
     M src/pages/__tests__/phase80i3cCorrection.test.tsx
    ?? docs/PHASE_92_STATUS.md
    ?? docs/PHASE_93_PROMPT_JOB_DASHBOARD.md
    ?? docs/PHASE_93_STATUS.md
    ?? docs/completed/PHASE_92_PROMPT_FLAKY_TESTS.md
    ?? docs/completed/PHASE_92_RESULT.md

node.exe processes:

    PID 46628  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
    PID 28064  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"

Dev server (vite, PID 28064) runs from C:\Users\seela\Desktop\LIMS-New (the main folder). Nothing runs from
LIMS-New-Backup. Not stopped.

## 2. Phase 92 gate — stopped, then owner ruling B

| Gate condition | Found | Result |
|---|---|---|
| docs/PHASE_92_RESULT.md no longer in docs/ | Only `docs/completed/PHASE_92_RESULT.md` exists. Its outcome line: "Done-when #1 is met" (section 10, after the §8 ruling). `docs/PHASE_92_STATUS.md`: "CLOSED 2026-12-07". | pass |
| None of Phase 92's files modified | All 7 are ` M`; `git diff --stat` 7 files, 25 insertions, 3 deletions. | **FAIL → STOPPED** |
| HEAD after f158219 if Phase 92 was committed | HEAD f158219 — not committed. | consistent |

The 7 files are exactly Phase 92's closed work — md5 on disk equals the final values in the Phase 92 RESULT:

| File | md5 now | Phase 92 RESULT |
|---|---|---|
| PdfTemplateBuilderPreviewPanel.tsx | b28e1885f1a3767519dc714d1bb00bf3 | line 419 (after §8) — equal |
| phase89aBuilderPreview.test.tsx | 4cfc3143022a5f723032cbf5b5f7b65a | line 223 — equal |
| phase89bBuilderPreviewPlaceholders.test.tsx | 4067d3b59f074cae645cf65eaaca4dec | line 224 — equal |
| phase80i1TemplateVerificationPage.test.tsx | e27d89ee97083c05ec0e3f1e6be0343f | line 225 — equal |
| phase80i2bPreparerSection.test.tsx | 7d359dc3102a6f46221e67f2930ea410 | line 226 — equal |
| phase80i3bReviewApprove.test.tsx | a094b789f93367668b73c95e58df70c8 | line 227 — equal |
| phase80i3cCorrection.test.tsx | b7a2e355aeca415502d2c68a7a17f34d | line 228 — equal |

Ruling options offered: A = owner commits the 7 files first; B = proceed with them uncommitted.
**Owner ruling (chat, verbatim): "B: proceed uncommitted".** Phase 93 did not touch any of the 7 files.

## 3. Baseline

    npx vitest run --reporter=dot   -> Test Files 337 passed (337) | Tests 6199 passed (6199) | 0 failed | exit 0
                                       (start 20:46:29, 366.8 s)
    npx tsc --noEmit                -> exit 0, no output

Honest note on timing: both ran in one background command. The vitest run collected its files at 20:46:29, before any
Phase 93 file existed (337 files = the Phase 92 count, so the 2 new test files were not in it); the only existing tests
that name JobsPage (`phase77WorkEntryPage`, `phase80i1TemplateVerificationPage`) replace it with `vi.mock`, so the
JobsPage edit could not reach that run. **The tsc step, however, started at 20:52:36, after the Phase 93 files had
been written** — so it is not a clean pre-change baseline; it is in effect a first post-change tsc (exit 0). A clean
pre-change tsc could not be produced afterwards without stashing / checking out, which this phase forbids.

## 4. Task 1 — gate (passed)

### 4.1 JobsPage.tsx

    Get-FileHash -Algorithm MD5  -> 2c3858a87256d80f631c8ff9e000b6d5   (= prompt)
    bytes 12440, LF 332, CR 0    -> 332 lines, LF only                (= prompt)
    git diff HEAD --stat -- src/pages/JobsPage.tsx -> empty

(`Measure-Object -Line` prints 309 because it skips empty lines; the LF count is the line count.)

### 4.2 Anchors

| Anchor | Found | |
|---|---|---|
| :30 | `useViewPreference('lims-jobs-view', 'card')` | ok |
| :33-53 | jobs `onSnapshot`, `orderBy('createdAt','desc')`, dates converted | ok |
| :37 | `.filter((d) => !d.data().isDeleted)` | ok |
| :56-73 | customers `onSnapshot` (`customerCode: doc.id`) | ok |
| :99-117 | `filteredJobs` = :99-116 (search + status filter, sort by Job ID suffix); :117 is blank | ok (ends one line earlier) |
| :128-131 | `getCustomerName` → `customer?.name \|\| customerCode` | ok |
| :134-140 | `stats` (total = jobs.length; pending / inProgress / completed / halt) | ok |
| :142 | `return (` | ok |
| :145 | `{/* Toolbar */}` | ok |
| :220-224 | `<ViewToggle>` | ok |
| :228 | `{/* Export Menu */}` | ok |
| :254 | `{/* Create Job Button */}` (button :255-257) | ok |
| :261-276 | `<StatFilterDropdown>` block | ok |
| :278-314 | loading / empty / list / card / grid | ok |
| :316 | `{/* Job Modal */}` | ok |
| types :104-131 | `Equipment`, `equipmentTypeId?` with the ADR-012 comment at :126-130 | ok |
| types :229 | `JobStatus` 7 values | ok |
| types :231-268 | `Job` (`startDate?` :244, `receivedDate?` :245, `completedDate?` :249) | ok |
| types :578-597 | `CertificateNumberConfig` (`id`, `name`, `isActive` :594) | ok |
| userService :52 / :151 | `matchUserFromAssignedStaffValue` / `getAllUsers` | ok |
| staffPerformanceService :33-38 | bucketing `user ? user.uid : raw` (:38; function closes :39) | ok |
| certificateNumberConfigService :94 | `getAllConfigs()` ordered by name | ok |
| EquipmentDashboardPage :216-222 | the card data array; the card markup (style used) is :223-226 | ok |
| JobModal :131-135 | `formatUserDirectoryName` (first + last, else displayName, else email) | ok |
| firestore.rules :7 / :22 / :261-262 | users `allow read: if request.auth != null` / certificate_number_configs same | ok |

### 4.3 Greps (src/, excluding `__tests__`) — `completedDate|receivedDate`

- No code writes `Job.completedDate`. Reads only: `JobModal.tsx:898`, `exportService.ts:175`,
  `pdfTemplateRenderer.ts:3551`, `staffPerformanceService.ts:57,64,81`; template keys `job.completedDate` in
  `JobInformationSection.tsx:156,214` and `dataSourceDiscoveryService.ts:161`; type fields `types/index.ts:249`,
  `jobService.ts:47` (`JobInput` interface field only — no assignment anywhere).
- No code writes `Job.receivedDate`. Reads: `JobModal.tsx:896` (`currentJob?.receivedDate || form.startDate`),
  `calibrationRecordService.ts:1359` (`job.startDate || job.receivedDate`), `pdfTemplateRenderer.ts:3548`; type fields
  `types/index.ts:245`, `jobService.ts:44`. The other hits are the equipment module's own `receivedDate`
  (`EquipmentDetailPage`, `equipmentControlService`, `equipmentService`, `equipmentStatus`, `equipmentExportService`,
  `types/index.ts:1339,1689`) and the record snapshot key (`calibrationRecordService.ts:834,1403,1827,1916`,
  `pdfDataResolver.ts:69`).
- JobModal stores the received date in `startDate`: `:2665` comment "Received Date (Phase 50H3: stored as startDate)",
  `:2672-2676` `<input type="date" value={form.startDate} onChange={… handleChange('startDate', …)}>`.

### 4.4 New paths did not exist

    src/utils/jobDashboardStats.ts                              False
    src/utils/__tests__/phase93JobDashboardStats.test.ts        False
    src/components/jobs/JobDashboardView.tsx                    False
    src/components/__tests__/phase93JobDashboardView.test.tsx   False

## 5. Counting rules as implemented (`src/utils/jobDashboardStats.ts`)

`computeJobDashboardStats({ jobs, customers, users, equipmentTypes, today })` → `JobDashboardStats`:

    totals:          { countedJobs, excludedCount, totalItems }
    byStatus:        { key, label, count }[]
    byStaff:         { key, label, count, open }[]          (count = total)
    byMonth:         { rows: { key: 'yyyy-mm', label: 'Mon yyyy', count }[12], earlier, later, noReceivedDate }
    byCustomer:      { key, label, count }[]
    byEquipmentType: { key, label, count }[]

- **a.** COUNTED = status is neither `Void` nor `Superseded`; `excludedCount` = the rest. Every section uses COUNTED only.
- **b.** Rows Pending, Proceeding, In Progress, Completed, Halt in that order, zeros kept; any other status value
  (including a missing one) → one row **"Other"**, only when > 0.
- **c.** raw = `assignedStaff` trimmed (non-string → empty). Empty → one **"Unassigned"** row, always last.
  Otherwise key = `matchUserFromAssignedStaffValue(raw, users)?.uid ?? raw`; label = first + last name, else
  displayName, else email (same formula as JobModal's private `formatUserDirectoryName`, copied, not imported), else
  raw. `open` = status is not `Completed`. Sort count desc, then label (`localeCompare`, 'en', base sensitivity, with a
  code-point tie-break).
- **d.** `startDate` is used only when it is a string matching `/^\d{4}-\d{2}-\d{2}$/` exactly (not trimmed) →
  month key = its first 7 characters. Window = the 12 months ending with today's month, taken from
  `today.getFullYear()` / `today.getMonth()` (local calendar), oldest first, zeros kept. Key below the window →
  **"Earlier"**; above today's month → **"Later"** (the view shows it only when > 0); anything else →
  **"No received date"**. No `new Date(string)` anywhere. Row label "Jan 2026" is built from the text, not a Date.
  Note: the regex accepts e.g. `2026-13-01`; such a key sorts above today's month and counts as Later.
- **e.** key = `customerCode`; label = the customer list's `name`, else the code (else "No customer code" if the job
  has no code at all). Sort count desc, then label. Top 10, then one row **"Others (n customers)"** — wording chosen:
  "Others (1 customer)" for one, "Others (2 customers)" for more; its count = the jobs of those customers.
- **f.** Counts ITEMS: every entry of `job.equipment` (skipped when not an array) of counted jobs. id =
  `equipmentTypeId` trimmed. Empty / missing / non-string → **"Type not set"**, always last, only when > 0. id found in
  `equipmentTypes` → its name; not found → **"Unknown type (<id>)"**. Sort count desc, then label. Built from the data
  only; no type, customer or staff name in the code.
- **g.** `totals.countedJobs`, `totals.excludedCount`, `totals.totalItems` (all items counted in f, typed or not).

UI wording (exported as `DASHBOARD_LABELS`): "Other", "Unassigned", "Earlier", "Later", "No received date",
"Others (n customer/customers)", "Type not set", "Unknown type (<id>)". Stat cards: "Jobs counted", "Instrument
items"; note: "Void / Superseded jobs not counted: N". Empty section: "No data".

## 6. Tests

`src/utils/__tests__/phase93JobDashboardStats.test.ts` — 12 tests, all numbers hand-counted:
a/g Void + Superseded excluded from every section; b fixed order + zeros + `'Cancelled'` → Other + rows sum to 8;
b no Other row; c uid / `'Somchai Jaidee'` legacy name / `' uid-1 '` → ONE row, displayName-only and email-only labels,
unmatched raw value, tie sort by label, Unassigned (empty, undefined, spaces) last although its count ties the top;
c raw label without users; d today 2026-01-15 → window 2025-02 … 2026-01, Earlier 2, Later 1, no received date 4
(incl. `15/01/2026` and `2026-01-15T00:00`), all sum to 11; d window inside one year; e 11 customers → 10 rows +
"Others (1 customer)", a customer without a name shows its code; e exactly 10 → no Others row, 12 → "Others
(2 customers)"; f unknown id, no id, empty id, no equipment array, empty array, Void items not counted, Type not set
last; f no types → Unknown type; empty input.
Alone: 1 file, 12 passed.

`src/components/__tests__/phase93JobDashboardView.test.tsx` — 6 tests: totals + excluded note + the five headings;
labels with counts (status, staff with "(n open)", Jan 2026 / Earlier / No received date, 14 month rows, Later hidden
at 0, customer); Later shown when > 0; bar width = count / max (2 / 4 → 50%); empty section → "No data";
loading → "Loading jobs..." and no sections. Alone: 1 file, 6 passed.

## 7. View and tab

- `src/components/jobs/JobDashboardView.tsx` (render only): two stat cards in the EquipmentDashboardPage card style,
  the excluded note, five section cards with `data-testid` job-dashboard-status / -staff / -month / -customer /
  -equipment-type. Bars are Tailwind divs (`bg-primary-500` in `bg-gray-100`), width = count / max count of that
  section (the month section's max includes Earlier / Later / No received date); the count is printed as text.
  A section whose counts are all 0 shows "No data" (so "Jobs by status" shows "No data" when nothing is counted).
- `src/pages/JobsPage.tsx`: tab state `'jobs' | 'overview'`, default 'jobs', localStorage key `lims-jobs-tab`
  (read and write in try/catch; any stored value other than 'overview' → 'jobs'). Two-button switch "Jobs" |
  "Overview" above the toolbar. Overview hides the search box, ViewToggle, status dropdown and list views and shows
  `<JobDashboardView>`; "+ Create Job", JobModal and the Export menu stay on both tabs (the prompt did not list Export
  to hide; on Overview it still exports the Jobs tab's `filteredJobs`). Users (`userService.getAllUsers`) and
  equipment types (`certificateNumberConfigService.getAllConfigs`, all, including inactive) load once, the first time
  the Overview is shown (a `useRef` flag); each failure logs + toasts and the Overview still renders (raw staff values /
  "Unknown type (<id>)"). No new `onSnapshot`. `dashboardStats = useMemo(...)` is computed only while the Overview is
  open, from the full `jobs` state (search box and status filter ignored), `today: new Date()`.
  `stats` (:134-140), `filteredJobs`, export and every existing JSX line are unchanged: the jobs-tab JSX is wrapped,
  not re-indented, so the diff shows only added lines around it.

### 7.1 Full `git diff -- src/pages/JobsPage.tsx`

```diff
diff --git a/src/pages/JobsPage.tsx b/src/pages/JobsPage.tsx
index 7067827..5547a98 100644
--- a/src/pages/JobsPage.tsx
+++ b/src/pages/JobsPage.tsx
@@ -1,6 +1,6 @@
-import React, { useState, useEffect } from 'react';
+import React, { useState, useEffect, useMemo, useRef } from 'react';
 import { useNavigate } from 'react-router-dom';
-import type { Job, Customer } from '../types';
+import type { Job, Customer, User } from '../types';
 import { db, collection, onSnapshot, query, orderBy } from '../services/firebase';
 import { firestoreToDate } from '../utils/dateUtils';
 import { JobModal } from '../components/JobModal';
@@ -12,6 +12,22 @@ import { JobListView } from '../components/jobs/JobListView';
 import { JobCardView } from '../components/jobs/JobCardView';
 import { JobGridView } from '../components/jobs/JobGridView';
 import { exportService } from '../services/exportService';
+import { userService } from '../services/userService';
+import { certificateNumberConfigService } from '../services/certificateNumberConfigService';
+import { JobDashboardView } from '../components/jobs/JobDashboardView';
+import { computeJobDashboardStats } from '../utils/jobDashboardStats';
+
+// Phase 93: "Jobs" (the list, default) | "Overview" (job dashboard), remembered per browser.
+type JobsTab = 'jobs' | 'overview';
+const JOBS_TAB_STORAGE_KEY = 'lims-jobs-tab';
+const readStoredJobsTab = (): JobsTab => {
+  try {
+    return localStorage.getItem(JOBS_TAB_STORAGE_KEY) === 'overview' ? 'overview' : 'jobs';
+  } catch {
+    return 'jobs';
+  }
+};
+
 export const JobsPage: React.FC = () => {
   const navigate = useNavigate();
   const { success, error: showError } = useToast();
@@ -29,6 +45,40 @@ export const JobsPage: React.FC = () => {
   // View preferences with localStorage persistence
   const [jobsView, setJobsView] = useViewPreference('lims-jobs-view', 'card');
 
+  // Phase 93: tab switch + Overview data (users / equipment types loaded once, on first Overview open)
+  const [activeTab, setActiveTab] = useState<JobsTab>(readStoredJobsTab);
+  const [dashboardUsers, setDashboardUsers] = useState<User[]>([]);
+  const [dashboardTypes, setDashboardTypes] = useState<{ id: string; name: string }[]>([]);
+  const dashboardLoadStarted = useRef(false);
+
+  const selectTab = (tab: JobsTab) => {
+    setActiveTab(tab);
+    try {
+      localStorage.setItem(JOBS_TAB_STORAGE_KEY, tab);
+    } catch {
+      // storage unavailable: the tab still switches, it is just not remembered
+    }
+  };
+
+  useEffect(() => {
+    if (activeTab !== 'overview' || dashboardLoadStarted.current) return;
+    dashboardLoadStarted.current = true;
+    userService
+      .getAllUsers()
+      .then(setDashboardUsers)
+      .catch((err) => {
+        console.error('Error loading users for the Overview:', err);
+        showError('Failed to load staff names for the Overview');
+      });
+    certificateNumberConfigService
+      .getAllConfigs()
+      .then((configs) => setDashboardTypes(configs.map(({ id, name }) => ({ id, name }))))
+      .catch((err) => {
+        console.error('Error loading equipment types for the Overview:', err);
+        showError('Failed to load equipment types for the Overview');
+      });
+  }, [activeTab, showError]);
+
   // Load jobs from Firebase
   useEffect(() => {
     const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
@@ -139,12 +189,46 @@ export const JobsPage: React.FC = () => {
     halt: jobs.filter(j => j.status === 'Halt').length,
   };
 
+  // Phase 93: Overview numbers, from ALL jobs (ignores the search box and the status filter)
+  const dashboardStats = useMemo(
+    () =>
+      activeTab === 'overview'
+        ? computeJobDashboardStats({
+            jobs,
+            customers,
+            users: dashboardUsers,
+            equipmentTypes: dashboardTypes,
+            today: new Date(),
+          })
+        : null,
+    [activeTab, jobs, customers, dashboardUsers, dashboardTypes]
+  );
+
   return (
     <div className="flex-1 overflow-auto">
       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
+        {/* Tab switch (Phase 93) */}
+        <div className="mb-4 inline-flex rounded-lg border border-gray-300 bg-white p-1" role="tablist" aria-label="Jobs page view">
+          {(['jobs', 'overview'] as const).map((tab) => (
+            <button
+              key={tab}
+              type="button"
+              role="tab"
+              aria-selected={activeTab === tab}
+              onClick={() => selectTab(tab)}
+              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
+                activeTab === tab ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100'
+              }`}
+            >
+              {tab === 'jobs' ? 'Jobs' : 'Overview'}
+            </button>
+          ))}
+        </div>
+
         {/* Toolbar */}
         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
           <div className="flex flex-wrap gap-4 flex-1">
+            {activeTab === 'jobs' && (<>
             {/* Animated Search Box */}
             <div className="relative">
               {!isSearchExpanded ? (
@@ -222,6 +306,7 @@ export const JobsPage: React.FC = () => {
               currentView={jobsView}
               onViewChange={setJobsView}
             />
+            </>)}
           </div>
 
           <div className="flex gap-2">
@@ -258,6 +343,9 @@ export const JobsPage: React.FC = () => {
           </div>
         </div>
 
+        {activeTab === 'overview' && dashboardStats ? (
+          <JobDashboardView stats={dashboardStats} loading={loading} />
+        ) : (<>
         {/* Status filter (dropdown replaces stat cards on all screen sizes) */}
         <div className="mb-6">
           <StatFilterDropdown
@@ -312,6 +400,7 @@ export const JobsPage: React.FC = () => {
             )}
           </>
         )}
+        </>)}
 
         {/* Job Modal */}
         {showJobModal && (
```

## 8. Files — md5 + lines (LF only, CR 0)

| File | md5 | Lines |
|---|---|---|
| src/pages/JobsPage.tsx (M) | d813e85c6529ad6a71b02ac0df097126 | 421 |
| src/utils/jobDashboardStats.ts (new) | d62bcbbb0d155963622e0ee19a85c75d | 283 |
| src/utils/__tests__/phase93JobDashboardStats.test.ts (new) | 57b51ba716a1490d24c1f7fecd25670a | 262 |
| src/components/jobs/JobDashboardView.tsx (new) | 136b0db54aea7e548ebcb4b23d66fedf | 130 |
| src/components/__tests__/phase93JobDashboardView.test.tsx (new) | b2dfff62adb1876a2a4f46514aae086a | 116 |
| docs/PHASE_93_RESULT.md (new) | this file | — |

`git diff --stat -- src/pages/JobsPage.tsx`: 1 file, 91 insertions(+), 2 deletions(-) (the two changed import lines).

## 9. Final checks

    npx vitest run --reporter=dot  -> Test Files 339 passed (339) | Tests 6217 passed (6217) | 0 failed | exit 0
                                      (start 20:53:16, 440.9 s; = baseline 337 / 6199 + 2 files / 18 tests)
    npx tsc --noEmit               -> exit 0, no output
    npm run build                  -> "built in 42.65s", exit 0 (only the usual >500 kB chunk-size warning)

No failures, so nothing was re-run alone. No existing test file changed.

## 10. git status --short after

    (both lists run in the main folder; the after-list is from 2026-12-07 after the final checks)

     D docs/PHASE_84_STATUS.md                       <- NOT Phase 93 (see below)
     D docs/PHASE_89B_STATUS.md                      <- NOT Phase 93
     D docs/PHASE_91_STATUS.md                       <- NOT Phase 93
     M docs/reference/PROJECT_INSTRUCTION.md         <- NOT Phase 93 (file written 20:45:39)
     M src/components/PdfTemplateBuilderPreviewPanel.tsx            (Phase 92, unchanged)
     M src/components/__tests__/phase89aBuilderPreview.test.tsx     (Phase 92, unchanged)
     M src/components/__tests__/phase89bBuilderPreviewPlaceholders.test.tsx (Phase 92, unchanged)
     M src/pages/JobsPage.tsx                                       <- Phase 93
     M src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx (Phase 92, unchanged)
     M src/pages/__tests__/phase80i2bPreparerSection.test.tsx       (Phase 92, unchanged)
     M src/pages/__tests__/phase80i3bReviewApprove.test.tsx         (Phase 92, unchanged)
     M src/pages/__tests__/phase80i3cCorrection.test.tsx            (Phase 92, unchanged)
    ?? docs/PHASE_93_PROMPT_JOB_DASHBOARD.md
    ?? docs/PHASE_93_RESULT.md                                      <- Phase 93
    ?? docs/PHASE_93_STATUS.md
    ?? docs/completed/PHASE_84_STATUS.md             <- NOT Phase 93
    ?? docs/completed/PHASE_89B_STATUS.md            <- NOT Phase 93
    ?? docs/completed/PHASE_91_STATUS.md             <- NOT Phase 93
    ?? docs/completed/PHASE_92_PROMPT_FLAKY_TESTS.md
    ?? docs/completed/PHASE_92_RESULT.md
    ?? docs/completed/PHASE_92_STATUS.md             <- NOT Phase 93 (was ?? docs/PHASE_92_STATUS.md before)
    ?? src/components/__tests__/phase93JobDashboardView.test.tsx   <- Phase 93
    ?? src/components/jobs/JobDashboardView.tsx                    <- Phase 93
    ?? src/utils/__tests__/phase93JobDashboardStats.test.ts        <- Phase 93
    ?? src/utils/jobDashboardStats.ts                              <- Phase 93

Phase 93's own changes match the expected "after" exactly: before + `M src/pages/JobsPage.tsx` + the 4 new files +
this RESULT. **The other differences from "before" were not made by this session**: the move of
`PHASE_84/89B/91/92_STATUS.md` from `docs/` to `docs/completed/` and an edit of
`docs/reference/PROJECT_INSTRUCTION.md` (`git diff --stat`: 5 insertions, 1 deletion; last written 20:45:39, i.e. while this
session was stopped at the gate waiting for the ruling). They appear to be the owner's / planner's docs housekeeping.
This session wrote only the 5 Phase 93 files listed in section 8 and this RESULT; it did not open, move or revert any
of those docs. The 7 Phase 92 files have the same md5 as in section 2.

## 11. Errors found in the prompt

1. Context, first bullet: "Its RESULT (`docs/PHASE_92_RESULT.md`, line 3) says **NOT DONE**" is out of date. The file
   is `docs/completed/PHASE_92_RESULT.md` and its line 3 says Done-when #1 is met (the prompt, 17:38, predates the
   RESULT's final rewrite, 17:43).
2. The Phase 92 gate ("any of Phase 92's files modified → STOP") cannot pass while Phase 92 is closed but
   uncommitted, which `PHASE_92_STATUS.md` allows ("Owner commits … when he chooses"), and this prompt forbids
   Phase 93 from committing. Resolved by owner ruling B.
3. **"Stats module (pure, no Firebase …)" vs "bucket key = matchUserFromAssignedStaffValue(…)"** — that function lives
   in `src/services/userService.ts`, which imports `./firebase`, `firebase/app`, `firebase/auth`,
   `../config/firebase` and `./firestoreDeletionService`. So importing it (as the prompt says to reuse that rule)
   makes the stats module load Firebase modules transitively. The module makes no Firebase call and its test needs no
   mock (it ran green without one), but it is not "no Firebase" at module-load level. Not worked around: copying the
   matcher would fork the uid/email/name matching rule, and moving it means editing `userService.ts` (out of scope).
   If the planner wants a strictly Firebase-free module, a later phase can move `matchUserFromAssignedStaffValue`
   into `src/utils/` and re-export it from userService.
4. Small anchor offsets (not stops): `filteredJobs` ends at :116, not :117; the EquipmentDashboardPage card markup is
   :223-226 (:216-222 is the card data array); staffPerformanceService's bucket function ends at :39.
5. Done-when 2 says "compare with the status dropdown": the dropdown's "All jobs" count is `jobs.length`, which
   includes Proceeding, Superseded and Void (and its other options cover only 4 statuses). So on the live page
   **"All jobs" = Jobs counted + the Void / Superseded note**, not Jobs counted.
