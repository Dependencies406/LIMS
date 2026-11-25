# Phase 80H2 RESULT: evidence photos of the template verification (Storage, no screen)

Model: Claude Opus 5.5. Date: 2026-11-18. Prompt: `docs/PHASE_80H2_PROMPT_VERIFICATION_EVIDENCE.md`.

Summary:
- **Gate (Task 1): passed.**
  - Both SHA-256 digests are correct.
  - Force has 76 numeric and 27 text steps.
- **One STOP, at Task 4.** After the two allowed edits e1 / e2, one 80H test failed. Its `toEqual` of entry s19_2
  lists every HandEntry field, and HandEntry now has `evidence`.
  - The owner ruled **A** in the session: add one `evidence` line to that `toEqual`. This is edit kind **e3**.
  - All 32 80H tests then pass.
- New tests: 15, all passing.
- Final checks:
  - Full suite, two runs: 305 files / 5524 tests, 0 failed in each. Each exited 1 only because of the known vitest
    worker RPC timeout ("Timeout calling onTaskUpdate", no test named).
  - tsc exit 0; build exit 0.
- Rules: NOT deployed, NOT compiled. No firebase CLI command was run. Nothing was committed.

---

## 1. Pre-work

Every git command was run with `$env:GIT_OPTIONAL_LOCKS = "0"`.

```
git branch                 -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b,
                              feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
                              feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 4cf4cb4
git worktree list          -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                              C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 172   (as expected: 171 after 80H + this prompt file)
node.exe processes         -> none
netstat :5173              -> nothing listening (the only matches were ports 51732 on 127.0.0.1)
```

**Dev server:** none was running, so nothing serves the project.

**LIMS-New-Backup:** the folder exists (`C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`). No node process ran
at all, so nothing ran from it.

**Worktree:** the worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.

## 2. Baseline (carried)

```
$since = (Get-Item docs\completed\PHASE_80H_RESULT.md).LastWriteTime   -> 18-Nov-26 14:08:44
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { ... -gt $since }   -> (empty)
```

HEAD is 4cf4cb4 and the list is empty. So the suite was not run at the start, and the baseline stays at 80H's:
304 files / 5509 tests / 0 failed; tsc exit 0.

**Scratch copies:** before any edit, the five files were copied to
`C:\Users\seela\AppData\Local\Temp\phase80h2-before\` (outside the repo):
- `templateVerification.ts`
- `templateVerificationService.ts`
- `firestore.rules`
- `storage.rules`
- `phase80hVerificationService.test.ts`

## 3. Files

### 3.1 Created and changed (line counts read with `[IO.File]::ReadAllLines`)

| File | Status | Lines before -> after | `git diff --no-index --stat` |
|---|---|---|---|
| `src/services/templateVerification/verificationEvidence.ts` | new | 81 | - |
| `src/types/templateVerification.ts` | edited | 147 -> 163 | 17 insertions, 1 deletion |
| `src/services/templateVerificationService.ts` | edited | 1214 -> 1464 | 306 insertions, 56 deletions |
| `firestore.rules` | edited (entries create rule only) | 1477 -> 1497 | 20 insertions, 0 deletions |
| `storage.rules` | edited (one new block only) | 101 -> 144 | 43 insertions, 0 deletions |
| `src/services/__tests__/fakeStorage.ts` | new | 152 | - |
| `src/services/__tests__/phase80h2VerificationEvidence.test.ts` | new | 596 | - |
| `src/services/__tests__/phase80hVerificationService.test.ts` | edited (e1, e2, e3) | 892 -> 917 | 45 insertions, 20 deletions |
| `docs/PHASE_80H2_RESULT.md` | new | this file | - |

**Not touched:**
- `src/services/firebase.ts`, `verificationRecord.ts`, `samplePlan.ts`;
- the 80F / 80G / 80G2 files and `phase80hVerificationRecord.test.ts`;
- any screen, and `fakeFirestore.ts`. The failed-transaction hook lives in the new test's own mock wrapper.

### 3.2 `src/types/templateVerification.ts` (full diff)

```diff
@@ -3,7 +3,9 @@
  * Phase 80H - the stored shape of a template verification by the new process
  * (owner rulings V43, V46-V55; ADR-018 D11 storage pattern). No screen uses it
- * yet (80I), no evidence files (80H2), no report (80J).
+ * yet (80I), no report (80J). Evidence photos (80H2, V57-V60) are in Firebase
+ * Storage under templateVerifications/{id}/evidence/{entryId}; the entry names
+ * its photo (HandEntry.evidence).
@@ -97,6 +99,18 @@ export const ACCEPTANCE_CRITERION = {
+/** The calculator photo of one hand value (Phase 80H2, V57-V59), as the entry names it. */
+export interface VerificationEvidence {
+  /** templateVerifications/{id}/evidence/{entryId} in Firebase Storage. */
+  path: string;
+  /** `${entryId}.png` or `${entryId}.jpg`. */
+  fileName: string;
+  contentType: 'image/png' | 'image/jpeg';
+  bytes: number;
+  /** 64 uppercase hex of the stored bytes. */
+  sha256: string;
+}
+
 /** templateVerifications/{id}/entries/{entryId}, entryId = `s${stepNo}_${n}`. */
 export interface HandEntry {
@@ -112,4 +126,6 @@ export interface HandEntry {
   /** serverTimestamp. */
   enteredAt: Date;
+  /** The calculator photo; null = no photo (allowed only for a text step, V58). */
+  evidence: VerificationEvidence | null;
 }
```

### 3.3 `firestore.rules` (full diff; 20 lines added, 0 changed or removed)

```diff
@@ -604,9 +604,29 @@ service cloud.firestore {
           let record = getAfter(/databases/$(database)/documents/templateVerifications/$(verificationId)).data;
           return record.status == 'draft' && record.setsLockedAt != null && record.sampleConfirmedAt != null;
         }
+        // Phase 80H2 (V57-V59): the calculator photo the entry names. `evidence` must be present (checked
+        // with `in`; reading a missing field would also be an error, which denies). It is null (no photo:
+        // the service refuses that for a numeric step, which these rules cannot tell), or a map of exactly
+        // the five keys naming templateVerifications/{verificationId}/evidence/{entryId} in Storage.
+        function hasEvidenceField(data) {
+          return 'evidence' in data && (data.evidence == null ||
+            (data.evidence is map &&
+             data.evidence.keys().hasOnly(['path', 'fileName', 'contentType', 'bytes', 'sha256']) &&
+             data.evidence.keys().hasAll(['path', 'fileName', 'contentType', 'bytes', 'sha256']) &&
+             data.evidence.path == 'templateVerifications/' + verificationId + '/evidence/' + entryId &&
+             data.evidence.contentType in ['image/png', 'image/jpeg'] &&
+             ((data.evidence.contentType == 'image/png' && data.evidence.fileName == entryId + '.png') ||
+              (data.evidence.contentType == 'image/jpeg' && data.evidence.fileName == entryId + '.jpg')) &&
+             data.evidence.bytes is int &&
+             data.evidence.bytes >= 1 &&
+             data.evidence.bytes <= 10485760 &&
+             data.evidence.sha256 is string &&
+             data.evidence.sha256.matches('^[0-9A-F]{64}$')));
+        }
         allow read: if request.auth != null;
         allow create: if canPrepare() &&
           isLockedConfirmedDraft() &&
+          hasEvidenceField(request.resource.data) &&
           request.resource.data.enteredBy == request.auth.uid &&
```

### 3.4 `storage.rules` (full diff; 43 lines added before the default deny, 0 changed)

```diff
@@ -93,6 +93,49 @@ service firebase.storage {
         firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin';
     }
 
+    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60) - one photo per hand
+    // value (an entry or a correction), PNG or JPEG of 1 byte to 10 MiB, stored as given with its SHA-256
+    // as custom metadata. Written by a preparer while the draft is locked and its sample confirmed, and
+    // only until the entry it proves exists, so a photo never changes once its hand value is stored.
+    // Deleted by an Admin at any time (V16), or by a preparer when the record is gone (deleteDraft, V60)
+    // or when the draft has no entry for it (a failed submission). The role and permission are read from
+    // Firestore and fail CLOSED as firestore.rules templateVerifications does. Only the service checks
+    // that a numeric step has a photo, that the SHA-256 is of the stored bytes, and the stored size.
+    match /templateVerifications/{verificationId}/evidence/{entryId} {
+      function callerRole() {
+        return firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role;
+      }
+      function callerHasPermission(action) {
+        let role = callerRole();
+        return firestore.exists(/databases/(default)/documents/roles/$(role)) &&
+          action in firestore.get(/databases/(default)/documents/roles/$(role)).data.permissions;
+      }
+      function canPrepare() {
+        return request.auth != null && callerHasPermission('templateVerification.prepare');
+      }
+      function isLockedConfirmedDraft() {
+        let record = firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data;
+        return record.status == 'draft' && record.setsLockedAt != null && record.sampleConfirmedAt != null;
+      }
+      allow read: if request.auth != null;
+      allow create, update: if canPrepare() &&
+        entryId.matches('^s[1-9][0-9]*_[1-9][0-9]*$') &&
+        firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) &&
+        isLockedConfirmedDraft() &&
+        !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)) &&
+        request.resource.size >= 1 &&
+        request.resource.size <= 10 * 1024 * 1024 &&
+        request.resource.contentType in ['image/png', 'image/jpeg'] &&
+        request.resource.metadata.sha256 is string &&
+        request.resource.metadata.sha256.matches('^[0-9A-F]{64}$');
+      allow delete: if request.auth != null && (
+        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
+        (canPrepare() && (
+          !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) ||
+          (firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data.status == 'draft' &&
+            !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId))))));
+    }
+
     // Default: deny everything else
```

### 3.5 `src/services/templateVerificationService.ts` (the changed functions)

The full `git diff --no-index` has 470 lines. The hunks, in order:

1. **Header comment.** "no evidence files (80H2)" is removed, and an EVIDENCE paragraph is added (see 9.2-3).
2. **Imports:**
   - `storage, storageRef, uploadBytesResumable, deleteObject` from `./firebase`;
   - `listAll` from `'firebase/storage'`;
   - the type `VerificationEvidence`;
   - the evidence module.
3. **`documentToEntry`.** `enteredAt` is read before the return, so the 80H reasons keep their order.
   `evidence: documentToEvidence(...)` is added. `documentToEvidence`, `EVIDENCE_KEYS` and `SHA256_PATTERN` are new.
4. **New helpers before `submitEntry`:**
   - `stepEntriesNow` (the pre-read of a chain);
   - `checkedEntryPlan` / `checkedCorrectionPlan`: 80H's transaction checks moved word for word into a function,
     used for both the pre-check and the transaction;
   - `checkedPhoto`, `photoRemoval`, `storePhoto`, `withPhotoRemoved`.
5. **`submitEntry` and `submitCorrection`:**
   - the new last parameter;
   - the pre-check with `getDoc`;
   - the evidence checks, then the upload;
   - the 80H transaction plus the `evidence` field. The correction also gets the "meanwhile" check.
   - try/catch that removes the photo.
6. **`signPrepared`.**
   - The chains are read with `stepEntries` instead of the `s{k}_1` gets.
   - `missing` is computed from the chains, with the same sentence as before.
   - The photo check follows. Its doc comment was updated.
7. **`deleteDraft`.** The transaction is unchanged. The photo deletion is added after it.
   `deleteEvidenceFiles` and `deleteLeftoverEvidence` are new.
8. **Export object:** `deleteLeftoverEvidence` is added.

No other function, refusal sentence or formatting changed. The diff was read hunk by hunk to confirm this.
The diff is kept at
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\a7e545e4-db52-4735-a44c-e0338f0771be\scratchpad\d_service.txt`;
the planner can regenerate it with
`git diff --no-index "$env:TEMP\phase80h2-before\templateVerificationService.ts" src/services/templateVerificationService.ts`.

### 3.6 Files newer than the prompt, outside docs/

```
$since = (Get-Item docs\PHASE_80H2_PROMPT_VERIFICATION_EVIDENCE.md).LastWriteTime   -> 11/18/2026 17:02:41
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
src/services/__tests__/fakeStorage.ts
src/services/__tests__/phase80h2VerificationEvidence.test.ts
src/services/__tests__/phase80hVerificationService.test.ts
src/services/templateVerification/verificationEvidence.ts
src/services/templateVerificationService.ts
src/types/templateVerification.ts
firestore.rules
storage.rules
```

These are exactly the eight allowed files (the ninth is this RESULT, in docs/).

**`git status --short` after the phase: 176 lines.** That is 172 plus four new lines:
- ` M storage.rules`
- `?? docs/PHASE_80H2_RESULT.md`
- `?? src/services/__tests__/fakeStorage.ts`
- `?? src/services/__tests__/phase80h2VerificationEvidence.test.ts`

The other files are covered by lines that were already there:
- `verificationEvidence.ts` is inside the untracked `src/services/templateVerification/` folder.
- The service, the type and the 80H test were already untracked; `firestore.rules` was already modified.

No `.lock` file is in `.git`.

## 4. Task 1 gate (passed)

**1-i, `sha256HexOf`:**
- empty array: `E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855`
- `"abc"`: `BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD`
- Both equal the known digests.

**1-ii, plans built as 80G2 builds them** (`buildSamplePlan(template, generateMockupSets(template, RANGES))`).
Output printed by the test:

```
[80H2 gate 1-ii] {"Force":{"steps":103,"numeric":76,"text":27,"boolean":0,"nonFinite":0,"other":0},
                  "E2309":{"steps":77,"numeric":69,"text":8,"boolean":0,"nonFinite":0,"other":0},
                  "E2658":{"steps":60,"numeric":53,"text":7,"boolean":0,"nonFinite":0,"other":0}}
```

| Fixture | Steps | Numeric | Text | Boolean | Non-finite number |
|---|---|---|---|---|---|
| Force | 103 | **76** | **27** | 0 | 0 |
| E2309 | 77 | 69 | 8 | 0 | 0 |
| E2658 | 60 | 53 | 7 | 0 | 0 |

No step has a boolean app value.

**1-iii, `evidenceIssue`:**
- PNG and JPEG at 1 byte and at exactly 10,485,760 bytes give null.
- These give a sentence: 10,485,761 bytes; 0 bytes; `image/gif`, `image/heic`, `application/pdf`, `''`, `IMAGE/PNG`.

**1-iv, path and file names:**
- `evidencePathOf('force-iso-7500-1-rev3_v1', 's12_2')` = `templateVerifications/force-iso-7500-1-rev3_v1/evidence/s12_2`
- the folder: `templateVerifications/force-iso-7500-1-rev3_v1/evidence`
- file names: `s12_2.png` and `s12_2.jpg`.

**Test PNG:** the 1 x 1 PNG used by the tests is 70 bytes. Its chunk CRCs were checked with node zlib.crc32:
IHDR, IDAT and IEND all ok. Its SHA-256 by PowerShell `Get-FileHash`, outside the app, is
`497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581`, the same as sha256HexOf.

## 5. The service API as written, and every new refusal

### 5.1 `verificationEvidence.ts` (pure: no Firebase, no React, no clock, no Math.random)

**Constants:**
- `MAX_EVIDENCE_BYTES = 10 * 1024 * 1024`
- `EVIDENCE_CONTENT_TYPES = ['image/png', 'image/jpeg'] as const`
- type `EvidenceContentType`

**Functions:**
- `sha256HexOf(bytes)`. Throws `SHA-256 cannot be computed: globalThis.crypto.subtle is not available.` when
  crypto.subtle is missing.
- `isNumericStep(step)`: `typeof step.appValue === 'number' && Number.isFinite(step.appValue)`.
- `evidencePathOf`, `evidenceFolderOf`.
- `evidenceFileNameOf(entryId, contentType)`. Throws for any other type.
- `isEvidenceContentType`. Not in the prompt; used by the reader and the size checks.
- `evidenceIssue(file)`. Its sentences:
  - `the calculator photo is of type "<type>"; it must be image/png or image/jpeg`
  - `the calculator photo is <size> bytes; it is empty` (size 0, or not a whole number)
  - `the calculator photo is <size> bytes, over the 10485760 allowed`

### 5.2 `templateVerificationService`

**`submitEntry(id, stepNo, valueText, uid, evidence: Blob | null)` and
`submitCorrection(id, stepNo, valueText, reason, uid, evidence: Blob | null)`**, in this order:
1. 80H's argument checks, unchanged: id, uid, step number, value text, then the reason for a correction.
2. The pre-check. The same checks 80H's transaction makes, in the same order and with the same sentences, run on
   `getDoc` reads:
   - submitEntry reads the record, `s{k}_1` and `s{k-1}_1`;
   - submitCorrection reads the record and the step's chain, s{k}_1, s{k}_2, ... (`stepEntriesNow`).
3. The evidence checks:
   - undefined;
   - null on a numeric step;
   - not a Blob;
   - `evidenceIssue`.
4. The entry id: `s{k}_1`; for a correction, the pre-read chain's latest n + 1.
5. If a photo is given:
   - the bytes are read from the Blob and hashed;
   - they are uploaded with `uploadBytesResumable(storageRef(storage, path), bytes, { contentType,
     customMetadata: { sha256 } })`;
   - if the snapshot's `metadata.size` differs from the byte count, the photo is removed and the submission refused.
6. The 80H transaction, with every 80H check repeated, plus:
   - for a correction, the refusal if the chain's latest n + 1 is no longer the id from step 4;
   - `evidence` always written: the five-key map, or null.
7. If the transaction throws after an upload:
   - `deleteObject` on the path, best effort;
   - the original error is rethrown, with one sentence appended to its message.

**`signPrepared`.**
- It reads every plan step's whole chain with `stepEntries`.
- 80H's checks and sentences are unchanged.
- After "no hand value", it refuses numeric steps whose latest entry has `evidence === null`.

**`deleteDraft`.**
- The 80H transaction is unchanged.
- Then `listAll(storageRef(storage, evidenceFolderOf(id)))`, and `deleteObject` on every item (`Promise.allSettled`).

**`deleteLeftoverEvidence(id, uid): Promise<number>`** (new export).
- Refuses while the record exists.
- Otherwise lists the folder, deletes every file and returns how many it deleted.

### 5.3 Every new sentence

In the 80H style, `Template verification '<id>' <action>: <why>. Nothing was written.`:

| Function | Why |
|---|---|
| submitEntry / submitCorrection | `the photo is not given; pass null for none` |
| submitEntry / submitCorrection | `step <k> is a number; its calculator photo is required (V58)` |
| submitEntry / submitCorrection | `the calculator photo is not a file (a Blob)` (not in the prompt; see 9.2) |
| submitEntry / submitCorrection | the three `evidenceIssue` sentences of 5.1 |
| submitEntry / submitCorrection | `the calculator photo could not be stored at '<path>': <upload error>` (the upload itself failed; not in the prompt) |
| submitCorrection | `another correction of step <k> was entered meanwhile` (followed by the removal sentence below) |
| signPrepared | `these number steps have no calculator photo: <k, ...>` |
| deleteLeftoverEvidence (action `cannot have its leftover calculator photos deleted`) | `it still exists; delete the draft with deleteDraft` |

Not refusals: by then something was stored or deleted, so these do not say "Nothing was written".

**The stored size differs from the bytes given:**
`Template verification '<id>' <action>: the calculator photo was stored with <s> bytes, not the <n> given. <removal> The hand value was not written.`

**Appended to the transaction's own error after an upload:**
- `The calculator photo uploaded to '<path>' was removed.`, or
- `The calculator photo uploaded to '<path>' could not be removed (<reason>); deleting the draft (deleteDraft) removes it.`

**`deleteDraft`, after a successful transaction:**
- `Template verification '<id>' was deleted with its hand values and confirmations, but these calculator photos could not be deleted: '<path>' (<reason>), ...; remove them with deleteLeftoverEvidence.`
- `Template verification '<id>' was deleted with its hand values and confirmations, but its calculator photos under '<folder>' could not be listed (<reason>); remove them with deleteLeftoverEvidence.`

**`deleteLeftoverEvidence`:**
- `Template verification '<id>': <d> calculator photo(s) deleted, but these could not be deleted: ...`
- `Template verification '<id>': the calculator photos under '<folder>' could not be listed (<reason>).`

**Strict reader:** `Hand value '<entryId>' of Template verification '<id>' cannot be read: evidence is missing or not of its type.`

**Unchanged:** every 80H sentence. All 32 80H tests pass on their expected sentences.

## 6. The rules (read, not run)

### 6.1 Each requirement and its rule lines

`firestore.rules` (entries block, `match /entries/{entryId}` from :602):

| 3a requirement | Line(s) |
|---|---|
| one helper in the entries block, one condition in create | helper `hasEvidenceField` :611-625 (comment :607-610); condition :629 |
| null, or map | :612-613 |
| keys hasOnly and hasAll the five | :614-615 |
| path == 'templateVerifications/' + verificationId + '/evidence/' + entryId | :616 |
| contentType in the two | :617 |
| fileName by contentType | :618-619 |
| bytes is int, 1..10485760 | :620-622 |
| sha256 string matching `^[0-9A-F]{64}$` | :623-624 |
| missing `evidence` refused | `'evidence' in data` :612 (explicit; see 9.2-1). Reading a missing field would also be an error, which denies. Both are relied on, and neither has been run. |

`storage.rules` (new block :96-137; the match is at :104):

| 3b requirement | Line(s) |
|---|---|
| comment naming Phase 80H2 and V57-V60 | :96-103 |
| callerRole from users/{uid} | :105-107 |
| callerHasPermission fails CLOSED (roles/{role} must exist and list the action) | :108-112 |
| read: signed in | :120 |
| create, update: signed in + templateVerification.prepare | :121 via canPrepare :113-115 |
| entryId matches `^s[1-9][0-9]*_[1-9][0-9]*$` | :122 |
| record exists, status draft, setsLockedAt != null, sampleConfirmedAt != null | :123-124, isLockedConfirmedDraft :116-119 |
| entry document does NOT exist | :125 |
| size 1..10 MiB | :126-127 |
| contentType PNG or JPEG | :128 |
| metadata.sha256 matches `^[0-9A-F]{64}$` | :129-130 |
| delete: signed in AND (admin as storage.rules :80 OR (prepare AND (no record OR (draft AND no entry)))) | :131-136 |
| before the default deny; no other line changed | default deny now :139-142 (was :96-99); diff 3.4 shows 43 added lines only |

### 6.2 Firestore documents a Storage request reads

**Four distinct documents:**
- `users/{uid}`
- `roles/{role}`
- `templateVerifications/{id}`
- `templateVerifications/{id}/entries/{entryId}`

**Calls as written:**
- **Create or update: 6.** users get, roles exists, roles get, record exists, record get, entry exists.
- **Delete: up to 7.** users get (admin), then users get (callerRole), roles exists, roles get, record exists,
  record get, entry exists. An Admin stops after the first call.

**Call limit: UNVERIFIED.** It is not known how many `firestore.get()` / `firestore.exists()` calls a Storage rule
may make per request. A third-party article says 10. It is also not known whether repeated reads of the same
document count once. Test this live in 80I.

### 6.3 What only the service checks

The rules cannot check these, so only the service does:
- **A numeric step needs a photo.** The rules do not know which steps are numbers. The Firestore rule accepts
  `evidence: null` on any entry.
  - The service refuses it in submitEntry / submitCorrection.
  - signPrepared refuses a record whose numeric step's latest entry has none (test 2f writes one past the service).
- **The SHA-256 is of the stored bytes.** The Storage rule only checks that the metadata is 64 uppercase hex.
  The Firestore rule cannot read Storage.
- **The upload size equals the bytes given.** The rule checks only the 1..10 MiB range.
- **The entry's `bytes` and `contentType` equal the Storage object's.** No rule links the two.
- **A photo exists at the path the entry names.** The Firestore rule cannot see Storage.

## 7. 80H test lines edited (`phase80hVerificationService.test.ts`)

All 32 tests pass after these edits (see 8). No assertion, expected sentence, count, test name, stage or helper
was changed, except the one line of e3 that the owner allowed.

**e1: the Storage fake** (old :85 -> new :85-102):

```
- return { ...fake, runTransaction, transactionCalls: () => transactionCalls };
+ // Phase 80H2 Task 4 (e1): the Storage fake for the calculator photos.
+ const { sharedFakeStorage } = await import('./fakeStorage');
+ const storageFake = sharedFakeStorage();
+ return { ...fake, runTransaction, transactionCalls: () => transactionCalls,
+   storage: storageFake.storage, storageRef: storageFake.storageRef,
+   uploadBytesResumable: storageFake.uploadBytesResumable, deleteObject: storageFake.deleteObject };
+ });
+ // Phase 80H2 Task 4 (e1): listAll, imported by the service from 'firebase/storage', from the same fake.
+ vi.mock('firebase/storage', async (importOriginal) => {
+   const { sharedFakeStorage } = await import('./fakeStorage');
+   return { ...(await importOriginal<Record<string, unknown>>()), listAll: sharedFakeStorage().listAll };
```

**e2: the last argument.** The support lines are new :120 and new :185-190:
- the import `import { isNumericStep } from '../templateVerification/verificationEvidence';`
- the constant `PNG_1X1` (70-byte 1 x 1 PNG, base64);
- the function `photoFor(stepNo)`: a fresh PNG Blob when the plan step is numeric, null otherwise.

The 19 call sites (old line -> new line, old text -> new text):

| Old | New | Old call -> new call |
|---|---|---|
| 202 | 226 | `submitEntry(ID, step.stepNo, valueFor(...), uid)` -> `..., uid, photoFor(step.stepNo))` |
| 236 | 260 | `submitEntry(ID, step.stepNo, textOf(step.appValue), A)` -> `..., A, photoFor(step.stepNo))` |
| 237 | 261 | `submitCorrection(ID, CORRECTED_STEP, '5.4', CORRECTION_REASON, A)` -> `..., A, photoFor(CORRECTED_STEP))` |
| 547 | 572 | `submitEntry(ID, 1, '1', A)` -> `..., A, photoFor(1))` |
| 551 | 576 | `submitEntry(ID, 1, textOf(plan.steps[0].appValue), A)` -> `..., A, photoFor(1))` |
| 553 | 578 | `submitEntry(ID, 3, '1', A)` -> `..., A, photoFor(3))` |
| 557 | 582 | `submitEntry(ID, 1, '1', A)` -> `..., A, photoFor(1))` |
| 560 | 585 | `submitEntry(ID, 104, '1', A)` -> `..., A, photoFor(104))` (null: outside the plan) |
| 561 | 586 | `submitEntry(ID, 0, '1', A)` -> `..., A, photoFor(0))` (null) |
| 568 | 593 | `submitEntry(ID, 1, valueText, A)` -> `..., A, photoFor(1))` |
| 580 | 605 | `submitCorrection(ID, 1, '1', '   ', A)` -> `..., A, photoFor(1))` |
| 584 | 609 | `submitCorrection(ID, 1, '1', null as unknown as string, A)` -> `..., A, photoFor(1))` |
| 589 | 614 | `submitCorrection(ID, 5, '1', 'Typing error.', A)` -> `..., A, photoFor(5))` |
| 594 | 619 | `submitCorrection(ID, 5, '1', 'Typing error.', A)` -> `..., A, photoFor(5))` |
| 623 | 648 | `submitEntry(ID, step.stepNo, textOf(step.appValue), A)` -> `..., A, photoFor(step.stepNo))` |
| 661 | 686 | `submitEntry(ID, 1, textOf(plan.steps[0].appValue), C)` -> `..., C, photoFor(1))` |
| 662 | 687 | `submitEntry(ID, step.stepNo, textOf(step.appValue), A)` -> `..., A, photoFor(step.stepNo))` |
| 713 | 738 | `submitEntry(ID, 1, '1', A)` -> `..., A, photoFor(1))` |
| 714 | 739 | `submitCorrection(ID, 1, '1', 'Reason.', A)` -> `..., A, photoFor(1))` |

**e3 (owner ruling A, the STOP of 9.1): one added line** (new :382, inside the `toEqual` of entry s19_2):

```
+      evidence: { path: `templateVerifications/${ID}/evidence/s19_2`, fileName: 's19_2.png', contentType: 'image/png', bytes: 70, sha256: '497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581' }, // Phase 80H2 e3 (owner ruling A)
```

The digest was taken from PowerShell `Get-FileHash` of the same 70 bytes, outside the app.

**Before e3:**

```
FAIL  ... > 104 hand values read back as written: 103 entries in step order, then the correction of step 19
AssertionError: expected { id: 's19_2', stepNo: 19, n: 2, …(7) } to deeply equal { id: 's19_2', stepNo: 19, n: 2, …(6) }
+   "evidence": { "bytes": 70, "contentType": "image/png", "fileName": "s19_2.png",
+     "path": "templateVerifications/force-iso-7500-1-rev3_v1/evidence/s19_2",
+     "sha256": "497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581" },
Tests  1 failed | 31 passed (32)
```

**After e3:** `Tests  32 passed (32)`.

## 8. Final checks (Task 6)

### 8.1 The full runs (`npx vitest run --reporter=dot`; summary lines only)

| Run | Started | Test files | Tests | Failed | Exit | Unhandled errors |
|---|---|---|---|---|---|---|
| 1 | 18:29:46 | 305 passed (305) | 5524 passed (5524) | 0 | 1 | 1: `Error: [vitest-worker]: Timeout calling "onTaskUpdate"` |
| 2 | 18:38:22 | 305 passed (305) | 5524 passed (5524) | 0 | 1 | 2: the same worker RPC timeout, twice |

**Against the baseline** (304 / 5509): + 1 file and + 15 tests, which are the new
`phase80h2VerificationEvidence.test.ts`. The 80H service test still has 32 tests.

**The exit code.** In both runs it comes only from the known flaky vitest worker RPC timeout, which names no test.
- No test file or test failed.
- The known flaky tests (phase80dPlatformValidationField, phase79dCorrections 3c, phase77WorkEntryPage
  "summary -> Save ...") passed in both runs.
- Run 2 was the "once more with nothing else running" run: no other command ran during it.

Output files: `run1.txt` and `run2.txt` in the session scratchpad
(`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\a7e545e4-db52-4735-a44c-e0338f0771be\scratchpad\`).

**An earlier full run was stopped** by the owner part way ("pause here") and is not counted.

### 8.2 tsc and build

```
npx tsc --noEmit   -> no output, exit 0
npm run build      -> ✓ built in 1m 5s, exit 0
```

The build printed the usual warning that chunks are larger than 500 kB (`index-BjtnNfNs.js`, 5,298.08 kB). This
build warning was already there and has nothing to do with this phase.

**Type-check of the test files.** Tests are excluded from the project tsc. They were checked with a temporary
tsconfig outside the repo that extends the project one and includes:
- the two edited test files;
- `fakeStorage.ts`;
- `node_modules/vite/client.d.ts`.

Result: exit 0.

**New test file** `phase80h2VerificationEvidence.test.ts`: 15 tests, all pass. Run alone:
`Tests 15 passed (15)`, 3.96 s.
- **1-i to 1-iv:** the Task 1 gate.
- **The draft's own plan:** 103 / 76 / 27, the same as the gate's.
- **2a:**
  - A numeric step with null is refused with the V58 sentence. Firestore and Storage are compared before and after.
  - A text step with null is stored, with evidence null and no file.
  - A text step with a photo is stored with its evidence.
- **2b:** a PNG and a JPEG.
  - The entry's evidence equals the path, file name, type, Blob size, and the SHA-256 of the bytes the fake holds.
  - The fake object's contentType and `customMetadata` (`{ sha256 }`) equal them.
  - The stored bytes equal the given bytes.
- **2c:** each refused with nothing stored:
  - GIF, PDF, `''` type;
  - 0 bytes and MAX + 1;
  - a string (not a Blob);
  - undefined.
  - Exactly 10 MiB is stored.
- **2d:**
  - A numeric correction with null is refused.
  - With a photo: `s{k}_2` has its own path and SHA-256, and `s{k}_1`'s file and evidence are unchanged.
  - Another correction written between the pre-check and the transaction gives the "meanwhile" refusal, and the
    photo is removed.
- **2e:**
  - A failed transaction after the upload: no entry, the file removed, the message says so.
  - With the delete also failing: the message names the path, and the file stays.
  - An upload that fails: refused, nothing stored.
  - A size mismatch: refused, the file removed.
  - A retry: stored.
- **2f:**
  - A correction with evidence null was written straight into the store. signPrepared is refused, naming that step.
  - After a correction with a photo, it signs.
- **2g:**
  - deleteDraft:
    - one transaction (the 80H count);
    - no document left under the record;
    - every file gone, including an orphan.
  - deleteLeftoverEvidence while the record exists: refused.
  - With the first delete failing: the error names that file, and the record is gone.
  - deleteLeftoverEvidence then returns 1, and 0 the next time.
- **2h:** the reader refuses evidence that is:
  - missing;
  - with a sixth key;
  - with another entry's path;
  - with a lowercase sha256;
  - with a JPEG type but a `.png` file name;
  - of 0 bytes;
  - not a map.
- **2i:** the full Force run.
  - 103 entries, 76 with photos; sign; 57 confirmations by B; approve.
  - The conclusion: stepsTotal 103, nothing disagrees, allAgree true.
  - 76 files. Every stored file's SHA-256 equals its entry's, and evidence is null exactly on the 27 text steps.

## 9. Where the prompt was wrong, and choices it did not decide

### 9.1 Wrong

1. **STOP, Task 4: e1 / e2 cannot keep all 32 80H tests passing.**
   - The test "104 hand values read back ..." (old :348) asserts entry s19_2 with `toEqual` on an object that lists
     every HandEntry field.
   - Task 2a makes `evidence` a required field. Its value (a map for a numeric step, `null` for a text step) is
     never `undefined`, so `toEqual` cannot pass without an edit outside e1 / e2.
   - I predicted this from reading, confirmed it by running (31 / 32), and stopped.
   - The owner ruled A: one added line, e3 (section 7).
2. **"calls submitEntry / submitCorrection 22 times".** There are **19** calls (section 7). 22 is the number of
   lines that contain either name; three are test names (old :544, :564, :577).
3. **Line ranges:**
   - The `entries` block is :602-635, not :601-636 (601 is the FR7 comment).
   - The 68B storage block is :83-94, not :82-94 (82 is blank).
   - `submitCorrection` starts at :959; :958 is its comment.

   These did not change anything.

### 9.2 Not decided by the prompt: what was chosen

1. **The missing-field refusal in firestore.rules.** It is explicit: `'evidence' in data`. The prompt's condition
   alone would rely on the read error.
   - This makes the refusal stricter and does not depend on how errors behave in `||`.
   - The helper takes `data` (`hasEvidenceField(request.resource.data)`) rather than reading `request.resource`
     inside.
2. **Where the undefined check goes.** It is the first evidence check, after every 80H check. A refusal for any 80H
   reason still names that reason.
3. **The header comment of the service.** It said "no evidence files (80H2)", which would now be false. It was
   changed and an EVIDENCE paragraph added (comment only).
4. **`isNumericStep` also requires `Number.isFinite`.** This is the same test `compareHandValue` uses for a number.
   In practice no step is affected: none of the three plans has a non-finite value, and a stored plan is JSON, so it
   cannot hold one.
5. **A non-Blob `evidence`** (for example a string) is refused with a sentence: `the calculator photo is not a file
   (a Blob)`. It is recognised by shape (`arrayBuffer`, `type`, `size`), not by `instanceof Blob`, so a File from
   another realm (jsdom, an iframe) is still accepted.
6. **An upload that throws** becomes a refusal naming the path and the upload error.
7. **The stored-size mismatch.** The size is read from the upload snapshot's `metadata.size`. The message does not
   say "Nothing was written", because the removal may have failed.
8. **The error after a failed transaction.** The original Error object is rethrown with the sentence appended to its
   `message`, so its type and stack are kept.
9. **The 80H checks became functions.** `checkedEntryPlan` and `checkedCorrectionPlan` hold them, and the pre-check
   and the transaction share them. The order and sentences are the same as 80H's.
10. **`signPrepared` now reads each step's whole chain with the strict reader.** A stored entry that cannot be read
    now stops signing with "cannot be read". In 80H, only the existence of `s{k}_1` was checked.
11. **deleteDraft:**
    - It deletes only the items directly under the folder. `listAll` prefixes are ignored; the service never writes
      deeper.
    - The deletes run with `Promise.allSettled`, and every failure is named.
    - A failed `listAll` gets its own message.
12. **deleteLeftoverEvidence:**
    - It refuses while the record exists, whatever its status. The sentence is the prompt's.
    - `uid` is only checked to be given; the Storage rule is what limits who may delete.
13. **The Storage rule repeats** the Admin role check inline (:132), as storage.rules :80 does. Like :80, it does not
    lower-case the role (firestore.rules does).
14. **Test-only hooks:**
    - `beforeNextTransaction` and `failNextTransaction` live in the new test's own copy of the mock wrapper.
      `fakeFirestore.ts` is unchanged.
    - The Storage fake has `nextUploadReportsSize`, to test the size refusal, and `clear` / `paths`.
15. **`sharedFakeStorage()`.** One Storage fake per test file, so the `../firebase` mock and the `firebase/storage`
    mock use the same objects. The `firebase/storage` mock keeps the real module's other exports (`importOriginal`).

### 9.3 Found, not fixed (for the planner)

**Two submissions racing for the same entry id share one Storage path.** For example, two preparers enter step k at
the same time, or a correction is retried after a failure.

What can happen:
1. User 1 uploads to `.../evidence/s{k}_n`.
2. User 2 uploads to the same path, replacing user 1's bytes. The rule allows it, because the entry does not exist
   yet.
3. User 1's transaction wins and writes the entry with user 1's SHA-256. The stored bytes are user 2's.
4. User 2's transaction is refused. Its delete is then refused by the rule, because the entry now exists. So the
   wrong photo stays, and user 2's error says it could not be removed.

The entry's SHA-256 would then not match the stored bytes. 80J's re-hash (section 10) detects it; nothing prevents
it. A per-submission path would avoid it, but that changes the path the prompt and rules fix.

## 10. What 80I and 80J need

### 80I (the screen)

- **The paste box (V57).**
  - Listen for `paste` and take `clipboardData.items` of kind `file` with type image/png or image/jpeg; `getAsFile()`
    gives a `File`, which is a Blob.
  - Pass it unchanged to submitEntry / submitCorrection: no canvas re-encode, no compression.
  - Unverified: that Ctrl+V of a screen capture gives `image/png` in every browser used. Check it on the lab PCs and
    tablets. A HEIC or GIF paste is refused by `evidenceIssue`; the box should show that sentence.
  - Offer a file picker too, for a phone photo of the calculator. On a phone a photo is usually JPEG, but some
    devices give HEIC, which is refused.
- **Show the photo.**
  - Read it with `getDownloadURL(storageRef(storage, entry.evidence.path))`; the rule allows any signed-in user to
    read.
  - Show the file name, size and SHA-256 next to the value.
  - Mark numeric steps whose latest entry has no photo before the preparer tries to sign.
- **Retrying a failed upload.** Every refusal is a sentence, so show it.
  - After "could not be removed", a retry of the same step uploads to the same path. This is allowed while the
    entry does not exist, and it replaces the leftover.
  - After "another correction ... meanwhile", reload the chain and enter it again.
- **deleteLeftoverEvidence.**
  - When deleteDraft throws its "these calculator photos could not be deleted" error, offer a button that calls
    `deleteLeftoverEvidence(id, uid)` and shows the count.
  - The rule lets a preparer delete files of a record that no longer exists.
- **Deploy and test live** (the rules were never compiled or run):
  1. Compile `storage.rules` and `firestore.rules`.
  2. Test the Storage rule's Firestore calls (6 to 7 per request; the limit is unverified, 6.2).
  3. Test that `request.resource.metadata.sha256` is the custom metadata the client sends.
  4. Test that a delete by a preparer after deleteDraft passes.

  Firestore rules before hosting, as before. **Rules stay NOT deployed until 80I.**
- **Carried from 80H:** whether deleteDraft's single transaction fits the per-transaction access-call limit with
  many hand values. Its Storage deletes are separate requests, one per file.

### 80J (the report)

- **For every entry with evidence, at report time:**
  - download the bytes (`getBytes` or the download URL);
  - re-hash them with `sha256HexOf`, the same algorithm and format as `Get-FileHash`;
  - compare with `entry.evidence.sha256` and with `bytes`.
  - Report a mismatch or a missing file as a finding; never silently. This is also the only check that catches the
    race of 9.3.
- **The evidence cell of each step** (V4 draft: "calculator photo: file name and SHA-256"):
  - `evidence.fileName` and `evidence.sha256` of the step's LATEST entry;
  - for a corrected step, every entry's photo in the chain.
- **Text steps** with `evidence: null`: show "no photo (text step)". V58 makes the photo optional there.
- **An approved record's photos** can be deleted only by an Admin (V16). The report should state that the files are
  kept with the record.

## 11. Files read beyond the prompt's list, and why

| File (lines) | Why |
|---|---|
| `docs/completed/PHASE_80H_RESULT.md` :1012-1022 (part of §9) and the heading list | to locate sections 5.3, 5.4 and 9 |
| `src/services/firebase.ts` :1-104 | to confirm what it exports (`storage` :56; `storageRef`, `uploadBytesResumable`, `getDownloadURL`, `deleteObject` :94-97; no `listAll`, no `getMetadata`) |
| `src/services/validationReport/fullResultsHtml.ts` :470-483 | to copy the SHA-256 algorithm the prompt names (read only, not imported) |
| `src/services/templateVerification/verificationRecord.ts` :395-419 | `compareHandValue`, to define `isNumericStep` as the comparison does |
| `src/services/templateVerification/samplePlan.ts` :95-124 | `SampleStep` and `appValue` |
| `src/services/__tests__/phase80g2SamplePlan.test.ts` :13-78 | how 80G2 builds the plans (gate 1-ii) |
| `src/services/__tests__/phase80hVerificationService.test.ts` :328-367, :482-484, :596-725 | the assertions around the calls (to predict the e1 / e2 effect) and `recordAction` |
| `vite.config.ts` (the `test:` lines, via Select-String) | the vitest environment (`node`: Blob and crypto.subtle are global) |
| Grep for `HandEntry`, `templateVerificationService`, `submitEntry` / `submitCorrection` in `src` | to find every user of the changed type and functions |
