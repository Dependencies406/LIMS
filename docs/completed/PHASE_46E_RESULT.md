# Phase 46E — Result: job assignment behind "Assign jobs"

**Dates:** 2026-10-05 (pre-work, Task 1, stop) · 2026-10-06 (build, after the owner chose Option A)
**Status:** Done in the working tree. All tests pass, `tsc` is clean and the build works.
**Not deployed, not committed, not pushed.**

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (expected). Re-checked before the first edit. |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git status` | earlier uncommitted work present, as expected: 28 modified files, untracked Phase 45B–46D docs and new files. Nothing committed, stashed, restored or cleaned. |
| `git log --oneline -3` | `3158461` Phase 45A… / `f7ea8af` docs: move phase prompts… / `2bd2494` checkpoint: Phases 38-44… |
| node processes | 3, all for the PDF MCP server (`@modelcontextprotocol/server-pdf`). **No Vite dev server**, and nothing listening on :5173, on either day. |

All edits went to `C:\Users\seela\Desktop\LIMS-New` on `feature/trace-ui`.

## 2. The stop, and the decision

Fact 4 was wrong in a way that broke check (c):

- The prompt places the click handling in `NotificationCenter.tsx`. **No file renders
  `NotificationCenter`.**
- The bell staff actually see is `NotificationBell.tsx` (rendered at `Layout.tsx:344`).
  Its click only marked a notification read, so no notification opened a job, not even
  `job_assigned`.

I stopped and reported it. The owner chose **Option A**: add `NotificationBell.tsx` to the
touch list and make a job notification open its job there.

The optional extra (store the job's document id on new notifications) was **not** taken.
The click still finds the job by its job number, as before.

---

## 3. Task 1 — Baseline and gate

### 1a
`npm test`: **104 files / 2150 tests passed**. `npx tsc --noEmit`: clean.

### 1b — every write of `assignedStaff` / `expectedFinishDate` to a job

These were found by searching src/ and functions/src/ for both field names, and for
every write to a `jobs` document. A write that spreads a whole object can change a field
without naming it, so each job write was read.

| # | Writer | Fields | Notes |
|---|---|---|---|
| 1 | JobModal Save, **create** (`setDoc`) | `assignedStaff` (through `restForm`) | `''` for a new job unless someone picked from the old select |
| 2 | JobModal Save, **update** (`transaction.update`) | `assignedStaff` (same path) | never `expectedFinishDate` (the form has no such field) |
| 3 | `jobService.assignJob` (:345-364) | both | only caller is `JobAssignmentModal` |
| 4 | `jobService.createJob` / `createJobFromServiceRequest` | only if the input carries them | `createJob` ← `useJobs.createJob`, which no page uses, and ← excelSyncService (dead). `createJobFromServiceRequest` ← `PendingJobsPage.tsx:176`, whose `jobData` (:114-154) carries **neither** field |
| 5 | `excelSyncService.ts` (:536-605) | `assignedStaff` | no importer anywhere (dead), left alone |

Nothing else writes either field. Section 4 lists every other job write. `functions/src`
has no reference to either field, and the Admin SDK is outside the rules anyway.
**Gate passed.**

---

## 4. Task 4 check — no job update touches the two fields without Assign

Read after Task 2. Current line numbers.

| Job write | Fields written | `assignedStaff` / `expectedFinishDate` |
|---|---|---|
| **JobModal Save, update**: `transaction.update` at `JobModal.tsx:1409` | `restForm` fields, equipment, service info, work auth, attachments, `pdfTemplateId`, `scheduleDate` delete, `updatedAt` | **untouched.** `assignedStaff` is taken out of `restForm` at :1333; the form has no `expectedFinishDate`. Proved by a test (below), and by a mutation check: putting `assignedStaff` back makes that test fail. |
| JobModal Save, create: `setDoc` at :1443 | the same, plus `assignedStaff: ''` written explicitly (:1446) | create: `''` is allowed by the rule; no `expectedFinishDate` |
| JobModal linked PDF template: `updateDoc` at :598 | `pdfTemplateId` | untouched |
| **Certificate-number write**: JobModal transaction at :1267 | `equipment`, `updatedAt` | untouched. `generateCertificateNumberForEquipment` itself writes no job. |
| **PendingJobsPage**: convert a request (`createJobFromServiceRequest`) | a create; `jobData` has neither field | untouched. Its update in the same transaction is to `serviceRequests/{id}`, not the job. |
| **equipmentFileService**: `transaction.update` at :64 | `equipment`, plus `{ updatedAt }` from upload and delete | untouched |
| **Recycle Bin restore**: `firestoreDeletionService.performRestore` (:301-308) | `isDeleted`, `deletedAt`, `deletedBy`, `restoredAt`, `restoredBy`, `updatedAt` | untouched (soft delete, :285-290: likewise) |
| `jobAttachmentService` rename (:133) | `attachments` | untouched |
| `StatementOfConformityPdfUpload` (:49, :79) | `serviceInformation.statementOfConformityReferencePdf`, `updatedAt` | untouched |
| **Assign**: `jobService.assignJob` | `assignedStaff`, `expectedFinishDate`, `updatedAt` | the one path that changes them; it needs `jobs.assign` |

`diff().affectedKeys()` lists only keys that are added, removed or changed. A write that
leaves a field as it was never triggers the gate.

---

## 5. What changed, by file

### `src/components/JobModal.tsx`
- **Assigned Staff row** (:2329-2367): the `<select>` is gone, and the row is now display
  only:
  - the person's name, resolved as before through `assignedStaffDisplayName`, or "Not
    assigned";
  - "Expected finish: dd/mm/yyyy" from `currentJob`, or "—".
- **The button**, "Assign" (or "Reassign" when someone is assigned):
  - shown only for a saved job, when the user holds `jobs.assign`, and when the status
    is not Void or Superseded;
  - a new job shows "Assign after the job is saved." and no button.
- **"Assign jobs" works without "Edit jobs".**
  - The whole form sat inside `<fieldset disabled={formDisabled}>`, which would have
    disabled the button for anyone without edit permission.
  - The Job tab's editable rows now have their own fieldset (:2227-2327). The assignment
    row sits outside it, and the outer fieldset now starts at the Customer tab (:2370).
  - Every other control is disabled exactly as before.
- **Save**:
  - Update: `assignedStaff` is removed from the data (:1333); `expectedFinishDate` was
    never there.
  - Create: writes `assignedStaff: ''` explicitly (:1446). This is the same value as
    before, but it no longer depends on form state.
- **After an assignment** (`handleAssigned`, :680):
  1. The new person goes into the form state.
  2. The job is refreshed. The refresh does not refill the form (Phase 46D), so other
     unsaved edits survive.
  3. "Job assigned to <name>" shows in the existing success overlay.
- **The modal** is mounted (:1651) only while open, and **outside the job `<form>`**.
  Its own `<form>` submit therefore cannot reach the job Save, and the staff list is read
  only when Assign is pressed.

### `src/components/JobAssignmentModal.tsx`
- **Who can be picked:**
  - The current user is listed, marked "(you)" (decision 3).
  - Only a person the list can show is pre-selected. Before, a legacy value matching no
    user was pre-selected but invisible, and would have been submitted as if it were a
    user id.
- **Before writing:** remembers the previous assignee with
  `matchUserFromAssignedStaffValue(job.assignedStaff, allUsers)`.
- **Submit order:**
  1. `assignJob`: the only step that can fail the action. On failure the error shows in
     the modal, which stays open, and no log or notification is sent.
  2. Logs:
     - jobLogs `assigned` with `{ assignedTo, previousAssignee, expectedFinishDate }`,
       where `previousAssignee` is the uid, or the raw old value, or null;
     - the new person's two staff logs, as before;
     - staffLogs `unassigned` (`{ reassignedTo }`) for a previous person who is a
       different user.
  3. Notifications:
     - `notifyJobAssigned` to the new person;
     - `notifyJobUnassigned` to the previous person, if a different user;
     - the optional message.
- **Each log and notification is its own best-effort step.** A failure logs a warning
  and the rest still run. Before, the logs shared one `try`, so one failure skipped the
  rest.
- **Errors show inside the modal.** `useToast` toasts from this component are never
  rendered (see section 7).

### `src/services/notificationService.ts`
- Adds the type `'job_unassigned'` and `notifyJobUnassigned`:
  - title "Job reassigned";
  - message `Job "<title>" (<jobNo>) has been reassigned to <name>.`
- Adds `JOB_NOTIFICATION_TYPES` / `opensJob()`, so the bell and NotificationCenter agree
  on which types open a job.

### `src/components/NotificationBell.tsx` (added by Option A)
- A click on a job notification (`opensJob`) now:
  1. marks it read, as before;
  2. finds the job by number;
  3. closes the dropdown and opens `/jobs/{docId}` (:147-171).
- Other notification types behave as before.

### `src/components/NotificationCenter.tsx`
- Its click condition now uses `opensJob()`, so it also covers `job_unassigned`. The
  component is still rendered nowhere.

### `firestore.rules` (jobs block only)
- read: unchanged (:699).
- create (:707): signed-in, AND (`assignedStaff` absent, or `''`, or
  `callerHasPermission('jobs.assign')`), AND (`expectedFinishDate` absent, or
  `callerHasPermission('jobs.assign')`).
- update (:713): signed-in, AND (`affectedKeys()` has neither field, or
  `callerHasPermission('jobs.assign')`).
- The comment above it names Phase 46E. The old sentence "create and update are
  unchanged in effect" was corrected. Nothing outside the jobs block changed.

### `src/components/__tests__/JobAssignmentModal.test.tsx` (new, 15 tests)

The six required cases, plus two extra modal cases and JobModal tests that run checks
(a) and (b) automatically. The two extra cases: a previous assignee stored as a legacy
name, and a previous value that matches no user.

| Test | Proves |
|---|---|
| lists the person assigning… | decision 3 |
| a first assignment notifies only the new person | one `notifyJobAssigned`; `previousAssignee: null` |
| a reassignment notifies the new person and the previous one (stored as a user id / a legacy name) | assigned + unassigned (with the new name); `unassigned` staff log |
| the same person with a new date gets one notification | total notifications = 1 |
| a previous value that matches no user… | raw value logged; nobody notified |
| a failing notification (or log) still reports success… | success; the later steps still run; warning logged |
| a failing assignJob reports the error and sends no notification | inline alert; no logs, no notifications, modal stays open |
| JobModal: without "Assign jobs"… | name and date shown, no button. **Save of a legacy-named job writes neither field.** |
| JobModal: with "Assign jobs"… | form shows the new name and date; an unsaved title edit survives; button becomes Reassign; Save not used |
| JobModal: "Assign jobs" works without "Edit jobs" | button outside the disabled fieldset; form inputs still inside it |
| JobModal: a new job | hint, no button |
| JobModal: a Void / Superseded job | no button |
| JobModal: opening a job does not read the staff list | `getAllUsers` is not called until Assign is pressed |

No existing test was modified. `JobModalCertificateNumberGenerateControl.test.tsx`
passes unchanged.

---

## 6. Tests and build

| | Before | After |
|---|---|---|
| `npm test` | 104 files / 2150 tests, all pass | **105 files / 2165 tests, all pass** |
| `npx tsc --noEmit` | clean | **clean** |
| `npm run build` | — | **built** (only the usual "chunks larger than 500 kB" warning) |

## 7. What in the prompt proved wrong, or needed more than it said

1. **Fact 4** (NotificationCenter): see section 2. Fixed in the bell, under Option A.
2. **Toasts are invisible.**
   - `useToast` keeps toasts in each component's own state, and only `App.tsx` and
     `PublicServiceRequestPage.tsx` render a list.
   - So the modal's `success()`/`error()` calls showed nothing.
   - Fixed for this flow only: the error shows in the modal, and success in the job
     form's overlay. About 43 other components call `useToast()` and are affected the
     same way. That is out of scope here, and was raised as a separate task.
3. **The whole form is one disabled `<fieldset>`.** The prompt did not mention it, and it
   would have tied Assign to "Edit jobs". It was restructured: see section 5.
4. **"Assign jobs" is in the default Standard user permissions.**
   - `roleService.ts` `DEFAULT_ROLE_PERMISSIONS.standardUser` does not exclude
     `jobs.assign`.
   - So any role seeded from the defaults can assign until someone unticks it.
   - The rule is real, but **who holds the permission is set on the Roles screen.** See
     the deploy steps.
5. **The app and the rules disagree for admins.**
   - In the app, every admin passes every permission (`PermissionContext.can()`).
   - The rule reads `roles/admin.permissions` and fails closed.
   - If the Administrator role does not list "Assign jobs", an admin sees the button, the
     write is refused, and the modal shows the refusal.
   - Not verified against the live database.
6. **A detail Fact 3 leaves out.** The form fill (not only the `users` effect) maps a
   legacy name to a uid. Covered: Save no longer writes the field at all.

## 8. Owner deploy steps

**Before deploying:** Settings → Users & Roles → Roles.

- **Administrator:** check that **"Assign jobs"** is ticked (section 7, item 5).
- **Standard user, and any custom role:** "Assign jobs" is ticked **by default**. Untick
  it for every role that should not assign jobs.

**Note:** a hosting deploy ships **everything** not yet live from this working tree, not
only 46E.

- On 2026-10-05, hosting was still the old build. The 46B-1 portal function was not yet
  deployed (see `docs/completed/PHASE_46B2_RESULT.md`, deploy follow-up).
- If the function is still missing, deploy it before hosting, as those results say.
- `firestore:rules` publishes the whole rules file.

1. **Hosting FIRST.** The old form writes `assignedStaff` on every Save, and the new rule
   would refuse that whenever the value changes.
   ```
   npm run build
   firebase deploy --only hosting
   ```
2. Ask staff to reload any open LIMS tabs.
3. Then: `firebase deploy --only firestore:rules`

## 9. Checks after deploy

- **(a)** A user WITHOUT "Assign jobs" opens a saved job: they see the name and the date,
  and no button. Editing and saving that job still works.
- **(b)** A user WITH it presses Assign, picks someone and sets a date.
  - The bell shows the assignment for that person.
  - The form shows the new name and "Expected finish" date, without losing other unsaved
    edits.
- **(c)** Reassign to a second person: both people get a notification. Clicking either
  in the **bell** opens the job.
- **(d)** The assigner can pick themselves (marked "(you)").
- **(e)** Settings → Roles: tick "Assign jobs" for a role and test (a) and (b) with it.
  - Also: a role with "Assign jobs" but **without** "Edit jobs" can still Assign.
  - Its other fields stay read-only.

---

## 10. Full diff of changed files

`JobModal.tsx` and `firestore.rules` already carried uncommitted work from earlier
phases. Their diffs below are against a copy rebuilt by reversing this phase's exact
edits, so they show **only Phase 46E**. In the rebuilt copy, the 46E text is absent, the
old select is present, and the 46D work is intact. The other four source files were
clean at HEAD before this phase, so their diffs are against HEAD. The test file is new.

### `src/components/JobModal.tsx (only Phase 46E)`

```diff
diff --git a/(pre-46E)/JobModal.tsx b/src/components/JobModal.tsx
index 2f9b730..f5a1600 100644
--- a/(pre-46E)/JobModal.tsx
+++ b/src/components/JobModal.tsx
@@ -26,6 +26,7 @@ import { customerService } from '../services/customerService';
 import { getNextCustomerId, incrementCustomerIdSequence } from '../services/customerIdService';
 import { IconButton, PlusIcon, DuplicateIcon, ExcelIcon, CheckIcon } from './common';
 import { JobAttachmentsPanel } from './JobAttachmentsPanel';
+import { JobAssignmentModal, type JobAssignmentResult } from './JobAssignmentModal';
 
 interface JobModalProps {
   job: Job | null;
@@ -118,6 +119,13 @@ function formatUserDirectoryName(u: User): string {
   return (u.displayName || '').trim() || u.email || '';
 }
 
+/** A stored yyyy-mm-dd date as dd/mm/yyyy; any other value as it is. */
+function isoDateToDmy(value?: string): string {
+  const v = (value || '').trim();
+  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
+  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
+}
+
 const WORK_AUTH_TERMS_AND_CONDITIONS = [
   'Traceability: All calibration results are traceable to SI units via NIMT or equivalent NMI. Calibration certificates will reference the traceability chain.',
   'Confidentiality: SCS treats all customer data and technical information as strictly confidential and will not disclose it to third parties without prior written consent.',
@@ -140,6 +148,7 @@ export const JobModal: React.FC<JobModalProps> = ({
   const { hasPermission: hasCreateJobPermission, loading: loadingCreatePerm } = usePermission('jobs.create');
   const { hasPermission: hasGenerateTemplatePdfPermission } = usePermission('jobs.generatePdf');
   const { hasPermission: hasDeleteJobPermission } = usePermission('jobs.delete');
+  const { hasPermission: hasAssignJobPermission } = usePermission('jobs.assign');
   const permLoading = loadingEditPerm || loadingCreatePerm;
   const [loading, setLoading] = useState(false);
   const [currentJob, setCurrentJob] = useState<Job | null>(job);
@@ -150,6 +159,7 @@ export const JobModal: React.FC<JobModalProps> = ({
   const [recycleMoveLoading, setRecycleMoveLoading] = useState(false);
   const [showStatusDropdown, setShowStatusDropdown] = useState(false);
   const [showTemplatePdfPreview, setShowTemplatePdfPreview] = useState(false);
+  const [showAssignModal, setShowAssignModal] = useState(false);
   /** Template linked to this job — persisted immediately to Firestore when the user picks one */
   const [linkedPdfTemplateId, setLinkedPdfTemplateId] = useState<string | undefined>(job?.pdfTemplateId);
   /** Job-level attachments (Notes tab). Separate from form state; merged into jobData on save. */
@@ -662,6 +672,22 @@ export const JobModal: React.FC<JobModalProps> = ({
     }
   };
 
+  /**
+   * After Assign (Phase 46E). The new person goes into the form first: the
+   * refresh below does not refill the form (Phase 46D), so other unsaved edits
+   * survive, and "Received by" and the other displays read the form.
+   */
+  const handleAssigned = async ({ assignedStaff, assigneeName }: JobAssignmentResult) => {
+    setForm((prev) => ({ ...prev, assignedStaff }));
+    if (currentJob) await refreshJobData(currentJob.id);
+    setSuccessMessage(`Job assigned to ${assigneeName}`);
+    setShowSuccess(true);
+    setTimeout(() => {
+      setShowSuccess(false);
+      setSuccessMessage('');
+    }, 2000);
+  };
+
   const handleChange = (field: string, value: string) => {
     setForm(prev => ({ ...prev, [field]: value }));
   };
@@ -1300,6 +1326,11 @@ export const JobModal: React.FC<JobModalProps> = ({
       const {
         serviceRequested, statementOfConformity, statementOfConformityRequirements, decisionRule,
         itemsConditionOnReceipt, itemsConditionSpecification, laboratoryCapabilityAssessment, capabilitySpecification,
+        // Never saved from the form (Phase 46E): the responsible person changes
+        // only through Assign, which needs "Assign jobs". Writing it back would
+        // also change a job stored with a legacy name, since the form holds the
+        // matched user id.
+        assignedStaff: _assignedStaff,
         ...restForm
       } = form;
       
@@ -1411,6 +1442,8 @@ export const JobModal: React.FC<JobModalProps> = ({
         const newJobId = newJobDocIdRef.current;
         await setDoc(doc(db, 'jobs', newJobId), {
           ...jobData,
+          // A new job starts unassigned; Assign is offered once it is saved (Phase 46E).
+          assignedStaff: '',
           jobId: jobNumber,
           createdAt: serverTimestamp(),
           createdBy: currentUser?.uid || ''
@@ -1611,6 +1644,18 @@ export const JobModal: React.FC<JobModalProps> = ({
           </div>
         )}
 
+        {/* Assign / Reassign (Phase 46E). Rendered outside the job <form> so
+            the assignment form's submit can never reach the job Save, and
+            mounted only while open, so the staff list is read only then. */}
+        {showAssignModal && currentJob && (
+          <JobAssignmentModal
+            job={currentJob}
+            isOpen
+            onClose={() => setShowAssignModal(false)}
+            onSuccess={handleAssigned}
+          />
+        )}
+
         <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-4 py-3 sm:px-6 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center z-20 min-w-0">
           <div className="flex flex-col gap-3 min-w-0 w-full sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
             {isPageLayout && (
@@ -2162,7 +2207,6 @@ export const JobModal: React.FC<JobModalProps> = ({
             </div>
           </div>
 
-          <fieldset disabled={formDisabled} className="min-w-0 border-0 m-0 p-0">
           {activeJobTab === 'job' && (
           <div className="bg-gray-50 rounded-lg p-4 sm:p-6 min-w-0">
             <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
@@ -2177,6 +2221,10 @@ export const JobModal: React.FC<JobModalProps> = ({
             </h3>
 
             <div className="space-y-3">
+              {/* The Job tab's editable rows. The Assigned Staff row below sits
+                  outside this fieldset: it is governed by "Assign jobs", not by
+                  the permission to edit the job (Phase 46E). */}
+              <fieldset disabled={formDisabled} className="min-w-0 border-0 m-0 p-0 space-y-3">
               {/* Request Number (stored as jobId) */}
               <div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                 <div className="w-full min-w-0 sm:flex-1">
@@ -2276,33 +2324,50 @@ export const JobModal: React.FC<JobModalProps> = ({
                 </div>
               </div>
 
-              {/* Assigned Staff */}
+              </fieldset>
+
+              {/* Assigned Staff: display only. The responsible person and the
+                  expected finish date change only through Assign, which needs
+                  "Assign jobs"; Save never writes them (Phase 46E). */}
               <div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                 <div className="w-full min-w-0 sm:flex-1">
-                  <label className="text-sm font-medium text-gray-700">Assigned Staff</label>
+                  <p className="text-sm font-medium text-gray-700">Assigned Staff</p>
                   <p className="text-xs text-gray-500">Staff member responsible for this job</p>
                 </div>
                 <div className="w-full min-w-0 sm:w-96 sm:max-w-md sm:flex-shrink-0">
-                  <select
-                    value={form.assignedStaff}
-                    onChange={(e) => handleChange('assignedStaff', e.target.value)}
-                    className="input text-sm w-full min-w-0"
-                  >
-                    <option value="">Select a staff member</option>
-                    {users
-                      .filter((user) => user.isActive !== false)
-                      .map((user) => (
-                        <option key={user.uid} value={user.uid}>
-                          {user.firstName} {user.lastName} {user.position ? `(${user.position})` : ''}
-                        </option>
-                      ))}
-                  </select>
+                  <div className="flex items-start justify-between gap-3">
+                    <div className="min-w-0 text-sm">
+                      <p className="font-medium text-gray-900 break-words" data-testid="assigned-staff-name">
+                        {assignedStaffDisplayName || 'Not assigned'}
+                      </p>
+                      <p className="text-xs text-gray-500 mt-0.5" data-testid="expected-finish-date">
+                        Expected finish: {isoDateToDmy(currentJob?.expectedFinishDate) || '—'}
+                      </p>
+                    </div>
+                    {currentJob &&
+                      hasAssignJobPermission &&
+                      currentJob.status !== 'Void' &&
+                      currentJob.status !== 'Superseded' && (
+                        <button
+                          type="button"
+                          className="btn btn-secondary text-sm shrink-0"
+                          disabled={loading}
+                          onClick={() => setShowAssignModal(true)}
+                        >
+                          {form.assignedStaff ? 'Reassign' : 'Assign'}
+                        </button>
+                      )}
+                  </div>
+                  {!currentJob && (
+                    <p className="mt-1 text-xs text-gray-500">Assign after the job is saved.</p>
+                  )}
                 </div>
               </div>
             </div>
           </div>
           )}
 
+          <fieldset disabled={formDisabled} className="min-w-0 border-0 m-0 p-0">
           {activeJobTab === 'customer' && (
           <div className="bg-gray-50 rounded-lg p-4 sm:p-6 min-w-0">
             <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
```

### `firestore.rules (only Phase 46E)`

```diff
diff --git a/(pre-46E)/firestore.rules b/firestore.rules
index 5d93bad..2e027ca 100644
--- a/(pre-46E)/firestore.rules
+++ b/firestore.rules
@@ -687,15 +687,33 @@ service cloud.firestore {
       // Job document includes serviceInformation.statementOfConformityReferencePdf (FileAttachment map:
       // id, name, size, type, url, uploadedAt, uploadedBy) for SoC reference PDFs; Storage path matches storage.rules.
       // Allow authenticated users to read/create/update the job document itself.
-      // `write` is split into its three verbs ONLY so delete can be gated
-      // separately; create and update are unchanged in effect.
+      // `write` was split into its three verbs so delete could be gated
+      // separately (Phase 36); Phase 46E then gated two fields on create and
+      // update (below).
       //
       // This applies to the job DOCUMENT only. Every subcollection below
       // (documents, spreadsheets, attachments, equipment, serviceRequests,
       // notifications, calibrations) carries its own match block with its own
       // allow, and rules do not cascade — so none of them is affected by this
       // change, including their delete behaviour.
-      allow read, create, update: if request.auth != null;
+      allow read: if request.auth != null;
+
+      // Phase 46E — job assignment. The responsible person (`assignedStaff`)
+      // and the expected finish date are set only by Assign, which needs the
+      // "Assign jobs" permission. A new job may start unassigned (no field, or
+      // ''); a Save that leaves both fields as they are needs nothing extra,
+      // because affectedKeys() lists only keys that are added, removed or
+      // changed.
+      allow create: if request.auth != null &&
+        (!('assignedStaff' in request.resource.data) ||
+          request.resource.data.assignedStaff == '' ||
+          callerHasPermission('jobs.assign')) &&
+        (!('expectedFinishDate' in request.resource.data) ||
+          callerHasPermission('jobs.assign'));
+      allow update: if request.auth != null &&
+        (!request.resource.data.diff(resource.data).affectedKeys()
+            .hasAny(['assignedStaff', 'expectedFinishDate']) ||
+          callerHasPermission('jobs.assign'));
 
       // Deleting a job is destructive and now requires the permission the
       // Roles screen already offers (Phase 36).
```

### `src/components/JobAssignmentModal.tsx`

```diff
diff --git a/src/components/JobAssignmentModal.tsx b/src/components/JobAssignmentModal.tsx
index 9d153da..b7eb9c1 100644
--- a/src/components/JobAssignmentModal.tsx
+++ b/src/components/JobAssignmentModal.tsx
@@ -4,16 +4,42 @@ import { jobService } from '../services/jobService';
 import { jobLoggingService } from '../services/jobLoggingService';
 import { userService, matchUserFromAssignedStaffValue } from '../services/userService';
 import { notificationService } from '../services/notificationService';
-import { useToast } from '../hooks/useToast';
 import { useAuth } from '../contexts/AuthContext';
 
+/** What the job holds after a successful assignment. */
+export interface JobAssignmentResult {
+  assignedStaff: string;
+  expectedFinishDate: string;
+  /** The new person's name, for messages. */
+  assigneeName: string;
+}
+
 interface JobAssignmentModalProps {
   job: Job | null;
   isOpen: boolean;
   onClose: () => void;
-  onSuccess: () => void;
+  onSuccess: (result: JobAssignmentResult) => void;
 }
 
+/** A staff member's name as the list shows it. */
+const staffName = (user: User | undefined): string =>
+  user
+    ? user.displayName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
+    : '';
+
+/**
+ * One follow-up step of an assignment: a log or a notification. The job is
+ * already assigned when these run, so a failure is logged and never fails the
+ * assignment (Phase 46E).
+ */
+const bestEffort = async (what: string, step: () => Promise<void>): Promise<void> => {
+  try {
+    await step();
+  } catch (err: any) {
+    console.warn(`Job assigned, but ${what} failed (non-blocking):`, err?.message || err);
+  }
+};
+
 export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
   job,
   isOpen,
@@ -21,29 +47,32 @@ export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
   onSuccess,
 }) => {
   const { currentUser } = useAuth();
-  const { success, error: showError } = useToast();
   const [loading, setLoading] = useState(false);
-  const [users, setUsers] = useState<User[]>([]);
+  const [allUsers, setAllUsers] = useState<User[]>([]);
   const [selectedStaffId, setSelectedStaffId] = useState<string>('');
   const [message, setMessage] = useState('');
   const [expectedFinishDate, setExpectedFinishDate] = useState<string>('');
+  // Shown here, not as a toast: a toast raised from this component's own
+  // useToast() is never rendered (Phase 46E).
+  const [error, setError] = useState('');
+
+  // Every active user can be picked, the person assigning included (Phase 46E,
+  // owner decision 3: the assigner may assign the job to themselves).
+  const users = allUsers.filter((u) => u.isActive !== false);
 
   useEffect(() => {
     if (!isOpen) return;
 
     const loadUsers = async () => {
       try {
-        const allUsers = await userService.getAllUsers();
-        // Filter to only active users (staff and admin can be assigned)
-        const activeUsers = allUsers.filter(
-          (u) => u.isActive !== false && u.uid !== currentUser?.uid // Don't show current user
-        );
-        setUsers(activeUsers);
+        const loaded = await userService.getAllUsers();
+        setAllUsers(loaded);
 
-        if (job?.assignedStaff) {
-          const matched = matchUserFromAssignedStaffValue(job.assignedStaff, allUsers);
-          setSelectedStaffId(matched ? matched.uid : job.assignedStaff);
-        }
+        // Pre-select the current person only when the list can show them. A
+        // legacy value that matches nobody would otherwise be submitted as if
+        // it were a user id.
+        const current = matchUserFromAssignedStaffValue(job?.assignedStaff || '', loaded);
+        setSelectedStaffId(current && current.isActive !== false ? current.uid : '');
 
         if (job?.expectedFinishDate) {
           setExpectedFinishDate(job.expectedFinishDate);
@@ -54,110 +83,120 @@ export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
         }
       } catch (err) {
         console.error('Error loading users:', err);
-        showError('Failed to load staff members');
+        setError('Failed to load staff members');
       }
     };
 
     loadUsers();
-  }, [isOpen, job, showError]);
+  }, [isOpen, job]);
 
   const handleSubmit = async (e: React.FormEvent) => {
     e.preventDefault();
-    
+
     if (!job || !currentUser) return;
+    setError('');
 
     if (!selectedStaffId) {
-      showError('Please select a staff member to assign');
+      setError('Please select a staff member to assign');
       return;
     }
 
     if (!expectedFinishDate) {
-      showError('Please set an expected finish date');
+      setError('Please set an expected finish date');
       return;
     }
 
+    // Who held the job before this assignment — read before anything is written.
+    const previousValue = (job.assignedStaff || '').trim();
+    const previousUser = matchUserFromAssignedStaffValue(previousValue, allUsers);
+    const previousAssignee = previousUser ? previousUser.uid : previousValue || null;
+    // A different person loses the job. The same person with a new date does not.
+    const unassignedUser =
+      previousUser && previousUser.uid !== selectedStaffId ? previousUser : undefined;
+    const assigneeName = staffName(allUsers.find((u) => u.uid === selectedStaffId)) || 'staff member';
+
     setLoading(true);
 
+    // 1. The assignment itself: the only step that can fail the action.
     try {
-      // Assign the job
       await jobService.assignJob(job.id, selectedStaffId, currentUser.uid, expectedFinishDate);
+    } catch (err: any) {
+      console.error('Error assigning job:', err);
+      setError(err?.message || 'Failed to assign job. Please try again.');
+      setLoading(false);
+      return;
+    }
 
-      // Get assigned user details for notification
-      const assignedUser = users.find((u) => u.uid === selectedStaffId);
-      try {
-        await jobLoggingService.logJobAction(
-          job.id,
-          'assigned',
-          {
-            assignedTo: selectedStaffId,
-            expectedFinishDate,
-          },
-          currentUser
-        );
-
-        await jobLoggingService.logStaffAction(
-          selectedStaffId,
-          'assigned',
-          job.id,
-          {
-            expectedFinishDate,
-          },
-          currentUser
-        );
-
-        await jobLoggingService.logStaffAction(
-          selectedStaffId,
-          'expected_finish_date_set',
+    // 2. Logs.
+    await bestEffort('logging the assignment', () =>
+      jobLoggingService.logJobAction(
+        job.id,
+        'assigned',
+        { assignedTo: selectedStaffId, previousAssignee, expectedFinishDate },
+        currentUser
+      )
+    );
+    await bestEffort('logging the assignment for the assignee', () =>
+      jobLoggingService.logStaffAction(selectedStaffId, 'assigned', job.id, { expectedFinishDate }, currentUser)
+    );
+    await bestEffort('logging the expected finish date', () =>
+      jobLoggingService.logStaffAction(
+        selectedStaffId,
+        'expected_finish_date_set',
+        job.id,
+        { expectedFinishDate },
+        currentUser
+      )
+    );
+    if (unassignedUser) {
+      await bestEffort('logging the reassignment for the previous assignee', () =>
+        jobLoggingService.logStaffAction(
+          unassignedUser.uid,
+          'unassigned',
           job.id,
-          {
-            expectedFinishDate,
-          },
+          { reassignedTo: selectedStaffId },
           currentUser
-        );
-      } catch (logError: any) {
-        // Logging failures shouldn't block assignment
-        // This usually means Firestore rules haven't been deployed yet
-        console.warn('Failed to log assignment (non-blocking):', logError?.message || logError);
-        if (import.meta.env.DEV) {
-          console.info('💡 Tip: Deploy Firestore rules to enable logging. Assignment succeeded.');
-        }
-      }
-
-      
-      // Create notification
-      await notificationService.notifyJobAssigned(
-        job.jobId,
-        job.title,
-        selectedStaffId,
-        currentUser.uid
+        )
       );
+    }
 
-      // If there's a message, create a message notification
-      if (message.trim()) {
-        await notificationService.notifyJobMessage(
+    // 3. Notifications.
+    await bestEffort('notifying the assignee', () =>
+      notificationService.notifyJobAssigned(job.jobId, job.title, selectedStaffId, currentUser.uid)
+    );
+    if (unassignedUser) {
+      await bestEffort('notifying the previous assignee', () =>
+        notificationService.notifyJobUnassigned(
+          job.jobId,
+          job.title,
+          unassignedUser.uid,
+          assigneeName,
+          currentUser.uid
+        )
+      );
+    }
+    if (message.trim()) {
+      await bestEffort('sending the message', () =>
+        notificationService.notifyJobMessage(
           job.jobId,
           job.title,
           selectedStaffId,
           currentUser.uid,
           message.trim()
-        );
-      }
-
-      success(`Job assigned to ${assignedUser?.displayName || assignedUser?.email || 'staff member'}`);
-      onSuccess();
-      handleClose();
-    } catch (err: any) {
-      console.error('Error assigning job:', err);
-      showError(err.message || 'Failed to assign job. Please try again.');
-    } finally {
-      setLoading(false);
+        )
+      );
     }
+
+    setLoading(false);
+    onSuccess({ assignedStaff: selectedStaffId, expectedFinishDate, assigneeName });
+    handleClose();
   };
 
   const handleClose = () => {
     setSelectedStaffId('');
     setMessage('');
     setExpectedFinishDate('');
+    setError('');
     onClose();
   };
 
@@ -174,6 +213,12 @@ export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
         </div>
 
         <form onSubmit={handleSubmit} className="p-6 space-y-6">
+          {error && (
+            <div role="alert" className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm">
+              {error}
+            </div>
+          )}
+
           <div>
             <p className="text-sm text-gray-600 mb-4">
               <span className="font-medium">Job:</span> {job.jobId} - {job.title}
@@ -181,10 +226,11 @@ export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
           </div>
 
           <div>
-            <label className="block text-sm font-medium text-gray-700 mb-2">
+            <label htmlFor="job-assign-staff" className="block text-sm font-medium text-gray-700 mb-2">
               Assign To <span className="text-red-500">*</span>
             </label>
             <select
+              id="job-assign-staff"
               value={selectedStaffId}
               onChange={(e) => setSelectedStaffId(e.target.value)}
               className="input w-full"
@@ -193,18 +239,20 @@ export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
               <option value="">Select a staff member...</option>
               {users.map((user) => (
                 <option key={user.uid} value={user.uid}>
-                  {user.displayName || `${user.firstName} ${user.lastName}`.trim() || user.email}
+                  {staffName(user)}
                   {user.position ? ` - ${user.position}` : ''}
+                  {user.uid === currentUser?.uid ? ' (you)' : ''}
                 </option>
               ))}
             </select>
           </div>
 
           <div>
-            <label className="block text-sm font-medium text-gray-700 mb-2">
+            <label htmlFor="job-assign-date" className="block text-sm font-medium text-gray-700 mb-2">
               Expected Finish Date <span className="text-red-500">*</span>
             </label>
             <input
+              id="job-assign-date"
               type="date"
               value={expectedFinishDate}
               onChange={(e) => setExpectedFinishDate(e.target.value)}
@@ -218,10 +266,11 @@ export const JobAssignmentModal: React.FC<JobAssignmentModalProps> = ({
           </div>
 
           <div>
-            <label className="block text-sm font-medium text-gray-700 mb-2">
+            <label htmlFor="job-assign-message" className="block text-sm font-medium text-gray-700 mb-2">
               Message (Optional)
             </label>
             <textarea
+              id="job-assign-message"
               value={message}
               onChange={(e) => setMessage(e.target.value)}
               className="input w-full"
```

### `src/services/notificationService.ts`

```diff
diff --git a/src/services/notificationService.ts b/src/services/notificationService.ts
index 1df7725..16945ed 100644
--- a/src/services/notificationService.ts
+++ b/src/services/notificationService.ts
@@ -9,7 +9,7 @@ import type { Document } from '../types';
 
 export interface Notification {
   id: string;
-  type: 'document_published' | 'document_review_required' | 'document_approval_required' | 'job_assigned' | 'job_message';
+  type: 'document_published' | 'document_review_required' | 'document_approval_required' | 'job_assigned' | 'job_message' | 'job_unassigned';
   title: string;
   message: string;
   documentId?: string;
@@ -206,11 +206,54 @@ export const notifyJobMessage = async (
   }
 };
 
+/**
+ * Tell the person who held a job that it has been reassigned to someone else
+ * (Phase 46E).
+ */
+export const notifyJobUnassigned = async (
+  jobId: string,
+  jobTitle: string,
+  previousUserId: string,
+  newAssigneeName: string,
+  reassignedByUserId: string
+): Promise<void> => {
+  try {
+    const notificationRef = doc(collection(db, 'notifications'));
+    const notificationData: any = {
+      type: 'job_unassigned' as const,
+      title: 'Job reassigned',
+      message: `Job "${jobTitle}" (${jobId}) has been reassigned to ${newAssigneeName}.`,
+      jobId: jobId,
+      jobTitle: jobTitle,
+      userId: previousUserId,
+      fromUserId: reassignedByUserId,
+      read: false,
+      createdAt: serverTimestamp(),
+    };
+
+    await setDoc(notificationRef, notificationData);
+  } catch (error) {
+    console.error('Error creating job reassignment notification:', error);
+  }
+};
+
+/** Notification types that point at a job: clicking one opens that job (Phase 46E). */
+export const JOB_NOTIFICATION_TYPES: ReadonlyArray<Notification['type']> = [
+  'job_assigned',
+  'job_message',
+  'job_unassigned',
+];
+
+/** True when a click on this notification should open its job. */
+export const opensJob = (notification: Pick<Notification, 'type' | 'jobId'>): boolean =>
+  !!notification.jobId && JOB_NOTIFICATION_TYPES.includes(notification.type);
+
 export const notificationService = {
   notifyDocumentPublished,
   notifyReviewRequired,
   notifyApprovalRequired,
   notifyJobAssigned,
   notifyJobMessage,
+  notifyJobUnassigned,
 };
 
```

### `src/components/NotificationBell.tsx`

```diff
diff --git a/src/components/NotificationBell.tsx b/src/components/NotificationBell.tsx
index acf2e38..3f0fd62 100644
--- a/src/components/NotificationBell.tsx
+++ b/src/components/NotificationBell.tsx
@@ -1,8 +1,9 @@
 import React, { useState, useEffect, useRef } from 'react';
+import { useNavigate } from 'react-router-dom';
 import { firestoreToDate } from '../utils/dateUtils';
 import { useAuth } from '../contexts/AuthContext';
-import { db, collection, query, where, onSnapshot, orderBy, updateDoc, doc } from '../services/firebase';
-import type { Notification } from '../services/notificationService';
+import { db, collection, query, where, onSnapshot, orderBy, updateDoc, doc, getDocs } from '../services/firebase';
+import { opensJob, type Notification } from '../services/notificationService';
 
 interface NotificationBellProps {
   onOpenChange?: (isOpen: boolean) => void;
@@ -10,6 +11,7 @@ interface NotificationBellProps {
 
 export const NotificationBell: React.FC<NotificationBellProps> = ({ onOpenChange }) => {
   const { currentUser } = useAuth();
+  const navigate = useNavigate();
   const [notifications, setNotifications] = useState<Notification[]>([]);
   const [showDropdown, setShowDropdown] = useState(false);
   const [unreadCount, setUnreadCount] = useState(0);
@@ -140,6 +142,31 @@ export const NotificationBell: React.FC<NotificationBellProps> = ({ onOpenChange
     }
   };
 
+  // A job notification opens its job (Phase 46E). This bell is the list staff
+  // actually see; before, a click here only marked the notification read.
+  const handleNotificationClick = async (notification: Notification) => {
+    if (!notification.read) {
+      handleMarkAsRead(notification.id);
+    }
+    if (!opensJob(notification)) return;
+
+    try {
+      // Notifications carry the job number, not the document id.
+      const jobsSnapshot = await getDocs(
+        query(collection(db, 'jobs'), where('jobId', '==', notification.jobId))
+      );
+      if (jobsSnapshot.empty) {
+        console.warn('Job not found for jobId:', notification.jobId);
+        return;
+      }
+      setShowDropdown(false);
+      notifyOpenChange(false);
+      navigate(`/jobs/${jobsSnapshot.docs[0].id}`);
+    } catch (error) {
+      console.error('Error finding job:', error);
+    }
+  };
+
   if (!currentUser) return null;
 
   return (
@@ -188,11 +215,7 @@ export const NotificationBell: React.FC<NotificationBellProps> = ({ onOpenChange
                     className={`px-4 py-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                       !notification.read ? 'bg-blue-50' : ''
                     }`}
-                    onClick={() => {
-                      if (!notification.read) {
-                        handleMarkAsRead(notification.id);
-                      }
-                    }}
+                    onClick={() => handleNotificationClick(notification)}
                   >
                     <div className="flex items-start justify-between">
                       <div className="flex-1">
```

### `src/components/NotificationCenter.tsx`

```diff
diff --git a/src/components/NotificationCenter.tsx b/src/components/NotificationCenter.tsx
index c2da7fb..1453a5f 100644
--- a/src/components/NotificationCenter.tsx
+++ b/src/components/NotificationCenter.tsx
@@ -3,7 +3,7 @@ import { firestoreToDate } from '../utils/dateUtils';
 import { useNavigate } from 'react-router-dom';
 import { useAuth } from '../contexts/AuthContext';
 import { db, collection, query, where, onSnapshot, orderBy, updateDoc, doc, getDocs } from '../services/firebase';
-import type { Notification } from '../services/notificationService';
+import { opensJob, type Notification } from '../services/notificationService';
 
 interface NotificationCenterProps {
   maxNotifications?: number;
@@ -121,7 +121,7 @@ export const NotificationCenter: React.FC<NotificationCenterProps> = ({ maxNotif
     }
 
     // Navigate to job if it's a job-related notification
-    if (notification.jobId && (notification.type === 'job_assigned' || notification.type === 'job_message')) {
+    if (opensJob(notification)) {
       try {
         // Find the job document by jobId field
         const jobsQuery = query(
```

### `src/components/__tests__/JobAssignmentModal.test.tsx (new)`

```diff
diff --git a/src/components/__tests__/JobAssignmentModal.test.tsx b/src/components/__tests__/JobAssignmentModal.test.tsx
new file mode 100644
index 0000000..3c41e8f
--- /dev/null
+++ b/src/components/__tests__/JobAssignmentModal.test.tsx
@@ -0,0 +1,484 @@
+/** @vitest-environment jsdom */
+/**
+ * Phase 46E — job assignment behind the "Assign jobs" permission.
+ *
+ * Two parts:
+ *  1. JobAssignmentModal: who is notified, in which case, and that only the
+ *     assignment itself can fail the action.
+ *  2. JobModal's Assigned Staff row: display only, Assign / Reassign gated by
+ *     `jobs.assign`, and — the point of the rules lock — a normal Save of an
+ *     existing job never writes `assignedStaff` or `expectedFinishDate`.
+ *
+ * Services are mocked at the module edge, as in
+ * JobModalCertificateNumberGenerateControl.test.tsx.
+ */
+
+import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
+import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
+
+const m = vi.hoisted(() => ({
+  useAuth: vi.fn(),
+  assignJob: vi.fn(),
+  logJobAction: vi.fn(),
+  logStaffAction: vi.fn(),
+  notifyJobAssigned: vi.fn(),
+  notifyJobUnassigned: vi.fn(),
+  notifyJobMessage: vi.fn(),
+  getAllUsers: vi.fn(),
+  getDoc: vi.fn(),
+  txUpdate: vi.fn(),
+  txStoredJob: {} as Record<string, unknown>,
+  // Hook results MUST be stable references across renders (see the JobModal
+  // certificate test): tests flip `hasPermission` on these objects.
+  perms: {
+    assign: { hasPermission: true, loading: false },
+    edit: { hasPermission: true, loading: false },
+    other: { hasPermission: true, loading: false },
+  },
+  users: { users: [] as unknown[], loading: false, error: null },
+}));
+
+// ── Modal dependencies ──
+
+vi.mock('../../contexts/AuthContext', () => ({
+  useAuth: () => m.useAuth(),
+}));
+
+vi.mock('../../services/jobService', () => ({
+  jobService: {
+    assignJob: (...args: unknown[]) => m.assignJob(...args),
+    deleteJob: vi.fn(),
+  },
+}));
+
+vi.mock('../../services/jobLoggingService', () => ({
+  jobLoggingService: {
+    logJobAction: (...args: unknown[]) => m.logJobAction(...args),
+    logStaffAction: (...args: unknown[]) => m.logStaffAction(...args),
+  },
+}));
+
+vi.mock('../../services/notificationService', () => ({
+  notificationService: {
+    notifyJobAssigned: (...args: unknown[]) => m.notifyJobAssigned(...args),
+    notifyJobUnassigned: (...args: unknown[]) => m.notifyJobUnassigned(...args),
+    notifyJobMessage: (...args: unknown[]) => m.notifyJobMessage(...args),
+  },
+}));
+
+// The same matching order as the real one: uid, e-mail, "first last", display name.
+vi.mock('../../services/userService', () => ({
+  userService: { getAllUsers: () => m.getAllUsers() },
+  matchUserFromAssignedStaffValue: (raw: string, users: any[]) => {
+    const v = (raw || '').trim();
+    if (!v) return undefined;
+    const lower = v.toLowerCase();
+    return (
+      users.find((u) => u.uid === v) ??
+      users.find((u) => (u.email || '').toLowerCase() === lower) ??
+      users.find((u) => `${u.firstName} ${u.lastName}`.trim().toLowerCase() === lower) ??
+      users.find((u) => (u.displayName ?? '').trim().toLowerCase() === lower)
+    );
+  },
+}));
+
+// ── JobModal's other dependencies ──
+
+vi.mock('react-router-dom', () => ({
+  useNavigate: () => vi.fn(),
+}));
+
+vi.mock('../../services/firebase', () => ({
+  db: {},
+  doc: vi.fn(() => ({})),
+  setDoc: vi.fn(),
+  updateDoc: vi.fn(),
+  getDoc: (...args: unknown[]) => m.getDoc(...args),
+  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
+  deleteField: vi.fn(() => 'DELETE_FIELD'),
+  runTransaction: vi.fn(async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
+    fn({
+      get: async () => ({ exists: () => true, data: () => m.txStoredJob }),
+      update: (...args: unknown[]) => m.txUpdate(...args),
+    })
+  ),
+}));
+
+vi.mock('../../hooks/useUsers', () => ({
+  useUsers: () => m.users,
+}));
+
+vi.mock('../../hooks/usePermission', () => ({
+  usePermission: (permission: string) =>
+    permission === 'jobs.assign' ? m.perms.assign : permission === 'jobs.edit' ? m.perms.edit : m.perms.other,
+}));
+
+vi.mock('../../services/jobIdService', () => ({
+  getNextJobId: vi.fn(async () => 'JOB-002'),
+  incrementJobIdSequence: vi.fn(),
+}));
+
+vi.mock('../../services/certificateNumberConfigService', () => ({
+  certificateNumberConfigService: {
+    subscribeToEquipmentNames: vi.fn(() => () => {}),
+    getConfigByEquipmentName: vi.fn(async () => null),
+  },
+}));
+
+vi.mock('../../services/certificateNumberGeneratorService', () => ({
+  generateCertificateNumberForEquipment: vi.fn(),
+}));
+
+vi.mock('../../services/manufacturerListService', () => ({
+  getManufacturerNames: vi.fn(async () => []),
+}));
+
+vi.mock('../../services/modelListService', () => ({
+  getModelNames: vi.fn(async () => []),
+}));
+
+vi.mock('../../services/calibrationMethodListService', () => ({
+  getCalibrationMethodNames: vi.fn(async () => []),
+}));
+
+vi.mock('../../services/customerService', () => ({
+  customerService: { createCustomer: vi.fn() },
+}));
+
+vi.mock('../../services/customerIdService', () => ({
+  getNextCustomerId: vi.fn(async () => 'CUST-001'),
+  incrementCustomerIdSequence: vi.fn(),
+}));
+
+vi.mock('../SignatureCanvas', () => ({ SignatureCanvas: () => null }));
+vi.mock('../EquipmentFileUpload', () => ({ EquipmentFileUpload: () => null }));
+vi.mock('../TemplateBasedPdfPreviewModal', () => ({ TemplateBasedPdfPreviewModal: () => null }));
+vi.mock('../StatementOfConformityPdfUpload', () => ({ StatementOfConformityPdfUpload: () => null }));
+vi.mock('../JobAttachmentsPanel', () => ({ JobAttachmentsPanel: () => null }));
+vi.mock('../common', () => ({
+  IconButton: (props: any) => <button type="button" {...props} />,
+  PlusIcon: () => null,
+  DuplicateIcon: () => null,
+  ExcelIcon: () => null,
+  CheckIcon: () => null,
+}));
+
+import { JobAssignmentModal } from '../JobAssignmentModal';
+import { JobModal } from '../JobModal';
+
+// ── Fixtures ──
+
+const ME = { uid: 'u-me', email: 'mia@lab.test', firstName: 'Mia', lastName: 'Manager', role: 'admin', isActive: true };
+const ANN = { uid: 'u-ann', email: 'ann@lab.test', firstName: 'Ann', lastName: 'Smith', role: 'staff', isActive: true };
+const BOB = { uid: 'u-bob', email: 'bob@lab.test', firstName: 'Bob', lastName: 'Builder', role: 'staff', isActive: true };
+const ALL_USERS = [ME, ANN, BOB];
+
+const NOTIFIERS = () => [m.notifyJobAssigned, m.notifyJobUnassigned, m.notifyJobMessage];
+const notificationCount = () => NOTIFIERS().reduce((n, fn) => n + fn.mock.calls.length, 0);
+
+/** A saved job; `overrides` sets who holds it and when it is due. */
+function savedJob(overrides: Record<string, unknown> = {}): any {
+  return {
+    id: 'job-1',
+    jobId: 'JOB-001',
+    title: 'Test job',
+    status: 'In Progress',
+    customerCode: 'C1',
+    customerName: 'Acme',
+    customerContact: 'Joe Bloggs',
+    appointmentDate: '2026-10-10',
+    assignedStaff: '',
+    equipment: [
+      {
+        id: 'eq-1',
+        name: 'Universal Testing Machine',
+        manufacturer: '',
+        model: '',
+        serialNumber: '',
+        assetTag: '',
+        calibrationPoint: '',
+        unit: '',
+        calibrationMethods: '',
+        accessories: '',
+        machineLocation: '',
+        calibrationDate: '',
+        remark: '',
+        certificateNumber: '',
+      },
+    ],
+    createdBy: 'u-creator',
+    ...overrides,
+  };
+}
+
+// This project has no global RTL setupFiles — cleanup is not automatic.
+afterEach(cleanup);
+beforeEach(() => {
+  vi.clearAllMocks();
+  m.useAuth.mockReturnValue({ currentUser: ME, isAdmin: false, loading: false });
+  m.getAllUsers.mockResolvedValue(ALL_USERS);
+  m.assignJob.mockResolvedValue(undefined);
+  m.logJobAction.mockResolvedValue(undefined);
+  m.logStaffAction.mockResolvedValue(undefined);
+  m.notifyJobAssigned.mockResolvedValue(undefined);
+  m.notifyJobUnassigned.mockResolvedValue(undefined);
+  m.notifyJobMessage.mockResolvedValue(undefined);
+  m.getDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
+  m.perms.assign.hasPermission = true;
+  m.perms.edit.hasPermission = true;
+  m.perms.other.hasPermission = true;
+  m.users.users = ALL_USERS;
+  m.txStoredJob = {};
+});
+
+// ── Part 1: the modal ──
+
+async function openModal(job: any) {
+  const onSuccess = vi.fn();
+  const onClose = vi.fn();
+  render(<JobAssignmentModal job={job} isOpen onClose={onClose} onSuccess={onSuccess} />);
+  await screen.findByRole('option', { name: /Ann Smith/ });
+  return { onSuccess, onClose };
+}
+
+const staffSelect = () => screen.getByLabelText(/Assign To/) as HTMLSelectElement;
+const dateInput = () => screen.getByLabelText(/Expected Finish Date/) as HTMLInputElement;
+const pick = (uid: string) => fireEvent.change(staffSelect(), { target: { value: uid } });
+const setDate = (value: string) => fireEvent.change(dateInput(), { target: { value } });
+const submitModal = () =>
+  fireEvent.submit(screen.getByRole('button', { name: 'Assign Job' }).closest('form')!);
+
+describe('JobAssignmentModal (Phase 46E)', () => {
+  it('lists the person assigning, so they can assign the job to themselves', async () => {
+    const { onSuccess } = await openModal(savedJob());
+
+    expect(screen.getByRole('option', { name: /Mia Manager \(you\)/ })).toBeTruthy();
+
+    pick('u-me');
+    setDate('2026-10-15');
+    submitModal();
+
+    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
+    expect(m.assignJob).toHaveBeenCalledWith('job-1', 'u-me', 'u-me', '2026-10-15');
+    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-me', 'u-me');
+  });
+
+  it('a first assignment notifies only the new person', async () => {
+    const { onSuccess } = await openModal(savedJob());
+    expect(staffSelect().value).toBe('');
+
+    pick('u-ann');
+    setDate('2026-10-15');
+    submitModal();
+
+    await waitFor(() =>
+      expect(onSuccess).toHaveBeenCalledWith({
+        assignedStaff: 'u-ann',
+        expectedFinishDate: '2026-10-15',
+        assigneeName: 'Ann Smith',
+      })
+    );
+    expect(m.notifyJobAssigned).toHaveBeenCalledTimes(1);
+    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'u-me');
+    expect(m.notifyJobUnassigned).not.toHaveBeenCalled();
+    expect(m.notifyJobMessage).not.toHaveBeenCalled();
+    expect(m.logJobAction).toHaveBeenCalledWith(
+      'job-1',
+      'assigned',
+      { assignedTo: 'u-ann', previousAssignee: null, expectedFinishDate: '2026-10-15' },
+      ME
+    );
+    expect(m.logStaffAction.mock.calls.some((c) => c[1] === 'unassigned')).toBe(false);
+  });
+
+  // The previous person may be stored as a user id or, on older jobs, as a name.
+  it.each([
+    ['a user id', 'u-ann'],
+    ['a legacy name', 'Ann Smith'],
+  ])('a reassignment notifies the new person and the previous one (stored as %s)', async (_label, stored) => {
+    const { onSuccess } = await openModal(savedJob({ assignedStaff: stored, expectedFinishDate: '2026-10-12' }));
+    expect(staffSelect().value).toBe('u-ann');
+
+    pick('u-bob');
+    submitModal();
+
+    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
+    expect(m.notifyJobAssigned).toHaveBeenCalledTimes(1);
+    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-bob', 'u-me');
+    expect(m.notifyJobUnassigned).toHaveBeenCalledTimes(1);
+    expect(m.notifyJobUnassigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'Bob Builder', 'u-me');
+    expect(m.logJobAction).toHaveBeenCalledWith(
+      'job-1',
+      'assigned',
+      { assignedTo: 'u-bob', previousAssignee: 'u-ann', expectedFinishDate: '2026-10-12' },
+      ME
+    );
+    expect(m.logStaffAction).toHaveBeenCalledWith('u-ann', 'unassigned', 'job-1', { reassignedTo: 'u-bob' }, ME);
+  });
+
+  it('the same person with a new date gets one notification, and nobody else', async () => {
+    const { onSuccess } = await openModal(savedJob({ assignedStaff: 'u-ann', expectedFinishDate: '2026-10-12' }));
+    expect(staffSelect().value).toBe('u-ann');
+    expect(dateInput().value).toBe('2026-10-12');
+
+    setDate('2026-10-20');
+    submitModal();
+
+    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
+    expect(m.assignJob).toHaveBeenCalledWith('job-1', 'u-ann', 'u-me', '2026-10-20');
+    expect(m.notifyJobAssigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'u-me');
+    expect(notificationCount()).toBe(1);
+    expect(m.logStaffAction.mock.calls.some((c) => c[1] === 'unassigned')).toBe(false);
+  });
+
+  it('a previous value that matches no user is logged as it was, and nobody is told', async () => {
+    const { onSuccess } = await openModal(savedJob({ assignedStaff: 'Someone Who Left' }));
+    // Nothing the list can show is pre-selected.
+    expect(staffSelect().value).toBe('');
+
+    pick('u-ann');
+    setDate('2026-10-15');
+    submitModal();
+
+    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
+    expect(m.logJobAction).toHaveBeenCalledWith(
+      'job-1',
+      'assigned',
+      { assignedTo: 'u-ann', previousAssignee: 'Someone Who Left', expectedFinishDate: '2026-10-15' },
+      ME
+    );
+    expect(m.notifyJobUnassigned).not.toHaveBeenCalled();
+  });
+
+  it('a failing notification (or log) still reports success, and the other steps still run', async () => {
+    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
+    m.notifyJobAssigned.mockRejectedValue(new Error('offline'));
+    m.logJobAction.mockRejectedValue(new Error('rules not deployed'));
+    const { onSuccess, onClose } = await openModal(savedJob({ assignedStaff: 'u-ann' }));
+
+    pick('u-bob');
+    setDate('2026-10-15');
+    submitModal();
+
+    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
+    expect(onClose).toHaveBeenCalled();
+    expect(screen.queryByRole('alert')).toBeNull();
+    // The step after the failed one still went out.
+    expect(m.notifyJobUnassigned).toHaveBeenCalledWith('JOB-001', 'Test job', 'u-ann', 'Bob Builder', 'u-me');
+    expect(warn).toHaveBeenCalled();
+    warn.mockRestore();
+  });
+
+  it('a failing assignJob reports the error and sends no notification', async () => {
+    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
+    m.assignJob.mockRejectedValue(new Error('Missing or insufficient permissions.'));
+    const { onSuccess, onClose } = await openModal(savedJob({ assignedStaff: 'u-ann' }));
+
+    pick('u-bob');
+    setDate('2026-10-15');
+    submitModal();
+
+    expect((await screen.findByRole('alert')).textContent).toContain('Missing or insufficient permissions.');
+    expect(onSuccess).not.toHaveBeenCalled();
+    expect(onClose).not.toHaveBeenCalled();
+    expect(notificationCount()).toBe(0);
+    expect(m.logJobAction).not.toHaveBeenCalled();
+    expect(m.logStaffAction).not.toHaveBeenCalled();
+    error.mockRestore();
+  });
+});
+
+// ── Part 2: the job form ──
+
+function renderJobModal(job: any) {
+  m.txStoredJob = job ?? {};
+  return render(<JobModal job={job} customers={[]} onClose={() => {}} onSuccess={() => {}} />);
+}
+
+const assignButton = () => screen.queryByRole('button', { name: /^(Assign|Reassign)$/ }) as HTMLButtonElement | null;
+
+describe('JobModal — the Assigned Staff row (Phase 46E)', () => {
+  it('without "Assign jobs": name and date shown, no button, and Save writes neither field', async () => {
+    m.perms.assign.hasPermission = false;
+    // Stored as a legacy name: the form maps it to the user id, so writing the
+    // form value back would CHANGE the field — which the new rule refuses.
+    renderJobModal(savedJob({ assignedStaff: 'Ann Smith', expectedFinishDate: '2026-10-15' }));
+
+    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Ann Smith');
+    expect(screen.getByTestId('expected-finish-date').textContent).toBe('Expected finish: 15/10/2026');
+    expect(assignButton()).toBeNull();
+    expect(screen.queryByRole('combobox', { name: /Assigned Staff/ })).toBeNull();
+
+    fireEvent.click(screen.getByTitle('Update Job'));
+
+    await waitFor(() => expect(m.txUpdate).toHaveBeenCalledTimes(1));
+    const written = m.txUpdate.mock.calls[0][1] as Record<string, unknown>;
+    expect(written.title).toBe('Test job'); // it is the job Save
+    expect(written).not.toHaveProperty('assignedStaff');
+    expect(written).not.toHaveProperty('expectedFinishDate');
+  });
+
+  it('with "Assign jobs": Assign updates the form without losing other unsaved edits', async () => {
+    renderJobModal(savedJob());
+    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Not assigned');
+    expect(screen.getByTestId('expected-finish-date').textContent).toBe('Expected finish: —');
+
+    // An unsaved edit elsewhere in the form.
+    fireEvent.change(screen.getByDisplayValue('Test job'), { target: { value: 'Edited title' } });
+
+    fireEvent.click(assignButton()!);
+    await screen.findByRole('option', { name: /Ann Smith/ });
+    m.getDoc.mockResolvedValue({
+      exists: () => true,
+      data: () => savedJob({ assignedStaff: 'u-ann', expectedFinishDate: '2026-10-20' }),
+    });
+    pick('u-ann');
+    setDate('2026-10-20');
+    submitModal();
+
+    await waitFor(() =>
+      expect(screen.getByTestId('expected-finish-date').textContent).toBe('Expected finish: 20/10/2026')
+    );
+    expect(m.assignJob).toHaveBeenCalledWith('job-1', 'u-ann', 'u-me', '2026-10-20');
+    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Ann Smith');
+    expect(screen.getByDisplayValue('Edited title')).toBeTruthy();
+    expect(assignButton()!.textContent).toBe('Reassign');
+    // The assignment did not go through the job Save.
+    expect(m.txUpdate).not.toHaveBeenCalled();
+    expect(screen.queryByRole('heading', { name: 'Assign Job' })).toBeNull();
+  });
+
+  it('"Assign jobs" works without "Edit jobs": the button is enabled while the form is read-only', () => {
+    m.perms.edit.hasPermission = false;
+    renderJobModal(savedJob({ assignedStaff: 'u-ann' }));
+
+    // A disabled <fieldset> disables every control inside it, and an element's
+    // own `.disabled` does not show that — so check where each one sits.
+    const button = assignButton()!;
+    expect(button.textContent).toBe('Reassign');
+    expect(button.disabled).toBe(false);
+    expect(button.closest('fieldset[disabled]')).toBeNull();
+    expect(screen.getByDisplayValue('Test job').closest('fieldset[disabled]')).not.toBeNull();
+  });
+
+  it('a new job: "Assign after the job is saved." and no button', () => {
+    renderJobModal(null);
+
+    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Not assigned');
+    expect(screen.getByText('Assign after the job is saved.')).toBeTruthy();
+    expect(assignButton()).toBeNull();
+  });
+
+  it.each(['Void', 'Superseded'])('a %s job: no button', (status) => {
+    renderJobModal(savedJob({ status, assignedStaff: 'u-ann' }));
+
+    expect(screen.getByTestId('assigned-staff-name').textContent).toBe('Ann Smith');
+    expect(assignButton()).toBeNull();
+  });
+
+  it('opening a job does not read the staff list until Assign is pressed', () => {
+    renderJobModal(savedJob());
+
+    expect(m.getAllUsers).not.toHaveBeenCalled();
+  });
+});
```
