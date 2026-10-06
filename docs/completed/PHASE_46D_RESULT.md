# Phase 46D — Result: job form edits survive uploads; item files follow the item

Nothing was deployed, committed or pushed. No rules, storage rules or functions were changed,
and no data was migrated.

## ⚠️ Read first
1. **STOP condition checked: no live path writes an item's file list from stale browser
   state.** The writers after this phase:

   | Writer | Item files written from |
   |---|---|
   | JobModal Save (update) | the database, read in the same transaction |
   | JobModal certificate-number generation | the database, read in the same transaction |
   | `equipmentFileService` upload / delete / rename | the database, read in the same transaction |
   | JobModal Save (create), `jobService.createJob`, `createJobFromServiceRequest` | new documents; their rows carry no files |
   | `jobService.updateJob` | the caller. It has no live caller: `useJobs.updateJob` has no consumer and `excelSyncService` is unused. |

2. **One rule in the prompt needed an exception: after *creating* a job, the form is refilled.**
   - Task 4 lists "Save" among the same-job refreshes that must keep the form as it is.
   - After a create, the Request No. box still shows the preview. The server may have issued
     a different number (Phase 46C).
   - If the form were not refilled, the next Save would write the preview number over the
     issued one, which brings back duplicate job numbers.
   - So the switch from "new job" to the created job counts as showing a different job, and
     the form fills from the database.
   - Saves of an existing job keep the form as it is, as specified.
3. **After the hosting deploy, staff should reload any open LIMS tabs.** A tab still running the
   old code uploads by row number, and its full refresh still discards edits.

## Pre-work (2026-10-05)
- Working dir `C:\Users\seela\Desktop\LIMS-New`; branch `feature/trace-ui`; HEAD `3158461`.
- `git worktree list`: one worktree only (`C:/Users/seela/Desktop/LIMS-New`).
- Four dev servers, all on this directory:
  - `:5173` vite PID 16404 (npm 8100)
  - `:5174` PID 7456 (npm 24992)
  - `:5175` PID 12592 (npm 27600)
  - `:5176` PID 19848 (npm 27124)
  - Each runs `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`.
- Uncommitted earlier work present as expected (Phases 45–46C; the 46C docs are now in
  `docs/completed/`). Nothing committed, stashed, restored or cleaned.

## Task 1a — Baseline
103 files / 2134 tests passed; `npx tsc --noEmit` clean.

## Task 1b — Every place in `src/` that writes a job's `equipment`
| Place | Expected? | Note |
|---|---|---|
| JobModal `handleCertificateNumberGenerated` (:1121-1132) | ✓ | **No caller** — deleted (Task 4) |
| JobModal `handleGenerateCertificateNumberForItem` (`updateDoc` :1188) | ✓ | |
| JobModal Save, update path (`updateDoc` :1311) | ✓ | |
| **JobModal Save, create path (`setDoc` :1341)** | not listed | Writes a **new** document; new and duplicated rows carry no files. No stored list can be overwritten, so this is not a STOP. |
| `equipmentFileService` upload (:107), delete (:168), rename (:199) | ✓ | |
| `jobService.createJob`, `createJobFromServiceRequest` | ✓ | new documents |
| `jobService.updateJob` | ✓ | no live caller (see Read first 1) |
| `excelSyncService` (via `jobService`) | ✓ | dead, left alone |

Checked and **not** writers of the job's `equipment` field:
- `calibrationRecordService`: reads jobs; writes calibration records, counters and template
  versions.
- `EquipmentDetailPage`: `jobRef` there is a display variable; it writes lab-equipment documents.
- `firestoreDeletionService`: its equipment delete is the legacy `jobs/{id}/equipment/{id}`
  subcollection.
- Item `spreadsheetData` has no live writer: `EquipmentSpreadsheetModal` has no consumer.

## Verified facts (actual lines, before editing)
| # | Prompt fact | Found |
|---|---|---|
| 1 | load effect ~:351-499, deps `[currentJob, users]`, `users` only for assignedStaff (~:363-367) | ✓ exact |
| 1 | `refreshJobData` ~:589-603 | ✓ (:589-604) |
| 1 | upload control card ~:3034, table ~:3158; `equipmentIndex={index}`; refresh on upload/delete | ✓ (rename refreshes too, through `onFileUploaded`) |
| 1 | the three equipment writes; `handleCertificateNumberGenerated` has no caller | ✓ (plus the create path above) |
| 2 | `equipmentFileService`: index arguments, getDoc then a whole-array updateDoc, Storage path, delete uses the stored `storagePath`; `storage.rules:12` is a wildcard | ✓ all |
| 3 | `Equipment.id` (`types/index.ts:119-123`) | ✓. Typed as required; backfilled by `scripts/backfillEquipmentIds.ts` in the same `<ms>_<random5>` format, so it is safe as a Storage path segment |
| 4 | `EquipmentFileUpload`, `JobAttachmentsPanel` used only by JobModal | ✓ |
| 5 | the protected test's mocks; it renders a saved job and never saves | ✓ |
| — | createdAt/createdBy ~:1298-1302; `getJobForPreview` ~:538-585; JobsPage search ~:100-104 | ✓ (:1299-1302; :538-586; :101-104) |

## What proved wrong or incomplete in the prompt
1. **The create save must refill the form** (Read first 2).
2. **Items that share an id.** The prompt gives a new id only to items with none. With files
   keyed by id, two items sharing one would swap or lose files on a save.
   - The later duplicate now gets a new id on load too (`withUniqueItemIds`) and keeps its own
     files.
   - No live path creates duplicates. This guards against bad data only.
3. **Delete order in `deleteEquipmentFile`.** The old order was Storage first, then the record.
   - A failure in between left the item pointing at a deleted file.
   - A file already missing from Storage could never be removed from the list.
   - Now the record goes first, inside the transaction. The Storage delete follows; if it
     fails, that is logged and an unseen orphan remains.
4. **An upload whose record cannot be written** (the item vanished meanwhile) now deletes the
   object it just uploaded and reports "This item is not saved yet. Save the job first to attach
   files." A blank id is refused before anything uploads.
5. **Fact 1's list missed the create path** (Task 1b).

## What changed
- **`src/utils/jobItemAttachments.ts`** (new, pure):
  - `withServerAttachments(local, server)`: each local item's `attachments` comes from the
    server item with the same id; everything else stays local.
    - An unsaved row keeps its own files.
    - A row removed locally stays removed.
    - A server item without files gives none; the key is omitted, never set to `undefined`.
    - Inputs are not mutated.
  - `withUniqueItemIds(items, newId)`: a new id for a missing, blank or repeated id.
  - `hasItemId`.
- **`equipmentFileService.ts`:**
  - `equipmentIndex` → `equipmentId` in all three functions.
  - Each function is one `runTransaction`: read the job, find the item by id, write the array.
  - No item with that id → "This item is not saved yet. Save the job first to attach files."
  - New uploads go under `jobs/{jobId}/equipment/{itemId}/attachments/…`. Old files keep their
    stored path.
  - `updatedAt` is still written by upload and delete, and still not by rename.
- **`EquipmentFileUpload.tsx`:** the prop `equipmentIndex` → `equipmentId`.
- **`JobModal.tsx`:**
  - **Load:** the form, items, checklist and signatures are filled only when a job is opened,
    a different job is shown (including the just-created one), or the form switches to a new
    job. On load, items with no id or a repeated id get a new one.
  - **Same-job refresh** (after upload, delete, rename, SoC PDF, certificate number or Save):
    `currentJob` updates, and each local item takes only its `attachments` from the database.
  - **`users` arriving later** only re-maps the assigned-staff value. A user id maps to itself,
    so a pick made in the form is kept.
  - **Upload control:** shown only when the item's id is in the saved job; otherwise the
    existing "Save the job first…" / "Save job first" text (card and table views).
  - **Save update path and certificate generation:** `runTransaction` reads the job, takes the
    items' files from it, then updates. Everything else in those writes is as before.
  - **`createdAt`/`createdBy`:** written only by the create `setDoc`. `getJobForPreview` uses
    `currentJob.createdBy` when there is one.
  - **Removed Notes files:** kept in a pending list (cleared whenever a job loads). After a
    successful Save they are deleted from Storage; a failure is logged and the save still
    succeeds. Nothing is deleted on close or on a failed save.
  - `handleCertificateNumberGenerated` deleted.
- **`JobAttachmentsPanel.tsx`:**
  - Remove no longer touches Storage. It takes the file off the list and calls the new
    optional `onAttachmentRemoved`.
  - Confirm text: `Remove "<name>"? The file is deleted when you save the job.`
  - The button title is "Remove"; the delete spinner and its state are gone.
- **`JobsPage.tsx`** and **`jobService.searchJobs`** (only that method): search also matches
  `customerName`, case-insensitively; a missing name counts as `''`.

## Observations (not changed)
- **The Notes list is still written from the browser on Save.** Two people saving the same job's
  Notes overwrite each other's list, and a file one of them removed (and Save deleted) can stay
  listed in the other's form. This is the item-file problem at job level; this phase scoped the
  fix to items.
- **Other item fields** (e.g. `certificateNumber`) are still last-save-wins between two open forms
  on the same job. Only files are written outside the form in single-user use.
- **Certificate allocation still records the on-screen row index** in the certificate ledger
  (`generateCertificateNumberForEquipment(name, jobId, index)`). It is audit data only; the
  certificate code was not in scope.
- **Notes uploads in a form closed without saving** stay in Storage, unlisted. This was already
  the case.

## Test counts and build
| | Before | After |
|---|---|---|
| `npm test` | 103 files / 2134 tests | **104 files / 2150 tests** (+16 in `jobItemAttachments.test.ts`, none modified) |
| `npx tsc --noEmit` | clean | clean |
| `npm run build` | — | clean (`✓ built`; the 500 kB chunk notice is the existing warning) |

**Extra verification** — 26 temporary checks, all passing, then removed from the repo. Only the
one listed test file may be added; copies are in the session scratchpad.
- **JobModal (14)**, against a simulated job document:
  - title and an item model edited without saving survive an upload to item 2, and the file
    shows on item 2;
  - a new row shows "Save job first";
  - item 1 removed without saving → the upload lands on item 2, and Save writes only item 2
    with its file;
  - an id-less item gets an id, has no control until saved, keeps its files, and gets the
    control after the save;
  - duplicate ids;
  - Save with a stale form copy keeps a file added elsewhere;
  - upload then Save → the file is still there;
  - certificate generation keeps a file added elsewhere;
  - Notes:
    - close without saving deletes nothing;
    - Save deletes once;
    - a failed save deletes nothing;
    - a failed Storage delete still gives "Changes saved!";
  - create, then Save again → only the create wrote `createdAt`/`createdBy`;
  - the preview carries the creator;
  - a late `users` list maps the staff name and keeps the edits.
- **`equipmentFileService` (8)**, against the fake Firestore:
  - found by id after reordering, stored under the id;
  - unknown id → the message and the uploaded object removed;
  - blank id → nothing uploaded;
  - 3 simultaneous uploads → all recorded;
  - delete by id at the old index path;
  - delete with the object already gone → the record still removed;
  - unknown id on delete → refused, Storage untouched;
  - rename by id.
- **Notes panel and search (4):**
  - the confirm text, nothing deleted, the parent told;
  - Cancel changes nothing;
  - JobsPage finds "metrology" in a company name;
  - `searchJobs` matches the name.

Not done: a browser check. The pane is not signed in, and the dev app uses the production
project.

## Owner check list (hosting deploy only — no rules, no functions)
Deploy hosting your usual way, then reload any LIMS tabs that were open.
- **(a)** Open a saved job. Change the title and an item's model WITHOUT saving, then upload a
  file to item 2 → the edits are still there, and the file shows on item 2.
- **(b)** Delete item 1 without saving, then upload to the item now shown first → after Save and
  reopen, the file is on that instrument.
- **(c)** Add a new row → it shows "Save the job first…" (table view: "Save job first") instead
  of an upload button.
- **(d)** Upload a file, then press Save → reopen: the file is still there.
- **(e)** Notes: remove a file, close without saving → reopen: the file is still listed and
  opens.
- **(f)** Notes: remove a file, then Save → it is gone.
- **(g)** Create a job, then Save again in the same window → the "created" date and creator are
  unchanged.
- **(h)** Jobs page: type part of a company name → its jobs appear.

## Diffs
- `JobModal.tsx` and `jobService.ts` already held uncommitted Phase 46C changes. Their diffs below
  are **this phase only**: against the 46C state, rebuilt by applying the patches in
  `docs/completed/PHASE_46C_RESULT.md` to HEAD (both applied cleanly).
- The other four files had no earlier changes, so their diffs are against HEAD.
- The two new files are shown whole.

```diff
diff --git a/src/components/JobModal.tsx b/src/components/JobModal.tsx
index 60d1fb4..290bbb8 100644
--- a/src/components/JobModal.tsx
+++ b/src/components/JobModal.tsx
@@ -3,7 +3,9 @@ import { createPortal } from 'react-dom';
 import { useNavigate } from 'react-router-dom';
 import { firestoreToDate } from '../utils/dateUtils';
 import type { Job, Customer, Equipment, User, WorkAuthorization, FileAttachment } from '../types';
-import { db, doc, setDoc, updateDoc, getDoc, serverTimestamp, deleteField } from '../services/firebase';
+import { db, doc, setDoc, updateDoc, getDoc, serverTimestamp, deleteField, runTransaction } from '../services/firebase';
+import { withServerAttachments, withUniqueItemIds, hasItemId } from '../utils/jobItemAttachments';
+import { deleteJobAttachment } from '../services/jobAttachmentService';
 import { useAuth } from '../contexts/AuthContext';
 import { useUsers } from '../hooks/useUsers';
 import { usePermission } from '../hooks/usePermission';
@@ -102,6 +104,13 @@ function filterMasterListByQuery(names: string[], query: string, max = 25): stri
   return names.filter((n) => n.toLowerCase().includes(q)).slice(0, max);
 }
 
+/** A new item id — the format every new row gets (ADR-002 Phase 2). */
+const newItemId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
+
+/** The job's items as stored in the database (none when the field is missing). */
+const storedItems = (data: { equipment?: unknown } | undefined): Equipment[] =>
+  Array.isArray(data?.equipment) ? (data!.equipment as Equipment[]) : [];
+
 /** Display name for Users & Roles directory (matches Assigned Staff dropdown). */
 function formatUserDirectoryName(u: User): string {
   const full = `${u.firstName || ''} ${u.lastName || ''}`.trim();
@@ -164,6 +173,20 @@ export const JobModal: React.FC<JobModalProps> = ({
    * a number was issued, saving again reuses it instead of taking another.
    */
   const issuedJobNumbersRef = useRef(new Map<string, string>());
+  /**
+   * The job the form was last filled from: its document id, null for a new
+   * job, undefined before the first fill (Phase 46D). Refreshing that same
+   * job — after a file upload, delete or rename, a SoC PDF, a certificate
+   * number or a Save — must not refill the form: that discarded every unsaved
+   * edit.
+   */
+  const formFilledForRef = useRef<string | null | undefined>(undefined);
+  /**
+   * Notes-tab files removed since the last save (Phase 46D). They are deleted
+   * from Storage only after a successful Save, when the job no longer lists
+   * them; closing without saving deletes nothing.
+   */
+  const removedNoteFilesRef = useRef<FileAttachment[]>([]);
 
   const [activeJobTab, setActiveJobTab] = useState<JobModalTab>('job');
   const [customerSuggestOpen, setCustomerSuggestOpen] = useState(false);
@@ -349,6 +372,21 @@ export const JobModal: React.FC<JobModalProps> = ({
   }, [job]);
 
   useEffect(() => {
+    // Fill the form only when a job is opened, a different job is shown, or
+    // the form switches to a new job (Phase 46D). A refresh of the SAME job —
+    // after a file upload, delete or rename, a SoC PDF, a certificate number
+    // or a Save — keeps every edit and takes only each item's files from the
+    // database, where the file service has just written them.
+    const target = currentJob ? currentJob.id : null;
+    if (formFilledForRef.current === target) {
+      if (currentJob) {
+        setEquipment((prev) => withServerAttachments(prev, storedItems(currentJob)));
+      }
+      return;
+    }
+    formFilledForRef.current = target;
+    removedNoteFilesRef.current = [];
+
     if (currentJob) {
       setForm({
         jobId: currentJob.jobId,
@@ -388,7 +426,8 @@ export const JobModal: React.FC<JobModalProps> = ({
         equipmentConditionChecked: currentJob.workAuthorization?.preWorkChecklist?.equipmentConditionChecked ?? false,
         customerRequirementsUnderstood: currentJob.workAuthorization?.preWorkChecklist?.customerRequirementsUnderstood ?? false,
       });
-      const loadedEq = currentJob.equipment.length > 0 ? currentJob.equipment : [{
+      const savedItems = storedItems(currentJob);
+      const loadedEq = savedItems.length > 0 ? savedItems : [{
         // Stable id assigned at creation (ADR-002 Phase 2).
         id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
         name: '',
@@ -406,13 +445,18 @@ export const JobModal: React.FC<JobModalProps> = ({
         certificateNumber: ''
       }];
       setEquipment(
-        loadedEq.map((eq) => ({
-          ...eq,
-          unit: eq.unit ?? '',
-          calibrationDate: eq.calibrationDate ?? '',
-          assetTag: (eq as any).assetTag ?? '',
-          certificateNumber: eq.certificateNumber ?? ''
-        }))
+        // Files follow the item id, so every item needs its own: one with no
+        // id (or a repeated one) gets a new id here, saved with the next Save.
+        withUniqueItemIds(
+          loadedEq.map((eq) => ({
+            ...eq,
+            unit: eq.unit ?? '',
+            calibrationDate: eq.calibrationDate ?? '',
+            assetTag: (eq as any).assetTag ?? '',
+            certificateNumber: eq.certificateNumber ?? ''
+          })),
+          newItemId
+        )
       );
       setItemExpanded(
         loadedEq.length > 1 ? loadedEq.map(() => false) : [true]
@@ -496,7 +540,21 @@ export const JobModal: React.FC<JobModalProps> = ({
       };
       getJobId();
     }
-  }, [currentJob, users]);
+    // `users` is read for the first fill only; when it arrives later, the
+    // effect below redoes the one field that depends on it.
+    // eslint-disable-next-line react-hooks/exhaustive-deps
+  }, [currentJob]);
+
+  // The users list can arrive after the job. Only then can an assigned staff
+  // member stored as a name or e-mail be matched to a user, so redo that one
+  // mapping (Phase 46D) — before, a late users list refilled the whole form
+  // and threw away every edit. A value that is already a user id maps to itself.
+  useEffect(() => {
+    setForm((prev) => {
+      const m = matchUserFromAssignedStaffValue(prev.assignedStaff, users);
+      return m && m.uid !== prev.assignedStaff ? { ...prev, assignedStaff: m.uid } : prev;
+    });
+  }, [users]);
 
   // Auto-update customer signer name when contact name changes
   useEffect(() => {
@@ -581,7 +639,8 @@ export const JobModal: React.FC<JobModalProps> = ({
       workAuthorization,
       createdAt: currentJob?.createdAt || new Date(),
       updatedAt: new Date(),
-      createdBy: currentUser?.uid || ''
+      // The job's creator, not whoever is previewing it (Phase 46D).
+      createdBy: currentJob?.createdBy || currentUser?.uid || ''
     };
   };
 
@@ -1118,19 +1177,6 @@ export const JobModal: React.FC<JobModalProps> = ({
     );
   };
 
-  const handleCertificateNumberGenerated = async (equipmentIndex: number, certificateNumber: string) => {
-    if (!currentJob) return;
-    const next = [...equipment];
-    next[equipmentIndex] = { ...next[equipmentIndex], certificateNumber };
-    setEquipment(next);
-    const filtered = next.filter((eq) => eq.name || eq.model);
-    await updateDoc(doc(db, 'jobs', currentJob.id), {
-      equipment: filtered,
-      updatedAt: serverTimestamp(),
-    });
-    await refreshJobData(currentJob.id);
-  };
-
   const handleGenerateCertificateNumberForItem = async (equipmentIndex: number) => {
     setError('');
 
@@ -1185,9 +1231,20 @@ export const JobModal: React.FC<JobModalProps> = ({
       next[equipmentIndex] = { ...next[equipmentIndex], certificateNumber };
       setEquipment(next);
 
-      await updateDoc(doc(db, 'jobs', currentJob.id), {
-        equipment: next.filter((row) => row.name || row.model),
-        updatedAt: serverTimestamp(),
+      // The items' files are taken from the job as it is now, read in the
+      // same transaction — never from this form's copy, which an upload since
+      // it was loaded has made stale (Phase 46D).
+      const jobRef = doc(db, 'jobs', currentJob.id);
+      await runTransaction(db, async (transaction) => {
+        const jobSnap = await transaction.get(jobRef);
+        if (!jobSnap.exists()) throw new Error('Job not found');
+        transaction.update(jobRef, {
+          equipment: withServerAttachments(
+            next.filter((row) => row.name || row.model),
+            storedItems(jobSnap.data())
+          ),
+          updatedAt: serverTimestamp(),
+        });
       });
 
       await refreshJobData(currentJob.id);
@@ -1296,19 +1353,33 @@ export const JobModal: React.FC<JobModalProps> = ({
           uploadedBy: a.uploadedBy,
         })),
         updatedAt: serverTimestamp(),
-        ...(job ? {} : {
-          createdAt: serverTimestamp(),
-          createdBy: currentUser?.uid || ''
-        })
       };
       // Remove legacy scheduleDate if present on existing docs
       if (currentJob) {
         (jobData as any).scheduleDate = deleteField();
       }
 
+      // Notes files removed since the last save; deleted from Storage below,
+      // once the job no longer lists them (Phase 46D).
+      const removedNoteFiles = removedNoteFilesRef.current;
+
       if (currentJob) {
-        // Updating existing job
-        await updateDoc(doc(db, 'jobs', currentJob.id), jobData);
+        // Updating existing job. createdAt / createdBy are never written here
+        // (Phase 46D) — they belong to whoever created the job, and `job` (the
+        // prop) is still null after a job is created in this same window.
+        //
+        // The items' files are taken from the job as it is now, read in the
+        // same transaction: the file service writes them straight to the job,
+        // so this form's copy of them can be stale (Phase 46D).
+        const jobRef = doc(db, 'jobs', currentJob.id);
+        await runTransaction(db, async (transaction) => {
+          const jobSnap = await transaction.get(jobRef);
+          if (!jobSnap.exists()) throw new Error('Job not found');
+          transaction.update(jobRef, {
+            ...jobData,
+            equipment: withServerAttachments(jobData.equipment, storedItems(jobSnap.data())),
+          });
+        });
 
         // Refresh job data to get the latest from Firestore
         await refreshJobData(currentJob.id);
@@ -1338,12 +1409,28 @@ export const JobModal: React.FC<JobModalProps> = ({
         // Use the pre-generated ID so files uploaded before save
         // land at the correct storage path (jobs/{newJobDocIdRef.current}/attachments/…)
         const newJobId = newJobDocIdRef.current;
-        await setDoc(doc(db, 'jobs', newJobId), { ...jobData, jobId: jobNumber });
+        await setDoc(doc(db, 'jobs', newJobId), {
+          ...jobData,
+          jobId: jobNumber,
+          createdAt: serverTimestamp(),
+          createdBy: currentUser?.uid || ''
+        });
 
         // Refresh job data to get the latest from Firestore
         await refreshJobData(newJobId);
       }
 
+      // The save went through: the removed Notes files are no longer listed
+      // on the job, so their Storage objects can go. A failure here is logged
+      // and does not fail the save — the job is already correct.
+      removedNoteFilesRef.current = removedNoteFilesRef.current.filter((f) => !removedNoteFiles.includes(f));
+      const noteDeletes = await Promise.allSettled(removedNoteFiles.map((f) => deleteJobAttachment(f)));
+      noteDeletes.forEach((outcome, i) => {
+        if (outcome.status === 'rejected') {
+          console.warn(`Saved, but could not delete removed file "${removedNoteFiles[i].name}" from Storage:`, outcome.reason);
+        }
+      });
+
       // Clear loading state
       setLoading(false);
       
@@ -1400,6 +1487,12 @@ export const JobModal: React.FC<JobModalProps> = ({
   const isPageLayout = layout === 'page';
   const canSave = currentJob ? hasEditJobPermission : hasCreateJobPermission;
   const formDisabled = !canSave || permLoading;
+  /**
+   * Ids of the items the saved job has. Files can be attached only to those:
+   * the file service finds the item by id in the database (Phase 46D), and a
+   * row added (or re-identified) since the last save is not there yet.
+   */
+  const savedItemIds = new Set(storedItems(currentJob ?? undefined).filter(hasItemId).map((eq) => eq.id));
   const tci = 'w-full min-w-0 bg-transparent px-1.5 py-0.5 text-sm text-gray-900 border border-transparent rounded hover:border-gray-200 focus:border-primary-400 focus:ring-1 focus:ring-primary-300 focus:outline-none placeholder:text-gray-400';
 
   return (
@@ -3030,10 +3123,10 @@ export const JobModal: React.FC<JobModalProps> = ({
                           </p>
                         </div>
                         <div className="w-full min-w-0 sm:w-96 sm:max-w-md sm:flex-shrink-0">
-                          {currentJob ? (
+                          {currentJob && savedItemIds.has(eq.id) ? (
                             <EquipmentFileUpload
                               jobId={currentJob.id}
-                              equipmentIndex={index}
+                              equipmentId={eq.id}
                               equipment={eq}
                               isReadOnly={formDisabled}
                               onFileUploaded={() => refreshJobData(currentJob.id)}
@@ -3154,10 +3247,10 @@ export const JobModal: React.FC<JobModalProps> = ({
                         <input type="text" value={eq.remark} onChange={(e) => handleEquipmentChange(index, 'remark', e.target.value)} className={tci} placeholder="Remark" />
                       </td>
                       <td className="px-2 py-1.5 align-top" style={{minWidth: '170px'}}>
-                        {currentJob ? (
+                        {currentJob && savedItemIds.has(eq.id) ? (
                           <EquipmentFileUpload
                             jobId={currentJob.id}
-                            equipmentIndex={index}
+                            equipmentId={eq.id}
                             equipment={eq}
                             isReadOnly={formDisabled}
                             onFileUploaded={() => refreshJobData(currentJob.id)}
@@ -3647,6 +3740,9 @@ export const JobModal: React.FC<JobModalProps> = ({
                 jobDocId={currentJob?.id ?? newJobDocIdRef.current}
                 attachments={jobAttachments}
                 onAttachmentsChange={setJobAttachments}
+                onAttachmentRemoved={(removed) => {
+                  removedNoteFilesRef.current = [...removedNoteFilesRef.current, removed];
+                }}
                 currentUserId={currentUser?.uid ?? ''}
                 isReadOnly={!hasEditJobPermission && !!currentJob}
               />
diff --git a/src/services/jobService.ts b/src/services/jobService.ts
index e63942e..b58f21a 100644
--- a/src/services/jobService.ts
+++ b/src/services/jobService.ts
@@ -323,7 +323,8 @@ export const jobService = {
       (job) =>
         job.jobId.toLowerCase().includes(term) ||
         job.title.toLowerCase().includes(term) ||
-        job.customerCode.toLowerCase().includes(term)
+        job.customerCode.toLowerCase().includes(term) ||
+        (job.customerName || '').toLowerCase().includes(term)
     );
   },
 
diff --git a/src/components/EquipmentFileUpload.tsx b/src/components/EquipmentFileUpload.tsx
index 30b8195..8cd063e 100644
--- a/src/components/EquipmentFileUpload.tsx
+++ b/src/components/EquipmentFileUpload.tsx
@@ -18,7 +18,8 @@ import { FilePreviewModal } from './FilePreviewModal';
 
 export interface EquipmentFileUploadProps {
   jobId: string;
-  equipmentIndex: number;
+  /** Stable id of the item (ADR-002 Phase 2) — files follow the item, not its row number. */
+  equipmentId: string;
   equipment: Equipment;
   isReadOnly?: boolean;
   onFileUploaded?: () => void;
@@ -29,7 +30,7 @@ export interface EquipmentFileUploadProps {
 
 export const EquipmentFileUpload: React.FC<EquipmentFileUploadProps> = ({
   jobId,
-  equipmentIndex,
+  equipmentId,
   equipment,
   isReadOnly = false,
   onFileUploaded,
@@ -79,7 +80,7 @@ export const EquipmentFileUpload: React.FC<EquipmentFileUploadProps> = ({
       // Upload file with progress tracking
       await uploadEquipmentFile(
         jobId,
-        equipmentIndex,
+        equipmentId,
         file,
         currentUser.uid,
         (progress) => setUploadProgress(progress)
@@ -96,7 +97,7 @@ export const EquipmentFileUpload: React.FC<EquipmentFileUploadProps> = ({
         fileInputRef.current.value = '';
       }
     }
-  }, [jobId, equipmentIndex, currentUser, isReadOnly, showError, success, onFileUploaded]);
+  }, [jobId, equipmentId, currentUser, isReadOnly, showError, success, onFileUploaded]);
 
   const handleDelete = useCallback(async (attachment: EquipmentAttachment) => {
     if (isReadOnly) {
@@ -120,7 +121,7 @@ export const EquipmentFileUpload: React.FC<EquipmentFileUploadProps> = ({
 
     try {
       setDeletingId(attachment.id);
-      await deleteEquipmentFile(jobId, equipmentIndex, attachment, currentUser.uid);
+      await deleteEquipmentFile(jobId, equipmentId, attachment, currentUser.uid);
       success(`File "${attachment.fileName}" deleted successfully`);
       onFileDeleted?.();
     } catch (err) {
@@ -128,7 +129,7 @@ export const EquipmentFileUpload: React.FC<EquipmentFileUploadProps> = ({
     } finally {
       setDeletingId(null);
     }
-  }, [jobId, equipmentIndex, currentUser, isAdmin, isReadOnly, showError, success, onFileDeleted]);
+  }, [jobId, equipmentId, currentUser, isAdmin, isReadOnly, showError, success, onFileDeleted]);
 
   const handleDragOver = useCallback((e: React.DragEvent) => {
     e.preventDefault();
@@ -179,7 +180,7 @@ export const EquipmentFileUpload: React.FC<EquipmentFileUploadProps> = ({
     if (!trimmed || trimmed === att.fileName) { cancelRename(); return; }
     setRenameSaving(true);
     try {
-      await renameEquipmentFile(jobId, equipmentIndex, att.id, trimmed);
+      await renameEquipmentFile(jobId, equipmentId, att.id, trimmed);
       onFileUploaded?.();
       cancelRename();
     } catch {
diff --git a/src/components/JobAttachmentsPanel.tsx b/src/components/JobAttachmentsPanel.tsx
index 19a107e..bae3405 100644
--- a/src/components/JobAttachmentsPanel.tsx
+++ b/src/components/JobAttachmentsPanel.tsx
@@ -4,17 +4,20 @@
  *
  * - Drag-and-drop or click-to-browse
  * - Multiple concurrent uploads with per-file progress
- * - Download / delete per attachment
+ * - Download / remove per attachment
  * - 50 MB limit per file
  * - Uploads go to Firebase Storage immediately; metadata is persisted when the
  *   parent job form is saved.
+ * - Remove only takes the file off the list and tells the parent
+ *   (`onAttachmentRemoved`), which deletes it from Storage after the job is
+ *   saved (Phase 46D). Deleting at once left a job that was closed without
+ *   saving pointing at a file that no longer existed.
  */
 
 import React, { useState, useCallback, useRef } from 'react';
 import type { FileAttachment } from '../types';
 import {
   uploadJobAttachment,
-  deleteJobAttachment,
   renameJobAttachment,
   formatFileSize,
   getFileCategory,
@@ -173,6 +176,12 @@ interface JobAttachmentsPanelProps {
   jobDocId: string;
   attachments: FileAttachment[];
   onAttachmentsChange: (attachments: FileAttachment[]) => void;
+  /**
+   * Called with a file the user removed from the list. Nothing is deleted
+   * here: the parent deletes it from Storage once the job has been saved
+   * without it.
+   */
+  onAttachmentRemoved?: (attachment: FileAttachment) => void;
   currentUserId: string;
   isReadOnly?: boolean;
 }
@@ -183,12 +192,12 @@ export const JobAttachmentsPanel: React.FC<JobAttachmentsPanelProps> = ({
   jobDocId,
   attachments,
   onAttachmentsChange,
+  onAttachmentRemoved,
   currentUserId,
   isReadOnly = false,
 }) => {
   const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
   const [dragging, setDragging] = useState(false);
-  const [deletingId, setDeletingId] = useState<string | null>(null);
   const [renamingId, setRenamingId] = useState<string | null>(null);
   const [renameValue, setRenameValue] = useState('');
   const [renameSaving, setRenameSaving] = useState(false);
@@ -299,23 +308,13 @@ export const JobAttachmentsPanel: React.FC<JobAttachmentsPanelProps> = ({
     handleFiles(e.dataTransfer.files);
   };
 
-  // ── Delete ──────────────────────────────────────────────────────────────────
-
-  const handleDelete = async (attachment: FileAttachment) => {
-    if (!window.confirm(`Delete "${attachment.name}"? This cannot be undone.`)) return;
-    setDeletingId(attachment.id);
-    try {
-      await deleteJobAttachment(attachment);
-    } catch (err) {
-      // Storage deletion failed (e.g. network offline) — log it but still remove
-      // the reference from the list so the badge and UI update correctly.
-      // The orphaned file in Storage can be cleaned up via Firebase Console if needed.
-      console.warn('Storage delete failed (file reference removed anyway):', err);
-    } finally {
-      // Always remove from local state regardless of storage outcome
-      onAttachmentsChange(attachments.filter((a) => a.id !== attachment.id));
-      setDeletingId(null);
-    }
+  // ── Remove ──────────────────────────────────────────────────────────────────
+
+  // Off the list only; the parent deletes the file from Storage after a save.
+  const handleDelete = (attachment: FileAttachment) => {
+    if (!window.confirm(`Remove "${attachment.name}"? The file is deleted when you save the job.`)) return;
+    onAttachmentsChange(attachments.filter((a) => a.id !== attachment.id));
+    onAttachmentRemoved?.(attachment);
   };
 
   // ── Remove failed upload ─────────────────────────────────────────────────────
@@ -369,7 +368,6 @@ export const JobAttachmentsPanel: React.FC<JobAttachmentsPanelProps> = ({
           {attachments.map((att) => {
             const cat = getFileCategory(att.type, att.name);
             const badge = getFileBadge(cat);
-            const isDeleting = deletingId === att.id;
 
             return (
               <div
@@ -454,12 +452,11 @@ export const JobAttachmentsPanel: React.FC<JobAttachmentsPanelProps> = ({
                       {!isReadOnly && (
                         <button
                           type="button"
-                          title="Delete"
-                          disabled={isDeleting}
+                          title="Remove"
                           onClick={() => handleDelete(att)}
                           className="w-7 h-7 flex items-center justify-center rounded-md border border-gray-200 bg-white text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors disabled:opacity-40"
                         >
-                          {isDeleting ? <SpinnerIcon /> : <TrashIcon />}
+                          <TrashIcon />
                         </button>
                       )}
                     </div>
diff --git a/src/pages/JobsPage.tsx b/src/pages/JobsPage.tsx
index 7880bea..7067827 100644
--- a/src/pages/JobsPage.tsx
+++ b/src/pages/JobsPage.tsx
@@ -101,7 +101,9 @@ export const JobsPage: React.FC = () => {
       const matchesSearch =
         job.jobId.toLowerCase().includes(searchTerm.toLowerCase()) ||
         job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
-        job.customerCode.toLowerCase().includes(searchTerm.toLowerCase());
+        job.customerCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
+        // Staff search by company name (Phase 46D)
+        (job.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());
 
       const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
 
diff --git a/src/services/equipmentFileService.ts b/src/services/equipmentFileService.ts
index 64c766f..6d73166 100644
--- a/src/services/equipmentFileService.ts
+++ b/src/services/equipmentFileService.ts
@@ -1,22 +1,68 @@
 /**
  * Equipment File Service
  * Handles file uploads and management for equipment attachments
- * 
- * Files are scoped to: jobs/{jobId}/equipment/{equipmentIndex}/attachments
- * - Metadata stored in Firestore
+ *
+ * Files are scoped to: jobs/{jobId}/equipment/{equipmentId}/attachments
+ * - Metadata stored in Firestore, on the job's item with that stable id
  * - Actual files stored in Firebase Storage
+ *
+ * Phase 46D: items are found by their stable `id` (ADR-002 Phase 2), never by
+ * position. The form's row number and the saved array's index differ whenever
+ * rows were added, removed or reordered and not saved yet, or a blank row was
+ * dropped on save — and a file then landed on the wrong instrument. Files
+ * uploaded before this phase keep the storagePath they were stored under
+ * (jobs/{jobId}/equipment/{index}/attachments/…); delete uses that stored path.
  */
 
 import { storage, db } from './firebase';
 import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
-import { doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
+import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
 import type { EquipmentAttachment, Equipment } from '../types';
 
+/** Thrown when the job has no item with the given id — it exists only in the open form. */
+export const ITEM_NOT_SAVED_MESSAGE = 'This item is not saved yet. Save the job first to attach files.';
+
+/**
+ * Storage path pattern: jobs/{jobId}/equipment/{equipmentId}/attachments/{fileName}
+ */
+const getStoragePath = (jobId: string, equipmentId: string, fileName: string): string => {
+  return `jobs/${jobId}/equipment/${equipmentId}/attachments/${fileName}`;
+};
+
 /**
- * Storage path pattern: jobs/{jobId}/equipment/{equipmentIndex}/attachments/{fileName}
+ * Change one item's file list in a single transaction: read the job, find the
+ * item by id, write the array back. Reading inside the transaction means a
+ * change made meanwhile (another upload, or a save of the job form) is never
+ * overwritten with an older copy of the array.
  */
-const getStoragePath = (jobId: string, equipmentIndex: number, fileName: string): string => {
-  return `jobs/${jobId}/equipment/${equipmentIndex}/attachments/${fileName}`;
+const updateItemAttachments = async (
+  jobId: string,
+  equipmentId: string,
+  change: (attachments: EquipmentAttachment[]) => EquipmentAttachment[],
+  alsoWrite: Record<string, unknown> = {}
+): Promise<void> => {
+  if (!equipmentId) throw new Error(ITEM_NOT_SAVED_MESSAGE);
+  const jobRef = doc(db, 'jobs', jobId);
+  await runTransaction(db, async (transaction) => {
+    const jobDoc = await transaction.get(jobRef);
+    if (!jobDoc.exists()) {
+      throw new Error('Job not found');
+    }
+
+    const equipment: Equipment[] = jobDoc.data().equipment || [];
+    const index = equipment.findIndex((eq) => eq.id === equipmentId);
+    if (index === -1) {
+      throw new Error(ITEM_NOT_SAVED_MESSAGE);
+    }
+
+    // Note: Firestore doesn't support nested arrayUnion, so we need to update the entire equipment array
+    const updatedEquipment = [...equipment];
+    updatedEquipment[index] = {
+      ...updatedEquipment[index],
+      attachments: change(updatedEquipment[index].attachments || []),
+    };
+    transaction.update(jobRef, { equipment: updatedEquipment, ...alsoWrite });
+  });
 };
 
 /**
@@ -24,20 +70,22 @@ const getStoragePath = (jobId: string, equipmentIndex: number, fileName: string)
  */
 export const uploadEquipmentFile = async (
   jobId: string,
-  equipmentIndex: number,
+  equipmentId: string,
   file: File,
   uploadedBy: string,
   onProgress?: (progress: number) => void
 ): Promise<EquipmentAttachment> => {
+  // Refuse before uploading anything: an item without an id was never saved.
+  if (!equipmentId) throw new Error(ITEM_NOT_SAVED_MESSAGE);
   try {
     // Generate unique filename with timestamp
     const timestamp = Date.now();
     // Removed unused variable: fileExtension
     const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
     const fileName = `${timestamp}_${sanitizedFileName}`;
-    
+
     // Create storage reference
-    const storagePath = getStoragePath(jobId, equipmentIndex, fileName);
+    const storagePath = getStoragePath(jobId, equipmentId, fileName);
     const storageReference = ref(storage, storagePath);
     
     // Upload file to Firebase Storage with progress tracking
@@ -77,38 +125,23 @@ export const uploadEquipmentFile = async (
               uploadedAt: new Date(),
             };
             
-            // Save metadata to Firestore
-            // Note: Firestore doesn't support nested arrayUnion, so we need to update the entire equipment array
-            const jobRef = doc(db, 'jobs', jobId);
-            const jobDoc = await getDoc(jobRef);
-            
-            if (!jobDoc.exists()) {
-              throw new Error('Job not found');
-            }
-            
-            const jobData = jobDoc.data();
-            const equipment: Equipment[] = jobData.equipment || [];
-            
-            // Ensure equipment at index exists
-            if (!equipment[equipmentIndex]) {
-              throw new Error(`Equipment at index ${equipmentIndex} not found`);
+            // Save metadata to Firestore, on the item with this id
+            try {
+              await updateItemAttachments(
+                jobId,
+                equipmentId,
+                (attachments) => [...attachments, attachment],
+                { updatedAt: serverTimestamp() }
+              );
+            } catch (recordError) {
+              // The file is in Storage but no item lists it: remove it again
+              // rather than leave an orphan nobody can see or delete.
+              await deleteObject(storageReference).catch((cleanupError) =>
+                console.warn('Could not remove the uploaded file after a failed save:', cleanupError)
+              );
+              throw recordError;
             }
-            
-            // Add attachment to equipment item
-            const updatedEquipment = [...equipment];
-            updatedEquipment[equipmentIndex] = {
-              ...updatedEquipment[equipmentIndex],
-              attachments: [
-                ...(updatedEquipment[equipmentIndex].attachments || []),
-                attachment
-              ]
-            };
-            
-            await updateDoc(jobRef, {
-              equipment: updatedEquipment,
-              updatedAt: serverTimestamp(),
-            });
-            
+
             resolve(attachment);
           } catch (error) {
             reject(error);
@@ -124,55 +157,41 @@ export const uploadEquipmentFile = async (
 
 /**
  * Delete an equipment file (removes from both Storage and Firestore)
+ *
+ * The item's list is changed first and the Storage object deleted after. In
+ * the other order, a failure between the two left the item pointing at a
+ * deleted file — and a file already missing from Storage could never be
+ * removed from the list at all.
  */
 export const deleteEquipmentFile = async (
   jobId: string,
-  equipmentIndex: number,
+  equipmentId: string,
   attachment: EquipmentAttachment,
   _deletedBy: string
 ): Promise<void> => {
   try {
     // Check if user has permission (uploader or admin)
     // Note: Admin check should be done in the component before calling this
-    
-    // Delete from Firebase Storage
-    const storageReference = ref(storage, attachment.storagePath);
-    await deleteObject(storageReference);
-    
-    // Remove metadata from Firestore
-    // Note: Firestore doesn't support nested arrayRemove, so we need to update the entire equipment array
-    const jobRef = doc(db, 'jobs', jobId);
-    const jobDoc = await getDoc(jobRef);
-    
-    if (!jobDoc.exists()) {
-      throw new Error('Job not found');
-    }
-    
-    const jobData = jobDoc.data();
-    const equipment: Equipment[] = jobData.equipment || [];
-    
-    // Ensure equipment at index exists
-    if (!equipment[equipmentIndex]) {
-      throw new Error(`Equipment at index ${equipmentIndex} not found`);
-    }
-    
-    // Remove attachment from equipment item
-    const updatedEquipment = [...equipment];
-    updatedEquipment[equipmentIndex] = {
-      ...updatedEquipment[equipmentIndex],
-      attachments: (updatedEquipment[equipmentIndex].attachments || []).filter(
-        (att) => att.id !== attachment.id
-      )
-    };
-    
-    await updateDoc(jobRef, {
-      equipment: updatedEquipment,
-      updatedAt: serverTimestamp(),
-    });
+
+    // Remove metadata from Firestore, on the item with this id
+    await updateItemAttachments(
+      jobId,
+      equipmentId,
+      (attachments) => attachments.filter((att) => att.id !== attachment.id),
+      { updatedAt: serverTimestamp() }
+    );
   } catch (error) {
     console.error('Error deleting equipment file:', error);
     throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : String(error)}`);
   }
+
+  // Delete from Firebase Storage, at the path the file was stored under. The
+  // job no longer lists it, so a failure here leaves only an unseen orphan.
+  try {
+    await deleteObject(ref(storage, attachment.storagePath));
+  } catch (error) {
+    console.warn('File removed from the item, but deleting it from Storage failed:', error);
+  }
 };
 
 /**
@@ -180,23 +199,13 @@ export const deleteEquipmentFile = async (
  */
 export const renameEquipmentFile = async (
   jobId: string,
-  equipmentIndex: number,
+  equipmentId: string,
   attachmentId: string,
   newName: string
 ): Promise<void> => {
-  const jobRef = doc(db, 'jobs', jobId);
-  const jobDoc = await getDoc(jobRef);
-  if (!jobDoc.exists()) throw new Error('Job not found');
-  const equipment: Equipment[] = jobDoc.data().equipment || [];
-  if (!equipment[equipmentIndex]) throw new Error(`Equipment at index ${equipmentIndex} not found`);
-  const updatedEquipment = [...equipment];
-  updatedEquipment[equipmentIndex] = {
-    ...updatedEquipment[equipmentIndex],
-    attachments: (updatedEquipment[equipmentIndex].attachments || []).map((a) =>
-      a.id === attachmentId ? { ...a, fileName: newName.trim() } : a
-    ),
-  };
-  await updateDoc(jobRef, { equipment: updatedEquipment });
+  await updateItemAttachments(jobId, equipmentId, (attachments) =>
+    attachments.map((a) => (a.id === attachmentId ? { ...a, fileName: newName.trim() } : a))
+  );
 };
 
 /**
diff --git a/src/utils/jobItemAttachments.ts b/src/utils/jobItemAttachments.ts
new file mode 100644
index 0000000..a3a690e
--- /dev/null
+++ b/src/utils/jobItemAttachments.ts
@@ -0,0 +1,85 @@
+/**
+ * Job item files — keep the browser's edits, take the files from the database
+ * (Phase 46D). Pure: no Firebase, no React.
+ *
+ * An item's files (`attachments`) are written straight to the job by
+ * equipmentFileService — upload, delete and rename each save at once. The
+ * job form keeps its own copy of every item, which goes stale as soon as a
+ * file changes. So whenever the form's items meet the database's items —
+ * after a refresh, or in the transaction that saves them — every field of an
+ * item comes from the form EXCEPT its files, which come from the database.
+ *
+ * Items are matched by their stable `id` (ADR-002 Phase 2), never by
+ * position: rows can be added, removed or reordered in the form before a save,
+ * and the saved list drops rows with neither a name nor a model.
+ */
+
+/** The fields this module reads. Everything else on an item is passed through. */
+export interface ItemWithFiles {
+  id?: unknown;
+  attachments?: unknown;
+}
+
+/** Same rule as hasStableId in ./equipmentIdBackfill: a non-blank string. */
+export function hasItemId(item: ItemWithFiles): item is ItemWithFiles & { id: string } {
+  return typeof item.id === 'string' && item.id.trim().length > 0;
+}
+
+/**
+ * The form's items, each with its `attachments` taken from the database item
+ * that has the same id.
+ *
+ * - Every other field stays as it is in the form.
+ * - A form item whose id is not in the database (a row not saved yet) keeps
+ *   its own attachments — normally none.
+ * - A database item that is not in the form (a row removed in the form) is
+ *   not brought back.
+ * - A database item without `attachments` gives the form item none: the key
+ *   is left out rather than set to `undefined`, which Firestore rejects.
+ * - If the database lists one id twice, the first one counts.
+ *
+ * Neither input is mutated; every item in the result is a new object.
+ */
+export function withServerAttachments<T extends ItemWithFiles>(
+  localItems: readonly T[],
+  serverItems: readonly ItemWithFiles[]
+): T[] {
+  const serverById = new Map<string, ItemWithFiles>();
+  for (const item of serverItems) {
+    if (item && hasItemId(item) && !serverById.has(item.id)) serverById.set(item.id, item);
+  }
+
+  return localItems.map((local) => {
+    const server = hasItemId(local) ? serverById.get(local.id) : undefined;
+    if (!server) return { ...local };
+
+    const { attachments: _staleFiles, ...fields } = local;
+    return (server.attachments === undefined
+      ? fields
+      : { ...fields, attachments: server.attachments }) as T;
+  });
+}
+
+/**
+ * The items, with a new id for every item that has none, or whose id an
+ * earlier item in the list already has.
+ *
+ * Files follow the id, so two items sharing one would share — and on a save,
+ * swap or lose — each other's files. Giving the later duplicate a new id keeps
+ * its own files with it; the database learns the new id at the next save.
+ *
+ * @param newId Makes a new id, in the format new rows use.
+ */
+export function withUniqueItemIds<T extends ItemWithFiles>(items: readonly T[], newId: () => string): T[] {
+  const seen = new Set<string>();
+  return items.map((item) => {
+    if (hasItemId(item) && !seen.has(item.id)) {
+      seen.add(item.id);
+      return item;
+    }
+    let id = newId();
+    while (seen.has(id)) id = newId();
+    seen.add(id);
+    return { ...item, id };
+  });
+}
diff --git a/src/utils/__tests__/jobItemAttachments.test.ts b/src/utils/__tests__/jobItemAttachments.test.ts
new file mode 100644
index 0000000..0855573
--- /dev/null
+++ b/src/utils/__tests__/jobItemAttachments.test.ts
@@ -0,0 +1,156 @@
+/**
+ * Job item files (Phase 46D): the form's edits are kept, the files come from
+ * the database, and files follow the item's id — never its position.
+ */
+
+import { describe, it, expect } from 'vitest';
+import { withServerAttachments, withUniqueItemIds, hasItemId } from '../jobItemAttachments';
+
+type File = { id: string; fileName: string };
+type Item = { id?: string; name: string; model: string; attachments?: File[] };
+
+const file = (id: string): File => ({ id, fileName: `${id}.pdf` });
+const item = (id: string | undefined, over: Partial<Item> = {}): Item => ({
+  ...(id === undefined ? {} : { id }),
+  name: `Item ${id}`,
+  model: 'M1',
+  ...over,
+});
+
+const deepCopy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
+
+describe('withServerAttachments', () => {
+  it('a local edit plus a newer server file: both kept', () => {
+    const local = [item('a', { model: 'EDITED', attachments: [file('f1')] })];
+    const server = [item('a', { model: 'M1', attachments: [file('f1'), file('f2')] })];
+
+    expect(withServerAttachments(local, server)).toEqual([
+      item('a', { model: 'EDITED', attachments: [file('f1'), file('f2')] }),
+    ]);
+  });
+
+  it('reordered rows: files follow the id, not the position', () => {
+    const local = [item('b'), item('a')];
+    const server = [item('a', { attachments: [file('fa')] }), item('b', { attachments: [file('fb')] })];
+
+    const result = withServerAttachments(local, server);
+    expect(result.map((r) => r.id)).toEqual(['b', 'a']);
+    expect(result[0].attachments).toEqual([file('fb')]);
+    expect(result[1].attachments).toEqual([file('fa')]);
+  });
+
+  it('an unsaved row keeps its own attachments', () => {
+    const local = [item('new', { attachments: [file('own')] }), item('plain')];
+    const server = [item('a', { attachments: [file('fa')] })];
+
+    const result = withServerAttachments(local, server);
+    expect(result[0].attachments).toEqual([file('own')]);
+    expect('attachments' in result[1]).toBe(false);
+  });
+
+  it('a server item missing locally (row removed in the browser) stays removed', () => {
+    const local = [item('b')];
+    const server = [item('a', { attachments: [file('fa')] }), item('b', { attachments: [file('fb')] })];
+
+    expect(withServerAttachments(local, server)).toEqual([item('b', { attachments: [file('fb')] })]);
+  });
+
+  it('a file deleted on the server disappears from the local item', () => {
+    const local = [item('a', { attachments: [file('gone'), file('kept')] })];
+    const server = [item('a', { attachments: [file('kept')] })];
+    expect(withServerAttachments(local, server)[0].attachments).toEqual([file('kept')]);
+  });
+
+  it('a server item without attachments leaves the key out (never undefined)', () => {
+    const local = [item('a', { attachments: [file('stale')] })];
+    const result = withServerAttachments(local, [item('a')]);
+    expect('attachments' in result[0]).toBe(false);
+    expect(Object.values(result[0])).not.toContain(undefined);
+  });
+
+  it('every other field stays local, including ones the server lacks', () => {
+    const local = [{ ...item('a', { name: 'Local name' }), certificateNumber: 'C-1' }];
+    const server = [{ ...item('a', { name: 'Server name', attachments: [file('f')] }), remark: 'server only' }];
+    expect(withServerAttachments(local, server)).toEqual([
+      { ...item('a', { name: 'Local name', attachments: [file('f')] }), certificateNumber: 'C-1' },
+    ]);
+  });
+
+  it('a local item without an id keeps its own attachments', () => {
+    const local = [item(undefined, { attachments: [file('own')] })];
+    expect(withServerAttachments(local, [item('a', { attachments: [file('x')] })])[0].attachments).toEqual([
+      file('own'),
+    ]);
+  });
+
+  it('a duplicated server id: the first one counts', () => {
+    const server = [item('a', { attachments: [file('first')] }), item('a', { attachments: [file('second')] })];
+    expect(withServerAttachments([item('a')], server)[0].attachments).toEqual([file('first')]);
+  });
+
+  it('never mutates its inputs, and returns new item objects', () => {
+    const local = [item('a', { attachments: [file('l')] }), item('b')];
+    const server = [item('a', { attachments: [file('s')] })];
+    const localBefore = deepCopy(local);
+    const serverBefore = deepCopy(server);
+
+    const result = withServerAttachments(local, server);
+
+    expect(local).toEqual(localBefore);
+    expect(server).toEqual(serverBefore);
+    expect(result[0]).not.toBe(local[0]);
+    expect(result[1]).not.toBe(local[1]);
+  });
+});
+
+describe('withUniqueItemIds', () => {
+  const counter = () => {
+    let n = 0;
+    return () => `new_${++n}`;
+  };
+
+  it('leaves items with unique ids exactly as they are', () => {
+    const items = [item('a'), item('b')];
+    const result = withUniqueItemIds(items, counter());
+    expect(result[0]).toBe(items[0]);
+    expect(result[1]).toBe(items[1]);
+  });
+
+  it('gives an item with no id, or a blank id, a new one', () => {
+    const result = withUniqueItemIds([item(undefined), item('  '), item('a')], counter());
+    expect(result.map((r) => r.id)).toEqual(['new_1', 'new_2', 'a']);
+  });
+
+  it('gives a later duplicate a new id and keeps its own files with it', () => {
+    const items = [item('a', { attachments: [file('one')] }), item('a', { attachments: [file('two')] })];
+    const result = withUniqueItemIds(items, counter());
+    expect(result.map((r) => r.id)).toEqual(['a', 'new_1']);
+    expect(result[1].attachments).toEqual([file('two')]);
+    expect(items[1].id).toBe('a'); // input not mutated
+  });
+
+  it('never hands out an id already in the list', () => {
+    const ids = ['new_1', 'new_2', 'new_3'];
+    let i = 0;
+    const result = withUniqueItemIds([item('new_1'), item(undefined)], () => ids[i++]);
+    expect(result.map((r) => r.id)).toEqual(['new_1', 'new_2']);
+  });
+
+  it('with a duplicate re-identified, files then follow the right item', () => {
+    // Two rows saved with the same id; the form re-identifies the second, the
+    // user removes the first without saving: the remaining row keeps ITS files.
+    const server = [item('a', { attachments: [file('one')] }), item('a', { attachments: [file('two')] })];
+    const loaded = withUniqueItemIds(server, counter());
+    const afterRemovingFirstRow = loaded.slice(1);
+    expect(withServerAttachments(afterRemovingFirstRow, server)[0].attachments).toEqual([file('two')]);
+  });
+});
+
+describe('hasItemId', () => {
+  it('is a non-blank string', () => {
+    expect(hasItemId({ id: 'x' })).toBe(true);
+    expect(hasItemId({ id: ' ' })).toBe(false);
+    expect(hasItemId({ id: 3 })).toBe(false);
+    expect(hasItemId({})).toBe(false);
+  });
+});
```
