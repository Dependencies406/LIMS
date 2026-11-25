# Phase 80H2 correction RESULT: the SHA-256 in the photo's Storage path (V62, Q34 A)

Prompt: `docs/PHASE_80H2_CORRECTION_EVIDENCE_PATH.md`. Date 2026-11-19. Nothing committed, pushed or deployed; no
firebase CLI command was run; the worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.

**Summary**
- Task 1 gate: the new test 3-i FAILED on the old code (B's bytes at A's path when B's transaction starts; the file
  gone after B's clean-up in the fake) and PASSES after the correction.
- The photo path is now `templateVerifications/{id}/evidence/{entryId}/{sha256}`; the loser of a race removes only
  its own file; an identical photo sent twice is kept (the guard in `withPhotoRemoved`).
- Final: run 1 = 305 files / 5528 tests, 2 failed (the known flaky phase80dPlatformValidationField "Task 1e" and
  "Task 2d"; that file alone: 19 / 19 passed); run 2 = 305 / 5528, 0 failed, exit 0. tsc exit 0. build exit 0.
  Test-file type check exit 0.
- One fact of the prompt was wrong in a way that touched a decision (photoRemoval is not used only after a failed
  transaction, section 9.1-1). It did not block: the prompt's other lines (storePhoto "nothing else changes")
  decide it. Reported, not stopped on.

## 1. Pre-work

Run with `$env:GIT_OPTIONAL_LOCKS = "0"`, from `C:\Users\seela\Desktop\LIMS-New`.

```
git branch                -> * feature/trace-ui   (also: + claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                             feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                             recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 4cf4cb4
git worktree list         -> C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
                             C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short | Measure-Object -Line -> 177
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -> (no output: no node.exe running)
```

- As expected: branch feature/trace-ui at 4cf4cb4; the two worktrees; 177 status lines.
- No node process at all, so nothing runs from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` (the folder exists,
  nested in the project). `netstat -ano` showed nothing on :5173.
- At the end: still 177 lines before this RESULT (every edited file was already modified or untracked), HEAD 4cf4cb4.

## 2. Baseline

```
$since = (Get-Item docs\PHASE_80H2_RESULT.md).LastWriteTime      -> 11/18/2026 18:48:59
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { ... -gt $since }
-> (empty)
```

**The baseline run, and why there were two.**
- The first baseline (`npx vitest run --reporter=dot`, started 10:24:57) ran in the background while I added the
  gate test and the fake's hook, so it picked up the new gate test: 305 files, 5525 tests, 2 failed (the gate 3-i,
  and phase79cDeviationsSigning "Task 3 ... unsaved deviation changes disable signing", which ran while a single
  test run was also going). That run is NOT the baseline.
- I then copied my two edited files aside, put the originals back from `$env:TEMP\phase80h2c-before\` (`git diff
  --no-index` empty against the copies), and ran the suite again with nothing else running:

```
npx vitest run --reporter=dot   (started 10:32:20)
 Test Files  305 passed (305)
      Tests  5524 passed (5524)
EXIT=0
npx tsc --noEmit   -> no output, EXIT=0
```

Baseline: **305 / 5524, 0 failed, exit 0; tsc exit 0** (the same counts as 80H2's final). The tsc run was in the
first batch; tsc does not include test files (tsconfig.json `exclude`), and no source file had been edited then.

**Copies before editing.** `$env:TEMP\phase80h2c-before\` = `C:\Users\seela\AppData\Local\Temp\phase80h2c-before\`,
taken before any edit: verificationEvidence.ts, templateVerificationService.ts, templateVerification.ts,
firestore.rules, storage.rules, phase80h2VerificationEvidence.test.ts, phase80hVerificationService.test.ts and
fakeStorage.ts (eight files; see 9.1-2).

## 3. Files

### 3.1 Changed files (lines read with `[IO.File]::ReadAllLines`; numstat from `git diff --no-index --numstat`)

| File | Lines before -> after | + / - |
|---|---|---|
| `src/services/templateVerification/verificationEvidence.ts` | 81 -> 90 | 12 / 3 |
| `src/services/templateVerificationService.ts` | 1464 -> 1490 | 41 / 15 |
| `src/types/templateVerification.ts` | 163 -> 163 | 2 / 2 (the two comments) |
| `firestore.rules` | 1497 -> 1497 | 2 / 2 (comment :610, path line :616) |
| `storage.rules` | 144 -> 150 | 16 / 10 (the 80H2 block only) |
| `src/services/__tests__/phase80h2VerificationEvidence.test.ts` | 596 -> 746 | 162 / 12 |
| `src/services/__tests__/phase80hVerificationService.test.ts` | 917 -> 917 | 1 / 1 (the e3 line :382) |
| `src/services/__tests__/fakeStorage.ts` | 152 -> 165 | 14 / 1 (one new hook, see 4) |
| `docs/PHASE_80H2_CORRECTION_RESULT.md` | new | this file |

### 3.2 `verificationEvidence.ts` (full diff)

```diff
@@ -7,7 +7,8 @@
  *
  * One photo per hand value (an entry or a correction, V57, V59), stored in
  * Firebase Storage exactly as given (PNG or JPEG, at most 10 MiB, no
- * compression) at `templateVerifications/{verificationId}/evidence/{entryId}`.
+ * compression) at `templateVerifications/{verificationId}/evidence/{entryId}/{sha256}`
+ * (V62: the SHA-256 in the path, so two photos of one entry never share a path).
  * The entry document names the photo and holds the SHA-256 of its bytes
  * (VerificationEvidence). A step whose app value is a number needs a photo
  * before the preparer signs (V58); a text step may have one.
@@ -46,8 +47,16 @@ export function isNumericStep(step: Pick<SampleStep, 'appValue'>): boolean {
   return typeof step.appValue === 'number' && Number.isFinite(step.appValue);
 }
 
-/** The Storage path of the photo of one entry. */
-export function evidencePathOf(verificationId: string, entryId: string): string {
+/** The Storage path of the photo of one entry: its entry folder and the SHA-256 of its bytes (V62). */
+export function evidencePathOf(verificationId: string, entryId: string, sha256: string): string {
+  if (typeof sha256 !== 'string' || !/^[0-9A-F]{64}$/.test(sha256)) {
+    throw new Error(`A calculator photo path needs the SHA-256 as 64 uppercase hex characters, not ${JSON.stringify(sha256)}.`);
+  }
+  return `templateVerifications/${verificationId}/evidence/${entryId}/${sha256}`;
+}
+
+/** The Storage folder of the photos of one entry (V62). */
+export function evidenceEntryFolderOf(verificationId: string, entryId: string): string {
   return `templateVerifications/${verificationId}/evidence/${entryId}`;
 }
```

`evidenceFolderOf` and `evidenceFileNameOf` are unchanged (the file name stays `${entryId}.png` / `.jpg`).

### 3.3 `src/types/templateVerification.ts` (full diff)

```diff
@@ -4,7 +4,7 @@
  * Phase 80H - the stored shape of a template verification by the new process
  * (owner rulings V43, V46-V55; ADR-018 D11 storage pattern). No screen uses it
  * yet (80I), no report (80J). Evidence photos (80H2, V57-V60) are in Firebase
- * Storage under templateVerifications/{id}/evidence/{entryId}; the entry names
+ * Storage under templateVerifications/{id}/evidence/{entryId}/{sha256} (V62); the entry names
  * its photo (HandEntry.evidence).
@@ -101,7 +101,7 @@ export const ACCEPTANCE_CRITERION = {
 /** The calculator photo of one hand value (Phase 80H2, V57-V59), as the entry names it. */
 export interface VerificationEvidence {
-  /** templateVerifications/{id}/evidence/{entryId} in Firebase Storage. */
+  /** templateVerifications/{id}/evidence/{entryId}/{sha256} in Firebase Storage (V62). */
   path: string;
```

### 3.4 `firestore.rules` (full diff)

```diff
@@ -607,13 +607,13 @@ service cloud.firestore {
         // Phase 80H2 (V57-V59): the calculator photo the entry names. `evidence` must be present (checked
         // with `in`; reading a missing field would also be an error, which denies). It is null (no photo:
         // the service refuses that for a numeric step, which these rules cannot tell), or a map of exactly
-        // the five keys naming templateVerifications/{verificationId}/evidence/{entryId} in Storage.
+        // the five keys naming templateVerifications/{verificationId}/evidence/{entryId}/{sha256} in Storage (V62).
         function hasEvidenceField(data) {
           return 'evidence' in data && (data.evidence == null ||
             (data.evidence is map &&
              data.evidence.keys().hasOnly(['path', 'fileName', 'contentType', 'bytes', 'sha256']) &&
              data.evidence.keys().hasAll(['path', 'fileName', 'contentType', 'bytes', 'sha256']) &&
-             data.evidence.path == 'templateVerifications/' + verificationId + '/evidence/' + entryId &&
+             data.evidence.path == 'templateVerifications/' + verificationId + '/evidence/' + entryId + '/' + data.evidence.sha256 &&
              data.evidence.contentType in ['image/png', 'image/jpeg'] &&
```

### 3.5 `storage.rules` (full diff)

```diff
@@ -93,15 +93,17 @@ service firebase.storage {
         firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin';
     }
 
-    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60) - one photo per hand
+    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60, V62) - one photo per hand
     // value (an entry or a correction), PNG or JPEG of 1 byte to 10 MiB, stored as given with its SHA-256
-    // as custom metadata. Written by a preparer while the draft is locked and its sample confirmed, and
-    // only until the entry it proves exists, so a photo never changes once its hand value is stored.
-    // Deleted by an Admin at any time (V16), or by a preparer when the record is gone (deleteDraft, V60)
-    // or when the draft has no entry for it (a failed submission). The role and permission are read from
-    // Firestore and fail CLOSED as firestore.rules templateVerifications does. Only the service checks
-    // that a numeric step has a photo, that the SHA-256 is of the stored bytes, and the stored size.
-    match /templateVerifications/{verificationId}/evidence/{entryId} {
+    // as custom metadata, at templateVerifications/{verificationId}/evidence/{entryId}/{sha256} (V62: the
+    // SHA-256 in the path, so two different photos of one entry never share a path). Written by a preparer
+    // while the draft is locked and its sample confirmed, and only until the entry it proves exists, so a
+    // photo never changes once its hand value is stored. Deleted by an Admin at any time (V16), or by a
+    // preparer when the record is gone (deleteDraft, V60) or, in a draft, when no stored entry names it (a
+    // failed submission): never the photo an entry names. The role and permission are read from Firestore
+    // and fail CLOSED as firestore.rules templateVerifications does. Only the service checks that a numeric
+    // step has a photo, that the SHA-256 is of the stored bytes, and the stored size.
+    match /templateVerifications/{verificationId}/evidence/{entryId}/{sha256} {
       function callerRole() {
         return firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role;
       }
@@ -127,13 +129,17 @@ service firebase.storage {
         request.resource.size <= 10 * 1024 * 1024 &&
         request.resource.contentType in ['image/png', 'image/jpeg'] &&
         request.resource.metadata.sha256 is string &&
-        request.resource.metadata.sha256.matches('^[0-9A-F]{64}$');
+        request.resource.metadata.sha256.matches('^[0-9A-F]{64}$') &&
+        sha256.matches('^[0-9A-F]{64}$') &&
+        request.resource.metadata.sha256 == sha256;
       allow delete: if request.auth != null && (
         firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
         (canPrepare() && (
           !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) ||
           (firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data.status == 'draft' &&
-            !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId))))));
+            (!firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)) ||
+              firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence == null ||
+              firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence.sha256 != sha256)))));
     }
```

The other blocks and the default deny (now :145-148) are unchanged. Parentheses of the delete rule counted by hand:
`(` :135, `(` `(` :137, `(` :139, `(` :140, closed by the five `)` at the end of :142.

### 3.6 `templateVerificationService.ts` (the changed functions)

```diff
@@ -8,7 +8,7 @@
- * Storage at templateVerifications/{id}/evidence/{entryId} exactly as given,
+ * Storage at templateVerifications/{id}/evidence/{entryId}/{sha256} (V62) exactly as given,
@@ -335,10 +335,10 @@ function documentToEvidence(...)
   if (!isEvidenceContentType(data.contentType)) throw unreadable(subject, 'evidence');
-  if (data.path !== evidencePathOf(recordId, entryId)) throw unreadable(subject, 'evidence');
+  if (!isText(data.sha256) || !SHA256_PATTERN.test(data.sha256)) throw unreadable(subject, 'evidence');
+  if (data.path !== evidencePathOf(recordId, entryId, data.sha256)) throw unreadable(subject, 'evidence');
   if (data.fileName !== evidenceFileNameOf(entryId, data.contentType)) throw unreadable(subject, 'evidence');
   if (!Number.isInteger(data.bytes) || data.bytes < 1 || data.bytes > MAX_EVIDENCE_BYTES) throw unreadable(subject, 'evidence');
-  if (!isText(data.sha256) || !SHA256_PATTERN.test(data.sha256)) throw unreadable(subject, 'evidence');
@@ -1048,7 +1048,7 @@ storePhoto
-  const path = evidencePathOf(id, entryId);
+  const path = evidencePathOf(id, entryId, sha256);
@@ -1066,9 +1066,24 @@
-/** The transaction failed after the upload: the photo is removed (best effort) and the error says so. */
-async function withPhotoRemoved(error: unknown, path: string): Promise<Error> {
-  const removal = await photoRemoval(path);
+/**
+ * The transaction failed after the upload: the photo is removed (best effort) and the error says so. Not when
+ * the stored entry of this id names this very file (V62: an identical photo sent twice); that file is kept.
+ */
+async function withPhotoRemoved(error: unknown, id: string, entryId: string, path: string): Promise<Error> {
+  let removal: string;
+  try {
+    const snapshot = await getDoc(entryRef(id, entryId));
+    const evidence: unknown = snapshot.exists() ? (snapshot.data() as StoredData).evidence : null;
+    const named = evidence !== null && typeof evidence === 'object' && (evidence as StoredData).path === path;
+    removal = named
+      ? `The calculator photo uploaded to '${path}' was kept: the stored entry '${entryId}' names it.`
+      : await photoRemoval(path);
+  } catch (readError) {
+    removal =
+      `The calculator photo uploaded to '${path}' could not be removed (its entry '${entryId}' could not be read: ${reasonOf(readError)}); ` +
+      'deleting the draft (deleteDraft) removes it.';
+  }
   if (error instanceof Error) {
@@ -1118,7 +1133,7 @@ submitEntry
-    throw await withPhotoRemoved(error, stored.path);
+    throw await withPhotoRemoved(error, id, entryId, stored.path);
@@ -1171,7 +1186,7 @@ submitCorrection
-    throw await withPhotoRemoved(error, stored.path);
+    throw await withPhotoRemoved(error, id, entryId, stored.path);
@@ -1400,19 +1415,30 @@
-/** Deletes every file directly under the record's evidence folder; says which could not be deleted. */
+/**
+ * Deletes every file of the record's evidence folder: those directly under it (none are written since V62) and
+ * those in each entry folder (V62); says which could not be deleted, and which entry folder could not be listed.
+ */
 async function deleteEvidenceFiles(id: string): Promise<{ deleted: number; failed: Array<{ path: string; reason: string }>; listError: string | null }> {
-  let items: Array<{ fullPath: string }>;
+  let listed: { items: Array<{ fullPath: string }>; prefixes: Array<{ fullPath: string }> };
   try {
-    items = (await listAll(storageRef(storage, evidenceFolderOf(id)))).items;
+    listed = await listAll(storageRef(storage, evidenceFolderOf(id)));
   } catch (error) {
     return { deleted: 0, failed: [], listError: reasonOf(error) };
   }
-  const results = await Promise.allSettled(items.map((item) => deleteObject(storageRef(storage, item.fullPath))));
+  const folders = await Promise.allSettled(listed.prefixes.map((prefix) => listAll(storageRef(storage, prefix.fullPath))));
+  const unlisted = folders.flatMap((result, i) =>
+    result.status === 'rejected' ? [{ path: listed.prefixes[i].fullPath, reason: reasonOf(result.reason) }] : [],
+  );
+  const paths = [
+    ...listed.items.map((item) => item.fullPath),
+    ...folders.flatMap((result) => (result.status === 'fulfilled' ? result.value.items.map((item) => item.fullPath) : [])),
+  ].sort();
+  const results = await Promise.allSettled(paths.map((path) => deleteObject(storageRef(storage, path))));
   const failed = results.flatMap((result, i) =>
-    result.status === 'rejected' ? [{ path: items[i].fullPath, reason: reasonOf(result.reason) }] : [],
+    result.status === 'rejected' ? [{ path: paths[i], reason: reasonOf(result.reason) }] : [],
   );
-  return { deleted: items.length - failed.length, failed, listError: null };
+  return { deleted: paths.length - failed.length, failed: [...unlisted, ...failed], listError: null };
 }
```

Unchanged: `photoRemoval`, `deleteDraft`, `deleteLeftoverEvidence` (both keep their sentences), every other function,
refusal sentence and the imports (`evidenceEntryFolderOf` is not imported by the service; it is used by the tests).
Now: documentToEvidence :332, photoRemoval :1038, storePhoto :1048, withPhotoRemoved :1073, deleteDraft :1370,
deleteEvidenceFiles :1422, deleteLeftoverEvidence :1449.

### 3.7 `phase80hVerificationService.test.ts` (full diff: the e3 line only)

```diff
@@ -379,7 +379,7 @@
-      evidence: { path: `templateVerifications/${ID}/evidence/s19_2`, fileName: 's19_2.png', contentType: 'image/png', bytes: 70, sha256: '497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581' }, // Phase 80H2 e3 (owner ruling A)
+      evidence: { path: `templateVerifications/${ID}/evidence/s19_2/497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581`, fileName: 's19_2.png', contentType: 'image/png', bytes: 70, sha256: '497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581' }, // Phase 80H2 e3 (owner ruling A)
```

No other 80H test needed a change: all 32 pass.

### 3.8 `fakeStorage.ts` (full diff; the one new hook)

```diff
@@ -12,7 +12,9 @@
  * Test hooks: readObject, putObject (an orphan, written directly), paths,
- * clear, failNextUpload, failNextDelete, nextUploadReportsSize.
+ * clear, failNextUpload, failNextDelete, nextUploadReportsSize, afterNextUpload
+ * (Phase 80H2 correction: holds an upload after its bytes are stored, to order
+ * two submissions).
@@ -50,6 +52,7 @@ export function createFakeStorage() {
   let reportedSize: number | null = null;
+  let afterUpload: (() => Promise<void> | void) | null = null;
@@ -72,6 +75,11 @@ export function createFakeStorage() {
       objects.set(ref.fullPath, stored);
       const size = reportedSize ?? bytes.length;
       reportedSize = null;
+      if (afterUpload !== null) {
+        const run = afterUpload;
+        afterUpload = null;
+        await run();
+      }
       return {
@@ -125,6 +133,7 @@
       reportedSize = null;
+      afterUpload = null;
     },
@@ -138,6 +147,10 @@
+    /** The next upload stores the bytes, then awaits `run` before it resolves (the uploader waits meanwhile). */
+    afterNextUpload: (run: () => Promise<void> | void): void => {
+      afterUpload = run;
+    },
```

**Why the hook.** The order the gate needs is (1) A uploads, (2) B uploads, (3) A commits. `beforeNextTransaction`
is called synchronously inside the mock's `runTransaction` and is not awaited, so it cannot hold A's transaction
until B's upload is done. B's upload comes after its pre-check reads and `crypto.subtle.digest`, which completes
outside the microtask queue. Without a hold, A commits first and B uploads after the entry exists, an order the
Storage rules refuse. `afterNextUpload` holds an uploader after its bytes are stored. `beforeNextTransaction` is
still used for step (4), to take the file at A's path when B's transaction starts.

### 3.9 Files newer than the prompt, outside docs/

```
$since = (Get-Item docs\PHASE_80H2_CORRECTION_EVIDENCE_PATH.md).LastWriteTime   -> 11/19/2026 10:21:46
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

Exactly the files of 3.1. Diffs saved in the session scratchpad
(`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\1c5e830c-6e48-4f0f-875f-0c97238017a1\scratchpad\diff-*.txt`).

## 4. Task 1 gate

### 4.1 The test (`phase80h2VerificationEvidence.test.ts`, section 3; now :606-683)

- `raceSameStep(photoA, photoB)` (:635):
  - enters steps 1..k-1 for the first numeric step k;
  - arms `files.afterNextUpload` for A's upload. When A's bytes are stored, the hook arms a second
    `afterNextUpload` for B, starts B's `submitEntry` (uid `uid-preparer-b`, photoB), and waits until B's bytes are
    stored. B's hook resolves "B uploaded", then waits for "A committed";
  - awaits A's `submitEntry` (A's transaction commits, step 3);
  - arms `mock.beforeNextTransaction` to copy the bytes at A's `entry.evidence.path` when B's transaction starts
    (step 4), then resolves "A committed";
  - awaits B's submission (its transaction is refused and its clean-up runs, step 5) and returns A's entry, B's
    error and the copied bytes.
- Both submissions go through `submitEntry`; no `putObject` for B. The calls are the same before and after Task 2.
- **3-i asserts:**
  - B's error contains the refusal `the step has a hand value already ('s{k}_1'), which never changes; enter a
    correction instead.`
  - The invariant, as one object:
    `{ entrySha256, atBTransaction: SHA-256 of the file at A's path at (4), afterCleanUp: SHA-256 of the file at
    A's path after (5) (null if none), otherPhotosOfEntry: photos of s{k}_1 other than A's path }` must equal
    `{ shaA, shaA, shaA, [] }`. "Photos of s{k}_1" = the flat path `.../evidence/s{k}_1` or any file under
    `.../evidence/s{k}_1/`.

### 4.2 The failure on the old code (run before any other edit except the fake's hook)

`npx vitest run src/services/__tests__/phase80h2VerificationEvidence.test.ts -t "3-i"`, 10:28:44:

```
 × 3 - the shared-path race (V62) > 3-i the gate: two submissions of one step with different photos; the file at the entry path is the photo its SHA-256 names, and no other photo of the entry is left 157ms
AssertionError: expected { …(4) } to deeply equal { …(4) }
- Expected
+ Received
  {
-   "afterCleanUp": "497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581",
-   "atBTransaction": "497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581",
+   "afterCleanUp": null,
+   "atBTransaction": "62D39667076ABF66F82034384876359B69259B9D3FE59921C3A57D8E1893C384",
    "entrySha256": "497790947D4666760CE38F3C00E852C71FDB66CAE849BAE8E9EDE352719E1581",
    "otherPhotosOfEntry": [],
  }
 ❯ src/services/__tests__/phase80h2VerificationEvidence.test.ts:674:22
 Test Files  1 failed (1)
      Tests  1 failed | 15 skipped (16)
EXIT=1
```

- `4977...1581` = SHA-256 of PNG_1X1 (A's, 70 bytes); `62D3...C384` = SHA-256 of PNG_OTHER (B's, 71 bytes),
  both checked with Node's crypto.
- **At B's transaction (4):** A's entry names A's SHA-256, but the file at its path is B's. This is the mismatch of
  RESULT §9.3.
- **After B's clean-up (5):** the file is gone. The fake does not apply the rules, so B's delete of the shared path
  succeeded. Under the deployed rules the delete is refused and B's bytes stay (see 4.3).

After the correction, 3-i passes (sections 7 and 8).

### 4.3 What the rules would allow at each step

| Step | Old rules (`storage.rules` :121-136 as they were) | New rules (:123-142) |
|---|---|---|
| (1) A uploads PA | create at `.../evidence/s{k}_1`: allowed (preparer, locked confirmed draft, entry absent, size, type, metadata sha256 pattern) | create at `.../evidence/s{k}_1/{shaA}`: allowed; also `sha256` (the path segment) matches the pattern and equals `metadata.sha256` |
| (2) B uploads PB | the same path, which exists: an update. Allowed because the entry is still absent, so **PB replaces PA** | another path `.../s{k}_1/{shaB}`: a create, allowed. A's file is not touched. B cannot write to `.../{shaA}` with its own metadata, because `metadata.sha256 == sha256` fails |
| (3) A's transaction | Firestore `hasEvidenceField` :616: path == `.../evidence/s{k}_1` | :616: path == `.../evidence/s{k}_1/` + `evidence.sha256` |
| (4) B's transaction | refused by the service inside the transaction (the entry exists); nothing reaches the rules | the same |
| (5) B's clean-up | delete of `.../evidence/s{k}_1`: preparer, draft, but the entry exists, so **refused**. PB stays under A's SHA-256 (the §9.3 outcome); B's error says it could not be removed | delete of `.../s{k}_1/{shaB}`: the entry exists, its `evidence.sha256` is shaA != shaB (:142), so **allowed**. In the service the guard reads the entry, its path is not B's path, so it deletes |
| 3-iii (same photo twice) | — | (2) B writes the same bytes to `.../{shaA}` as an update, allowed while the entry is absent. (5) the service guard keeps it ("was kept"). The rule would refuse the delete anyway (:142, entry names shaA) |

## 5. The new path, the clean-up guard and every new or changed sentence

**Path.** `templateVerifications/{id}/evidence/{entryId}/{sha256}`, with sha256 = 64 uppercase hex of the stored
bytes (the same value as `evidence.sha256` and the object's `customMetadata.sha256`).
- The entry folder `templateVerifications/{id}/evidence/{entryId}` is `evidenceEntryFolderOf`.
- `evidence.fileName` is unchanged (`s{k}_n.png` / `.jpg`).

**Guard (withPhotoRemoved, after a failed transaction only).**
- Reads the entry document of that id with `getDoc`, raw (not the strict reader).
- If it exists and `evidence.path` equals the uploaded path, the file is kept.
- Otherwise the delete goes ahead as before (`photoRemoval`).
- If the read itself fails, nothing is deleted (see 9.2).

**Sentences.**

| Where | Sentence | New / changed |
|---|---|---|
| `evidencePathOf` throw | `A calculator photo path needs the SHA-256 as 64 uppercase hex characters, not <JSON of the value>.` | new (not shown to a user: storePhoto passes sha256HexOf's output; the reader checks the pattern first) |
| withPhotoRemoved, appended | `The calculator photo uploaded to '<path>' was kept: the stored entry '<entryId>' names it.` | new |
| withPhotoRemoved, appended | `The calculator photo uploaded to '<path>' could not be removed (its entry '<entryId>' could not be read: <reason>); deleting the draft (deleteDraft) removes it.` | new (the read failed) |
| withPhotoRemoved, appended | `The calculator photo uploaded to '<path>' was removed.` / `... could not be removed (<reason>); deleting the draft (deleteDraft) removes it.` | unchanged (photoRemoval) |
| deleteDraft / deleteLeftoverEvidence | their sentences | unchanged. An entry folder that cannot be listed is reported in the "could not be deleted" list as `'<folder path>' (<reason>)` |

Every refusal sentence of 80H and 80H2 is unchanged. The strict reader's sentence is unchanged; it now also refuses
an evidence whose path's last segment is not its sha256.

## 6. The rules table (3c)

| Requirement | Line(s) now |
|---|---|
| **3a** `firestore.rules`, hasEvidenceField: path == `'templateVerifications/' + verificationId + '/evidence/' + entryId + '/' + data.evidence.sha256` | :616 |
| 3a comment above states the new path | :610 (comment :607-610) |
| 3a sha256 pattern check kept | :623-624 |
| 3a no other line changed | diff 3.4: 2 lines changed |
| **3b** match `/templateVerifications/{verificationId}/evidence/{entryId}/{sha256}` | :106 |
| helpers as now | callerRole :107-109, callerHasPermission :110-114, canPrepare :115-117, isLockedConfirmedDraft :118-121 (unchanged) |
| read: request.auth != null | :122 |
| create, update: as now | :123-132 (unchanged conditions) |
| plus `sha256.matches('^[0-9A-F]{64}$')` | :133 |
| plus `request.resource.metadata.sha256 == sha256` (the existing metadata check stays, :131-132) | :134 |
| delete: signed in AND ( | :135 |
| Admin as now (V16) | :136 |
| OR (templateVerification.prepare AND ( | :137 |
| the record does not exist | :138 |
| OR (record status 'draft' AND ( | :139 |
| the entry does not exist | :140 |
| OR entry.data.evidence == null | :141 |
| OR entry.data.evidence.sha256 != sha256 ))))) | :142 |
| block comment states V62 and the path | :96-105 (V62 :96, path :98) |
| other blocks untouched | diff 3.5: only the 80H2 block's lines |

**Firestore documents a Storage request reads.** Still **4** distinct documents: `users/{uid}`, `roles/{role}`,
`templateVerifications/{id}`, `templateVerifications/{id}/entries/{entryId}`.

**Calls as written.**
- Create or update: **6**, unchanged. users get, roles exists, roles get, record exists, record get, entry exists.
- Delete: **up to 9** (was 7). users get (admin), users get (callerRole), roles exists, roles get, record exists,
  record get, entry exists, entry get (`evidence == null`), entry get (`evidence.sha256`).
  - An Admin stops after 1 call.
  - A preparer whose entry does not exist stops after 7.

**Call limit: UNVERIFIED** (as in 80H2 §6.2). It is still not known how many `firestore.get()` /
`firestore.exists()` calls a Storage rule may make, or whether repeated gets of one document count once. A delete
now makes up to 9 calls as written. Test it live at the 80I deploy. If the limit is lower, a `let` binding of the
entry in a helper would cut the two entry gets to one. That would add a helper, which the prompt said to keep "as
now", so it was not done.

Not deployed; no firebase CLI command was run; the rules have still never been compiled.

## 7. Test lines changed (old -> new) and the new tests

### 7.1 `phase80h2VerificationEvidence.test.ts`, existing lines (every one; old line numbers)

Every `evidencePathOf` call got the sha256 argument. Nothing was removed or weakened.

| Old line | Old | New | Why |
|---|---|---|---|
| :127-135 import | (no evidenceEntryFolderOf) | `evidenceEntryFolderOf,` added | 1-iv asserts it |
| :199 (1-iv) | `expect(evidencePathOf('force-iso-7500-1-rev3_v1', 's12_2')).toBe('templateVerifications/force-iso-7500-1-rev3_v1/evidence/s12_2');` | `const sha256 = '4977...1581';` `expect(evidencePathOf(..., 's12_2', sha256)).toBe(\`.../evidence/s12_2/${sha256}\`)`; `expect(evidenceEntryFolderOf(..., 's12_2')).toBe('.../evidence/s12_2')`; for the lowercase and the 63-character sha256: `toThrow('A calculator photo path needs the SHA-256 as 64 uppercase hex characters, not "<value>".')` | the new path, the folder, the throw |
| :328 (2a) | `evidencePathOf(ID, \`s${numeric.stepNo}_1\`)` | `..., await sha256HexOf(PNG_1X1))` | the photo enterSteps would give |
| :335 (2a) | `evidencePathOf(ID, \`s${text.stepNo}_1\`)` | `..., await sha256HexOf(PNG_1X1))` | same |
| :340 (2a) | `evidencePathOf(ID, \`s${text2.stepNo}_1\`)` | `..., await sha256HexOf(PNG_1X1))` | the photo given |
| :358 (2b) | `evidencePathOf(ID, entry.id)` | `..., await sha256HexOf(bytes))` | the given bytes; the next lines still compare the stored bytes with them |
| :394 (2c) | `evidencePathOf(ID, entry.id)` | `..., await sha256HexOf(largest))` | the photo given |
| :409 (2d) | `path: evidencePathOf(ID, \`s${numeric.stepNo}_2\`)` | `..., await sha256HexOf(PNG_OTHER))` | the correction's photo |
| :416 (2d) | `evidencePathOf(ID, \`s${numeric.stepNo}_1\`)` | `..., first.sha256)` | the entry's evidence.sha256 |
| :418 (2d) | `evidencePathOf(ID, \`s${numeric.stepNo}_2\`)` | `..., await sha256HexOf(PNG_OTHER))` | the correction's photo |
| :424 (2d meanwhile) | `evidencePathOf(ID, \`s${numeric.stepNo}_2\`)` | `..., await sha256HexOf(PNG_OTHER))` | the photo given |
| :452 (2e) | `evidencePathOf(ID, \`s${numeric.stepNo}_1\`)` | `..., await sha256HexOf(PNG_1X1))` | the photo given |
| :564 (2h) | `path: evidencePathOf(ID, 's2_1')` | `path: evidencePathOf(ID, 's2_1', good.sha256)` | "another entry's path" in the new shape |

2g needed no change. `filesUnder()` counts every file under the evidence folder, at any depth. deleteEvidenceFiles
deletes in sorted path order, so the fake's `failNextDelete` still fails the sorted-first file, which the test
names `first`.

### 7.2 New tests (section 3, :606-746)

- **3-i** the gate (section 4).
- **3-ii** the gate scenario on the new code. A's evidence is
  `{ path: .../s{k}_1/{shaA}, fileName: s{k}_1.png, image/png, 70, shaA }`, entered by A. B's error is exactly
  `<refusal ... hand value already ...> The calculator photo uploaded to '.../s{k}_1/{shaB}' was removed.`
  There is no s{k}_2, B's file is gone, the bytes at A's path are PNG_1X1 and hash to A's SHA-256, and the only
  file in the entry folder is A's.
- **3-iii** the same photo twice (PNG_1X1 for both). A's path is `.../s{k}_1/{shaA}`. B's error is exactly
  `<refusal ...> The calculator photo uploaded to '<A's path>' was kept: the stored entry 's{k}_1' names it.`
  There is one entry (no s{k}_2), the stored file hashes to the entry's SHA-256, and there is one file.
- **3-iv** deleteDraft with steps 1..second numeric entered, a correction of the first numeric step (PNG_OTHER),
  and a flat orphan `.../evidence/s99_1`.
  - Before: each entry folder holds exactly its one file, at the new path.
  - After deleteDraft: no document under the record and no file under the folder.
  - Then two files in entry folders plus the flat orphan: deleteLeftoverEvidence returns 3 and leaves none.

Runs: the two files alone, 19 + 32 tests passed (exit 0), before the full runs.

## 8. Final checks

### 8.1 Full runs (`npx vitest run --reporter=dot`; summary lines only)

| Run | Started | Test files | Tests | Failed | Exit |
|---|---|---|---|---|---|
| 1 (with tsc and build after it, nothing else) | 10:41:50 | 1 failed / 304 passed (305) | 2 failed / 5526 passed (5528) | phase80dPlatformValidationField.test.tsx "Task 1e ..." and "Task 2d ..." | 1 |
| that file alone | 10:48:00 | 1 passed (1) | 19 passed (19) | 0 | 0 |
| 2 (nothing else running) | 10:48:41 | 305 passed (305) | 5528 passed (5528) | 0 | 0 |

- Against the baseline (305 / 5524): +4 tests (3-i to 3-iv), +0 files.
- The two run-1 failures are on the known-flaky list. They passed alone and in run 2.
- No worker RPC "Unhandled Error" in either run.

### 8.2 tsc, build, test-file type check

```
npx tsc --noEmit   -> no output, EXIT=0
npm run build      -> ✓ built in 28.98s, EXIT=0   (the usual "Some chunks are larger than 500 kB" warning)
```

**Test-file type check.** `C:\Users\seela\AppData\Local\Temp\phase80h2c-tsc\tsconfig.json`, outside the repo, as
80H2 §8.2. It extends the project tsconfig and includes:
- phase80h2VerificationEvidence.test.ts;
- phase80hVerificationService.test.ts;
- fakeStorage.ts;
- `node_modules/vite/client.d.ts`.

`npx tsc --noEmit -p <it>` -> EXIT=0. `--listFilesOnly` confirms the three files, verificationEvidence.ts and
templateVerificationService.ts were checked.

## 9. Where the prompt was wrong, and choices it did not decide

### 9.1 Wrong

1. **"withPhotoRemoved / photoRemoval (used only after a failed transaction)".** `photoRemoval` is also called by
   `storePhoto` (old :1060) when the stored size differs from the bytes given.
   - What I did: the guard is in `withPhotoRemoved`, which is used only after a failed transaction. `photoRemoval`
     is unchanged, so `storePhoto` behaves as before, which Task 2b requires ("Nothing else in it changes").
   - Effect: the size-mismatch removal has no client guard. Under the rules of 3b, a delete of a file that a
     stored entry names is still refused.
   - I did not stop: the prompt's own lines decide the placement.
2. **"copy every file you will edit (the six of the Constraints that exist)".** The Constraints name seven existing
   files, eight with fakeStorage.ts. All eight were copied.
3. **Line ranges (small).**
   - `documentToEvidence` ends at :343, not :344.
   - `storePhoto` ends at :1067, not :1068.
   - `deleteEvidenceFiles` ends at :1416, not :1421 (:1418-1422 is deleteLeftoverEvidence's doc comment).
   - Every other stated line, count and fact was checked against the files and is right: 81 / 1464 / 596 / 152
     lines; the 12 evidencePathOf calls; hooks :98-104 and :213-214; the e3 line :382; firestore :607-625;
     storage :96-142.
4. **The gate's expected failure "the bytes at the path are PB's".** That holds when B's transaction starts, and
   the test shows it. After B's clean-up, the fake (no rules) has deleted the shared file, so the end state in the
   test is "no file" rather than "PB's bytes". Under the deployed rules B's delete is refused and PB's bytes stay.
   The test records both moments (4.2, 4.3).

### 9.2 Not decided by the prompt: what was chosen

- **evidencePathOf** throws for anything not a string of 64 uppercase hex characters. The sentence is in section 5.
- **withPhotoRemoved** takes `(error, id, entryId, path)`. The two call lines in submitEntry and submitCorrection
  changed to pass `id, entryId`; nothing else in those functions changed.
- **The guard reads the entry raw** with `getDoc`, not with the strict reader, so a malformed entry cannot make the
  clean-up throw. It compares `evidence.path` only, as the prompt says.
- **If the guard's read fails, nothing is deleted.** The sentence reuses the "could not be removed ... deleteDraft
  removes it" shape and names the read error. A blind delete could remove the winner's file in the fake.
- **deleteEvidenceFiles**
  - lists the folder, then every entry folder (`Promise.allSettled`), then deletes all found files in one
    `Promise.allSettled`, in sorted path order;
  - reports unlisted entry folders before failed deletes;
  - counts `deleted` as files deleted.
  - The sorted order keeps 2g unchanged. Its `first` is the sorted-first file, and the fake fails the first
    delete call.
- **documentToEvidence**: the sha256 check moved before the path check, as the prompt asked. The reader's sentence
  is the same for every case.
- **evidenceEntryFolderOf** is exported and tested; the service does not use it.
- **The gate**
  - uses a new user `uid-preparer-b`;
  - adds the fake hook `afterNextUpload` (3.8);
  - asserts at step (4) as well as after (5), so the old code's failure shows the bytes mismatch itself.

### 9.3 Found, not fixed (for the planner)

1. **The rules cannot hash the bytes.** `metadata.sha256 == sha256` binds the path to the declared hash, not to the
   bytes. A client other than the service (with the prepare permission) can still write other bytes at
   `.../{sha}` while the entry is absent. V62 removes the race between two honest submissions, which is the §9.3
   case. A dishonest client is still caught only by 80J's re-hash, as before.
2. **Old flat-shape files.** No rule now matches `templateVerifications/{id}/evidence/{entryId}` (one segment). Any
   such file is read- and delete-denied by the default deny, for an Admin too. None exist (80H / 80H2 were never
   deployed), so deleteEvidenceFiles' delete of direct items works only in the fake (3-iv). A later file put there
   by hand would need the console.
3. **A delete makes up to 9 Firestore calls as written** (section 6). The limit is unverified.
4. **The baseline mix-up** (section 2): my edit landed during the first baseline run. It was repeated clean.

## 10. What 80I and 80J need that changed

**80I (the screen).**
- Show a photo by `entry.evidence.path` (for example `getDownloadURL(ref(storage, entry.evidence.path))`). Never
  build the path from the entry id: the path now holds the SHA-256.
- An entry folder can hold a second file: a loser's photo whose removal failed, with a sentence naming it. Show
  only the file the entry names. deleteDraft / deleteLeftoverEvidence remove the others.
- Deploy `storage.rules` and `firestore.rules` together, before the hosting build that uses the path. The Storage
  rules compile for the first time then.
- Test the Firestore-call limit live (delete: up to 9 calls).
- V57's paste box and RESULT §10 go to 80I (done-when 3 of 80H2).

**80J (the report).**
- The re-hash is unchanged: download `entry.evidence.path`, `sha256HexOf` the bytes, compare with
  `entry.evidence.sha256`.
- The strict reader now also guarantees the path ends in that SHA-256. A mismatch found by the re-hash means
  different bytes under a path that names the expected hash (9.3-1), not a shared path.
- The download file name stays `evidence.fileName` (`s{k}_n.png` / `.jpg`).

## 11. Files read beyond the prompt's list, and why

- `docs/PHASE_80H2_RESULT.md` §8.2 (lines 541-634): Task 5 says to type-check the test files "as 80H2 did (RESULT
  §8.2)".
- `tsconfig.json`: to build the temporary tsconfig for that check.
- `templateVerificationService.ts` :980-994 (a grep, not a read): the exact "hand value already" sentence for the
  gate's assertion; :994 is outside the listed ranges.
- Not read: `fakeFirestore.ts`. The gate's order is forced by the Storage hook, so how the Firestore fake's reads
  are scheduled did not matter.
