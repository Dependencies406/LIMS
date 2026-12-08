# Phase 94 — RESULT: job completion date; TAT on the Jobs Overview

Date: 2026-12-08 · Prompt: `docs/PHASE_94_PROMPT_JOB_COMPLETED_DATE.md`
Outcome: **built, all checks green.** Nothing committed, deployed or written to Firestore.

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git rev-parse --short HEAD` | `f158219` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  f158219 [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)` (not touched) |
| `git status` | same as the session-start snapshot: Phase 92/93 uncommitted files only (3 `D` docs, `M` PROJECT_INSTRUCTION.md, PdfTemplateBuilderPreviewPanel.tsx, 2 phase89 tests, JobsPage.tsx, 4 phase80i tests; untracked Phase 92/93 docs + Phase 93 sources/tests) |
| node.exe processes | **none** (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"` returned nothing; count 0) |
| port 5173 | `netstat -ano` shows nothing on :5173 |
| Dev-server path | **no dev server running.** Nothing runs from LIMS-New-Backup. |
| Other Claude sessions | `ListAgents`: none running. |

Edits went to `C:\Users\seela\Desktop\LIMS-New` (main worktree, `feature/trace-ui`).

## 2. Baseline — carried

`$since` = LastWriteTime of `docs/completed/PHASE_93_CORRECTION_RESULT.md` = 2026-12-07 22:11:49.
`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"` filtered to files newer than `$since`: **empty list** (output printed nothing between the markers).
HEAD = f158219. So the baseline is the previous RESULT's final counts: **339 files / 6222 tests / 0 failed, tsc 0**. Suite not run before the changes.

## 3. Task 1

### 1a — other writers of status 'Completed'

```
git grep -n -E "['\"]Completed['\"]" -- src functions/src scripts ':(exclude)**/__tests__/**' ':(exclude)*.test.*' | grep -v "^src/components/JobModal.tsx"
```
Output (all reads, labels or type text — none writes a job status):
```
scripts/build_force_record.py:93            (workbook column label)
scripts/build_force_workbook_v2.py:414      (workbook column label)
src/components/JobSelector.tsx:28           (badge colour map)
src/pages/JobsPage.tsx:170, 188, 360        (colour, count, filter option)
src/pages/StaffPage.tsx:40                  (status list for display)
src/services/customerEquipmentHistory.ts:165 (comparison)
src/services/exportService.ts:248           (count)
src/services/staffPerformanceService.ts:53  (filter)
src/types/index.ts:229, 444                 (types)
src/utils/constants.ts:5                    (JOB_STATUS_OPTIONS — defined, used nowhere: `git grep JOB_STATUS_OPTIONS` finds only its definition)
```
Further checks:
- Job writers that take a status from data: `jobService.createJob` / `createJobFromServiceRequest` / `updateJob`. Callers: `useJobs.createJob/updateJob` (no consumer uses them — the 5 `useJobs()` callers take only `jobs/loading/error`) and `PendingJobsPage.tsx:116` which writes `status: 'Pending'`.
- `functions/src`: `customerPortal.ts` only reads jobs (`status: str(data.status)`, filter at :211); `allocateJobNumber.ts` does not write status.
- `scripts/`: `backfillEquipmentIds.ts:76`, `fixSerialBrackets.ts:122` update job items only; `reportEquipmentTypeNames.ts` reads.
- Inside JobModal: status is written only by the 4 dropdown buttons (and the form fill/reset).

**Result: the JobModal admin dropdown is the only path to 'Completed'. No STOP.**

### 1b / 1c — new pure modules, tests alone

```
npx vitest run src/utils/__tests__/phase94JobCompletion.test.ts src/utils/__tests__/phase94JobTatStats.test.ts
 ✓ phase94JobCompletion.test.ts (18 tests)
 ✓ phase94JobTatStats.test.ts (13 tests)
 Test Files  2 passed (2)   Tests  31 passed (31)
```
`computeJobDashboardStats` excludes only Void and Superseded (`EXCLUDED_STATUSES`, jobDashboardStats.ts:100, loop :155-162) — nothing else; jobTatStats applies the same set.

## 4. Changes (file:line)

### New `src/utils/jobCompletion.ts`
- `labTodayIso(now)` — `Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Bangkok', year, month, day }).formatToParts`, padded yyyy-mm-dd (same pattern as certificateNumberGeneratorService.ts:34-48).
- `isIsoCalendarDate(value)` — yyyy-mm-dd AND a real calendar date (leap years; no Date parsing).
- `completedDateAfterStatusChange(prev, next, current, todayIso)` — the three branches as specified.
- `COMPLETED_DATE_ERRORS` + `completedDateError(value, receivedDate, todayIso)` — the three exact messages; text comparison.

### New `src/utils/jobTatStats.ts`
- `computeJobTatStats({ jobs, users }): JobTatStats` with `overall` (completedJobs, tatJobs, averageTatDays, onTime, late, onTimePercent, noCompletedDate, noReceivedDate, datesOutOfOrder, noExpectedFinish) and `byStaff` rows (key, label, jobs, tatJobs, averageTatDays, onTime, late, onTimePercent). Day count = `(Date.UTC(completed) − Date.UTC(received)) / 86 400 000` from the digits. Rounding: average `Math.round(x*10)/10`, percent `Math.round`. Staff key/label via `matchUserFromAssignedStaffValue` + `staffDisplayName`, `UNASSIGNED_KEY` / `DASHBOARD_LABELS.unassigned`; sort jobs desc, then label (a copy of the private `compareLabels`), Unassigned last.

### `src/utils/jobDashboardStats.ts`
- :121 `const staffDisplayName` → `export const staffDisplayName` (the one word; nothing else).

### `src/components/JobModal.tsx` (+73 / −4)
- :31 import `labTodayIso, completedDateAfterStatusChange, completedDateError`.
- :403 initial state `completedDate: ''`; :515 fill `completedDate: currentJob.completedDate || ''`; :594 new-job reset `completedDate: ''`. (2a)
- :755 `getJobForPreview` → `completedDate: form.completedDate || undefined` after appointmentDate. (2d)
- :837-849 new `handleStatusChange(next)`: `setForm(prev => ({ ...prev, status: next, completedDate: completedDateAfterStatusChange(prev.status, next, prev.completedDate, labTodayIso(new Date())) }))`. (2b)
- :2122, :2139, :2156, :2173 the four dropdown buttons: `handleChange('status', X)` → `handleStatusChange(X)`. (2b)
- :1682-1691 before `setLoading(true)`: when `form.status === 'Completed' && form.completedDate !== ''`, `completedDateError(...)`; on error `setActiveJobTab('job'); setError(err); return;`. (2e)
- :1703-1705 destructure — exact lines (2f):
  ```
          assignedStaff: _assignedStaff,
          // Phase 94: written below only as the status allows, never by the spread.
          completedDate: formCompletedDate,
          ...restForm
        } = form;
  ```
- :1765-1774 after the scheduleDate block (2f): `completedDateToSave = form.status === 'Completed' ? formCompletedDate.trim() : ''`; if set → `jobData.completedDate = value`; else if `currentJob?.completedDate` → `deleteField()`; else no key. A new job has `currentJob === null`, so `deleteField` is never used on `setDoc`; the setDoc spread of `jobData` carries the key only when Completed with a value.
- :2738-2766 the "Completed Date" row inside the Job-tab fieldset, directly after Appointment Date, only when `form.status === 'Completed'`, wrapper `data-testid="completed-date"`, help text as specified. Admin: `<input type="date" value={form.completedDate} max={labTodayIso(new Date())} aria-label="Completed Date">` via `handleChange('completedDate', …)`. Non-admin: `isoDateToDmy(form.completedDate)` or "Not recorded". (2c)

### `src/components/jobs/JobDashboardView.tsx` (untracked Phase 93 file)
- :9 import type `JobTatStats`; :14-15 optional prop `tat?: JobTatStats`.
- :79-142 `TAT_NOTE`, `TatSection` (title "Turnaround time (completed jobs)", testId `job-dashboard-tat`, the exact lines, muted lines only when > 0, staff table Staff | Jobs | Avg TAT (days) | On time, "—" for null, On time as `a/(a+late) (p%)`).
- :144 component takes `tat`; :198 `{tat && <TatSection tat={tat} />}` directly after "Jobs by status". Without `tat` the output is unchanged (phase93JobDashboardView.test.tsx 7/7 still passes).

### `src/pages/JobsPage.tsx` (already modified by Phase 93; Phase 94 lines only)
- :19 import `computeJobTatStats`.
- :208-212 `tatStats = useMemo(() => activeTab === 'overview' ? computeJobTatStats({ jobs, users: dashboardUsers }) : undefined, [activeTab, jobs, dashboardUsers])`.
- :354 `<JobDashboardView … tat={tatStats} />`.

### New tests
- `src/utils/__tests__/phase94JobCompletion.test.ts` — 18 tests (Bangkok day boundary incl. 2026-12-07T18:30Z → 2026-12-08, year rollover, Feb 30 / Feb 29 / month 13, status branches, exact messages, equal-to-today, equal-to-received, empty/invalid received ignored).
- `src/utils/__tests__/phase94JobTatStats.test.ts` — 13 tests (each counter, 1-decimal / whole-percent rounding, nulls, Void/Superseded, uid + legacy-name merge, Unassigned last, same-day 0, out-of-order, leap-day span).
- `src/components/__tests__/JobModal.phase94.test.tsx` — 16 tests (see §8 for the mock additions).
- `src/components/__tests__/phase94JobTatView.test.tsx` — 5 tests.

## 5. 2d — JobModal.phase48c.test.tsx alone

```
npx vitest run src/components/__tests__/JobModal.phase48c.test.tsx
 ✓ src/components/__tests__/JobModal.phase48c.test.tsx (10 tests)
 Test Files  1 passed (1)   Tests  10 passed (10)
```
Opening a job with or without a stored completedDate stays "clean": the snapshot and the current form both come from `getJobForPreview()`, and `stableFormJson` drops `undefined`. The Phase 94 JobModal tests also open Completed jobs with and without a stored date and save them without error.
Stderr has "Could not load the pop-up list … No "getDocs" export is defined on the firebase mock". That comes from the popup-list loader under the copied firebase mock, not from a Phase 94 file, and no test fails because of it.

## 6. Final checks

| Run | Result |
|---|---|
| `npx vitest run --reporter=dot` | **343 files / 6274 tests / 0 failed** (exit 0) = baseline 339 / 6222 + 4 files / 52 tests (18 + 13 + 16 + 5) |
| `npx tsc --noEmit` | **exit 0**, no output |
| `npm run build` | **exit 0** ("built in 45.40s"; only the existing >500 kB chunk warning) |

## 7. git status / md5 of the files this phase touched

```
 M src/components/JobModal.tsx
 M src/pages/JobsPage.tsx                       (already M from Phase 93)
?? src/components/jobs/JobDashboardView.tsx     (already ?? from Phase 93)
?? src/utils/jobDashboardStats.ts               (already ?? from Phase 93)
?? src/utils/jobCompletion.ts
?? src/utils/jobTatStats.ts
?? src/utils/__tests__/phase94JobCompletion.test.ts
?? src/utils/__tests__/phase94JobTatStats.test.ts
?? src/components/__tests__/JobModal.phase94.test.tsx
?? src/components/__tests__/phase94JobTatView.test.tsx
?? docs/PHASE_94_RESULT.md
```
Every other entry in `git status --short` is the same as the session-start snapshot. No existing test file was changed.

```
596053f948eb9695d836640c6f493d34  src/utils/jobCompletion.ts
1ed5f944166d5ec94127736443996a58  src/utils/jobTatStats.ts
c0ab93b1be67dcaf07867007963bc1b0  src/utils/jobDashboardStats.ts
ee7e887cdbc1596a7ed334691adaa23c  src/components/JobModal.tsx
bcbe132c711474d7252f373f6614d3f8  src/components/jobs/JobDashboardView.tsx
dc5bab5c9926b0fdfd6c4895a688d815  src/pages/JobsPage.tsx
a398a8aee82019791a2a74b2e1b3aafd  src/utils/__tests__/phase94JobCompletion.test.ts
9961fd5f55fc948b10442deadef2a152  src/utils/__tests__/phase94JobTatStats.test.ts
5eb46f98425f7c5682b6512c55effc4c  src/components/__tests__/JobModal.phase94.test.tsx
02306a3f88dc661928befc3dd839be73  src/components/__tests__/phase94JobTatView.test.tsx
```

## 8. Facts found wrong, and decisions made

**F1 (the prompt's error — needs a planner/owner look): `max={today}` and the "future date" message conflict.**
2c asks for `max={today}` on the date input, and 2e/2g ask that a future date block Save with "Completed Date cannot be in the future." The form has no `noValidate`, so the browser's own constraint check runs first. When the input is past `max`, clicking Save never reaches `handleSubmit`. Save **is** blocked, but the admin sees the browser's own bubble (for example "Value must be 08/12/2026 or earlier"), not the app's text. I confirmed this in jsdom: clicking Save leaves `validity.rangeOverflow = true` and no submit happens.
Decision: I kept `max` as specified. The app check stays as a second guard, used whenever the browser check is skipped. The test covers both paths: clicking Save does not write anything, and a direct form submit shows the exact message and does not write anything. If the app's own wording must appear in the browser, the choices are to remove `max`, or to add `noValidate` to the form (which also turns off the browser's existing `required` checks on Title/Job ID). That is a ruling, not something I changed.
The "before Received Date" case has no `min`, so its app message does show in the browser.
**Ruling (owner, 2026-12-08): keep the browser's own message.** `max` stays and no code changes; the app's future-date check remains as a second guard.

**F2 (minor, no effect): the list of readers is incomplete.** `completedDate` also appears at `src/services/jobService.ts:47` (`JobInput` type field), `src/modules/pdf-template-builder/components/sections/JobInformationSection.tsx:156,214` and `src/services/dataSourceDiscoveryService.ts:161` (placeholder lists). None of these write it, so the claim "no code writes it" still holds.

**F3 (cosmetic): anchor.** Appointment Date is given as :2680-2696. Line 2680 is blank, `{/* Schedule Date */}` is :2681 and `{/* Appointment Date */}` is :2682. The block still ends at :2696. All other anchors matched.

Decisions:
- D1 `handleStatusChange` reads the previous status and date from the `setForm(prev => …)` callback, not from the render-time `form`. The result is the same, and it avoids reading stale state.
- D2 "Valid yyyy-mm-dd" in the TAT stats and in `completedDateError` means a **real calendar date** (`isIsoCalendarDate`). So a stored `2026-02-30` counts as "No completed date" or "No received date". The Phase 93 `RECEIVED_DATE_RE` checks the shape only. The prompt's 1b says "not a real calendar date", and I used the same rule in 1c for consistency.
- D3 Save writes the date trimmed. If an admin empties the input on a Completed job that has a stored date, Save removes it with `deleteField()`. This follows 2f as written ("otherwise, if currentJob.completedDate is set → deleteField").
- D4 JobModal.phase94 test: the `vi.mock` blocks are copied unchanged from JobModal.phase50h3. I added one `jobNumberService` mock because a new job's Save calls `allocateJobNumber`. In `beforeEach` I gave the existing `runTransaction` / `deleteField` / `serverTimestamp` mock functions implementations through `vi.mocked(...).mockImplementation`, so the written object can be read. "Now" is faked for `Date` only (`toFake: ['Date']`, 2026-12-07T18:30:00Z).
- D5 The TAT on-time check uses `expectedFinishDate`, which only the Assign dialog writes, from an `<input type="date">` (yyyy-mm-dd). I checked the write path (`JobAssignmentModal.tsx:257`, `jobService.ts:356-357`). I did not check the live values one by one.

## Not done here (from "Done when")
- 2: Planner Chrome check (dev server, read-only). Expected: Overview shows "No completed date: <live count of Completed jobs>", and an old Completed job shows an empty Completed Date input for an admin.
- 3: Write check on one real job. It changes live data, so the owner approves it first or does it himself.
