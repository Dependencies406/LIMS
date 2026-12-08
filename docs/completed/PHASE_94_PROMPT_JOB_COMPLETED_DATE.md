# Phase 94 — Record the job completion date; TAT on the Jobs Overview

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to JobModal.tsx (4337 lines, several existing test files, the Save path of every job) plus two new pure
modules. The hard part is the Save path: the form object is spread into the saved document (`...restForm`), so a new
form field leaks into Firestore unless it is taken out first, and the Phase 48C "unsaved changes" snapshot reads the
same form. A wrong date or a stray write is silent, hence High. STOP (do not work around) if: the status can reach
'Completed' by any path other than the JobModal status dropdown; the Phase 48C snapshot cannot take the new field
without changing an existing test; or any stated anchor below is wrong.

## Context for a fresh session
Previous RESULT: `docs/completed/PHASE_93_CORRECTION_RESULT.md` — final 339 files / 6222 tests / 0 failed, tsc 0,
build 0, HEAD f158219 (its line 14, lines 728-731). Phases 92 and 93 are uncommitted on purpose (owner commits on his
own timing). Series status: `docs/PHASE_94_STATUS.md`.

Verified facts (planner, read-only, 2026-12-08, working tree on top of f158219):
- `Job.completedDate?: string` exists (`src/types/index.ts:249`); `JobStatus` at `:229`. No code in src/,
  functions/src or scripts/ writes it (git grep, non-test). Readers: `staffPerformanceService.ts:57,64,81`,
  `pdfTemplateRenderer.ts:3551` (placeholder `job.completedDate`), `exportService.ts:175`, `JobModal.tsx:898`.
- The only UI that sets a job to Completed: the admin-only status dropdown in JobModal (`isAdmin` from useAuth at
  `JobModal.tsx:191`; dropdown `:2048-2146`; Completed button `:2112-2118` calls `handleChange('status', 'Completed')`).
  Non-admins see a read-only badge (`:2150-2167`). `handleChange` `:828-830`.
  Unverified: that no other code path (services, functions/src, scripts, customer portal) writes `status: 'Completed'`
  to a job. Claude Code must confirm with git grep before Task 2 and STOP if one exists.
- Form state: initial `useState` `:389-414` (startDate `:400`); fill from `currentJob` `:494-520` (startDate `:510`);
  reset for a new job from `:578` (startDate `:589`).
- `getJobForPreview` return object `:738-760` (status `:741`, startDate `:749`, appointmentDate `:750`). It feeds the
  Phase 48C snapshot (`savedFormSnapshotRef` `:272`, `formWasClean` `:284`, `:771`) and the PDF preview.
- `handleSubmit` `:1627`. It destructures `assignedStaff` out of `form` and spreads `...restForm` into `jobData`
  (`:1668-1677` destructure, `jobData` to `:1729`), so EVERY form key is written. Existing job: transaction update `:1747-1754`; `deleteField()` already
  used for `scheduleDate` `:1730-1733`. New job: `setDoc` `:1787-1794` (deleteField must not be used there).
- Job tab rows sit in `<fieldset disabled={formDisabled}>` `:2598-2698` (`formDisabled` `:1866`); Received Date
  `:2665-2678`, Appointment Date `:2680-2696`. `isoDateToDmy` `:138`.
- Firestore rules for jobs (`firestore.rules:1174-1183`) restrict only `assignedStaff` and `expectedFinishDate`;
  `completedDate` needs no rules change.
- Lab time zone pattern: `LAB_TIME_ZONE = 'Asia/Bangkok'` with `Intl.DateTimeFormat` in
  `src/services/certificateNumberGeneratorService.ts:34-48`.
- Overview: `computeJobDashboardStats` `src/utils/jobDashboardStats.ts:152`; Void/Superseded excluded via
  `EXCLUDED_STATUSES` `:100`, filter `:155-162`; staff key/label rule `:180-206` uses `matchUserFromAssignedStaffValue`
  (import `:32`) and the private `staffDisplayName` `:121-125`; yyyy-mm-dd regex `RECEIVED_DATE_RE` `:108`.
  `JobDashboardStats` `:62-75` is built by hand in `src/components/__tests__/phase93JobDashboardView.test.tsx:21`
  (typed fixture) — so a new REQUIRED field there would break that test's tsc. TAT therefore goes in a separate
  module and an OPTIONAL view prop.
- View: `src/components/jobs/JobDashboardView.tsx` props `:10-13`, `Section` `:63`, sections `:127-141`.
  JobsPage computes the stats `src/pages/JobsPage.tsx:192-205` and renders the view `:346-347`.
- Live data (Phase 93 planner Chrome check, 2026-12-07): 50 jobs, 48 Completed, all expected to have no
  completedDate (code never wrote it; not checked field by field).

The problem: a job's completion date is never recorded, so there is no turnaround time (TAT) and Staff Performance's
on-time % has nothing to read. Owner rulings (2026-12-08):
  R1 When an admin changes the status TO Completed, the Completed Date fills with today (Asia/Bangkok); the admin may
     edit it. Non-admins see it read-only.
  R2 Changing the status AWAY from Completed clears the date (removed from the document on Save).
  R3 The 48 existing Completed jobs are not back-filled. They show "no completed date"; an admin may type one.
     Opening an old Completed job and saving it for another reason must NOT stamp today.
  R4 The date may not be in the future and may not be before the Received Date (startDate) when one is set.
  R5 Overview shows TAT: overall average, per staff member, and % completed on time.
     TAT = calendar days from Received Date (startDate) to Completed Date (same day = 0).
     On time = Completed Date <= Expected finish date.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_94_PROMPT_JOB_COMPLETED_DATE.md — this file (the anchors are in "Context")
  - src/components/JobModal.tsx — only the line ranges named in this file
  - src/utils/jobDashboardStats.ts — :100-206 (exclusion and staff rules to reuse)
  - src/components/jobs/JobDashboardView.tsx — whole file (145 lines)
  - src/pages/JobsPage.tsx — :185-210 and :340-350
  - src/components/__tests__/JobModal.phase50h3.test.tsx — mock setup to copy for the new JobModal test

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui at f158219. The phase-75 worktree
exists and is NOT to be touched.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_93_CORRECTION_RESULT.md — final 339 files / 6222 tests,
0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_93_CORRECTION_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals f158219 AND that list is empty: do NOT run the suite now.
The baseline is the previous RESULT's final counts; say so in the RESULT and show
the empty list. Otherwise: report the list, then run npx vitest run --reporter=dot and
npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — GATE: pure rules + tests (nothing else starts until these pass)
1a. Confirm the "Unverified" fact: git grep for writes of status 'Completed' to a job outside
    JobModal.tsx (src/, functions/src/, scripts/, non-test). Report the command and output.
    If another writer exists, STOP and report.
1b. New file src/utils/jobCompletion.ts (pure; no Firebase, no React):
    - labTodayIso(now: Date): string — yyyy-mm-dd of `now` in 'Asia/Bangkok' (Intl, as in
      certificateNumberGeneratorService.ts:34-48).
    - completedDateAfterStatusChange(prevStatus, nextStatus, currentValue, todayIso): string
        next === prev                       -> currentValue (unchanged)
        next === 'Completed' (prev not)     -> currentValue.trim() || todayIso
        next !== 'Completed'                -> ''
    - completedDateError(value, receivedDate, todayIso): string | null
        value not yyyy-mm-dd or not a real calendar date -> 'Completed Date is not a valid date.'
        value > todayIso                                 -> 'Completed Date cannot be in the future.'
        receivedDate is yyyy-mm-dd and value < it        -> 'Completed Date cannot be before the Received Date.'
        else null. (Compare yyyy-mm-dd as text; no Date parsing of stored strings.)
    Tests: src/utils/__tests__/phase94JobCompletion.test.ts — every branch above, including
    late evening UTC that is already the next day in Bangkok (e.g. 2026-12-07T18:30:00Z -> 2026-12-08),
    Feb 30 invalid, equal-to-today valid, equal-to-received valid, empty received date ignored.
1c. New file src/utils/jobTatStats.ts (pure): computeJobTatStats({ jobs, users }): JobTatStats
    - Counted jobs: exactly the computeJobDashboardStats exclusion (Void, Superseded; jobDashboardStats.ts:155-162).
      If that function excludes anything else, apply the same and report it.
    - Completed jobs = counted with status 'Completed'. For each:
        completedDate (trimmed) not a valid yyyy-mm-dd -> noCompletedDate += 1, nothing else for this job.
        TAT: startDate valid yyyy-mm-dd -> days = (UTC(completed) - UTC(received)) / 86 400 000;
             days < 0 -> datesOutOfOrder += 1 (not in TAT); startDate missing/invalid -> noReceivedDate += 1.
        On time: expectedFinishDate valid yyyy-mm-dd -> onTime if completed <= expected, else late;
             missing/invalid -> noExpectedFinish += 1. (Independent of the received date.)
    - JobTatStats = { overall, byStaff }:
        overall: completedJobs, tatJobs, averageTatDays (1 decimal; null when tatJobs = 0), onTime, late,
                 onTimePercent (whole number; null when onTime + late = 0), noCompletedDate, noReceivedDate,
                 datesOutOfOrder, noExpectedFinish.
        byStaff: one row per person over completed jobs WITH a valid completedDate, keyed and labelled exactly as
                 jobDashboardStats.ts:180-206 (uid / legacy name merge; "Unassigned" row last). Each row: key, label,
                 jobs (completed with a date), tatJobs, averageTatDays, onTime, late, onTimePercent (same rounding
                 and nulls). Order: jobs desc, then label, Unassigned last.
      To reuse the label rule, you may add `export` to `staffDisplayName` in jobDashboardStats.ts:121 — that one
      word is the only change allowed in that file.
    Tests: src/utils/__tests__/phase94JobTatStats.test.ts — each counter, rounding, nulls, Void/Superseded
    excluded, uid + legacy-name merge, Unassigned last, same-day TAT = 0, out-of-order dates.
Run the two new test files alone; report counts. Nothing else starts until they pass.

## Task 2 — JobModal: record, edit, clear the date (src/components/JobModal.tsx only)
2a. Form: add `completedDate: ''` to the initial state (:389-414) and the new-job reset (~:578-592);
    `completedDate: currentJob.completedDate || ''` in the fill (:494-520).
2b. Status change: the four dropdown buttons (handleChange calls at :2082, :2099, :2116, :2133) set the status through one handler that also sets
    form.completedDate = completedDateAfterStatusChange(form.status, next, form.completedDate,
    labTodayIso(new Date())). Nothing else changes the date except the input in 2c. (R1, R2, R3: an old
    Completed job opened and saved keeps '' because its status does not change.)
2c. Row: inside the fieldset, directly after Appointment Date (:2680-2696), shown only when form.status ===
    'Completed'. Label "Completed Date"; help text "Date the job was completed. Filled with today when the status
    is set to Completed." Wrapper data-testid="completed-date".
    isAdmin: <input type="date" value={form.completedDate} max={today}> via handleChange('completedDate', ...).
    Not admin: text isoDateToDmy(form.completedDate) or "Not recorded".
2d. getJobForPreview (:738-760): add `completedDate: form.completedDate || undefined` after appointmentDate.
    Confirm (do not assume) that an existing job with or without a stored completedDate still opens "clean"
    (Phase 48C) — run JobModal.phase48c.test.tsx alone and report.
2e. handleSubmit (:1627): after the existing validation and before setLoading(true) (:1664): when form.status ===
    'Completed' and form.completedDate is not '', err = completedDateError(form.completedDate, form.startDate,
    labTodayIso(new Date())); on err: setActiveJobTab('job'); setError(err); return.
2f. Save: take `completedDate` out of `form` in the same destructure as `assignedStaff` (:1668-1677) so
    `...restForm` never writes it. Then:
      existing job: status 'Completed' and value -> completedDate: value;
                    otherwise, if currentJob.completedDate is set -> completedDate: deleteField();
                    otherwise do not write the key.
      new job (setDoc :1787): write completedDate only when status 'Completed' and value; never deleteField.
2g. Test: src/components/__tests__/JobModal.phase94.test.tsx (mocks copied unchanged from
    JobModal.phase50h3.test.tsx). Cover: admin sets Completed -> row shows today (fake timers / fixed now);
    In Progress -> row hidden and value ''; old Completed job with no date -> row shows empty input, not today;
    non-admin -> "Not recorded" / dd/mm/yyyy text, no input; future date and before-received date block Save with
    the exact messages; the object passed to the transaction update / setDoc has completedDate per 2f
    (deleteField when moving away from a stored date).

## Task 3 — Overview: TAT section
3a. JobDashboardView.tsx: new OPTIONAL prop `tat?: JobTatStats`. When given, render a Section titled
    "Turnaround time (completed jobs)", testId "job-dashboard-tat", placed directly after "Jobs by status", with
    note "TAT = days from Received Date to Completed Date. On time = completed on or before the expected finish
    date. Jobs completed before completion dates were recorded show under No completed date."
    Lines (exact text):
      "Average TAT: <x> days (<n> jobs)"   or   "Average TAT: —" when null
      "On time: <a> of <a+late> (<p>%)"    or   "On time: —" when null
      muted, each only when > 0: "No completed date: <n>", "No received date: <n>",
      "Completed before received date: <n>", "No expected finish date: <n>"
    Per-staff table (only when byStaff is not empty): columns Staff | Jobs | Avg TAT (days) | On time;
    null shown as "—"; On time as "<a>/<a+late> (<p>%)". Plain Tailwind, no new dependency.
    When `tat` is not given, the view renders exactly as today.
3b. JobsPage.tsx (:192-205, :346-347): compute computeJobTatStats({ jobs, users: dashboardUsers }) in the same
    `activeTab === 'overview'` memo pattern and pass `tat` to the view. No other change.
3c. Test: src/components/__tests__/phase94JobTatView.test.tsx — section absent without `tat`; exact lines with
    values; "—" cases; muted lines hidden at 0; staff table rows.

## Task 4 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code.
If anything fails, list the failing files, run each alone once, and report both
results. Do not change them.

## Task 5 — Report
Write docs/PHASE_94_RESULT.md containing:
  1. Pre-work output with full paths, HEAD, dev-server path.
  2. Baseline: carried (with the empty list shown) or run (counts).
  3. Task 1a grep command + output; Task 1 new-test counts alone.
  4. Each change as file:line with a short diff summary; the exact destructure line for 2f.
  5. JobModal.phase48c.test.tsx alone result (2d).
  6. Final counts (files / tests / failed), tsc exit, build exit.
  7. git status --short of the files this phase touched, and md5 of each changed/new file.
  8. Any fact in this prompt found wrong (or "none found"), and any decision you had to make.

## Constraints
  - Touch ONLY: src/utils/jobCompletion.ts (new), src/utils/jobTatStats.ts (new),
    src/utils/jobDashboardStats.ts (the one `export` word only), src/components/JobModal.tsx,
    src/components/jobs/JobDashboardView.tsx, src/pages/JobsPage.tsx, the 4 new test files,
    docs/PHASE_94_RESULT.md. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT change firestore.rules, storage.rules, functions/, scripts/, staffPerformanceService.ts, types/index.ts.
  - Do NOT back-fill or write any job data; do NOT run any script against Firestore.
  - Do NOT deploy, commit, or touch the phase-75 worktree.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_94_RESULT.md`: Task 1 tests pass alone; final suite 0 failed; tsc 0; build 0; only the files named
   in Constraints changed (md5 listed); no existing test modified.
2. Planner Chrome check (dev server, read-only): Jobs -> Overview shows "Turnaround time (completed jobs)" with
   "No completed date: 48" (or the live count of Completed jobs without a date) and the other lines consistent with
   the data; open an old Completed job -> Completed Date row present, empty (admin) — NOT today; nothing saved.
3. Write check (changes live data — owner approves first, or does it himself): one job that is really finished is
   set to Completed and saved -> its Completed Date is today; the Overview then shows that job in Average TAT /
   On time as its dates allow.
