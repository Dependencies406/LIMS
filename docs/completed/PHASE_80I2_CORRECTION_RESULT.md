# Phase 80I2 correction - RESULT (Calculator-photo Storage rules within the two-document limit)

Date: 2026-11-20. Model: Claude Sonnet 5.5. Prompt: `docs/PHASE_80I2_CORRECTION_STORAGE_RULES.md`.
Touched: `storage.rules` and this file only. Nothing deployed; no live Firestore or Storage write.

## 1. Pre-work (as run, `GIT_OPTIONAL_LOCKS=0`)
- Working folder: `C:\Users\seela\Desktop\LIMS-New`
- Branch: `feature/trace-ui`; HEAD `4cf4cb4` (as expected).
- Worktrees:
  - `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 [claude/phase-75-email-code-login-5aad3b] (not touched)
- `git status --short`: 193 lines (as expected; `Claude outputs/` is the known extra line, not touched).
- node processes: `npm run dev` (PID 12196) and vite (PID 21364) with the script path
  `C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js`, i.e. served from the main folder.
  Four more node processes belong to `@modelcontextprotocol/server-pdf` (npx cache under AppData). Nothing runs from
  LIMS-New-Backup.

## 2. Baseline
HEAD is 4cf4cb4 and the list of non-docs files newer than `docs\PHASE_80I2_RESULT.md` (LastWriteTime 11/20/2026
11:30:47) is EMPTY (output between `NEWER FILES:` and `END LIST` was blank). The baseline suite was therefore not run
separately; the final full run (section 5) serves as the count.

## 3. Task 1 - the gate (passed)
- `Get-FileHash storage.rules -Algorithm MD5` = 2758CC5A6A456C6C6FDB29734690598F
- Size 7808 bytes, 158 LF, 0 CR, no BOM.
- Lines as read:
  - 96:  `    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60, V62) - one photo per hand`
  - 143: `    }`
  - 144: (empty)
  - 145: `    // Phase 80I1 correction (Q42): listing the calculator-photo folder of a verification. A list request is`
- Copy of the old file saved outside the repo: `C:\Users\seela\AppData\Local\Temp\phase80i2c-before\storage.rules`
  (same MD5).

## 4. Task 2 - replace lines 96-143
- The block was taken from the prompt file by program (every line strictly between the BEGIN and END marker lines;
  the prompt file has 0 CR bytes): 48 lines, 0 non-ASCII bytes, MD5 (lines joined with LF plus a final LF)
  = C3C006B08EB191B56DCAABECE216C5C9 (matches).
- New `storage.rules` = old lines 1-95 + the 48 block lines + old lines 144-158, UTF-8 without BOM: 158 LF, 0 CR,
  last byte LF, MD5 = **2C5550E3CC0889730A2575D31E37B76D** (matches). 
- `git status --short` is still 193 lines before this RESULT was written (storage.rules was already listed as modified).
- `git diff --no-index --stat`: 1 file changed, 25 insertions(+), 25 deletions(-). Three hunks, all inside lines
  93-145 (changed lines only in 96-143; the rest is context). Full diff (old copy against new file):

```diff
diff --git "a/C:\\Users\\seela\\AppData\\Local\\Temp\\phase80i2c-before\\storage.rules" b/storage.rules
index 83d5aa3..8c09350 100644
--- "a/C:\\Users\\seela\\AppData\\Local\\Temp\\phase80i2c-before\\storage.rules"
+++ b/storage.rules
@@ -93,16 +93,23 @@ service firebase.storage {
         firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin';
     }
 
-    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60, V62) - one photo per hand
-    // value (an entry or a correction), PNG or JPEG of 1 byte to 10 MiB, stored as given with its SHA-256
-    // as custom metadata, at templateVerifications/{verificationId}/evidence/{entryId}/{sha256} (V62: the
-    // SHA-256 in the path, so two different photos of one entry never share a path). Written by a preparer
-    // while the draft is locked and its sample confirmed, and only until the entry it proves exists, so a
-    // photo never changes once its hand value is stored. Deleted by an Admin at any time (V16), or by a
-    // preparer when the record is gone (deleteDraft, V60) or, in a draft, when no stored entry names it (a
-    // failed submission): never the photo an entry names. The role and permission are read from Firestore
-    // and fail CLOSED as firestore.rules templateVerifications does. Only the service checks that a numeric
-    // step has a photo, that the SHA-256 is of the stored bytes, and the stored size.
+    // Template verification calculator photos (Phase 80H2; owner rulings V57-V60, V62; rewritten by the 80I2
+    // correction, owner ruling V75) - one photo per hand value (an entry or a correction), PNG or JPEG of 1 byte
+    // to 10 MiB, stored as given with its SHA-256 as custom metadata, at
+    // templateVerifications/{verificationId}/evidence/{entryId}/{sha256} (V62).
+    // LIMIT (Firebase docs, "Enhance with Cloud Firestore"): no more than TWO Firestore documents may be
+    // accessed in a single Storage Rules evaluation. Hence:
+    //   - create: only a holder of templateVerification.prepare (users + roles: two documents). The draft's
+    //     state is NOT checked here: firestore.rules lets an entry name a photo only on a locked, confirmed
+    //     draft, and only a photo that an entry names counts in the record and the report.
+    //   - no update: a stored photo is never overwritten, by anyone (replaces the 80H2 entry check).
+    //   - delete: anyone signed in when the record is gone (deleteDraft, V60) or, in a draft, when no stored
+    //     entry names the photo (a failed submission): record + entry, two documents. An Admin at any time
+    //     (V16), checked LAST so that the other cases never read a third document. Never the photo an entry
+    //     names in a draft (not even an Admin: that needs three documents; delete the draft instead).
+    // The role and permission are read from Firestore and fail CLOSED as firestore.rules templateVerifications
+    // does. Only the service checks that a numeric step has a photo, that the SHA-256 is of the stored bytes,
+    // and the stored size.
     match /templateVerifications/{verificationId}/evidence/{entryId}/{sha256} {
       function callerRole() {
         return firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role;
@@ -115,16 +122,9 @@ service firebase.storage {
       function canPrepare() {
         return request.auth != null && callerHasPermission('templateVerification.prepare');
       }
-      function isLockedConfirmedDraft() {
-        let record = firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data;
-        return record.status == 'draft' && record.setsLockedAt != null && record.sampleConfirmedAt != null;
-      }
       allow read: if request.auth != null;
-      allow create, update: if canPrepare() &&
+      allow create: if canPrepare() &&
         entryId.matches('^s[1-9][0-9]*_[1-9][0-9]*$') &&
-        firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) &&
-        isLockedConfirmedDraft() &&
-        !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)) &&
         request.resource.size >= 1 &&
         request.resource.size <= 10 * 1024 * 1024 &&
         request.resource.contentType in ['image/png', 'image/jpeg'] &&
@@ -132,14 +132,14 @@ service firebase.storage {
         request.resource.metadata.sha256.matches('^[0-9A-F]{64}$') &&
         sha256.matches('^[0-9A-F]{64}$') &&
         request.resource.metadata.sha256 == sha256;
+      allow update: if false;
       allow delete: if request.auth != null && (
-        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin' ||
-        (canPrepare() && (
-          !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) ||
-          (firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data.status == 'draft' &&
-            (!firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)) ||
-              firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence == null ||
-              firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence.sha256 != sha256)))));
+        !firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)) ||
+        (firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)).data.status == 'draft' &&
+          (!firestore.exists(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)) ||
+            firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence == null ||
+            firestore.get(/databases/(default)/documents/templateVerifications/$(verificationId)/entries/$(entryId)).data.evidence.sha256 != sha256)) ||
+        firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'admin');
     }
 
     // Phase 80I1 correction (Q42): listing the calculator-photo folder of a verification. A list request is
```

## 5. Final checks
- `npx vitest run --reporter=dot`: **Test Files 309 passed (309); Tests 5610 passed (5610)**; 0 failed; exit code 0
  (start 13:26:32, duration 434.71 s). No known flaky item failed.
- `npx tsc --noEmit`: exit code 0, no output.
- `npm run build`: not run (not required by the prompt).
- No test reads `storage.rules`, so the counts are unchanged from 80I2 (309 / 5610), as the prompt predicted.

## 6. Where the prompt was wrong
Nothing found wrong. Every stated fact checked held: file MD5, line count, LF only, lines 96/143/144/145, branch and
HEAD, worktrees, status count 193, empty newer-files list, block 48 lines and both MD5s.
One extra check on the live-check steps (Done-when 3f/3g): `deleteDraft` (`templateVerificationService.ts`) deletes
the record in its transaction FIRST and removes the photos afterwards, so the new delete rule's first case
("record is gone", one document read) is what lets a non-admin preparer clear the evidence folder. That agrees with
the prompt.
Still UNVERIFIED, as the prompt says (to be tested live by the owner, Done-when 3): that Storage counts only the
documents an evaluation actually reads when `||` / `&&` stop early (the delete rule relies on it), and that `exists`
and `get` of the same document count as one (the create rule relies on it for the roles document). The rules were
not compiled or tested by me; the Firebase compiler is not part of this check.

## 7. Files read beyond the list
- `storage.rules` lines 140-159 (after the edit, to see the tail of the new file; inside the listed 90-158 range plus
  the final blank line).
- A grep of `src` (non-test) for `deleteDraft`, and `src/services/templateVerificationService.ts` lines 1360-1450,
  to check that the record is deleted before the photos (see section 6).
- `docs/PHASE_80I2_RESULT.md` file timestamp only (baseline check).
