# Phase 93 — Jobs page: "Overview" tab (job dashboard)

## Model and effort
**Claude Opus 5.5 · Effort: High**
One edit to a page with live users (`src/pages/JobsPage.tsx`, 332 lines) plus two new files (a pure stats module and a
view component) and their tests. The hard part is silent: the dashboard shows numbers, and a wrong count looks exactly
like a right one. So the counting rules below are exact and the stats module is proven by tests with hand-counted
fixtures before any UI is built. Stop (do not work around) if: Phase 92 is not closed (see pre-work); the gate facts
below do not match the disk; or any rule below cannot be met without touching a file outside the named scope.

## Context for a fresh session
- Previous phase: Phase 92 (flaky tests). Its RESULT (`docs/PHASE_92_RESULT.md`, line 3) says **NOT DONE** — two of three
  full-suite runs failed on 89B. Phase 92 touches different files (`PdfTemplateBuilderPreviewPanel.tsx` + 6 test files),
  but this phase must not start on top of an open phase: see the pre-work gate.
- Planner survey (read-only, 2026-12-07 ~17:30 +07, branch `feature/trace-ui`, HEAD `f158219`):
  - `src/pages/JobsPage.tsx` — 332 lines, LF, md5 `2c3858a87256d80f631c8ff9e000b6d5` (Linux md5sum). Committed in
    `f158219`, not in `git status` as modified.
  - `:30` `useViewPreference('lims-jobs-view', 'card')` — List / Card / Grid view, saved in localStorage.
  - `:33-53` jobs: `onSnapshot` on `jobs` ordered by `createdAt` desc; `:37` drops `isDeleted` docs; `createdAt` /
    `updatedAt` converted to Date. State `jobs` = all non-deleted jobs.
  - `:56-73` customers: `onSnapshot` on `customers`; `:128-131` `getCustomerName(code)` → `customer.name || code`.
  - `:99-117` `filteredJobs` = search + status filter, sorted by Job ID suffix.
  - `:134-140` `stats` counts only Pending / In Progress / Completed / Halt; `total` = `jobs.length` (includes
    Proceeding, Superseded, Void). Not changed by this phase.
  - `:142` render starts; `:145` toolbar (search, `:220-224` `<ViewToggle>`, `:228` Export menu, `:254` + Create Job);
    `:261-276` `<StatFilterDropdown>`; `:278-314` loading / empty / list views; `:316` JobModal.
- `src/types/index.ts:229` `JobStatus = 'Pending' | 'Proceeding' | 'In Progress' | 'Completed' | 'Halt' | 'Superseded' | 'Void'`.
- `src/types/index.ts:231-268` `Job`: `status`, `customerCode`, `assignedStaff?`, `equipment: Equipment[]`, `startDate?`,
  `receivedDate?`, `completedDate?`, `createdAt: Date`.
- Received date: the Job form stores it in **`startDate`** (`src/components/JobModal.tsx:2665` comment
  "Received Date (Phase 50H3: stored as startDate)", `:2672-2676` `<input type="date" value={form.startDate}>` → `yyyy-mm-dd`).
  `Job.receivedDate` is never written by `src/` (planner grep: only `src/types/index.ts`; the other hits are the
  equipment module's own `receivedDate`).
- `completedDate` is never written by `src/`, `functions/src` or `scripts/` (planner grep: reads only —
  `JobModal.tsx:898`, `exportService.ts:175`, `pdfTemplateRenderer.ts:3551`, `staffPerformanceService.ts:57,64,81`).
  Owner ruling 2026-12-07: **no TAT / on-time figure in this phase** (a later phase will record the completion date).
- `src/types/index.ts:104-131` `Equipment`: `id`, `name` (free text), `equipmentTypeId?` — "References a
  `certificate_number_configs` document id — that collection IS the equipment type (ADR-012) … Optional until migration
  from free-text `name` is complete."
- `src/types/index.ts:578-597` `CertificateNumberConfig`: `id`, `name`, `isActive`, …
  `src/services/certificateNumberConfigService.ts:94` `getAllConfigs()` (all, ordered by name; includes inactive).
- Staff: `src/services/userService.ts:52` `matchUserFromAssignedStaffValue(rawValue, users)` (assignedStaff may be a uid
  or a legacy display name); `:151` `getAllUsers()`. `src/services/staffPerformanceService.ts:33-38` buckets jobs by
  `user ? user.uid : raw` — reuse that rule. Display name: same formula as the private
  `formatUserDirectoryName` in `JobModal.tsx:131-135` (first + last name, else displayName, else email) — copy the
  formula, do not import from or edit JobModal.
- `firestore.rules:7,22` users `allow read: if request.auth != null`; `:261-262` certificate_number_configs
  `allow read: if request.auth != null`. No rules change is needed (unverified on the live project — the planner Chrome
  check confirms).
- No chart library in `package.json` (planner grep for recharts/chart/nivo/victory/d3: none). Owner ruling: simple
  horizontal bars in Tailwind/CSS, no new dependency. Existing stat-card style: `src/pages/equipment/EquipmentDashboardPage.tsx:216-222`.

### Owner rulings for this phase (2026-12-07)
1. Place: a tab switch on the Jobs page — "Jobs" (the existing page, default) and "Overview".
2. Overview shows: jobs by status; jobs per staff member; jobs per month and per customer; instrument items per
   equipment type (types added later appear by themselves — the list comes from the data, nothing hard-coded).
3. Void and Superseded jobs are NOT counted anywhere on the Overview.
4. No TAT / on-time / overdue figure.
5. Staff section is visible to everyone who can open the Jobs page (no permission check).
6. Bars: plain Tailwind/CSS, no new dependency.
7. Month = the received date (`startDate`). Jobs without one are counted in a "No received date" line.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_93_PROMPT_JOB_DASHBOARD.md — this file (the Context section is the map; do not re-survey)
  - src/pages/JobsPage.tsx — whole file (332 lines); this is the only existing file you edit
  - src/types/index.ts lines 104-131, 229-268, 578-597 only
  - src/services/userService.ts lines 52-80 and 151-170 only
  - src/services/staffPerformanceService.ts lines 1-45 only — the staff bucketing rule
  - src/services/certificateNumberConfigService.ts lines 90-105 only
  - src/pages/equipment/EquipmentDashboardPage.tsx lines 210-235 only — stat-card style to match

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected worktrees: the main folder plus .claude/worktrees/phase-75-email-code-login-5aad3b (prunable) — do NOT touch it.
A running dev server is fine; do not stop it. Record its PID and command line.

PHASE 92 GATE: Phase 92 must be closed before this phase runs. If docs/PHASE_92_RESULT.md still exists in docs/
(not moved to docs/completed/), or `git status --short` shows any of Phase 92's files as modified
(src/components/PdfTemplateBuilderPreviewPanel.tsx or the six 89A/89B/80I test files), STOP and report.
Expected branch: feature/trace-ui. HEAD: report it (it will be after f158219 if Phase 92 was committed).

## BASELINE — required (the previous phase did not close cleanly)
    npx vitest run --reporter=dot ; $LASTEXITCODE
    npx tsc --noEmit ; $LASTEXITCODE
Record test files / tests / failed and each exit code; list any failing test names. Do not fix anything.

## Task 1 — Gate (nothing else starts until this passes)
1. src/pages/JobsPage.tsx: md5 (Get-FileHash -Algorithm MD5) 2c3858a87256d80f631c8ff9e000b6d5, 332 lines, and
   `git diff HEAD --stat -- src/pages/JobsPage.tsx` empty. If the md5 differs, report `git log -3 --format="%h %ci %s"
   -- src/pages/JobsPage.tsx` and STOP.
2. Confirm each Context anchor for JobsPage (:30, :33-53, :37, :56-73, :99-117, :128-131, :134-140, :142, :145,
   :220-224, :228, :254, :261-276, :278-314, :316) and for types / services above. Report each.
3. Confirm by grep over src/ (excluding __tests__) that nothing writes Job.completedDate or Job.receivedDate,
   and that JobModal stores the received date in startDate. If wrong, STOP and report.
4. Confirm these new paths do not exist yet:
     src/utils/jobDashboardStats.ts
     src/utils/__tests__/phase93JobDashboardStats.test.ts
     src/components/jobs/JobDashboardView.tsx
     src/components/__tests__/phase93JobDashboardView.test.tsx

## Task 2 — Stats module (pure, no Firebase, no React): src/utils/jobDashboardStats.ts
Export one function and its types:

    computeJobDashboardStats(input: {
      jobs: Job[];                       // as JobsPage holds them (non-deleted)
      customers: { customerCode: string; name?: string }[];
      users: User[];
      equipmentTypes: { id: string; name: string }[];
      today: Date;                       // injected, never `new Date()` inside
    }): JobDashboardStats

Counting rules (exact):
  a. COUNTED jobs = jobs whose status is neither 'Void' nor 'Superseded'. `excludedCount` = the rest.
     Every section below uses COUNTED jobs only.
  b. byStatus: one row per status in this fixed order: Pending, Proceeding, In Progress, Completed, Halt;
     zero rows are kept. Any other status value (data drift) goes to one row "Other" (only shown when > 0).
     The rows sum to the counted total — assert this in a test.
  c. byStaff: bucket key = matchUserFromAssignedStaffValue(raw, users)?.uid ?? raw (raw = assignedStaff trimmed);
     empty/missing → one "Unassigned" row. Label = first + last name, else displayName, else email, else the raw
     value. Each row: total, and open (= status not 'Completed'). Sort by total desc, then label asc; Unassigned last.
  d. byMonth: month key from startDate when it matches /^\d{4}-\d{2}-\d{2}$/ → "yyyy-mm".
     Rows = the 12 months ending with today's month (oldest first), zeros kept. Months before that window:
     one "Earlier" count. Months after today's month: one "Later" count (shown only when > 0).
     startDate missing or not yyyy-mm-dd: `noReceivedDate` count. All of these sum to the counted total — test it.
  e. byCustomer: key customerCode; label = customer name or the code. Sort by total desc, then label asc.
     Top 10 rows, plus one "Others (n customers)" row when there are more.
  f. byEquipmentType: counts ITEMS (entries of job.equipment, Array.isArray guard) across counted jobs.
     Key = equipmentTypeId. Label = equipmentTypes name for that id. An id not found in equipmentTypes →
     label "Unknown type (<id>)". Missing/empty equipmentTypeId → one "Type not set" row.
     Sort by count desc, then label asc; "Type not set" last. The list is built from the data only —
     nothing about specific instrument types is hard-coded.
  g. totals: counted jobs, excludedCount, total items.
No Date parsing that can shift a day (use the yyyy-mm string directly; do not go through new Date(string)).

## Task 3 — Tests for the stats module: src/utils/__tests__/phase93JobDashboardStats.test.ts
Hand-built fixtures (no Firebase). At least one test per rule a-g, including: Void + Superseded excluded from every
section; an unexpected status → "Other"; a legacy display-name assignedStaff and a uid for the same user land in ONE
row; Unassigned last; month window at a year boundary (today = 2026-01-15 → window 2025-02 … 2026-01) with Earlier /
Later / noReceivedDate; an invalid startDate ("15/01/2026") → noReceivedDate; 11 customers → 10 rows + "Others (1
customers)" (or the wording you pick — state it); item with unknown equipmentTypeId; item with none; job with no
equipment array; the sum checks in b and d. Write the expected numbers by hand in the test, not computed by the code.

## Task 4 — View + tab
a. NEW src/components/jobs/JobDashboardView.tsx: props `{ stats: JobDashboardStats; loading: boolean }`, render only.
   - Top row of stat cards (style of EquipmentDashboardPage:216-222): counted jobs, total items, and a small note
     "Void / Superseded jobs not counted: N".
   - Five sections, each a card with a heading and horizontal bars (Tailwind divs; bar width = count / max count in
     that section, as a percentage; count printed as text next to each bar so no number depends on the bar):
     "Jobs by status", "Jobs per staff member" (total + open), "Jobs per month (received date)" (plus the
     Earlier / Later / No received date lines), "Jobs per customer", "Items per equipment type".
   - Empty section → a short "No data" line. English UI text, like the rest of the page.
   - Give each section a data-testid (job-dashboard-status, -staff, -month, -customer, -equipment-type).
b. NEW src/components/__tests__/phase93JobDashboardView.test.tsx: render with a small stats object; assert each
   section heading, a few labels with their counts, the excluded note, and the "No data" line for an empty section.
c. EDIT src/pages/JobsPage.tsx (targeted, nothing else changes):
   - Tab state 'jobs' | 'overview', default 'jobs', remembered in localStorage key 'lims-jobs-tab' (read/write in
     try/catch; an unknown stored value → 'jobs'). Do not reuse or change useViewPreference / ViewToggle.
   - A two-button tab switch at the top of the page, above the toolbar (:145): "Jobs" | "Overview".
   - 'jobs' tab: the page renders exactly as today (toolbar, status dropdown, list views, Export, Create Job).
   - 'overview' tab: render <JobDashboardView>; hide the search box, ViewToggle, status dropdown and list views.
     Keep "+ Create Job" (and the JobModal) working on both tabs. The Overview ignores the search box and the
     status filter: it is computed from the full `jobs` state.
   - Load users (userService.getAllUsers) and equipment types (certificateNumberConfigService.getAllConfigs) once,
     only when the Overview tab is first opened; a failure shows a toast and the Overview still renders with
     raw staff values / "Unknown type (<id>)" labels. No new onSnapshot listeners.
   - stats = useMemo(() => computeJobDashboardStats({ ..., today: new Date() }), [...]).
   - Do not change `stats` (:134-140), `filteredJobs`, export, or any existing JSX in the 'jobs' tab.

## Task 5 — Final checks
    npx vitest run --reporter=dot ; $LASTEXITCODE     (whole suite — always)
    npx tsc --noEmit ; $LASTEXITCODE                  (always)
    npm run build ; $LASTEXITCODE                     (required — an existing source file is edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both results. Do not change them.
A failure in a known flaky file from Phase 92 (89A / 89B / 80I) is reported, not fixed.

## Task 6 — Report
Write docs/PHASE_93_RESULT.md with: pre-work output incl. HEAD, node.exe processes and the Phase 92 gate result;
baseline counts and failing names; Task 1 results (md5, every anchor, the grep results); the counting rules as
implemented, with the exact UI wording chosen for "Other", "Unassigned", "Earlier", "Later", "No received date",
"Others (n customers)", "Type not set", "Unknown type"; the full `git diff` of JobsPage.tsx; md5 + line count of every
new or changed file; final vitest / tsc / build counts and exit codes; `git status --short` before and after
(expected after = before + JobsPage.tsx as M + the 4 new files and docs/PHASE_93_RESULT.md as ??);
anything in this prompt that was wrong.

## Constraints
  - Touch ONLY: src/pages/JobsPage.tsx, the 4 new files named in Task 1.4, docs/PHASE_93_RESULT.md.
    Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies (no chart library). Do NOT touch package.json.
  - Do NOT write to Firestore or Storage from any new code; the Overview is read-only.
  - Do NOT touch JobModal.tsx, staffPerformanceService.ts, StaffPerformanceDashboard.tsx, src/types/index.ts,
    firestore.rules, ViewToggle, useViewPreference, exportService.
  - Do NOT add TAT, on-time, overdue or any figure from completedDate / expectedFinishDate.
  - Do NOT hard-code any equipment type name, customer, staff name or lab-specific value.
  - Do NOT commit, stash, reset, restore, checkout or deploy. Do NOT touch the phase-75 worktree or any branch.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. RESULT shows: Phase 92 gate passed; Task 1 gate passed; final vitest 0 failed (or only known Phase 92 flaky files,
   each passing alone), tsc 0, build 0; only the named files changed; no existing test changed.
2. Planner Chrome check (dev server http://localhost:5173, read-only, new tab, nothing saved, tab closed):
   - Jobs page opens on "Jobs" and looks and filters exactly as before (List / Card / Grid, search, status dropdown).
   - "Overview" shows the five sections; the status rows add up to the counted total shown at the top;
     no Void / Superseded job is counted (compare with the status dropdown on the Jobs tab);
     equipment types show by name (e.g. the UTM types), with a "Type not set" row only if such items exist.
   - Switching back to "Jobs" and reloading the page keeps the last tab chosen.
