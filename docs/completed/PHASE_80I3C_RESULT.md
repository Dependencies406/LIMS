# Phase 80I3C — RESULT: correction of an approved verification record

Date: 2026-11-23. Model: Claude Opus 5.5. Prompt: `docs/PHASE_80I3C_PROMPT_CORRECTION.md`.
Nothing deployed, committed or pushed; nothing written to Firebase; the emulator was not run.

## 1. Pre-work

```
git branch                -> * feature/trace-ui   (also: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                             feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                             recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 4cf4cb4
git worktree list         -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                             C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 216
node.exe processes        -> 34464 "C:\Program Files\nodejs\node.exe" ".../npm-cli.js" run dev
                             11000 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                             six @modelcontextprotocol/server-pdf processes (npx cache, not the project)
```

Working folder: `C:\Users\seela\Desktop\LIMS-New`. The dev server (vite, PID 11000) runs from
`C:\Users\seela\Desktop\LIMS-New\node_modules`; nothing runs from `LIMS-New-Backup` (the folder exists, nested in the
project; no process names it). The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.
All as expected.

## 2. Baseline

Change list since `docs/completed/PHASE_80I3B_RESULT.md` (LastWriteTime 2026-11-23 11:06:14): **empty**.

| run | test files | tests | failed | exit |
|---|---|---|---|---|
| vitest (clean baseline, original files) | 318 passed | 5809 passed | 0 | 0 |
| tsc --noEmit (original files) | | | | 0 |

Deviation (see §8.1): my first baseline run overlapped with my edits, so I ran the baseline again with the three
original files copied back (md5 checked) and the new test file outside `src/`. The numbers above are that clean run.
The overlapping run gave the same counts (318 / 5809 / 0 failed, exit 0).

## 3. The gate

- **1a** `firestore.rules`: 1497 lines, LF only (0 CR, 1497 LF), MD5 `91C9AE3B1FF88CFA5AB29B0C1032C140`. PASS.
- **1b** Lines :523, :525, :536, :573, :574, :589, :590, :597 are exactly the OLD lines of Task 2 (the edit script
  compared each line byte for byte before it changed anything); :568 is
  `          request.resource.data.updatedAt == request.time;` and :569 is `      }`, closing `isApproval`. PASS.
- **1c** Writers of `correctionReason` in `src/` (tests excluded), from a grep of `src/`:
  - `templateVerificationService.ts`: `draftDocument` (:675, :701; called by `createDraft` :778 with `null` and by
    `createCorrection` :826) and `setDraftText` (:950, `transaction.update(recordRef(id), { [field]: value, ... })`,
    reached for this field only through `setCorrectionReason` :961-962). The other hits are reads (:238, :262, :1289)
    or types.
  - `validationDossierService.ts` (:300-301, :436, :542-545) writes a `correctionReason`, but to the collection
    `recorderTemplateValidations` (`VALIDATION_DOSSIERS_COLLECTION`, :75), not `templateVerifications`.
  - A grep for `templateVerifications` / `TEMPLATE_VERIFICATIONS_COLLECTION` outside tests, `docs/`, `node_modules/`
    finds no writer other than `templateVerificationService.ts` (functions/ included: no hit).
  PASS: only `draftDocument` (create) and `setDraftText` write it to `templateVerifications`.

## 4. Files touched

| file | lines before -> after | LF | tracked |
|---|---|---|---|
| `firestore.rules` | 1497 -> 1510 | LF only (0 CR) | tracked (already ` M`) |
| `src/pages/TemplateVerificationPage.tsx` | 981 -> 1144 | LF only (0 CR) | untracked |
| `src/pages/TemplateVerificationCpConfirmation.tsx` | 372 -> 372 | LF only (0 CR) | untracked |
| `src/pages/__tests__/phase80i3cCorrection.test.tsx` | new, 702 lines | LF only (0 CR) | new |
| `docs/PHASE_80I3C_RESULT.md` | new | | new |

`firestore.rules` MD5 after: **`D1924881743D60A868B98C0E5CBE9D69`** (= the expected `d1924881743d60a868b98c0e5cbe9d69`).

The two page files are untracked, so their diffs below are `diff -u` of a copy taken before the first edit against
the file after the edits (not `git diff`). The rules diff is the same kind of diff (it also equals `git diff` of the
lines this phase changed, the file being already modified before this phase).

### 4.1 firestore.rules

```diff
--- firestore.rules (before, md5 91c9ae3b…)
+++ firestore.rules (after, md5 d1924881…)
@@ -520,9 +520,9 @@
       function isUnlockedDraftUpdate() {
         return resource.data.setsLockedAt == null && (
           changedKeys().hasOnly(['setsJson', 'setEdits', 'calculatorUsed', 'platformValidationReport',
-            'correctionReason', 'updatedAt', 'updatedBy']) ||
+            'updatedAt', 'updatedBy']) ||
           (changedKeys().hasOnly(['setsJson', 'setEdits', 'calculatorUsed', 'platformValidationReport',
-              'correctionReason', 'updatedAt', 'updatedBy', 'setsLockedAt', 'setsLockedBy', 'planJson']) &&
+              'updatedAt', 'updatedBy', 'setsLockedAt', 'setsLockedBy', 'planJson']) &&
             changedKeys().hasAll(['setsLockedAt', 'setsLockedBy', 'planJson']) &&
             request.resource.data.setsLockedAt == request.time &&
             request.resource.data.setsLockedBy == request.auth.uid &&
@@ -533,7 +533,7 @@
       function isLockedDraftUpdate() {
         return resource.data.setsLockedAt != null &&
           changedKeys().hasOnly(['sampleConfirmedAt', 'sampleConfirmedBy', 'calculatorUsed',
-            'platformValidationReport', 'correctionReason', 'status', 'preparedSignature', 'updatedAt', 'updatedBy']) &&
+            'platformValidationReport', 'status', 'preparedSignature', 'updatedAt', 'updatedBy']) &&
           confirmsSampleOnce() &&
           (staysDraft() || becomesPrepared());
       }
@@ -567,11 +567,22 @@
           request.resource.data.updatedBy == request.auth.uid &&
           request.resource.data.updatedAt == request.time;
       }
+      // V100 / V104: the reason of a correction draft, changed only by a holder of approve, until the preparer signs.
+      function isCorrectionReasonUpdate() {
+        return canApprove() &&
+          resource.data.status == 'draft' &&
+          resource.data.correctionNo >= 2 &&
+          changedKeys().hasOnly(['correctionReason', 'updatedAt', 'updatedBy']) &&
+          request.resource.data.correctionReason is string &&
+          request.resource.data.correctionReason.size() > 0 &&
+          request.resource.data.updatedBy == request.auth.uid &&
+          request.resource.data.updatedAt == request.time;
+      }
 
       // FR1
       allow read: if request.auth != null;
-      // FR2
-      allow create: if canPrepare() &&
+      // FR2; V99: a first verification by a holder of prepare, a correction by a holder of approve.
+      allow create: if
         request.resource.data.status == 'draft' &&
         request.resource.data.version is int &&
         request.resource.data.preparedSignature == null &&
@@ -586,15 +597,17 @@
         request.resource.data.updatedBy == request.auth.uid &&
         request.resource.data.createdAt == request.time &&
         request.resource.data.updatedAt == request.time &&
-        (isFirstVerification(request.resource.data) || isCorrection(request.resource.data));
-      // FR3 (a draft), FR4 (prepared -> approved); FR5: no other update.
+        ((canPrepare() && isFirstVerification(request.resource.data)) ||
+          (canApprove() && isCorrection(request.resource.data)));
+      // FR3 (a draft), FR4 (prepared -> approved), V104 (a correction's reason); FR5: no other update.
       allow update: if (canPrepare() &&
           resource.data.status == 'draft' &&
           request.resource.data.updatedBy == request.auth.uid &&
           request.resource.data.updatedAt == request.time &&
           keepsFrozenFields() &&
           (isUnlockedDraftUpdate() || isLockedDraftUpdate())) ||
-        isApproval();
+        isApproval() ||
+        isCorrectionReasonUpdate();
       // FR6
       allow delete: if canPrepare() && resource.data.status == 'draft';
```

### 4.2 TemplateVerificationCpConfirmation.tsx (header comment only)

```diff
--- TemplateVerificationCpConfirmation.tsx (before)
+++ TemplateVerificationCpConfirmation.tsx (after)
@@ -6,8 +6,8 @@
  * template's calculation inventory (and its template decimals) is correct per
  * the lab's Calibration Procedure (CP). TemplateVerificationPage.tsx shows this
  * section on a draft (after the preparer's part, whether or not the sets are
- * locked) and on a prepared record (under the "Prepared by" line), never on an
- * approved one.
+ * locked), on a prepared record (under the "Prepared by" line) and, read only,
+ * on an approved one (80I3B, V96).
  *
  *   - Every signed-in user sees the rows; the forms are there only for a
  *     holder of templateVerification.approve while the record is a draft or
```

### 4.3 TemplateVerificationPage.tsx

```diff
--- TemplateVerificationPage.tsx (before)
+++ TemplateVerificationPage.tsx (after)
@@ -16,6 +16,7 @@
  * no hand value names; after a draft delete that left photos behind, "Delete
  * leftover photos" removes them. Formula confirmation and approval are 80I3.
  * Phase 80I3 (V88-V90): the approver's formula confirmation against the CP is in TemplateVerificationCpConfirmation.tsx.
+ * Phase 80I3C (V99-V104): the Correction section and the read-only view of an older approved record.
  *
  * Every signed-in user may open the page (V69, not under AdminRoute); each
  * button works only for a user holding its permission, and says why when not.
@@ -90,6 +91,14 @@
     'Delete the calculator photos that no hand value names? Nobody should be entering a hand value on this draft right now.',
   keptEditsTitle: 'These edits were not saved',
   keptEditsLocked: 'The test data is locked, so they cannot be saved. The tables show the locked values.',
+  // 80I3C (V99-V104): the correction of an approved record.
+  reasonFirst: 'Write the reason for the correction first.',
+  correctionConfirm: (id: string) =>
+    `Start a correction of ${id}? A new verification draft is made from the same version, with new test data; ` +
+    `nothing is copied. ${id} stays in force until the correction is approved.`,
+  reasonUnchanged: 'The reason is unchanged.',
+  reasonFrozen: 'The reason is frozen: the preparer has signed.',
+  reasonApproverOnly: "Only a holder of the permission 'templateVerification.approve' can change the reason.",
 } as const;
 
 /** 4c: what Delete unused photos reports. */
@@ -229,6 +238,11 @@
   // 80I3B 2c: the confirmations the CP section loaded and the hand values the review section loaded (for the approval).
   const [cpConfirmations, setCpConfirmations] = useState<CpConfirmation[] | null>(null);
   const [reviewEntries, setReviewEntries] = useState<HandEntry[] | null>(null);
+  // 80I3C: the reason typed for a new correction; the reason being edited on a correction draft (null = the stored
+  // one, untouched); the id of the older approved record viewed read only (null = none).
+  const [correctionText, setCorrectionText] = useState('');
+  const [reasonText, setReasonText] = useState<string | null>(null);
+  const [viewedId, setViewedId] = useState<string | null>(null);
 
   const discardEdits = () => {
     setEditedSets(null);
@@ -298,6 +312,19 @@
     setCpConfirmations(null);
     setReviewEntries(null);
   }, [recordId]);
+  useEffect(() => {
+    setReasonText(null);
+  }, [recordId]);
+  // 80I3C (V102): an older APPROVED record viewed read only, found again in each load by its id; gone when it is
+  // no longer an approved record among the others.
+  const viewed = useMemo(
+    () => (viewedId === null ? null : others.find((r) => r.id === viewedId && r.status === 'approved') ?? null),
+    [others, viewedId],
+  );
+  const viewedSnapshot = useMemo(() => (viewed ? (JSON.parse(viewed.snapshotJson) as RecorderTemplate) : null), [viewed]);
+  /** V102: the APPROVED record of the template that corrects the given one, if any. */
+  const supersededBy = (id: string): TemplateVerification | null =>
+    loaded?.records.find((r) => r.status === 'approved' && r.supersedes === id) ?? null;
 
   const snapshot = useMemo(() => (record ? (JSON.parse(record.snapshotJson) as RecorderTemplate) : null), [record]);
   const storedSets = useMemo(() => (record ? (JSON.parse(record.setsJson) as MockInputSet[]) : []), [record]);
@@ -426,8 +453,30 @@
     run(TEXT.working, () => templateVerificationService.deleteUnnamedEvidence(id, uid), unusedPhotosDone);
   };
 
+  /** 80I3C (V99, V100, V101): a correction of the shown approved record, with its reason; asked first. */
+  const startCorrection = () => {
+    if (!record || !window.confirm(TEXT.correctionConfirm(record.id))) return;
+    const { version } = record;
+    const text = correctionText;
+    run(TEXT.generating, () => templateVerificationService.createCorrection(templateId, version, text, uid), 'Correction draft created.', {
+      onSuccess: () => setCorrectionText(''),
+    });
+  };
+
+  /** 80I3C (V100, V104): the reason of a correction draft, changed by a holder of approve. */
+  const saveReason = () => {
+    if (!record || reasonText === null) return;
+    const id = record.id;
+    const text = reasonText;
+    run(TEXT.working, () => templateVerificationService.setCorrectionReason(id, text, uid), 'Reason saved.', {
+      onSuccess: () => setReasonText(null),
+    });
+  };
+
   const busy = working !== null;
   const prepareReason = canPrepare ? null : noPermission(PREPARE);
+  const storedReason = record?.correctionReason ?? '';
+  const reasonBox = reasonText ?? storedReason;
 
   if (loading) return <div className="p-8 text-sm text-gray-400">Loading…</div>;
 
@@ -673,6 +722,65 @@
               </section>
             )}
 
+            {record !== null && (record.status === 'approved' || record.correctionNo >= 2) && (
+              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-3" aria-label="Correction">
+                <h2 className="text-sm font-semibold text-gray-900">Correction</h2>
+                {record.correctionNo >= 2 && (
+                  <div className="space-y-2">
+                    <CorrectionLine record={record} />
+                    {record.status === 'draft' && canApprove ? (
+                      <div className="space-y-2">
+                        <label className="block text-sm text-gray-700">
+                          Reason for the correction
+                          <textarea
+                            className="input text-sm w-full mt-1"
+                            rows={3}
+                            value={reasonBox}
+                            onChange={(e) => setReasonText(e.target.value)}
+                            disabled={busy}
+                          />
+                        </label>
+                        <Action
+                          label="Save reason"
+                          onClick={saveReason}
+                          busy={busy}
+                          reason={
+                            reasonBox.trim() === ''
+                              ? TEXT.reasonFirst
+                              : reasonBox.trim() === storedReason
+                                ? TEXT.reasonUnchanged
+                                : null
+                          }
+                        />
+                      </div>
+                    ) : (
+                      <p className="text-xs text-gray-500">{record.status === 'draft' ? TEXT.reasonApproverOnly : TEXT.reasonFrozen}</p>
+                    )}
+                  </div>
+                )}
+                {record.status === 'approved' && (
+                  <div className="space-y-2">
+                    <label className="block text-sm text-gray-700">
+                      Reason for the correction
+                      <textarea
+                        className="input text-sm w-full mt-1"
+                        rows={3}
+                        value={correctionText}
+                        onChange={(e) => setCorrectionText(e.target.value)}
+                        disabled={busy}
+                      />
+                    </label>
+                    <Action
+                      label="Start a correction"
+                      onClick={startCorrection}
+                      busy={busy}
+                      reason={!canApprove ? noPermission(APPROVE) : correctionText.trim() === '' ? TEXT.reasonFirst : null}
+                    />
+                  </div>
+                )}
+              </section>
+            )}
+
             {others.length > 0 && (
               <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
                 <h2 className="text-sm font-semibold text-gray-900">Other verification records of this template</h2>
@@ -680,20 +788,63 @@
                   <thead>
                     <tr className="text-left text-xs text-gray-500">
                       <th className="pr-6 font-medium">Record</th>
-                      <th className="font-medium">Status</th>
+                      <th className="pr-6 font-medium">Status</th>
+                      <th className="pr-6 font-medium">Note</th>
+                      <th className="font-medium">
+                        <span className="sr-only">View</span>
+                      </th>
                     </tr>
                   </thead>
                   <tbody>
-                    {others.map((r) => (
-                      <tr key={r.id}>
-                        <td className="pr-6 font-mono text-xs">{r.id}</td>
-                        <td className="uppercase text-xs">{r.status}</td>
-                      </tr>
-                    ))}
+                    {others.map((r) => {
+                      const by = supersededBy(r.id);
+                      return (
+                        <tr key={r.id}>
+                          <td className="pr-6 font-mono text-xs">{r.id}</td>
+                          <td className="pr-6 uppercase text-xs">{r.status}</td>
+                          <td className="pr-6 text-xs text-gray-600">{by ? `Superseded by ${by.id}` : ''}</td>
+                          <td className="py-0.5">
+                            {r.status === 'approved' && (
+                              <button type="button" className={SECONDARY} onClick={() => setViewedId(r.id)} disabled={busy}>
+                                Open
+                              </button>
+                            )}
+                          </td>
+                        </tr>
+                      );
+                    })}
                   </tbody>
                 </table>
               </section>
             )}
+
+            {viewed !== null && viewedSnapshot !== null && (
+              <section className="rounded-xl border border-gray-200 bg-white p-4 space-y-4" aria-label="Viewed record">
+                <div className="flex items-start justify-between gap-4 flex-wrap">
+                  <h2 className="text-sm font-semibold text-gray-900">{viewed.id} (read only)</h2>
+                  <button type="button" className={SECONDARY} onClick={() => setViewedId(null)} disabled={busy}>
+                    Close
+                  </button>
+                </div>
+                <SignedRecord record={viewed} />
+                {viewed.correctionNo >= 2 && <CorrectionLine record={viewed} />}
+                <ReviewSection
+                  key={`viewed-review-${viewed.id}`}
+                  record={viewed}
+                  template={viewedSnapshot}
+                  userName={userName}
+                  confirmations={null}
+                />
+                <CpConfirmationSection
+                  key={`viewed-cp-${viewed.id}`}
+                  record={viewed}
+                  template={viewedSnapshot}
+                  canApprove={false}
+                  uid={uid}
+                  userName={userName}
+                />
+              </section>
+            )}
           </>
         )}
       </div>
@@ -772,6 +923,18 @@
   );
 };
 
+/** 80I3C (V100): what a correction corrects, and its stored reason. */
+const CorrectionLine: React.FC<{ record: TemplateVerification }> = ({ record }) => (
+  <div className="space-y-1">
+    <p className="text-sm text-gray-700" data-testid="correction-line">
+      {`Correction ${record.correctionNo - 1} of v${record.version}: corrects ${record.supersedes ?? '(none stored)'}`}
+    </p>
+    <p className="text-sm text-gray-700 whitespace-pre-wrap" data-testid="correction-reason">
+      {`Reason: ${record.correctionReason ?? '(none stored)'}`}
+    </p>
+  </div>
+);
+
 const SetEditsList: React.FC<{
   edits: SetEdit[];
   template: RecorderTemplate;
```

What the page now does (Task 3b):
- **Correction** section (`aria-label="Correction"`), after the "Verification record" section and before the records
  table, only when the shown record is approved or `correctionNo >= 2`:
  - for a correction: "Correction <n-1> of v<version>: corrects <supersedes>" and "Reason: <stored reason>"
    (one text node each); a draft + approve held: the box "Reason for the correction" pre-filled with the stored
    reason and **Save reason** (reasonFirst when blank, reasonUnchanged when the trimmed text equals the stored
    reason) calling `setCorrectionReason(record.id, text, uid)` with 'Working...' and the toast 'Reason saved.';
    a draft without approve: `reasonApproverOnly`; prepared / approved: `reasonFrozen`.
  - for an approved record: an empty box "Reason for the correction" and **Start a correction**
    (`noPermission(APPROVE)` without approve, else `reasonFirst` while blank); on press `window.confirm(correctionConfirm(id))`,
    then `createCorrection(templateId, record.version, text, uid)` with 'Generating test data...' and the toast
    'Correction draft created.'; the box is cleared on success only.
- Records table: heading, id cell and status cell as before; a third column "Note" ("Superseded by <id>" when an
  APPROVED record of the template has `supersedes` = this id) and a fourth column (header text "View", screen readers
  only) with **Open** on approved rows only. Open / Close are disabled while an action runs.
- **Viewed record** section (`aria-label="Viewed record"`) after the table: "<id> (read only)", **Close**,
  `SignedRecord`, for a correction its corrects/reason lines, `ReviewSection` (key `viewed-review-<id>`, the viewed
  record's own snapshot, `confirmations={null}`, no `onEntriesLoaded`) and `CpConfirmationSection`
  (key `viewed-cp-<id>`, `canApprove={false}`, no `onConfirmationsChange`). State holds only the id; the record is found
  again in `others` after each load and the section disappears if it is no longer an approved record there.
- No new `role="status"`. `createCorrection` / `setCorrectionReason` are called only from the two presses.

## 5. Sentences and labels the page now writes

- TEXT constants: `reasonFirst` 'Write the reason for the correction first.'; `correctionConfirm(id)`
  'Start a correction of <id>? A new verification draft is made from the same version, with new test data; nothing is
  copied. <id> stays in force until the correction is approved.'; `reasonUnchanged` 'The reason is unchanged.';
  `reasonFrozen` 'The reason is frozen: the preparer has signed.'; `reasonApproverOnly` "Only a holder of the
  permission 'templateVerification.approve' can change the reason."
- Reused: `noPermission(APPROVE)` "You do not hold the permission 'templateVerification.approve'."; 'Generating test
  data...'; 'Working...'.
- Toasts: 'Correction draft created.', 'Reason saved.'
- Headings / lines: 'Correction'; 'Correction <n-1> of v<version>: corrects <id>'; 'Reason: <reason>' (or
  'Reason: (none stored)'); '<id> (read only)'; 'Superseded by <id>'; table headers 'Note' and 'View' (sr-only).
- Labels and buttons: 'Reason for the correction' (text area); 'Start a correction'; 'Save reason'; 'Open'; 'Close'.
- Region names: 'Correction', 'Viewed record'. Test ids: `correction-line`, `correction-reason`.

## 6. New tests

`src/pages/__tests__/phase80i3cCorrection.test.tsx`: 15 tests, all passing (alone: 15 / 15; and in the final suite).
Mocks, records and helpers copied from `phase80i3bReviewApprove.test.tsx` :1-390 with `createCorrection` and
`setCorrectionReason` added to its own SVC mock.

- a: with approve: disabled until a reason (blank and spaces-only refused); confirm asked with the exact sentence;
  `createCorrection(TID, 2, typed text, 'appr1')` once; new buttons disabled while it runs; toast; reload; the new draft
  `_v2_c2` shown with its line and its reason in the box; no "Superseded" while it is a draft
- b: without approve: disabled with the permission sentence, also after typing; never called
- c: confirm cancelled -> not called; a refusal -> the sentence in `action-error`, the typed reason kept
- d (×2): a draft / a prepared record with correctionNo 1 -> no Correction region
- e: correction draft, approve held: line, reason, box pre-filled; Save reason unchanged / spaces-only unchanged /
  blank / changed; `setCorrectionReason('<TID>_v2_c2', text, 'appr1')`; after the reload unchanged again
- e: correction draft, approve not held: read-only reason, approver-only sentence, no text box, no button, never called
- f (×2): prepared / approved correction: frozen, no Save reason (an approved correction still offers Start a correction)
- g: `_v2` + `_v2_c2` approved -> "Superseded by <TID>_v2_c2" on the `_v2` row, id cell exactly the id;
  `_v2` approved + `_v2_c2` draft -> no "Superseded"
- h: Open on `_v2`: Prepared by / Approved by, its review (stored conclusion) and CP section (57 rows), only View photo /
  Reload hand values / Close, no text box, no radio, no service write, no `role="status"`; Close removes it
- h: a viewed correction shows its corrects/reason lines; both Superseded notes in a `_v2` -> `_c2` -> `_c3` line
- h: approved row has Open; prepared and draft rows have none
- i: approved record, approve held: record region only View photo / Reload hand values; no reason box or Correction
  region inside it

No existing test file was changed.

## 7. Final checks

| check | result | exit |
|---|---|---|
| `npx vitest run --reporter=dot` | 319 test files passed / 5824 tests passed / 0 failed (baseline 318 / 5809 + the new file, 15 tests) | 0 |
| `npx tsc --noEmit` | | 0 |
| `npm run build` | built in 45.53s (the usual chunk-size warning only) | 0 |

## 8. Deviations and prompt errors

1. **Baseline overlapped with the edits (my error, corrected).** I started the baseline in the background and began
   editing while it ran, so its later test files could have loaded the edited page and rules. I then copied the
   three original files back (MD5 of each checked against the pre-edit copy), kept the new test file outside `src/`,
   and ran tsc + the whole suite again: 318 / 5809 / 0 failed, tsc 0 (§2). The edited files were copied back
   afterwards and their MD5s checked (`firestore.rules` = `D1924881…`).
2. **"Every new button ... disabled while busy, so :398 holds" — true, but the page is not "all buttons disabled"
   on an approved record.** :398 (phase80i1) runs with no record, and it still passes. On an approved record the
   review section's read buttons ("View photo" / "Reload hand values", 80I3B) stay enabled while an action runs; my
   first version of test a asserted every button disabled and failed on exactly that. Test a now checks that the
   new controls (Start a correction, its box, Open) are disabled and that the only enabled buttons are those read
   buttons. Not changed in the review section (out of scope; they change nothing).
3. **Prompt error: an existing test's title no longer describes the page.** `phase80i1TemplateVerificationPage.test.tsx`
   :613 is titled "records of other versions are listed (id, status) **without actions**", and its `_v1` record is
   **approved**, so the page now shows an Open button on that row. Its assertions (heading, id by exact text, the
   record heading) still pass unchanged, so I did not touch it; the prompt's facts list cited only the assertions.
   The planner may want to retitle it in a later phase.
4. The prompt's reason for distinct keys (80I3B §8.1) does not apply here: React compares keys among siblings only,
   and the viewed sections sit inside their own section, not beside the record section's. The keys are as asked
   anyway.
5. Small choices not spelled out by the prompt: the stored reason is shown as a "Reason: …" line in every case (also
   above the editable box); the fourth column header is a screen-reader-only "View"; both lines carry test ids.
6. Rules: applied by a script that checked each OLD line first; the result equals the planner's MD5, so no
   difference had to be found.

## 9. What the first live correction and 80J need

- **Deploy the rules before anyone presses Start a correction or Save reason** (R18 order in the prompt). Until
  then, an approver without prepare is refused by the live rules on create, and the reason change by an approver
  without prepare is refused too; with the live rules a preparer could still change the reason (V104 not enforced).
- The rules were not compiled or run here (no emulator); the first compile is at the deploy, which reports syntax
  errors.
- A correction draft's `createdBy` is the approver who started it. Deleting a correction draft stays with a holder of
  prepare (rules FR6); an approver who holds only approve cannot delete a correction they started by mistake.
- The page corrects only the latest published version's newest record; a record of an older version is only viewed.
- 80J: print `correctionReason` and `supersedes` of a correction, and "Superseded by" (an APPROVED record whose
  `supersedes` is the record's id; the page derives it from `listForTemplate`, nothing is stored on the older record).
- Nothing is copied from the corrected record (V92): the correction gets new sets, steps, hand values and CP
  confirmations.

## 10. Files read beyond the list

- `TemplateVerificationPage.tsx` read whole (981 lines) instead of the listed ranges, to place the edits without
  guessing.
- `TemplateVerificationReview.tsx` :245-365 and `TemplateVerificationCpConfirmation.tsx` :135-155 (slightly wider
  than listed).
- `templateVerificationService.ts` :225-270 (the grep hit :238 for gate 1c), :405-416, :780-831, :930-965.
- `validationDossierService.ts`: only the collection constants (grep), for gate 1c.
- Greps: `correctionReason` in `src/` (gate 1c); `templateVerifications` outside tests (gate 1c); test files reading
  `firestore.rules` (to judge the overlapping baseline, §8.1); words such as Correction / Reason / textbox in the four
  existing page tests (to keep them passing).
- `phase80i1TemplateVerificationPage.test.tsx` :385-404 and :595-633.
