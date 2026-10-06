# Phase 46C — Result: job numbers issued by the server; converting a request cannot duplicate

Nothing was deployed, committed or pushed.

## ⚠️ Read first
1. **One deliberate change from the prompt (STOP condition):** the prompt's design for a number
   *typed by hand* was a browser check (`isJobNumberTaken`), then a save. Two people saving at the
   same moment can both pass that check, so two jobs get the same number and no error appears.
   The same happens when someone types the number the server is about to issue. This is exactly
   the prompt's STOP condition.
   - **Resolution:** typed numbers go through the same function and the same ledger.
     `allocateJobNumber` takes an optional `{ jobNumber }`. Without it, the server issues the next
     number. With it, the server reserves exactly that number or refuses with "Job number X is
     already used. Clear the box to get the next number automatically."
   - `isJobNumberTaken` was **not** added, because nothing would call it.
   - Ledger ids escape `%` and `/`, so typed numbers that contain `/` are reserved too. The
     prompt's "skip the ledger when the text contains '/'" would have left those numbers racy.
2. **Existing duplicates are not fixed.** Until now, non-admin saves reused one number, so live
   data almost certainly already holds duplicate job numbers. This phase stops **new**
   duplicates (the server skips any number already on a job). Finding and fixing the old ones
   needs its own phase.
3. **Hosting must go after function steps 1 and 2.** Otherwise no new job can be saved: the save
   shows "Could not get a job number from the server. Please try again."

## Pre-work (2026-10-05)
- Working dir `C:\Users\seela\Desktop\LIMS-New`; branch `feature/trace-ui`; HEAD `3158461`.
- `git worktree list`: one worktree only (`C:/Users/seela/Desktop/LIMS-New`).
- Three dev servers, all on this directory:
  - `:5173` vite PID 16404 (npm PID 8100)
  - `:5174` PID 7456 (npm 24992)
  - `:5175` PID 12592 (npm 27600)
  - Each runs `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`.
- Uncommitted earlier work present as expected. Nothing committed, stashed, restored or cleaned.

## Task 1a — Baseline
102 files / 2115 tests passed; `npx tsc --noEmit` clean; `npm --prefix functions run build` clean.

## Task 1b — Writers
**(i) Writes to `system/jobIdSettings`:** only `jobIdService.ts`, as expected:
- `loadJobIdSettings` (:35, :42)
- `saveJobIdSettings` (:57)
- `getNextJobId` (:88, :93)
- `incrementJobIdSequence` (:126)

No other code refers to the document (`useJobIdSettings`, `JobIdSettingsModal` and `SettingsPage`
go through `jobIdService`).

**(ii) Creates a document in `jobs`:**

| Place | Status |
|---|---|
| `JobModal` create path (`setDoc` :1307) | expected |
| `jobService.createJob` (`setDoc` :184), called by `PendingJobsPage:151` | expected |
| `excelSyncService` (:590 via `createJob`) | expected; dead, no importers |
| **`useJobs.createJob`** (`hooks/useJobs.tsx:43`, wraps `jobService.createJob`) | **not in the prompt's list.** Dead: its only consumers (`CustomerDetailPage`, `CustomerFollowUpPage`, `CustomersPage`) destructure only `jobs`/`loading`/`error`. Reported, not changed; no live path, so I did not STOP. |

Every other `'jobs'` reference is a read or an `updateDoc`, and `updateDoc` cannot create a
document. `functions/src` only reads jobs.

## Verified facts (actual lines, before editing)
| # | Prompt fact | Found |
|---|---|---|
| 1 | `jobIdService` lines and behaviour | ✓ all exact (:69-109, :88, :93, :101-107, :115-135, :142-147, :18-49) |
| 2 | rules `system/{document}` ~:117-121; ledger ~:909-912 | ✓ exact |
| 3 | JobModal preview ~:472-486, validation ~:1196, create ~:1303-1318, Request No. ~:2061-2078 | ✓ exact |
| 4 | `handleConvertToJob` ~:59-163; createJob :151, increment :154, convertToJob :157 | ✓ (it ends at :168) |
| 5 | `createJob` :164-191 | ✓ |
| 6 | jobs create/update sign-in only (:698); serviceRequests update needs convert or cancel (:557-560) | ✓ |
| 7 | the two tests' mocks; neither saves nor presses Convert | ✓ (the JobModal test renders only a saved job) |

## What proved wrong or incomplete in the prompt
1. **The typed-number race** (see Read first 1). The function contract changed from "No input" to
   an optional `jobNumber`. The client therefore never reads the ledger, so the rules block is
   kept for audits only.
2. **`createJob`'s timestamps are not timestamps (pre-existing; kept "exactly as before").**
   - What happens: `removeUndefinedForFirestore` turns the `serverTimestamp()` sentinel into the
     plain object `{ _methodName: "serverTimestamp" }`, and Firestore stores that as a map.
     Verified against the installed SDK (firebase 12.18.0: the sentinel's own key is
     `_methodName`, and `__PRIVATE_parseData` treats plain objects as maps).
   - So **every converted request's job has a map in `createdAt`/`updatedAt`**. `firestoreToDate`
     shows such a job as created "now", and `orderBy('createdAt','desc')` sorts those jobs first.
   - The new conversion path shares the helper, as instructed, so it still does this.
   - `jobService.updateJob` has the same pattern for `updatedAt`; it has no live caller.
   - Fix for a later phase: add the sentinels after stripping. The repair is recoverable,
     because the document id `job-<ms>` holds the creation time.
3. **The Functions SDK appends the HTTP status to messages.** @firebase/functions 0.14 turns
   "… automatically." into "… automatically. [409]". A network failure, or a function that is
   not deployed, becomes "internal [0]".
   - `jobNumberErrorMessage` strips the suffix, so the prompt's exact text shows.
   - Bare codes become "Could not get a job number from the server. Please try again."
4. Under heavy contention (beyond the Admin SDK's 5 attempts) the function returns `aborted`:
   "Many job numbers were being issued at the same moment. No number was issued — please save
   again." It never issues a duplicate.

## Observations (not changed)
- **Document ids `job-${Date.now()}`:** two jobs created in the same millisecond would share one
  document and overwrite each other. JobModal fixes its id when the form opens. This is rare and
  is not a number duplicate.
- **Typed numbers are compared exactly.** `scs-cal-26011` is a different number from
  `SCS-CAL-26011`.
- **Settings screen:**
  - After 999 the screen shows a next number of 1000, and its own validation makes the admin
    change it. This is intended.
  - If the settings document is missing, the screen shows the defaults while the server answers
    "not set up" until an admin presses Save.
- **The New Job form resets** whenever the users list changes (effect on `[currentJob, users]`).
  This was already the case.

## What changed
- **`functions/src/jobNumberMath.ts`** (new, pure; its only import is `labYearMonth`):
  `formatJobNumber` (twin of `formatJobId`), `startPoint` (Bangkok year), `MAX_JOB_SEQUENCE = 999`,
  `jobNumberLedgerId` (escapes `%`→`%25`, `/`→`%2F`) and `isValidLedgerId`.
- **`functions/src/allocateJobNumber.ts`** (new): `onCall` in `asia-southeast1` with
  `invoker: 'public'`; sign-in is the only gate.
  - No input: one transaction.
    - Reads settings; if they are missing or invalid → `failed-precondition` with the prompt's
      message. The year must be 2000–2100 and the sequence an integer ≥ 1.
    - Calls `startPoint`, then tries up to 50 sequences. A sequence over 999 →
      `resource-exhausted` with the prompt's message.
    - A number is taken if it has a ledger row, or if a query for `jobs` with that `jobId`
      (limit 1) finds a job.
    - Then `create` the ledger row `{jobNumber, year, sequence, allocatedBy, allocatedAt}` and
      update the settings to `{currentYear, currentSequence: sequence+1}`.
  - Typed number: the same taken-check, then `create` the ledger row with `typedByHand: true`.
    The counter is untouched. If taken → `already-exists`.
  - One `logger.info` line per number issued, naming the number and the uid.
- **`functions/src/index.ts`**: exports `allocateJobNumber`.
- **`firestore.rules`**: a new `jobNumberAllocations` block (read when signed in, write false),
  copied from the certificate ledger block. Nothing else changed.
- **`src/services/jobNumberService.ts`** (new): `allocateJobNumber(typed?)`, which creates the
  callable inside the function, and `jobNumberErrorMessage`.
- **`jobIdService.ts`**:
  - `getNextJobId` and `loadJobIdSettings` are read-only; a new year with yearly reset is shown
    in memory only.
  - `getNextJobId` returns `''` on a missing document or an error.
  - `incrementJobIdSequence` is deleted.
- **`JobModal.tsx`**, create path only:
  - The preview is kept in a ref. Typed equal to the preview, or blank → the next number;
    otherwise the typed number is reserved.
  - Issued numbers are kept in a ref (keyed by what was asked for), so a retry after a failed
    save reuses the same number and the same document.
  - Create needs only a title. No asterisk and no `required` on the box when creating; the help
    text is added.
  - The random fallback and the `incrementJobIdSequence` call are removed.
  - The edit path is unchanged.
- **`jobService.ts`**:
  - `prepareNewJobData` is shared by both paths; `createJob` is unchanged in behaviour.
  - New exports: `namedEquipmentRows` and `JOB_EQUIPMENT_REQUIRED_MESSAGE`.
  - New `createJobFromServiceRequest`: one `runTransaction`. It throws "This request has already
    been converted or cancelled." if the request is missing or not Pending; otherwise it sets the
    job and updates the request `{status:'Converted', convertedToJobId, updatedAt}`.
- **`PendingJobsPage.tsx`**, in order:
  1. first confirm;
  2. customer match;
  3. if there is no customer code, the second confirm (Cancel → nothing written);
  4. equipment check before any number is reserved;
  5. `allocateJobNumber`;
  6. `createJobFromServiceRequest`.

  The old calls (`getNextJobId`, `incrementJobIdSequence`, `convertToJob`) are removed.
- **`serviceRequestService.ts`**: `convertToJob` deleted (no caller left; the protected test
  still lists it in its mock, which is harmless).

## Test counts and builds
| | Before | After |
|---|---|---|
| `npm test` | 102 files / 2115 tests | **103 files / 2134 tests** (+19 in `jobNumberMath.test.ts`, none modified) |
| `npx tsc --noEmit` | clean | clean |
| `npm --prefix functions run build` | clean | clean (`lib/index.js` exports 5 functions; loads in 0.7 s; manifest identical to `allocateCertificateNumber`) |
| `npm run build` | — | clean (`✓ built`; 500 kB chunk notice is the existing warning) |

Task 6 greps:
- `incrementJobIdSequence`: no caller. It survives only as a key in the protected JobModal test's
  mock.
- Writes to `system/jobIdSettings` in `src/`: only `saveJobIdSettings` (:56). The Cloud Function
  writes it through the Admin SDK, by design.

**Extra verification** (not kept in the repo: only the listed test file may be added; copies are
in the session scratchpad).
- **Temporary vitest files, 29 tests, all passing, then deleted:**
  - conversion transaction against the fake Firestore:
    - converts once;
    - a second conversion throws and writes nothing;
    - **two simultaneous conversions → exactly one job**;
    - a Converted, Cancelled or missing request writes nothing;
    - the equipment error;
    - `createJob` output is identical to before.
  - JobModal create path:
    - a preview left as shown, or a blank box → next number;
    - a typed number (trimmed, including `/`) is reserved;
    - "already used" shows exactly (the `[409]` is stripped) and nothing is saved;
    - "internal [0]" and a timeout show a sentence;
    - after a failed save, a retry reuses the number and the document;
    - title is still required;
    - a failed preview gives an empty box;
    - editing is unchanged.
  - PendingJobsPage:
    - the warning text, and Cancel writes nothing;
    - OK → one number and one transaction;
    - a linked customer gets no warning;
    - equipment error before any number is reserved;
    - allocation and transaction errors are shown.
- **The compiled function**, `functions/lib/allocateJobNumber.js` called through `.run()`
  against an in-memory Admin-Firestore fake (optimistic transactions with retry; create refuses
  an existing id): **36/36** checks.
  - **Contention:**
    - 5 simultaneous calls → 5 consecutive numbers;
    - 20 simultaneous calls → no duplicate, and the rest get "please save again";
    - 5 people typing the same number at once → exactly 1 succeeds;
    - a typed number against an auto call for the same number → never both.
  - **Numbering:**
    - ledger and job numbers are skipped;
    - year rollover at the Bangkok year; a stale year is kept when yearly reset is off;
    - 999 cap;
    - 50 tries.
  - **Validation:** invalid settings and invalid typed values are refused.
  - **Logging:** one log line per number.
- **Not done:**
  - No Firestore emulator (Java is not installed).
  - No browser check: the pane is not signed in, and the dev app uses the production project.

## Owner deploy steps (in this order)
1. `firebase deploy --only functions:allocateJobNumber`
2. ```
   gcloud run services get-iam-policy allocatejobnumber --region=asia-southeast1
   ```
   If there is no `allUsers → roles/run.invoker` binding:
   ```
   gcloud run services add-iam-policy-binding allocatejobnumber --region=asia-southeast1 --member=allUsers --role=roles/run.invoker
   ```
   Optional reachability check, signed out. Expect `401` and "You must be logged in to get a job
   number.":
   ```powershell
   try { Invoke-RestMethod -Uri "https://asia-southeast1-scs-lims.cloudfunctions.net/allocateJobNumber" -Method Post -ContentType "application/json" -Body '{"data":{}}' }
   catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
   ```
3. `firebase deploy --only firestore:rules`
4. Hosting (your usual way), **after steps 1 and 2**. The predeploy runs the tests and the build,
   and ships the whole working tree, including the uncommitted 45/46A/46B work.
5. Checks:
   - **(a)** As a NON-admin, create two jobs leaving the number as shown → two different,
     consecutive numbers. If it says "not set up": an admin opens Settings → Job ID settings →
     Save, then try again.
   - **(b)** Type a number that already exists → "Job number … is already used. Clear the box to
     get the next number automatically.", and nothing is saved.
   - **(c)** As a non-admin, convert a request → one job, and the request leaves the Pending list.
   - **(d)** A request with an unknown company → the warning appears; Cancel writes nothing.
   - **(e)** Settings → Job ID settings still shows the next number.

## Diffs
For `firestore.rules` and `functions/src/index.ts` the diff is against HEAD, so it also shows
earlier uncommitted work. This phase's hunks are the `jobNumberAllocations` block and the
`allocateJobNumber` export line.

```diff
diff --git a/firestore.rules b/firestore.rules
index af53d66..5d93bad 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -49,7 +49,7 @@ service cloud.firestore {
     
     // Jobs collection and subcollections - handled below with explicit subcollection rules
     
-    // Customers collection - allow public read for autocomplete, authenticated users can write
+    // Customers collection - authenticated users only (Phase 46B); portal codes need customers.edit
     match /customers/{customerId} {
       function callerRole() {
         return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
@@ -65,14 +65,37 @@ service cloud.firestore {
           action in get(/databases/$(database)/documents/roles/$(role)).data.permissions;
       }
 
-      // PUBLIC READ IS DELIBERATE AND MUST STAY. The unauthenticated service
-      // request form autocompletes the customer name against this collection;
-      // requiring auth here breaks that form for the customers who use it.
-      allow read: if true;
+      // Portal codes (Phase 46B). Issuing, changing or removing a code
+      // (portalCode / portalCodeIssuedAt) needs customers.edit, and a code
+      // must be 10 characters from the alphabet in src/utils/portalCode.ts —
+      // A-Z and 2-9 without I, O, 0 or 1.
+      function touchesPortalCode() {
+        return request.resource.data.diff(resource.data).affectedKeys()
+          .hasAny(['portalCode', 'portalCodeIssuedAt']);
+      }
+      function portalCodeAbsentOrValid() {
+        return !('portalCode' in request.resource.data) ||
+          request.resource.data.portalCode.matches('^[A-HJ-NP-Z2-9]{10}$');
+      }
+
+      // Signed-in users only. The public service-request form no longer reads
+      // this collection: a customer types their company code and the
+      // lookupCustomerByPortalCode Cloud Function (Admin SDK, which bypasses
+      // these rules) returns that one customer (Phase 46B). Public read
+      // exposed every customer's name, contact, address, email, phone and
+      // portal code.
+      allow read: if request.auth != null;
 
       // Creating and editing a customer stays open to any authenticated user
-      // — unchanged in effect from the blanket write this replaces.
-      allow create, update: if request.auth != null;
+      // — unchanged in effect from the blanket write this replaces — except
+      // for the portal code: never set at creation (codes are issued by an
+      // update), and changed only with customers.edit.
+      allow create: if request.auth != null &&
+        !('portalCode' in request.resource.data);
+      allow update: if request.auth != null && (
+        !touchesPortalCode() ||
+        (callerHasPermission('customers.edit') && portalCodeAbsentOrValid())
+      );
 
       // Deleting is destructive and now requires the permission the Roles
       // screen already offers (Phase 36).
@@ -822,14 +845,18 @@ service cloud.firestore {
     }
 
     // Job Share Tokens — temporary customer-signing links
-    // Public read: the unauthenticated CustomerSignPage must be able to load the token.
+    // Public get, staff-only list: the unauthenticated CustomerSignPage opens ONE token by its
+    //   random id (get). Listing is restricted to signed-in staff, because every token carries a
+    //   jobSnapshot (customer, contact, equipment) and a public list would expose all of them.
     // Authenticated create: only logged-in staff may generate signing links.
     // Unauthenticated update: the customer-sign page (no auth) may set ONLY
     //   `customerSignature` and `used` on a token that is not yet used and not expired.
     // Authenticated delete: staff can clean up consumed tokens after importing.
     match /jobShareTokens/{tokenId} {
-      // Anyone can read (needed for the public sign page)
-      allow read: if true;
+      // Anyone can fetch a single token by id (needed for the public sign page)
+      allow get: if true;
+      // Only authenticated users can list/query tokens
+      allow list: if request.auth != null;
 
       // Only authenticated users can create tokens
       allow create: if request.auth != null;
@@ -884,6 +911,24 @@ service cloud.firestore {
       allow write: if false;
     }
 
+    // Job Number Allocation Ledger (Phase 46C) — one document per job number
+    // ever issued or typed by hand, whose document id IS the number itself
+    // ('%' and '/' percent-escaped, since an id cannot contain '/').
+    //
+    // Read: any authenticated user, so a gap in the job register can be
+    // explained by looking up which person took a number.
+    //
+    // Write: DENIED TO EVERY CLIENT, unconditionally. Only the
+    // allocateJobNumber Cloud Function writes here, and it uses the Admin SDK,
+    // which bypasses security rules entirely. Denying all client writes is what
+    // makes the ledger trustworthy: a client cannot forge, amend, or erase the
+    // record of a number it was issued, so the create-only document id remains
+    // a real uniqueness guarantee rather than a convention.
+    match /jobNumberAllocations/{allocationId} {
+      allow read: if request.auth != null;
+      allow write: if false;
+    }
+
     // Default rule: deny all other access
     match /{document=**} {
       allow read, write: if false;
diff --git a/functions/src/index.ts b/functions/src/index.ts
index 94b7d31..218f30d 100644
--- a/functions/src/index.ts
+++ b/functions/src/index.ts
@@ -14,3 +14,5 @@ if (!getApps().length) {
 export { exportJobsToGoogleDrive } from './exportToDrive';
 export { pingFunctions } from './ping';
 export { allocateCertificateNumber } from './allocateCertificateNumber';
+export { lookupCustomerByPortalCode } from './customerPortal';
+export { allocateJobNumber } from './allocateJobNumber';
diff --git a/src/components/JobModal.tsx b/src/components/JobModal.tsx
index f09a994..60d1fb4 100644
--- a/src/components/JobModal.tsx
+++ b/src/components/JobModal.tsx
@@ -7,7 +7,8 @@ import { db, doc, setDoc, updateDoc, getDoc, serverTimestamp, deleteField } from
 import { useAuth } from '../contexts/AuthContext';
 import { useUsers } from '../hooks/useUsers';
 import { usePermission } from '../hooks/usePermission';
-import { getNextJobId, incrementJobIdSequence } from '../services/jobIdService';
+import { getNextJobId } from '../services/jobIdService';
+import { allocateJobNumber, jobNumberErrorMessage } from '../services/jobNumberService';
 import { certificateNumberConfigService } from '../services/certificateNumberConfigService';
 import { generateCertificateNumberForEquipment } from '../services/certificateNumberGeneratorService';
 import { getManufacturerNames } from '../services/manufacturerListService';
@@ -151,6 +152,18 @@ export const JobModal: React.FC<JobModalProps> = ({
    * Kept stable in a ref so files uploaded before the first save land at the right path.
    */
   const newJobDocIdRef = useRef<string>(`job-${Date.now()}`);
+  /**
+   * New jobs (Phase 46C): the number previewed in "Request No." when the form
+   * opened. Leaving the box as shown means "the next number", which the server
+   * issues at save — so two people with the same preview still get two numbers.
+   */
+  const previewJobIdRef = useRef('');
+  /**
+   * Numbers the server has issued to THIS new job, keyed by what was asked for
+   * ('' = the next number, otherwise the number typed). If the save fails after
+   * a number was issued, saving again reuses it instead of taking another.
+   */
+  const issuedJobNumbersRef = useRef(new Map<string, string>());
 
   const [activeJobTab, setActiveJobTab] = useState<JobModalTab>('job');
   const [customerSuggestOpen, setCustomerSuggestOpen] = useState(false);
@@ -469,19 +482,17 @@ export const JobModal: React.FC<JobModalProps> = ({
       setStaffSignature(undefined);
       setTechnicalReviewerSignature(undefined);
       
-      // Get next Job ID for preview (without incrementing sequence)
+      // Preview the next Job ID (read-only). The server issues the real number
+      // at save; '' when the settings are missing — never a made-up number.
       const getJobId = async () => {
+        let newJobId = '';
         try {
-          const newJobId = await getNextJobId();
-          setForm(prev => ({ ...prev, jobId: newJobId }));
+          newJobId = await getNextJobId();
         } catch (error) {
           console.error('Error getting job ID:', error);
-          // Fallback to timestamp-based ID
-          const today = new Date();
-          const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
-          const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
-          setForm(prev => ({ ...prev, jobId: `JOB-${dateStr}-${randomStr}` }));
         }
+        previewJobIdRef.current = newJobId;
+        setForm(prev => ({ ...prev, jobId: newJobId }));
       };
       getJobId();
     }
@@ -1193,9 +1204,10 @@ export const JobModal: React.FC<JobModalProps> = ({
     setError('');
 
     // Validation (tabs hide sections, so we jump to the tab that needs attention)
-    if (!form.jobId || !form.title) {
+    // A new job may leave its number blank: the server issues one at save (Phase 46C).
+    if (currentJob ? !form.jobId || !form.title : !form.title) {
       setActiveJobTab('job');
-      setError('Please fill in Job ID and Title.');
+      setError(currentJob ? 'Please fill in Job ID and Title.' : 'Please fill in Title.');
       return;
     }
     if (!form.customerName.trim() || !form.customerContact.trim()) {
@@ -1301,21 +1313,35 @@ export const JobModal: React.FC<JobModalProps> = ({
         // Refresh job data to get the latest from Firestore
         await refreshJobData(currentJob.id);
       } else {
-        // Creating new job — use the pre-generated ID so files uploaded before save
+        // Creating new job — the server issues the number (Phase 46C). Leaving
+        // "Request No." as shown (or blank) asks for the next number; anything
+        // else typed is reserved exactly as typed, or refused if already used.
+        const typed = form.jobId.trim();
+        const requested = typed === previewJobIdRef.current ? '' : typed;
+        let jobNumber = issuedJobNumbersRef.current.get(requested);
+        if (jobNumber === undefined) {
+          try {
+            jobNumber = await allocateJobNumber(requested === '' ? undefined : requested);
+          } catch (allocationError) {
+            console.error('Error getting job number:', allocationError);
+            setActiveJobTab('job');
+            setError(jobNumberErrorMessage(allocationError));
+            setLoading(false);
+            return;
+          }
+          // A retry after a failed save reuses this number, whether the box
+          // still shows the preview or now shows this number.
+          issuedJobNumbersRef.current.set(requested, jobNumber);
+          issuedJobNumbersRef.current.set(jobNumber, jobNumber);
+        }
+
+        // Use the pre-generated ID so files uploaded before save
         // land at the correct storage path (jobs/{newJobDocIdRef.current}/attachments/…)
         const newJobId = newJobDocIdRef.current;
-        await setDoc(doc(db, 'jobs', newJobId), jobData);
+        await setDoc(doc(db, 'jobs', newJobId), { ...jobData, jobId: jobNumber });
 
         // Refresh job data to get the latest from Firestore
         await refreshJobData(newJobId);
-        
-        // Increment job ID sequence ONLY after successful save
-        try {
-          await incrementJobIdSequence();
-        } catch (seqError) {
-          console.error('Warning: Job saved but sequence not incremented:', seqError);
-          // Job was saved successfully, so we continue despite sequence error
-        }
       }
 
       // Clear loading state
@@ -2062,7 +2088,7 @@ export const JobModal: React.FC<JobModalProps> = ({
               <div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                 <div className="w-full min-w-0 sm:flex-1">
                   <label className="text-sm font-medium text-gray-700">
-                    Request No. <span className="text-red-500">*</span>
+                    Request No. {currentJob && <span className="text-red-500">*</span>}
                   </label>
                   <p className="text-xs text-gray-500">Unique request number for this service request</p>
                 </div>
@@ -2072,9 +2098,14 @@ export const JobModal: React.FC<JobModalProps> = ({
                     value={form.jobId}
                     onChange={(e) => handleChange('jobId', e.target.value)}
                     className="input text-sm w-full min-w-0"
-                    required
+                    required={!!currentJob}
                     disabled={!!currentJob}
                   />
+                  {!currentJob && (
+                    <p className="mt-1 text-xs text-gray-500">
+                      Leave as shown to get the next number automatically when you save. Type a number only if you need a specific one.
+                    </p>
+                  )}
                 </div>
               </div>
 
diff --git a/src/pages/PendingJobsPage.tsx b/src/pages/PendingJobsPage.tsx
index 4f19020..aeb9722 100644
--- a/src/pages/PendingJobsPage.tsx
+++ b/src/pages/PendingJobsPage.tsx
@@ -2,7 +2,7 @@ import React, { useState, useEffect } from 'react';
 import { useNavigate } from 'react-router-dom';
 import type { ServiceRequest } from '../types';
 import { serviceRequestService } from '../services/serviceRequestService';
-import { jobService } from '../services/jobService';
+import { jobService, namedEquipmentRows, JOB_EQUIPMENT_REQUIRED_MESSAGE } from '../services/jobService';
 import { useToast } from '../hooks/useToast';
 import { useAuth } from '../contexts/AuthContext';
 import { usePermission } from '../hooks/usePermission';
@@ -70,10 +70,6 @@ export const PendingJobsPage: React.FC = () => {
     setConvertingRequestId(request.id);
 
     try {
-      // Get proper job ID using jobIdService
-      const { getNextJobId, incrementJobIdSequence } = await import('../services/jobIdService');
-      const jobId = await getNextJobId();
-
       // Prefer code captured on the service request; else fall back to name match.
       // Trim everything to avoid whitespace mismatches that silently break linking.
       let customerCode = (request.customerCode || '').trim();
@@ -93,6 +89,17 @@ export const PendingJobsPage: React.FC = () => {
         }
       }
 
+      // An unlinked job is allowed, but only knowingly (Phase 46C).
+      if (
+        !customerCode &&
+        !confirm(
+          `${company} is not linked to a customer in the system, so this job will not appear in any customer's equipment history. Convert anyway?`
+        )
+      ) {
+        setConvertingRequestId(null);
+        return;
+      }
+
       const displayCompany = request.customerCompanyName || request.customerName || 'Customer';
 
       const commentParts = [
@@ -105,7 +112,6 @@ export const PendingJobsPage: React.FC = () => {
       const poRef = (request.customerReference || '').trim();
 
       const jobData = {
-        jobId: jobId,
         title: `Service Request - ${displayCompany}`,
         status: 'Pending' as const,
         customerCode: customerCode,
@@ -147,14 +153,31 @@ export const PendingJobsPage: React.FC = () => {
         comments: commentParts.join('\n\n'),
       };
 
-      // Create job
-      const createdJobId = await jobService.createJob(jobData, currentUser.uid);
-      
-      // Increment job ID sequence
-      await incrementJobIdSequence();
+      // Same rule and message as the job save, checked BEFORE a number is
+      // reserved, so a request with no usable equipment does not use one up.
+      if (namedEquipmentRows(jobData.equipment).length === 0) {
+        throw new Error(JOB_EQUIPMENT_REQUIRED_MESSAGE);
+      }
+
+      // The server issues the number (Phase 46C) — any signed-in user can get
+      // one, and no two jobs get the same number.
+      const { allocateJobNumber, jobNumberErrorMessage } = await import('../services/jobNumberService');
+      let jobId: string;
+      try {
+        jobId = await allocateJobNumber();
+      } catch (allocationError) {
+        console.error('Error getting job number:', allocationError);
+        throw new Error(jobNumberErrorMessage(allocationError));
+      }
 
-      // Mark service request as converted
-      await serviceRequestService.convertToJob(request.id, createdJobId);
+      // One transaction: the job is created and the request marked Converted
+      // together, and only while the request is still Pending — so a second
+      // press cannot create a second job.
+      const createdJobId = await jobService.createJobFromServiceRequest(
+        request.id,
+        { ...jobData, jobId },
+        currentUser.uid
+      );
 
       success('Service request converted to job successfully!');
       
diff --git a/src/services/jobIdService.ts b/src/services/jobIdService.ts
index c42213a..00509c1 100644
--- a/src/services/jobIdService.ts
+++ b/src/services/jobIdService.ts
@@ -1,6 +1,13 @@
-import { db, doc, getDoc, setDoc, updateDoc } from './firebase';
+import { db, doc, getDoc, setDoc } from './firebase';
 import type { JobIdSettings } from '../types';
 
+/**
+ * Job numbers are issued by the `allocateJobNumber` Cloud Function (Phase 46C,
+ * see ./jobNumberService). This file only READS `system/jobIdSettings` — to
+ * preview the next number and to show the settings — except for
+ * `saveJobIdSettings`, the admin's Settings screen. Only admins may write
+ * `system/*`, so any other write from here failed for everyone else.
+ */
 const JOB_ID_SETTINGS_DOC = 'system/jobIdSettings';
 
 // Default settings
@@ -13,35 +20,27 @@ export const DEFAULT_JOB_ID_SETTINGS: JobIdSettings = {
 };
 
 /**
- * Load job ID settings from Firestore
+ * The settings as they apply today: with yearly reset on, a new year starts
+ * again at 1. In memory only — the server saves the rollover when it issues
+ * the first number of the year.
+ */
+const withYearRollover = (settings: JobIdSettings): JobIdSettings => {
+  const currentYear = new Date().getFullYear();
+  if (settings.yearlyReset && settings.currentYear !== currentYear) {
+    return { ...settings, currentYear, currentSequence: 1 };
+  }
+  return settings;
+};
+
+/**
+ * Load job ID settings from Firestore. Read-only: the defaults are returned
+ * (not saved) when the document is missing.
  */
 export const loadJobIdSettings = async (): Promise<JobIdSettings> => {
   try {
-    const docRef = doc(db, JOB_ID_SETTINGS_DOC);
-    const docSnap = await getDoc(docRef);
-    
-    if (docSnap.exists()) {
-      const data = docSnap.data() as JobIdSettings;
-      
-      // Check if year has changed and yearly reset is enabled
-      const currentYear = new Date().getFullYear();
-      if (data.yearlyReset && data.currentYear !== currentYear) {
-        // Reset sequence for new year
-        const updatedSettings = {
-          ...data,
-          currentYear,
-          currentSequence: 1
-        };
-        await setDoc(docRef, updatedSettings);
-        return updatedSettings;
-      }
-      
-      return data;
-    } else {
-      // Initialize with default settings
-      await setDoc(docRef, DEFAULT_JOB_ID_SETTINGS);
-      return DEFAULT_JOB_ID_SETTINGS;
-    }
+    const docSnap = await getDoc(doc(db, JOB_ID_SETTINGS_DOC));
+    if (!docSnap.exists()) return DEFAULT_JOB_ID_SETTINGS;
+    return withYearRollover(docSnap.data() as JobIdSettings);
   } catch (error) {
     console.error('Error loading job ID settings:', error);
     return DEFAULT_JOB_ID_SETTINGS;
@@ -62,79 +61,33 @@ export const saveJobIdSettings = async (settings: JobIdSettings): Promise<void>
 };
 
 /**
- * Get the next job ID without incrementing the sequence in database
- * Shows what the NEXT job will be numbered as (current sequence + 1)
- * Used when opening the create job modal to preview the ID
+ * Preview the number the next new job is likely to get. Read-only: it never
+ * writes, and it does not reserve anything.
+ *
+ * The New Job form shows this. The real number is issued by the server when
+ * the job is saved (./jobNumberService); it is this one unless someone else
+ * took it first. `currentSequence` is the NEXT number to use.
+ *
+ * Returns '' when the settings document is missing or cannot be read — never
+ * a made-up number.
  */
 export const getNextJobId = async (): Promise<string> => {
   try {
-    const docRef = doc(db, JOB_ID_SETTINGS_DOC);
-    const docSnap = await getDoc(docRef);
-    
-    let settings: JobIdSettings;
-    
-    if (docSnap.exists()) {
-      settings = docSnap.data() as JobIdSettings;
-      
-      // Check if year has changed and yearly reset is enabled
-      const currentYear = new Date().getFullYear();
-      if (settings.yearlyReset && settings.currentYear !== currentYear) {
-        settings = {
-          ...settings,
-          currentYear,
-          currentSequence: 1
-        };
-        // Update year in Firestore but don't increment sequence yet
-        await updateDoc(docRef, { currentYear, currentSequence: 1 });
-      }
-    } else {
-      // Initialize with default settings
-      settings = { ...DEFAULT_JOB_ID_SETTINGS };
-      await setDoc(docRef, settings);
-    }
-    
-    // Generate job ID for the NEXT job (current sequence represents the next job to be created)
-    // The sequence in the database always points to the next available number
-    const jobId = formatJobId(settings);
-    
-    return jobId;
+    const docSnap = await getDoc(doc(db, JOB_ID_SETTINGS_DOC));
+    if (!docSnap.exists()) return '';
+    return formatJobId(withYearRollover(docSnap.data() as JobIdSettings));
   } catch (error) {
     console.error('Error getting job ID:', error);
-    // Fallback to timestamp-based ID
-    const today = new Date();
-    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
-    const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
-    return `JOB-${dateStr}-${randomStr}`;
-  }
-};
-
-/**
- * Increment the job ID sequence after successfully saving a job
- * Called after job is saved to database
- */
-export const incrementJobIdSequence = async (): Promise<void> => {
-  try {
-    const docRef = doc(db, JOB_ID_SETTINGS_DOC);
-    const docSnap = await getDoc(docRef);
-    
-    if (docSnap.exists()) {
-      const settings = docSnap.data() as JobIdSettings;
-      const nextSequence = settings.currentSequence + 1;
-      
-      // Only increment if sequence is within valid range
-      if (nextSequence <= 999) {
-        await updateDoc(docRef, { currentSequence: nextSequence });
-      } else {
-        console.warn('Job ID sequence has reached maximum (999). Consider yearly reset or manual adjustment.');
-      }
-    }
-  } catch (error) {
-    console.error('Error incrementing job ID sequence:', error);
-    throw error;
+    return '';
   }
 };
 
 /**
+ * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
+ * Twin: `formatJobNumber` in `functions/src/jobNumberMath.ts`, which formats
+ * the numbers the server issues. src/services/__tests__/jobNumberMath.test.ts
+ * checks that the two agree.
+ *
  * Format job ID from settings
  * Format: [ORG]-[TYPE]-[YY][XXX]
  * Example: CPN-CAL-25001
diff --git a/src/services/jobService.ts b/src/services/jobService.ts
index 3a047db..e63942e 100644
--- a/src/services/jobService.ts
+++ b/src/services/jobService.ts
@@ -11,7 +11,8 @@ import {
   query,
   orderBy,
   serverTimestamp,
-  onSnapshot
+  onSnapshot,
+  runTransaction
 } from './firebase';
 import { deleteJob as deleteJobLifecycle } from './firestoreDeletionService';
 
@@ -58,6 +59,38 @@ export interface JobInput {
   isDeleted?: boolean;
 }
 
+/** Shown when a new job has no equipment row with a name or a model. */
+export const JOB_EQUIPMENT_REQUIRED_MESSAGE = 'At least one equipment entry is required';
+
+/** The equipment rows a new job keeps: those with a name or a model. */
+export function namedEquipmentRows(equipment: JobInput['equipment']): JobInput['equipment'] {
+  return equipment.filter((eq) => eq.name || eq.model);
+}
+
+/**
+ * The document written for a new job, shared by `createJob` and
+ * `createJobFromServiceRequest`: blank equipment rows dropped (and an error if
+ * none remain), undefined values removed, timestamps and `createdBy` added.
+ */
+function prepareNewJobData(data: JobInput, userId: string) {
+  const validEquipment = namedEquipmentRows(data.equipment);
+
+  if (validEquipment.length === 0) {
+    throw new Error(JOB_EQUIPMENT_REQUIRED_MESSAGE);
+  }
+
+  return removeUndefinedForFirestore({
+    ...data,
+    equipment: validEquipment,
+    createdAt: serverTimestamp(),
+    updatedAt: serverTimestamp(),
+    createdBy: userId,
+  });
+}
+
+/** Thrown by `createJobFromServiceRequest` when the request is no longer Pending. */
+export const REQUEST_NOT_PENDING_MESSAGE = 'This request has already been converted or cancelled.';
+
 /**
  * Service for managing job-related operations
  * Provides CRUD operations and real-time subscriptions
@@ -163,22 +196,7 @@ export const jobService = {
    */
   async createJob(data: JobInput, userId: string): Promise<string> {
     try {
-      // Filter out empty equipment entries
-      const validEquipment = data.equipment.filter(
-        (eq) => eq.name || eq.model
-      );
-
-      if (validEquipment.length === 0) {
-        throw new Error('At least one equipment entry is required');
-      }
-
-      const jobData = removeUndefinedForFirestore({
-        ...data,
-        equipment: validEquipment,
-        createdAt: serverTimestamp(),
-        updatedAt: serverTimestamp(),
-        createdBy: userId,
-      });
+      const jobData = prepareNewJobData(data, userId);
 
       const newJobId = `job-${Date.now()}`;
       await setDoc(doc(db, 'jobs', newJobId), jobData);
@@ -190,6 +208,49 @@ export const jobService = {
     }
   },
 
+  /**
+   * Convert a service request into a new job — at most once (Phase 46C).
+   *
+   * One transaction reads the request, creates the job and marks the request
+   * Converted. If the request is missing or no longer Pending (someone
+   * converted or cancelled it, or this same conversion already went through),
+   * nothing is written and the error says so. Before this, the job was created
+   * first and the request updated afterwards, so a failure in between left the
+   * request Pending and a second press created a second job.
+   *
+   * `data.jobId` must already be issued (jobNumberService.allocateJobNumber).
+   *
+   * @returns The new job's document ID
+   */
+  async createJobFromServiceRequest(requestId: string, data: JobInput, userId: string): Promise<string> {
+    try {
+      const jobData = prepareNewJobData(data, userId);
+
+      const newJobId = `job-${Date.now()}`;
+      const requestRef = doc(db, 'serviceRequests', requestId);
+      const jobRef = doc(db, 'jobs', newJobId);
+
+      await runTransaction(db, async (transaction) => {
+        const requestSnap = await transaction.get(requestRef);
+        if (!requestSnap.exists() || requestSnap.data().status !== 'Pending') {
+          throw new Error(REQUEST_NOT_PENDING_MESSAGE);
+        }
+
+        transaction.set(jobRef, jobData as Record<string, unknown>);
+        transaction.update(requestRef, {
+          status: 'Converted',
+          convertedToJobId: newJobId,
+          updatedAt: serverTimestamp(),
+        });
+      });
+
+      return newJobId;
+    } catch (error) {
+      console.error('Error converting service request to job:', error);
+      throw error;
+    }
+  },
+
   /**
    * Update an existing job
    * @param id Job document ID
diff --git a/src/services/serviceRequestService.ts b/src/services/serviceRequestService.ts
index 99a9151..c1bf984 100644
--- a/src/services/serviceRequestService.ts
+++ b/src/services/serviceRequestService.ts
@@ -170,24 +170,6 @@ export const serviceRequestService = {
     }
   },
 
-  /**
-   * Mark service request as converted to job
-   * @param id Service request document ID
-   * @param jobId Job ID that this request was converted to
-   */
-  async convertToJob(id: string, jobId: string): Promise<void> {
-    try {
-      await updateDoc(doc(db, 'serviceRequests', id), {
-        status: 'Converted',
-        convertedToJobId: jobId,
-        updatedAt: serverTimestamp(),
-      });
-    } catch (error) {
-      console.error('Error converting service request to job:', error);
-      throw error;
-    }
-  },
-
   /**
    * Cancel a service request
    * @param id Service request document ID
diff --git a/functions/src/jobNumberMath.ts b/functions/src/jobNumberMath.ts
new file mode 100644
index 0000000..6abf001
--- /dev/null
+++ b/functions/src/jobNumberMath.ts
@@ -0,0 +1,119 @@
+/**
+ * Job number maths — pure, and therefore testable (Phase 46C).
+ *
+ * The `allocateJobNumber` Cloud Function issues every new job number. Its
+ * decisions live here, in a module with no Firebase imports, so the app's
+ * vitest suite can import and test them directly
+ * (see `src/services/__tests__/jobNumberMath.test.ts`) — `functions/` has no
+ * test runner of its own. This is the same arrangement as
+ * `./certificateNumberMath` (ADR-019).
+ *
+ * RULES FOR THIS FILE:
+ *   - No `firebase-admin`, no `firebase-functions`, no I/O of any kind.
+ *   - No reading of the clock. Every function takes the current instant as an
+ *     argument.
+ *   - The only import is the lab-time year helper from ./certificateNumberMath.
+ *
+ * Keep it that way — the moment this file imports Firebase, the test above
+ * stops being importable from `src/` and the coverage is lost.
+ */
+
+import { labYearMonth } from './certificateNumberMath';
+
+/** The running number is printed as three digits, so a year holds at most 999 jobs. */
+export const MAX_JOB_SEQUENCE = 999;
+
+/** The pieces a job number is printed from. */
+export interface JobNumberParts {
+  organizationPrefix: string;
+  jobTypePrefix: string;
+  /** Full four-digit year; only the last two digits are printed. */
+  year: number;
+  sequence: number;
+}
+
+/** The fields of `system/jobIdSettings` that decide where numbering starts. */
+export interface JobNumberCounter {
+  /** Full four-digit year the counter belongs to. */
+  currentYear: number;
+  /** The NEXT running number to use (not the last one issued). */
+  currentSequence: number;
+  yearlyReset: boolean;
+}
+
+/**
+ * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
+ *
+ * Twin: `formatJobId` in `src/services/jobIdService.ts`.
+ *
+ * The browser bundle and the Cloud Functions bundle share no code — `src/` and
+ * `functions/` are separate packages, and application code must not import
+ * across them. So this logic is deliberately duplicated, and the two copies
+ * MUST change together. If they drift, the number previewed on the New Job form
+ * and the number the server issues will be two different shapes.
+ *
+ * What keeps them honest is not this comment but a test: the twin-agreement
+ * test in `src/services/__tests__/jobNumberMath.test.ts` runs both copies over
+ * the same table and asserts the outputs are identical, character for
+ * character.
+ *
+ * Format: [ORG]-[TYPE]-[YY][XXX], e.g. CPN-CAL-26001
+ * - YY: last two digits of the year
+ * - XXX: running number, padded to three digits (1000 and above print in full;
+ *   the function never issues them — see MAX_JOB_SEQUENCE)
+ */
+export function formatJobNumber({ organizationPrefix, jobTypePrefix, year, sequence }: JobNumberParts): string {
+  const yy = year.toString().slice(-2); // Last 2 digits
+  const xxx = sequence.toString().padStart(3, '0'); // 3 digits with leading zeros
+  return `${organizationPrefix}-${jobTypePrefix}-${yy}${xxx}`;
+}
+
+/**
+ * Where the search for the next free number starts.
+ *
+ * With yearly reset on, a counter still on an earlier (or later) year restarts
+ * at 1 of the current year. The year is the laboratory's (Asia/Bangkok, as for
+ * certificate numbers — ADR-019 D8): Cloud Functions run in UTC, which would
+ * otherwise keep issuing last year's numbers until 07:00 on 1 January.
+ *
+ * Without yearly reset the stored year is kept, whatever the date.
+ *
+ * @param now The instant of the allocation. Passed in, never read from the
+ *            clock here, so tests can pin it.
+ */
+export function startPoint(settings: JobNumberCounter, now: Date): { year: number; sequence: number } {
+  const labYear = labYearMonth(now).year;
+  if (settings.yearlyReset && settings.currentYear !== labYear) {
+    return { year: labYear, sequence: 1 };
+  }
+  return { year: settings.currentYear, sequence: settings.currentSequence };
+}
+
+/**
+ * The `jobNumberAllocations` document id for a job number.
+ *
+ * The ledger's document id IS the job number, so that a second reservation of
+ * the same number is refused by the database itself. A number typed by hand may
+ * contain '/', which a document id cannot: '%' and '/' are percent-escaped
+ * ('%' first, so the mapping stays one-to-one — "A/B" and "A%2FB" get different
+ * ids). Numbers the function generates contain neither, so their id is the
+ * number unchanged.
+ */
+export function jobNumberLedgerId(jobNumber: string): string {
+  return jobNumber.replace(/%/g, '%25').replace(/\//g, '%2F');
+}
+
+/**
+ * Whether `id` can be a Firestore document id: non-empty, no '/', not '.' or
+ * '..', not `__…__`, and at most 1,500 bytes of UTF-8. A '/' would not error —
+ * it would silently address a subcollection — so ids are checked before use.
+ * (Same rules as `isValidDocumentId` in ./allocateCertificateNumber.)
+ */
+export function isValidLedgerId(id: string): boolean {
+  if (id.length === 0) return false;
+  if (id.includes('/')) return false;
+  if (id === '.' || id === '..') return false;
+  if (/^__.*__$/.test(id)) return false;
+  if (new TextEncoder().encode(id).length > 1500) return false;
+  return true;
+}
diff --git a/functions/src/allocateJobNumber.ts b/functions/src/allocateJobNumber.ts
new file mode 100644
index 0000000..352aa88
--- /dev/null
+++ b/functions/src/allocateJobNumber.ts
@@ -0,0 +1,303 @@
+/**
+ * allocateJobNumber Cloud Function (Phase 46C)
+ *
+ * Every new job number is issued here, on the server, the way certificate
+ * numbers are (ADR-019, `./allocateCertificateNumber`). Before this phase the
+ * browser read `system/jobIdSettings`, saved the job, and then advanced the
+ * counter itself — but `firestore.rules` lets only admins write `system/*`, so
+ * for everyone else the counter never moved and every job got the same number.
+ * The Admin SDK used here bypasses the rules, so `system/jobIdSettings` stays
+ * admin-write-only for configuration while any signed-in user gets a number.
+ *
+ * **Any authenticated user may call this.** There is deliberately no role or
+ * permission check: taking a job number is clerical, like taking a certificate
+ * number (ADR-019 D2).
+ *
+ * Two kinds of call:
+ *   - no `jobNumber`  → issue the next number from `system/jobIdSettings`;
+ *   - `jobNumber`     → reserve exactly that number, typed by hand on the New
+ *                       Job form, or refuse it if it is already used.
+ * Both go through the `jobNumberAllocations` ledger, whose document id is the
+ * number itself and is written with `create()`. That is what makes a duplicate
+ * impossible rather than unlikely: two reservations of one number — two auto
+ * calls, two people typing the same number, or one of each at the same moment —
+ * cannot both succeed, because the database refuses the second ledger row.
+ *
+ * A number that is reserved but never used (the save failed) stays in the
+ * ledger and is never issued again; it is a gap, as with certificate numbers
+ * (ADR-019 D6).
+ *
+ * Called from `src/services/jobNumberService.ts`.
+ */
+
+import { onCall, HttpsError } from 'firebase-functions/v2/https';
+import * as logger from 'firebase-functions/logger';
+import { getApps, initializeApp } from 'firebase-admin/app';
+import {
+  getFirestore,
+  FieldValue,
+  type DocumentReference,
+  type Firestore,
+  type Transaction,
+} from 'firebase-admin/firestore';
+import {
+  MAX_JOB_SEQUENCE,
+  formatJobNumber,
+  isValidLedgerId,
+  jobNumberLedgerId,
+  startPoint,
+} from './jobNumberMath';
+
+const SETTINGS_DOC = 'system/jobIdSettings';
+const ALLOCATIONS_COLLECTION = 'jobNumberAllocations';
+const JOBS_COLLECTION = 'jobs';
+
+/** How many consecutive numbers one call will look at before giving up. */
+const MAX_TRIES = 50;
+
+const NOT_SET_UP_MESSAGE =
+  'Job number settings are not set up. An admin must save Job ID settings in Settings.';
+
+// -------------------------------------------------------------------
+// Types
+// -------------------------------------------------------------------
+
+export interface AllocateJobNumberRequest {
+  /**
+   * A number typed by hand, to reserve exactly that number. Omit it to be
+   * issued the next number.
+   */
+  jobNumber?: string;
+}
+
+export interface AllocateJobNumberResult {
+  jobNumber: string;
+}
+
+/** `system/jobIdSettings` once checked (src/types JobIdSettings). */
+interface JobIdSettingsDoc {
+  organizationPrefix: string;
+  jobTypePrefix: string;
+  currentYear: number;
+  currentSequence: number;
+  yearlyReset: boolean;
+}
+
+// -------------------------------------------------------------------
+// Helpers
+// -------------------------------------------------------------------
+
+const isNonBlankString = (value: unknown): value is string =>
+  typeof value === 'string' && value.trim() !== '';
+
+/**
+ * The settings, or null if any field is missing or unusable. Prefixes are used
+ * exactly as stored (the browser preview formats them the same way). The year
+ * must be four digits — a two-digit year would make the yearly-reset test true
+ * on every call, as for certificate numbers. The sequence may be above 999: the
+ * search below turns that into "used up" rather than "not set up".
+ */
+function readSettings(data: Record<string, unknown> | undefined): JobIdSettingsDoc | null {
+  if (!data) return null;
+  const { organizationPrefix, jobTypePrefix, currentYear, currentSequence, yearlyReset } = data;
+  if (!isNonBlankString(organizationPrefix) || !isNonBlankString(jobTypePrefix)) return null;
+  if (typeof currentYear !== 'number' || !Number.isInteger(currentYear) || currentYear < 2000 || currentYear > 2100) {
+    return null;
+  }
+  if (typeof currentSequence !== 'number' || !Number.isInteger(currentSequence) || currentSequence < 1) return null;
+  if (typeof yearlyReset !== 'boolean') return null;
+  return { organizationPrefix, jobTypePrefix, currentYear, currentSequence, yearlyReset };
+}
+
+/**
+ * Whether `jobNumber` is already used: it has a ledger row, or a job carries it
+ * (numbers typed by hand before this phase, and every job made before this
+ * phase, have no ledger row). Both reads are inside the caller's transaction.
+ */
+async function isTaken(
+  db: Firestore,
+  transaction: Transaction,
+  ledgerRef: DocumentReference,
+  jobNumber: string
+): Promise<boolean> {
+  const ledgerSnap = await transaction.get(ledgerRef);
+  if (ledgerSnap.exists) return true;
+  const jobsSnap = await transaction.get(
+    db.collection(JOBS_COLLECTION).where('jobId', '==', jobNumber).limit(1)
+  );
+  return !jobsSnap.empty;
+}
+
+const alreadyUsed = (jobNumber: string) =>
+  new HttpsError(
+    'already-exists',
+    `Job number ${jobNumber} is already used. Clear the box to get the next number automatically.`
+  );
+
+// -------------------------------------------------------------------
+// Cloud Function
+// -------------------------------------------------------------------
+
+export const allocateJobNumber = onCall(
+  {
+    region: 'asia-southeast1',
+    invoker: 'public', // Allow browser CORS preflight; auth is still enforced inside via request.auth
+  },
+  async (request): Promise<AllocateJobNumberResult> => {
+    // ── Auth guard ────────────────────────────────────────────────
+    // Authentication is the ONLY gate. No role, no permission (ADR-019 D2).
+    if (!request.auth) {
+      throw new HttpsError('unauthenticated', 'You must be logged in to get a job number.');
+    }
+    const uid = request.auth.uid;
+
+    // ── Argument ──────────────────────────────────────────────────
+    const raw = ((request.data ?? {}) as Partial<AllocateJobNumberRequest>).jobNumber;
+    let typed: string | null = null;
+    if (raw !== undefined && raw !== null) {
+      if (typeof raw !== 'string' || raw.trim() === '') {
+        throw new HttpsError('invalid-argument', 'jobNumber must be a non-blank string when given.');
+      }
+      typed = raw.trim();
+      if (!isValidLedgerId(jobNumberLedgerId(typed))) {
+        throw new HttpsError(
+          'invalid-argument',
+          `"${typed}" cannot be used as a job number. Type a different number, or clear the box ` +
+            'to get the next number automatically.'
+        );
+      }
+    }
+
+    // ── Init Firebase Admin ───────────────────────────────────────
+    if (!getApps().length) initializeApp();
+    const db = getFirestore();
+    const settingsRef = db.doc(SETTINGS_DOC);
+
+    let issued: { jobNumber: string; year?: number; sequence?: number };
+    try {
+      issued = await db.runTransaction(async (transaction) => {
+        // ── A number typed by hand: reserve exactly it ────────────
+        if (typed !== null) {
+          const ledgerRef = db.collection(ALLOCATIONS_COLLECTION).doc(jobNumberLedgerId(typed));
+          if (await isTaken(db, transaction, ledgerRef, typed)) {
+            throw alreadyUsed(typed);
+          }
+          // create(), not set(): refused by the database if the row exists.
+          transaction.create(ledgerRef, {
+            jobNumber: typed,
+            typedByHand: true,
+            allocatedBy: uid,
+            allocatedAt: FieldValue.serverTimestamp(),
+          });
+          return { jobNumber: typed };
+        }
+
+        // ── The next number from the settings ─────────────────────
+        // ---- READS (all reads must precede all writes) ----
+        const settingsSnap = await transaction.get(settingsRef);
+        const settings = readSettings(settingsSnap.data());
+        if (!settings) {
+          throw new HttpsError('failed-precondition', NOT_SET_UP_MESSAGE);
+        }
+
+        const start = startPoint(settings, new Date());
+        for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
+          const sequence = start.sequence + attempt;
+          if (sequence > MAX_JOB_SEQUENCE) {
+            throw new HttpsError(
+              'resource-exhausted',
+              `Job numbers for this year are used up (${MAX_JOB_SEQUENCE}). An admin must adjust Job ID settings.`
+            );
+          }
+
+          const jobNumber = formatJobNumber({
+            organizationPrefix: settings.organizationPrefix,
+            jobTypePrefix: settings.jobTypePrefix,
+            year: start.year,
+            sequence,
+          });
+          const ledgerId = jobNumberLedgerId(jobNumber);
+          if (!isValidLedgerId(ledgerId)) {
+            throw new HttpsError(
+              'failed-precondition',
+              `Job ID settings produce "${jobNumber}", which cannot be recorded as a job number. ` +
+                'An admin must check the prefixes in Job ID settings.'
+            );
+          }
+          const ledgerRef = db.collection(ALLOCATIONS_COLLECTION).doc(ledgerId);
+
+          if (await isTaken(db, transaction, ledgerRef, jobNumber)) continue;
+
+          // ---- WRITES ----
+          // The ledger row is a create(): the database refuses it if the id
+          // already exists, and the whole transaction aborts.
+          transaction.create(ledgerRef, {
+            jobNumber,
+            year: start.year,
+            sequence,
+            allocatedBy: uid,
+            allocatedAt: FieldValue.serverTimestamp(),
+          });
+          // currentSequence is the NEXT number to use.
+          transaction.update(settingsRef, { currentYear: start.year, currentSequence: sequence + 1 });
+          return { jobNumber, year: start.year, sequence };
+        }
+
+        throw new HttpsError(
+          'resource-exhausted',
+          `None of the ${MAX_TRIES} job numbers from ${formatJobNumber({
+            organizationPrefix: settings.organizationPrefix,
+            jobTypePrefix: settings.jobTypePrefix,
+            year: start.year,
+            sequence: start.sequence,
+          })} is free. An admin must adjust Job ID settings.`
+        );
+      });
+    } catch (error: any) {
+      // Our own guards go through untouched.
+      if (error instanceof HttpsError) {
+        throw error;
+      }
+      // gRPC ALREADY_EXISTS (6) — the ledger refused a duplicate id.
+      if (error?.code === 6 || /ALREADY_EXISTS/i.test(String(error?.message))) {
+        logger.error('Job number allocation collided with an existing ledger entry', {
+          uid,
+          typed,
+          error: String(error?.message),
+        });
+        if (typed !== null) throw alreadyUsed(typed);
+        throw new HttpsError(
+          'aborted',
+          'Another job number was being issued at the same moment. No number was issued — please save again.'
+        );
+      }
+      // gRPC ABORTED (10) — still contended after the SDK's own retries.
+      if (error?.code === 10) {
+        logger.warn('Job number allocation gave up under contention', {
+          uid,
+          typed,
+          error: String(error?.message),
+        });
+        throw new HttpsError(
+          'aborted',
+          'Many job numbers were being issued at the same moment. No number was issued — please save again.'
+        );
+      }
+      logger.error('Job number allocation failed', {
+        uid,
+        typed,
+        error: error instanceof Error ? error.message : String(error),
+      });
+      throw new HttpsError('internal', 'Failed to allocate a job number.');
+    }
+
+    logger.info(`Issued job number ${issued.jobNumber} to ${uid}`, {
+      uid,
+      jobNumber: issued.jobNumber,
+      typedByHand: typed !== null,
+      ...(issued.sequence !== undefined ? { year: issued.year, sequence: issued.sequence } : {}),
+    });
+
+    return { jobNumber: issued.jobNumber };
+  }
+);
diff --git a/src/services/jobNumberService.ts b/src/services/jobNumberService.ts
new file mode 100644
index 0000000..b789c68
--- /dev/null
+++ b/src/services/jobNumberService.ts
@@ -0,0 +1,71 @@
+/**
+ * Job numbers (Phase 46C).
+ *
+ * The browser does NOT issue job numbers. Every new job's number comes from the
+ * `allocateJobNumber` Cloud Function, which records it in the
+ * `jobNumberAllocations` ledger in the same transaction that advances
+ * `system/jobIdSettings` — so two jobs can never be given the same number, and
+ * the counter moves for every user, not only admins (only admins may write
+ * `system/*`).
+ *
+ * A number typed by hand is reserved through the same function and the same
+ * ledger, so it cannot collide with an issued number, or with the same number
+ * typed by someone else at the same moment.
+ *
+ * What stays in the browser is the preview on the New Job form
+ * (`getNextJobId` in ./jobIdService), which is read-only.
+ */
+
+import { functions, httpsCallable } from './firebase';
+
+// Twin: the request/response types in functions/src/allocateJobNumber.ts.
+interface AllocateJobNumberRequest {
+  jobNumber?: string;
+}
+
+interface AllocateJobNumberResponse {
+  jobNumber: string;
+}
+
+/**
+ * Get a job number from the server.
+ *
+ * - No argument: the next number from Job ID settings.
+ * - A number typed by hand: that exact number, reserved for this job; rejects
+ *   with `functions/already-exists` ("Job number … is already used. …") when a
+ *   job or an earlier reservation already has it.
+ *
+ * Errors are allowed to propagate: the function's messages are written for a
+ * person to read (see `jobNumberErrorMessage`). There is deliberately no retry —
+ * a retry after a timeout could take a second number that is never used.
+ */
+export async function allocateJobNumber(typedJobNumber?: string): Promise<string> {
+  // Created here, not at module load: tests that mock ./firebase without the
+  // callable wiring still import this module (JobModal imports it).
+  const allocate = httpsCallable<AllocateJobNumberRequest, AllocateJobNumberResponse>(
+    functions,
+    'allocateJobNumber'
+  );
+  const { data } = await allocate(typedJobNumber === undefined ? {} : { jobNumber: typedJobNumber });
+  return data.jobNumber;
+}
+
+/**
+ * The message to show when `allocateJobNumber` fails.
+ *
+ * The function's own messages are written for a person to read and are shown
+ * as they are, without the " [409]"-style HTTP status the Functions SDK appends
+ * (`_errorForResponse` in @firebase/functions). An error that carries only its
+ * code — what the SDK reports for a network failure or an unreachable function
+ * ("internal [0]"), or a timeout ("deadline-exceeded") — gets a readable
+ * sentence instead.
+ */
+export function jobNumberErrorMessage(err: unknown): string {
+  const e = err as { code?: unknown; message?: unknown } | null;
+  const message = typeof e?.message === 'string' ? e.message.replace(/\s*\[\d+\]\s*$/, '').trim() : '';
+  const bareCode = typeof e?.code === 'string' ? e.code.replace(/^functions\//, '') : '';
+  if (!message || message === bareCode) {
+    return 'Could not get a job number from the server. Please try again.';
+  }
+  return message;
+}
diff --git a/src/services/__tests__/jobNumberMath.test.ts b/src/services/__tests__/jobNumberMath.test.ts
new file mode 100644
index 0000000..0822b3f
--- /dev/null
+++ b/src/services/__tests__/jobNumberMath.test.ts
@@ -0,0 +1,131 @@
+/**
+ * Job numbers (Phase 46C) — the numbering rules the allocateJobNumber Cloud
+ * Function uses, and agreement with the browser's preview.
+ *
+ * The cross-package import below is deliberate and is allowed ONLY in tests.
+ * Application code must not import across `src/` and `functions/` (they are
+ * separate packages that bundle separately) — which is exactly why the
+ * formatter is duplicated, and why the twin-agreement test below exists. Same
+ * arrangement as certificateNumberGeneratorService.test.ts.
+ */
+
+import { describe, it, expect, vi } from 'vitest';
+
+// The module under test — imported across packages, in a test only.
+import {
+  MAX_JOB_SEQUENCE,
+  formatJobNumber,
+  startPoint,
+  jobNumberLedgerId,
+  isValidLedgerId,
+} from '../../../functions/src/jobNumberMath';
+
+// jobIdService imports the Firebase wiring; formatJobId never touches it.
+vi.mock('../firebase', () => ({
+  db: {},
+  doc: vi.fn(),
+  getDoc: vi.fn(),
+  setDoc: vi.fn(),
+}));
+
+import { formatJobId } from '../jobIdService';
+
+describe('formatJobNumber — twin agreement with the browser preview (formatJobId)', () => {
+  const cases: Array<[string, string, number, number]> = [
+    ['CPN', 'CAL', 2025, 1],
+    ['CPN', 'CAL', 2026, 7],
+    ['SCS', 'CAL', 2026, 11],
+    ['SCS', 'CAL', 2026, 100],
+    ['SCS', 'CAL', 2026, 999],
+    ['A', 'B', 2000, 42],
+    ['ORGPREFIX1', 'TYPEPREF10', 2099, 500],
+    ['X1', 'Y2', 2100, 10],
+    // Above the cap both print the number in full; the function never issues it.
+    ['CPN', 'CAL', 2026, 1000],
+  ];
+
+  it.each(cases)('%s-%s, year %i, sequence %i', (organizationPrefix, jobTypePrefix, year, sequence) => {
+    const server = formatJobNumber({ organizationPrefix, jobTypePrefix, year, sequence });
+    const browser = formatJobId({
+      organizationPrefix,
+      jobTypePrefix,
+      currentYear: year,
+      currentSequence: sequence,
+      yearlyReset: true,
+    });
+    expect(server).toBe(browser);
+  });
+
+  it('pads the running number to three digits: 7 -> 007', () => {
+    expect(formatJobNumber({ organizationPrefix: 'CPN', jobTypePrefix: 'CAL', year: 2026, sequence: 7 })).toBe(
+      'CPN-CAL-26007'
+    );
+  });
+
+  it('caps a year at 999 numbers', () => {
+    expect(MAX_JOB_SEQUENCE).toBe(999);
+  });
+});
+
+describe('startPoint — where the search for a free number starts', () => {
+  // 31 Dec 2025 17:00 UTC is 1 Jan 2026 00:00 in Bangkok (UTC+7).
+  const lastSecondOf2025InBangkok = new Date(Date.UTC(2025, 11, 31, 16, 59, 59));
+  const firstSecondOf2026InBangkok = new Date(Date.UTC(2025, 11, 31, 17, 0, 0));
+
+  it('continues the stored counter within the same lab year', () => {
+    expect(
+      startPoint({ currentYear: 2025, currentSequence: 42, yearlyReset: true }, lastSecondOf2025InBangkok)
+    ).toEqual({ year: 2025, sequence: 42 });
+  });
+
+  it('rolls over to sequence 1 of the new year at Bangkok midnight on 1 January', () => {
+    expect(
+      startPoint({ currentYear: 2025, currentSequence: 42, yearlyReset: true }, firstSecondOf2026InBangkok)
+    ).toEqual({ year: 2026, sequence: 1 });
+  });
+
+  it('does not roll over when yearly reset is off', () => {
+    expect(
+      startPoint({ currentYear: 2025, currentSequence: 42, yearlyReset: false }, firstSecondOf2026InBangkok)
+    ).toEqual({ year: 2025, sequence: 42 });
+  });
+
+  it('a counter already on the new year continues', () => {
+    expect(
+      startPoint({ currentYear: 2026, currentSequence: 3, yearlyReset: true }, firstSecondOf2026InBangkok)
+    ).toEqual({ year: 2026, sequence: 3 });
+  });
+});
+
+describe('jobNumberLedgerId / isValidLedgerId — the ledger document id', () => {
+  it('is the number itself for every number the function generates', () => {
+    for (const n of ['CPN-CAL-26001', 'SCS-CAL-26999', 'A-B-00042']) {
+      expect(jobNumberLedgerId(n)).toBe(n);
+      expect(isValidLedgerId(jobNumberLedgerId(n))).toBe(true);
+    }
+  });
+
+  it("escapes '/' so a typed number like SCS/CAL/001 still gets a ledger row", () => {
+    expect(jobNumberLedgerId('SCS/CAL/001')).toBe('SCS%2FCAL%2F001');
+    expect(isValidLedgerId(jobNumberLedgerId('SCS/CAL/001'))).toBe(true);
+  });
+
+  it("escapes '%' first, so two different numbers never share an id", () => {
+    expect(jobNumberLedgerId('A/B')).toBe('A%2FB');
+    expect(jobNumberLedgerId('A%2FB')).toBe('A%252FB');
+    expect(jobNumberLedgerId('A/B')).not.toBe(jobNumberLedgerId('A%2FB'));
+  });
+
+  it('refuses ids Firestore cannot store', () => {
+    expect(isValidLedgerId('')).toBe(false);
+    expect(isValidLedgerId('.')).toBe(false);
+    expect(isValidLedgerId('..')).toBe(false);
+    expect(isValidLedgerId('__JOB__')).toBe(false);
+    expect(isValidLedgerId('a/b')).toBe(false);
+    expect(isValidLedgerId('x'.repeat(1501))).toBe(false);
+    expect(isValidLedgerId('x'.repeat(1500))).toBe(true);
+    // 500 Thai characters are 1,500 bytes of UTF-8; one more is too long.
+    expect(isValidLedgerId('ก'.repeat(500))).toBe(true);
+    expect(isValidLedgerId('ก'.repeat(501))).toBe(false);
+  });
+});
```
