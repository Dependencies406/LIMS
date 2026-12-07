# Phase 80K2 - result: the old Template Validation Record rules block removed

Plain summary: the 87-line block for `recorderTemplateValidations` (comment, match block and its `traces`
sub-block, plus one blank line) is deleted from `firestore.rules`. Nothing else was changed. Nothing was deployed,
committed or restored. Firestore will now refuse every app read and write of the old collection (default deny);
the stored documents stay (V128).

## 1. Pre-work (full output)

    git branch
    + claude/phase-75-email-code-login-5aad3b
      feature/analysis-module
      feature/calculation-trace
      feature/ci-test-gate
      feature/data-recorder
    * feature/trace-ui
      master
      recovery-before-20251128-113145
      recovery/20251128-115142

    git rev-parse --short HEAD   ->  f78d7d6

    git worktree list
    C:/Users/seela/Desktop/LIMS-New   f78d7d6 [feature/trace-ui]
    C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]

Note: this worktree is NOT marked "prunable" in today's listing (the prompt expected "prunable"). Not touched.

    git status --short   ->  64 lines (as expected) before the edit; 65 after (firestore.rules added). No unexpected lines.

    node.exe processes:
    16044  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
    26404  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js"

Both run from C:\Users\seela\Desktop\LIMS-New. Nothing runs from LIMS-New-Backup.

## 2. Baseline (carried, not run)

    $since = (Get-Item docs\completed\PHASE_80K1_RESULT.md).LastWriteTime   ->  11/25/2026 14:36:30
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }
    Output: (empty - 0 files)

HEAD is f78d7d6 and the list is empty, so the suite was not run before the edit. Baseline: 313 files / 5650 tests / 0 failed.

## 3. Task 1 gate (before the edit)

- `git status --short firestore.rules`: no output.
- MD5: C7BFCB41DC41D962F8DDDB2750C91CFD (as expected).
- Line count: 1527 (as expected).
- `recorderTemplateValidations` on lines 388, 409, 440, 443 (exactly as expected).
- Line checks, all as stated: :358 `    }`; :359 blank; :360 starts `    // Recorder Template Validations collection`;
  :388 `    match /recorderTemplateValidations/{dossierId} {`; :445 `    }`; :446 blank;
  :447 starts `    // Template Verifications (Phase 80H`.

## 4. Task 2 (after deleting lines 360-446)

Done with `sed -i '360,446d' firestore.rules`.

- `git diff --numstat -- firestore.rules`: `0  87  firestore.rules`
- MD5: 13B65D191F626A0E720C8B31200FFEF8 (as expected)
- Line count: 1440 (as expected)
- `Select-String 'recorderTemplateValidations|dossier'`: no output (also no match with grep)
- CR bytes: 0 (LF only); no BOM (file starts with `rul`); final byte is a newline.
- Lines 355-362 now read:

        allow read: if request.auth != null;
        allow write: if request.auth != null &&
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      }
                                                (blank)
      // Template Verifications (Phase 80H; owner rulings V43, V46-V55; ADR-018
      // D11 storage pattern) - the verification of a published Recorder Template
      // version by the new process. Its id is `${templateId}_v${version}`

## 5. Full `git diff -- firestore.rules`

```diff
diff --git a/firestore.rules b/firestore.rules
index a8a32c7..69f3f14 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -357,93 +357,6 @@ service cloud.firestore {
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
     }
 
-    // Recorder Template Validations collection (ADR-018 D11 as amended
-    // 2026-11-11, Phase 79A; owner rulings R11, R15, R16) - one Validation
-    // Dossier per validated Recorder Template version. Its id is
-    // `${templateId}_v${version}` (correctionNo 1), or
-    // `${templateId}_v${version}_c${n}` (correctionNo n >= 2) for a correction
-    // of a SIGNED dossier of the same template version, which `supersedes`
-    // names. Read: any authenticated user. Create, update, delete: admins only.
-    // A dossier is created as an unsigned draft. A draft may be changed,
-    // signed (signature.signedByUid must be the caller) or deleted. A signed
-    // dossier is never changed or deleted (R15): update and delete need the
-    // STORED status to be 'draft', so nothing turns 'signed' back. templateId,
-    // version, correctionNo, supersedes, createdAt and createdBy never change.
-    // The 900,000-byte limit (R16) is enforced in validationDossierService.ts:
-    // rules cannot measure a document's bytes. Phase 79B (owner ruling R19):
-    // the caller's uid must be createdBy and updatedBy on create, and updatedBy
-    // on every update.
-    //
-    // traces/{traceId}: one Calculation Trace per case per direction, always
-    // written in the SAME transaction as its dossier. Create and update check
-    // the dossier with getAfter(): that transaction may be creating the
-    // dossier, and get() reads the database as it was BEFORE the transaction,
-    // where a new dossier does not exist yet; getAfter() reads it as the
-    // transaction will leave it - a draft. Delete checks it with get():
-    // deleteDraft deletes the dossier in the same transaction, so getAfter()
-    // would find no dossier at all, while get() sees it as it was before - a
-    // draft. Either way no trace of a signed dossier is written or deleted,
-    // and signing cannot share a transaction with a trace write (getAfter()
-    // would see 'signed').
-    match /recorderTemplateValidations/{dossierId} {
-      // Phase 79C (R26): the role is compared case-insensitively, as the app does (AuthContext.tsx:107).
-      function isAdmin() {
-        return request.auth != null &&
-          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin';
-      }
-      // `${templateId}_v${version}`: the first dossier of a version; it corrects nothing.
-      function isFirstDossier(data) {
-        return data.correctionNo == 1 &&
-          data.supersedes == null &&
-          dossierId == data.templateId + '_v' + string(data.version);
-      }
-      // `${templateId}_v${version}_c${n}`, n >= 2: corrects a signed dossier of the same template version.
-      function isCorrection(data) {
-        return data.correctionNo is int &&
-          data.correctionNo >= 2 &&
-          dossierId == data.templateId + '_v' + string(data.version) + '_c' + string(data.correctionNo) &&
-          data.supersedes is string &&
-          correctsSignedDossier(data);
-      }
-      function correctsSignedDossier(data) {
-        let corrected = get(/databases/$(database)/documents/recorderTemplateValidations/$(data.supersedes)).data;
-        return corrected.status == 'signed' &&
-          corrected.templateId == data.templateId &&
-          corrected.version == data.version;
-      }
-
-      allow read: if request.auth != null;
-      allow create: if isAdmin() &&
-        request.resource.data.status == 'draft' &&
-        request.resource.data.signature == null &&
-        request.resource.data.createdBy == request.auth.uid &&
-        request.resource.data.updatedBy == request.auth.uid &&
-        (isFirstDossier(request.resource.data) || isCorrection(request.resource.data));
-      allow update: if isAdmin() &&
-        resource.data.status == 'draft' &&
-        request.resource.data.updatedBy == request.auth.uid &&
-        request.resource.data.templateId == resource.data.templateId &&
-        request.resource.data.version == resource.data.version &&
-        request.resource.data.correctionNo == resource.data.correctionNo &&
-        request.resource.data.supersedes == resource.data.supersedes &&
-        request.resource.data.createdAt == resource.data.createdAt &&
-        request.resource.data.createdBy == resource.data.createdBy &&
-        ((request.resource.data.status == 'draft' && request.resource.data.signature == null) ||
-         (request.resource.data.status == 'signed' &&
-          request.resource.data.signature.signedByUid == request.auth.uid));
-      allow delete: if isAdmin() && resource.data.status == 'draft';
-
-      match /traces/{traceId} {
-        allow read: if request.auth != null;
-        allow create, update: if request.auth != null &&
-          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin' &&
-          getAfter(/databases/$(database)/documents/recorderTemplateValidations/$(dossierId)).data.status == 'draft';
-        allow delete: if request.auth != null &&
-          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin' &&
-          get(/databases/$(database)/documents/recorderTemplateValidations/$(dossierId)).data.status == 'draft';
-      }
-    }
-
     // Template Verifications (Phase 80H; owner rulings V43, V46-V55; ADR-018
     // D11 storage pattern) - the verification of a published Recorder Template
     // version by the new process. Its id is `${templateId}_v${version}`
```

## 6. Final counts

- vitest (`npx vitest run --reporter=dot`, whole suite): 313 test files passed (313), 5650 tests passed (5650),
  0 failed; exit code 0. Same as the baseline.
- `npx tsc --noEmit`: exit code 0, no output.
- `npm run build`: exit code 0 (only the usual chunk-size warning; "built in 35.57s").

## 7. Anything in the prompt found to be wrong

- The worktree `claude/phase-75-email-code-login-5aad3b` is not shown as "prunable" in `git worktree list` today.
  Harmless; it was left alone.
- Nothing else. All stated line numbers, counts and hashes matched.

Not done, by design (V139): no deploy, no `--dry-run`, no commit. `firestore.indexes.json`, `storage.rules`, tests
and source files are untouched. At the final deploy step the owner pastes the live rules (R18, expected
c7bfcb41dc41d962f8dddb2750c91cfd), then deploys hosting, then rules + indexes.
