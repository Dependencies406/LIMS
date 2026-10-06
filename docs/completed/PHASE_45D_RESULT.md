# Phase 45D — Result: DONE (Tasks 1–5), with one owner-approved gate exception

Date: 2026-09-30 · Model: Claude Opus 5.5

## Run history

1. **First run STOPPED at Task 1b.** `rejectRegistration(` had an extra hit the prompt did
   not list: `src/services/equipmentService.ts:261`. No code was changed.
2. **Owner decision (2026-09-30, in chat):** "Proceed, ignore it". Treat the legacy definition
   as an allowed extra hit and leave it untouched. Tasks 2–5 were then done as written.

## Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  3158461 [feature/trace-ui]` |
| `git status` (before) | modified: RetirementPage.tsx, UsageLogHistoryPage.tsx, referenceStandardOptions.ts, referenceStandardVariables.ts; untracked: this prompt, docs/completed/PHASE_45B_*/45C_*, retirementNotes.test.ts, referenceStandardStatusWarning.test.ts (expected 45B/45C work) |
| `git log --oneline -3` | 3158461 Phase 45A…, f7ea8af docs: move…, 2bd2494 checkpoint: Phases 38-44… |
| Dev server | PID 7936 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent 11612 `npm run dev`), the main project directory. Confirmed after the edits: the dev server serves the edited modules (see Verification). |

Nothing was committed, stashed, restored or cleaned. No stored data was touched.

## Task 1 — Baseline + caller check

- Before: `npx vitest run` **96 files / 2031 tests** passed. `npx tsc --noEmit` clean.
- `rejectRegistration(` in `src/`:

| Hit | What it is |
|---|---|
| `src/services/equipmentControlService.ts:307` (now :313) | service definition (rewritten) |
| `src/hooks/useEquipment.tsx:42-43` | hook wrapper. `equipmentService` is an alias of `equipmentControlService` (:6) |
| `src/pages/equipment/EquipmentDashboardPage.tsx:111` | `handleReject` (:108). Button shown only when `isAdmin && eq.status === 'pending'` (:366) |
| `src/services/equipmentService.ts:261` | **not in the prompt's list.** A legacy definition on the old `equipment` collection. It has no callers: its only importer, `ServiceRequestModal.tsx:6`, never calls it. **Owner approved ignoring it.** Left untouched. |

The dashboard's Reject button is the only real caller of the rewritten function.

## Task 2 — Reject removes everything the registration created

`equipmentControlService.rejectRegistration(id)` now does the following, in order:
1. `getDoc(equipmentControl/{id})`. If missing, it returns. If the raw stored `data.status !== 'pending'`, it throws
   `Error('Only a pending registration can be rejected')` before any delete.
2. `documents`: for each doc with `storagePath`, it runs `deleteObject(storageRef(storage, path))`
   in a try/catch with `console.warn`, then deletes the doc.
3. It deletes every doc in `usageLogs`, `calibrationEvents`, `conversionEquations`, `constants`.
4. It deletes `equipmentControl/{id}` last.

Subcollections are listed with `getDocs(query(collection(...)))`. That works with the real SDK
and with the fake, whose `getDocs` needs a QueryRef.

## Task 3 — Overview

- a. `mapEquipment` adds `calibrationPoints` (the stored array only if **every** element is a finite
  number, else `undefined`) and `calibrationUnit` (string, else `undefined`). Nothing else changed.
- b. OverviewTab save sends `calibrationPoints: parsedPoints` (`[]` when cleared) and
  `calibrationUnit: form.calibrationUnit?.trim() ?? ''`, so clearing is now saved.
- c. Usage Criteria: added an edit field after Usage Range, a display row after Usage Range's, and
  `usageCriteria: form.usageCriteria` in the payload after `usageRange`.

## Task 4 — Wizard Step 2

- The message now reads: "Verification complete. Continue to Step 3. After you submit, the
  registration waits for manager approval."
- Removed the External Provider NAME box and `externalProvider` from `VerifState` and its initial
  state. The Step 3 boolean `externalProvider` (after the edit: `RegState` :269,
  `externalProvider: isExternal` :308, submit :709) is untouched. Nothing read
  `verif.externalProvider`: the only reads of `verif` are `verificationFile`/`certFile` (:719-720).

## Tests

| | Files | Tests |
|---|---|---|
| Before | 96 | 2031 |
| After | **97** | **2041** |

`npx tsc --noEmit`: **clean** (exit 0) after the changes. No existing test was modified.

New `src/services/__tests__/equipmentReject.test.ts` (10 tests). It mocks `../firebase` with
`createFakeFirestore()` spread plus `storage: {}`, `storageRef`, `deleteObject` stubs defined in
the test file via `vi.hoisted`. `fakeFirestore.ts` is not edited.

`rejectRegistration`:
1. pending + 2 documents (with storagePath) + one doc in each other subcollection → all removed,
   top doc removed, `deleteObject` called exactly once per storagePath (paths asserted)
2. a document without storagePath → no Storage call, doc still deleted
3. a failing `deleteObject` → still resolves, all Firestore records removed, warn logged per failure
4. status `'active'` → throws, store byte-for-byte unchanged, no Storage call
5. stored `'active'` with a past due date (derived `overdue`) → still refused (proves the STORED status is checked)
6. missing equipment → resolves, nothing deleted
7. a DIFFERENT equipment's doc, subcollections and files are untouched, including one whose ID
   shares the prefix (`CAL-F-0011` vs `CAL-F-001`)

Task 3a read-back (through the real `getEquipmentById` / `updateEquipment`):

8. saved `[500,1000,2000]` / `'kN'` read back
9. missing or malformed values (`[1,'2',3]`, `'x'`, `5`, `null`) → `undefined`
10. clearing with `[]` / `''` is saved and reads back empty (the fake rejects `undefined`, so this also proves no `undefined` is sent)

## `git diff` of changed source files

```diff
--- a/src/services/equipmentControlService.ts
+++ b/src/services/equipmentControlService.ts
@@ -62,6 +62,12 @@ function mapEquipment(id: string, data: Record<string, unknown>): EquipmentRecor
     requiresCalibration,
     calibrationInterval: data.calibrationInterval as number | undefined,
     calibrationProcedure: data.calibrationProcedure as string | undefined,
+    calibrationPoints:
+      Array.isArray(data.calibrationPoints) &&
+      data.calibrationPoints.every((p) => typeof p === 'number' && Number.isFinite(p))
+        ? (data.calibrationPoints as number[])
+        : undefined,
+    calibrationUnit: typeof data.calibrationUnit === 'string' ? data.calibrationUnit : undefined,
     externalProvider: Boolean(data.externalProvider),
     isReferenceStandard: Boolean(data.isReferenceStandard),
     capacity: data.capacity as string | undefined,
@@ -305,6 +311,38 @@ export const equipmentControlService = {
   },
 
   async rejectRegistration(id: string): Promise<void> {
+    const snap = await getDoc(doc(db, 'equipmentControl', id));
+    if (!snap.exists()) return;
+    // Check the STORED status, not the derived one — only an unapproved
+    // registration may be removed, and nothing is deleted otherwise.
+    const data = snap.data() as Record<string, unknown>;
+    if (data.status !== 'pending') {
+      throw new Error('Only a pending registration can be rejected');
+    }
+
+    // Firestore does not cascade: remove attached files and every subcollection
+    // doc so a later registration reusing this ID does not inherit them.
+    const docsSnap = await getDocs(query(collection(db, 'equipmentControl', id, 'documents')));
+    for (const d of docsSnap.docs) {
+      const storagePath = d.data().storagePath as string | undefined;
+      if (storagePath) {
+        try {
+          await deleteObject(storageRef(storage, storagePath));
+        } catch (err) {
+          // Log but don't throw — the Firestore records must still be removed
+          console.warn('Storage delete failed (file may already be removed):', err);
+        }
+      }
+      await deleteDoc(doc(db, 'equipmentControl', id, 'documents', d.id));
+    }
+
+    for (const sub of ['usageLogs', 'calibrationEvents', 'conversionEquations', 'constants']) {
+      const subSnap = await getDocs(query(collection(db, 'equipmentControl', id, sub)));
+      for (const d of subSnap.docs) {
+        await deleteDoc(doc(db, 'equipmentControl', id, sub, d.id));
+      }
+    }
+
     await deleteDoc(doc(db, 'equipmentControl', id));
   },
 
--- a/src/pages/equipment/EquipmentDetailPage.tsx
+++ b/src/pages/equipment/EquipmentDetailPage.tsx
@@ -263,6 +263,7 @@ function OverviewTab({
         serialNumber: form.serialNumber,
         capacity: form.capacity,
         usageRange: form.usageRange,
+        usageCriteria: form.usageCriteria,
         location: form.location,
         custodian: form.custodian,
         custodianName: form.custodianName,
@@ -273,8 +274,9 @@ function OverviewTab({
         isReferenceStandard: form.isReferenceStandard ?? false,
         calibrationInterval: form.calibrationInterval,
         calibrationProcedure: form.calibrationProcedure,
-        calibrationPoints: parsedPoints.length > 0 ? parsedPoints : undefined,
-        calibrationUnit: form.calibrationUnit?.trim() || undefined,
+        // Sent even when empty so that clearing the field is saved
+        calibrationPoints: parsedPoints,
+        calibrationUnit: form.calibrationUnit?.trim() ?? '',
         lastCalibrationDate: form.lastCalibrationDate,
         nextCalibrationDate: form.nextCalibrationDate,
         status: recalculatedStatus,
@@ -302,6 +304,7 @@ function OverviewTab({
               { key: 'serialNumber', label: 'Serial Number' },
               { key: 'capacity', label: 'Capacity' },
               { key: 'usageRange', label: 'Usage Range' },
+              { key: 'usageCriteria', label: 'Usage Criteria' },
             ].map(({ key, label }) => (
@@ -549,6 +552,7 @@ function OverviewTab({
           <FieldRow label="Serial Number" value={eq.serialNumber} mono />
           {eq.capacity && <FieldRow label="Capacity" value={eq.capacity} />}
           {eq.usageRange && <FieldRow label="Usage Range" value={eq.usageRange} />}
+          {eq.usageCriteria && <FieldRow label="Usage Criteria" value={eq.usageCriteria} />}
         </div>
 
--- a/src/pages/equipment/RegistrationWizardPage.tsx
+++ b/src/pages/equipment/RegistrationWizardPage.tsx
@@ -147,7 +147,6 @@
 interface VerifState {
   verificationResult: 'pass' | 'fail' | '';
-  externalProvider: string;
   verificationFile: File | null;
@@ -161,7 +160,6 @@ function Step2Verification({
     verificationResult: '',
-    externalProvider: '',
     verificationFile: null,
@@ -225,24 +223,11 @@ function Step2Verification({
         </div>
-
-        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
-          <label className="block text-sm font-medium text-gray-700 mb-2">
-            External Provider (if applicable)
-          </label>
-          <input
-            type="text"
-            value={state.externalProvider}
-            onChange={(e) => setState((s) => ({ ...s, externalProvider: e.target.value }))}
-            placeholder="e.g. National Institute of Metrology"
-            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
-          />
-        </div>
       </div>
@@
-          Verification complete. Your registration will be submitted for manager approval. Step 3 (Registration Detail) will unlock once a manager approves.
+          Verification complete. Continue to Step 3. After you submit, the registration waits for manager approval.
```

Diffstat: equipmentControlService.ts +38, EquipmentDetailPage.tsx +6/−2, RegistrationWizardPage.tsx +1/−16.

## Files changed by this phase

- `src/services/equipmentControlService.ts` (mapEquipment, rejectRegistration only)
- `src/pages/equipment/EquipmentDetailPage.tsx` (OverviewTab only)
- `src/pages/equipment/RegistrationWizardPage.tsx` (Step2Verification only)
- `src/services/__tests__/equipmentReject.test.ts` (new)
- `docs/PHASE_45D_RESULT.md` (this file)

Not touched: firestore.rules, storage.rules, fakeFirestore.ts, the hook, the dashboard,
`equipmentService.ts`, any existing test, any stored data. The other modified/untracked files in
`git status` are the pre-existing 45B/45C work.

## Verification in the running app

The app requires a real Firebase sign-in, so the pages were **not** clicked through. Instead,
the running dev server (`localhost:5173`) was asked for the three edited modules. All returned
HTTP 200 compiled output. The Wizard contains the new text and neither the old text nor the
External Provider box. The detail page contains "Usage Criteria". The service contains the
pending guard. **Still to check by the owner:** Done-when items 2–4 in the signed-in app.
Check item 4 only on a registration you really mean to reject.

## Fact check (actual line numbers, read BEFORE editing)

| # | Claim | Actual | Verdict |
|---|---|---|---|
| 1 | rejectRegistration :307-309, only `deleteDoc` | :307-309 | ✔ |
| 1 | "The Wizard uploads files first" | `createEquipment` at :710, uploads **after** at :741 (loop :739-745, errors swallowed) | ⚠ wording (bug still real) |
| 1 | uploadDocument → Storage + documents subcollection | path :472, addDoc :495-498 | ✔ |
| 1 | subcollections in firestore.rules near :478-500 | :478-500 (usageLogs :481, calibrationEvents :485, documents :489, conversionEquations :493, constants :497). Any signed-in user may delete; storage.rules allows `equipmentControl/{id}/**` | ✔ |
| 1 | deleteDocument Storage pattern | :514-533 | ✔ |
| 1 | handleReject near :108; pending-only near :365 | :108; :366 | ✔ |
| 2 | mapEquipment near :40-80 lacks calibrationPoints/Unit | :40-80 | ✔ |
| 2 | display :618-627, edit init :207-209, :486, save :276-277 | same | ✔ |
| 2 | (extra) | `EquipmentInput` (:142-167) has no calibrationPoints/Unit. They reach Firestore only via `updateEquipment(id, data as any)` (EquipmentDetailPage.tsx:2822) | note |
| 3 | usageCriteria mapped; export :319 | mapEquipment :69; equipmentExportService.ts:319 | ✔ |
| 3 | pattern: edit :303-304, display :550-551, payload :264-265 | same (Usage Range display :551) | ✔ |
| 4 | text :245; Next goes straight to Step 3 | :245; `setVerif(v); setStep(3)` at :780 | ✔ |
| 5 | box :229-240, VerifState :150, init :164; Step 3 boolean :284, :323, :724 | same | ✔ |
| 6 | fake supports nested getDocs/deleteDoc, no Storage | ✔. `getDocs` (:102) needs a QueryRef, not a bare collection | ✔ (caveat) |

Line numbers after the edits: `mapEquipment` :40-86, `rejectRegistration` :313-347; OverviewTab
save payload :258-284, edit field list :301-307 (Usage Criteria :307), Usage Criteria display
:555; Wizard Step2Verification :154-251, message :230.

## Things in this prompt that proved wrong

1. **Task 1b expected-hit list was incomplete**: it missed the legacy, uncalled
   `equipmentService.ts:261` definition. This tripped the gate. The owner approved proceeding.
2. **Fact 1 wording**: the Wizard creates the equipment doc first and uploads afterwards; it does
   not "upload files first".

## Notes for the owner

- **Stored status required.** Reject now needs the stored `status` field to be exactly
  `'pending'`. A (legacy) doc with **no** `status` field shows as "pending" on the dashboard,
  because `mapEquipment` defaults it, so it would show a Reject button. Rejecting it now fails
  with "Only a pending registration can be rejected" and deletes nothing. Every doc created by
  `createEquipment` stores `status: 'pending'`, so new registrations are unaffected. This is the
  safe direction, and was left as the prompt specified.
- **Old orphans stay.** Orphans left by rejections before this change are still in
  Firestore/Storage. No clean-up was done, per the constraints.
- **Unused legacy copy.** `equipmentService.ts` `rejectRegistration` is still dead code. A
  follow-up could delete it so the next caller check is clean.
