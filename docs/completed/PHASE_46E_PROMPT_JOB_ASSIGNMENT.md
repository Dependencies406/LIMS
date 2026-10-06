# Phase 46E — Job assignment behind the "assign jobs" permission

## Model and effort
**Claude Opus 5.5 · Effort: Max**
This adds a rules lock on two fields of every job. A mistake there blocks every staff
member from saving a job. STOP if any normal Save of an existing job could change
`assignedStaff` or `expectedFinishDate` without the user pressing Assign.

## Context for a fresh session
Previous: `docs/completed/PHASE_46D_RESULT.md`.

Owner decisions (2026-10-05):
1. Bring job assignment back: a responsible person, an expected finish date, and a
   notification to the staff member. It is gated by the permission "assign jobs".
2. Only people with that permission can set or change the responsible person. In the job
   form the field becomes display-only, and changes go through an **Assign** button.
3. The assigner may assign the job to themselves.
4. The Assign button lives on the job page (the job form), not on the Jobs list.
5. On reassignment, notify BOTH the new and the previous person.

Verified facts (read 2026-10-05; locate by CONTENT, report actual lines):
1. Permission `jobs.assign` already exists:
   - `roleService.ts:35`
   - `types/index.ts:5` (`PermissionAction`)
   - Nothing checks it yet.
2. `src/components/JobAssignmentModal.tsx` (257 lines) is complete but has NO importer:
   - It has a staff select, a required expected finish date (min = appointmentDate) and an
     optional message.
   - On submit it calls:
     - `jobService.assignJob` (`jobService.ts:~345-365`, an updateDoc of `assignedStaff`,
       `expectedFinishDate` and `updatedAt`);
     - `jobLoggingService` logs (`jobLogs`, `staffLogs/{uid}/actions`), with failures
       swallowed;
     - `notificationService.notifyJobAssigned`, plus `notifyJobMessage` if there is a
       message.
   - It hides the current user from the list (`u.uid !== currentUser?.uid`). That
     contradicts decision 3.
3. `JobModal.tsx`:
   - The "Assigned Staff" `<select>` (~:2279-2300) can be edited by anyone who can save the
     form. Save writes `assignedStaff: form.assignedStaff` on create AND update (through
     `restForm`).
   - The `users` effect (Phase 46D, ~:550-557) rewrites a legacy name/e-mail value to the
     user's uid. A later Save would therefore CHANGE `assignedStaff` on a job the user
     never reassigned (this matters for the rules lock).
   - The form has no `expectedFinishDate` field.
   - Permissions come from `usePermission` (~:139-142).
   - The header holds the status control (~:1614+).
4. Notifications:
   - `Notification.type` (`notificationService.ts:12`) is a union without an "unassigned"
     type.
   - `NotificationCenter.tsx:~124` opens the job on click only for `job_assigned` and
     `job_message`, by querying `jobs where jobId == notification.jobId` (the job number).
   - Rule: any signed-in user may create a notification.
5. `staffPerformanceService` measures on-time completion from `job.expectedFinishDate`. That
   is why the date matters.
6. `firestore.rules` jobs block:
   - `allow read, create, update: if request.auth != null;` (~:698).
   - The block already defines `callerRole()` and `callerHasPermission()`.
7. Test `JobModalCertificateNumberGenerateControl.test.tsx`:
   - `usePermission` returns true for everything.
   - `userService` is mocked as `{ matchUserFromAssignedStaffValue }` only.
   - It renders a saved job.
   - So JobModal may render the Assign button, but must not call `userService.getAllUsers`
     or any Firestore function while the modal is closed.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_46E_PROMPT_JOB_ASSIGNMENT.md — this file
  - src/components/JobAssignmentModal.tsx (whole)
  - src/components/JobModal.tsx — the parts named in fact 3
  - src/services/jobService.ts (assignJob), src/services/notificationService.ts,
    src/components/NotificationCenter.tsx (click handling)
  - firestore.rules — ONLY the jobs block

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Expected branch: feature/trace-ui. Uncommitted earlier work is
expected. Do not commit, stash, restore or clean anything.

## Task 1 — Baseline + gate
  a. `npm test`, `npx tsc --noEmit`. Expected 104 files / 2150 tests, clean. Else STOP.
  b. List every place in src/ and functions/src/ that writes `assignedStaff` or
     `expectedFinishDate` to a job. Expected:
     - JobModal Save (create and update);
     - jobService.assignJob;
     - jobService createJob / createJobFromServiceRequest, only if the input carries
       them;
     - excelSyncService (dead, leave it).
     Anything else that writes them on UPDATE -> STOP and report.

## Task 2 — The job form
JobModal.tsx:
  - Replace the Assigned Staff <select> with a display-only row:
    - the person's name (as the current display logic resolves it), or "Not assigned";
    - the expected finish date as dd/mm/yyyy (from currentJob), or "—".
  - Saved job, and the user holds jobs.assign: show an "Assign" button ("Reassign" when
    someone is assigned) in that row. Clicking it opens JobAssignmentModal for the job.
  - New (unsaved) job: show "Assign after the job is saved." with no button.
  - Jobs with status Void or Superseded: no button.
  - Save:
    - UPDATE path: never write `assignedStaff` or `expectedFinishDate`; remove them from
      the update data.
    - CREATE path: write `assignedStaff: ''` exactly as today. Do not add
      `expectedFinishDate`.
  - After a successful assignment:
    - Put the new assignee in the form state. The "Received by" signature default and
      other displays depend on it, and Phase 46D's refresh does not refill the form.
    - Then refresh the job.
    - Unsaved edits elsewhere in the form must survive.

## Task 3 — The assignment modal
JobAssignmentModal.tsx:
  - Include the current user in the list (decision 3).
  - Before writing, remember the previous assignee:
    `matchUserFromAssignedStaffValue(job.assignedStaff, allUsers)`.
  - Submit order:
    1. assignJob. This is the only step that may fail the action.
    2. Logs, swallowed as today:
       - jobLogs `assigned` with `{ assignedTo, previousAssignee (uid or the raw old value
         or null), expectedFinishDate }`;
       - the staff log for the new person, as today;
       - if there is a previous person who is a different user, staffLogs `unassigned` for
         them.
    3. Notifications:
       - `notifyJobAssigned` to the new person, as today;
       - if the previous person is a different user, a new `notifyJobUnassigned`
         (type 'job_unassigned', title "Job reassigned", message: `Job "<title>"
         (<jobNo>) has been reassigned to <new person's name>.`);
       - the optional message to the new person, as today.
       - Reassigning to the same person with only a new date: notify that person once
         with notifyJobAssigned, and nobody else.
  - A failed notification never fails the assignment (log a warning).
notificationService.ts: add `notifyJobUnassigned` and the 'job_unassigned' type.
NotificationCenter.tsx: a click on 'job_unassigned' opens the job like the other two job
types.

## Task 4 — Rules: the permission is real
In the jobs block, split `allow read, create, update` into:
  - read: unchanged.
  - create: signed-in, AND (`assignedStaff` absent, or '', or
    callerHasPermission('jobs.assign')), AND (`expectedFinishDate` absent, or
    callerHasPermission('jobs.assign')).
  - update: signed-in, AND, if the diff's affectedKeys hasAny(['assignedStaff',
    'expectedFinishDate']), callerHasPermission('jobs.assign').
Add a comment naming Phase 46E. Change nothing else in the file.
Check by reading: after Task 2, does any update path in src/ still touch either field
without the user pressing Assign? List each job update in JobModal, PendingJobsPage,
equipmentFileService, the certificate-number write and the Recycle Bin restore (if any),
and state for each that the two fields are untouched.

## Task 5 — Proof
NEW src/components/__tests__/JobAssignmentModal.test.tsx (mock services as the existing
JobModal test does):
  - the current user appears in the list;
  - a first assignment notifies only the new person;
  - a reassignment notifies the new person (assigned) and the previous person
    (unassigned);
  - the same person with a new date gets one notification;
  - a failing notification still reports success;
  - a failing assignJob reports the error and sends no notification.

## Task 6 — Checks
`npm test`, `npx tsc --noEmit`, `npm run build`. All clean.

## Task 7 — Report
docs/PHASE_46E_RESULT.md:
  - pre-work;
  - the Task 1b list and the Task 4 check;
  - test counts before/after, and the build;
  - full diff of changed files;
  - anything in this prompt that proved wrong;
  - owner deploy steps:
    1. Hosting FIRST (the old form still writes assignedStaff on every Save and would be
       refused by the new rule).
    2. Ask staff to reload open LIMS tabs.
    3. Then `firebase deploy --only firestore:rules`.
  - checks after deploy:
    (a) A user WITHOUT "assign jobs" opens a saved job: name and date shown, no button.
        Editing and saving that job still works.
    (b) A user WITH it presses Assign, picks someone, sets a date: the bell shows the
        assignment to that person; the form shows the new name WITHOUT losing other
        unsaved edits.
    (c) Reassign to a second person: both people get a notification; clicking either
        opens the job.
    (d) The assigner can pick themselves.
    (e) Settings -> Roles: tick "Assign jobs" for a role and test (a)/(b) with it.

## Constraints
  - Touch ONLY: src/components/JobModal.tsx, src/components/JobAssignmentModal.tsx,
    src/services/notificationService.ts, src/components/NotificationCenter.tsx,
    firestore.rules (jobs block only), src/components/__tests__/JobAssignmentModal.test.tsx
    (new), docs/PHASE_46E_RESULT.md.
  - jobService.assignJob and the staff performance code: no change.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_46E_RESULT.md` shows all tests and the build clean, none modified, and only
   the listed files changed.
2. After the deploy order above: checks a–e pass.
