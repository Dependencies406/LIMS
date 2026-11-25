# Phase 79D — RESULT: corrections of a signed Template Validation Record

Date: 2026-11-12. Model: Claude Opus 5.5. Prompt: `docs/PHASE_79D_PROMPT_CORRECTIONS.md`.
Nothing committed, nothing deployed, no Firestore data touched, `firestore.rules` and
`firestore.indexes.json` not changed.

## 1. Pre-work (full paths)

- `git branch`: `* feature/trace-ui` (others: `claude/phase-75-email-code-login-5aad3b` (`+`, checked out in
  the worktree below), `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`,
  `feature/data-recorder`, `master`, `recovery-before-20251128-113145`, `recovery/20251128-115142`).
- `git worktree list`:
  - `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73
    [claude/phase-75-email-code-login-5aad3b] — left alone.
- `git status`: 100 lines (28 modified/deleted tracked files, the rest untracked), as the owner left them.
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - 4420 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 34908 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` — the dev server,
    from the main project folder.
  - 21940, 9748, 41644, 18284, 29864, 27228: `@modelcontextprotocol/server-pdf` (npx cache, not the project).
  - Nothing runs from `LIMS-New-Backup`.
- Working folder for every edit: `C:\Users\seela\Desktop\LIMS-New`.

## 2. Tests and tsc (full suite, `npx vitest run --testTimeout=30000`)

| When | Test files | Tests | Failed | `npx tsc --noEmit` |
|---|---|---|---|---|
| Before (baseline) | 288 | 5157 | 0 | exit 0, no output |
| Task 1 gate (after Task 1, before Task 3) | 289 | 5172 | 0 | exit 0 |
| After (final) | 289 | 5182 | 0 | exit 0 |

`src/services/__tests__/phase79dCorrections.test.tsx`: **25 tests** (15 storage/reset for Task 1e, 10 page
tests for Task 3). Only the three 79A tests of Task 1d were changed; every other existing test passed unchanged.

## 3. Files

| File | Lines | Bytes | Tracked by git |
|---|---|---|---|
| `src/services/validationDossierService.ts` | 651 | 28,918 | no (untracked since 79A) |
| `src/types/validationDossier.ts` | 86 | 3,577 | no |
| `src/services/recorderTemplateService.ts` (CRLF kept) | 942 | 42,468 | yes |
| `src/pages/RecorderTemplateBuilderPage.tsx` | 3381 | 185,349 | yes |
| `src/pages/TemplateValidationPage.tsx` | 1206 | 52,978 | no |
| `src/services/__tests__/phase79aDossierStorage.test.ts` | 941 | 45,907 | no |
| `src/services/__tests__/phase79dCorrections.test.tsx` (new) | 819 | 38,708 | no |
| `docs/adr/ADR-018-recorder-template-validation.md` | 319 | 18,336 | yes |
| `docs/PHASE_79D_RESULT.md` (this file, new) | — | — | no |

What changed:
- **Type**: `correctionReason?: string | null` with the R37 comment.
- **Service**: `documentToDossier` reads `data.correctionReason ?? null`; `evidenceFields` writes
  `correctionReason ?? null`; `DraftTarget.correctionReason`; `writeDraft` copies the corrected record's
  deviations read inside the transaction (R38) and sets the reason (first: null, correction: the trimmed
  reason, rerun/replaced: kept); `startCorrection(id, cases, uid, reason?)` with the R37/R36 refusals and the
  race comment; new `setCorrectionReason` (exported). `signDossier`, `deleteDraft`, `saveDraft`'s refusals and
  the 900,000-byte limit are not changed (the size checks measure the whole dossier object, so they count the
  new field without a change).
- **Reset**: `TemplateVersionResetValidatedError` (`signedCount`); optional 4th parameter checked after the
  record count, before listing the versions and again at the re-check; re-thrown. No import of the dossier service.
- **Builder page**: the 4th argument, the confirm sentence, the error message.
- **Validation page**: see §6 for the details of the screen; tests in the new file.
- **ADR-018 D11**: one note after the 79R note.

### 3.1 The 79A test diff (Task 1d, in full)

`phase79aDossierStorage.test.ts` is **untracked**, so `git diff` shows nothing for it. The diff below is
`diff -u` of the file as it was (rebuilt by reversing exactly the five replacements I made, each matched
once) against the file now:

```diff
--- a/src/services/__tests__/phase79aDossierStorage.test.ts
+++ b/src/services/__tests__/phase79aDossierStorage.test.ts
@@ -819,13 +819,13 @@
 
   it('startCorrection: refused on a draft; signed _v3 -> draft _v3_c2 (supersedes _v3); signed _c2 -> _v3_c3 (supersedes _c2)', async () => {
     await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
-    await expect(service.startCorrection(V3, [CASE_1], 'uid-admin')).rejects.toThrow(
+    await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.')).rejects.toThrow(
       `Validation record '${V3}' is a draft. Only a signed validation record is corrected; change the draft itself.`,
     );
     await service.signDossier(V3, SIGNATURE, 'uid-signer');
     const signedV3 = storeCopy((path) => path.startsWith(`${DOSSIERS}/${V3}/`) || path === `${DOSSIERS}/${V3}`);
 
-    const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin');
+    const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
     expect(c2).toMatchObject({
       id: `${V3}_c2`,
       templateId: TEMPLATE_ID,
@@ -840,7 +840,7 @@
     expect((await service.getDossierTraces(`${V3}_c2`)).map((trace) => trace.id)).toEqual([TRACE_T, TRACE_C]);
 
     await service.signDossier(`${V3}_c2`, SIGNATURE, 'uid-signer');
-    const c3 = await service.startCorrection(`${V3}_c2`, [CASE_1], 'uid-admin');
+    const c3 = await service.startCorrection(`${V3}_c2`, [CASE_1], 'uid-admin', 'A reason.');
     expect(c3).toMatchObject({ id: `${V3}_c3`, correctionNo: 3, supersedes: `${V3}_c2`, status: 'draft' });
 
     expect(storeCopy((path) => path.startsWith(`${DOSSIERS}/${V3}/`) || path === `${DOSSIERS}/${V3}`)).toEqual(signedV3);
@@ -851,20 +851,23 @@
     ]);
   });
 
-  it('the correction number counts every dossier of the version: correcting _v3 again after _c3 gives _c4', async () => {
+  it('79D (R36): correcting _v3 again while the _c3 draft is open is refused (one correction draft at a time); no _c4 exists', async () => {
     await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
     await service.signDossier(V3, SIGNATURE, 'uid-signer');
-    await service.startCorrection(V3, [CASE_1], 'uid-admin');
+    await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
     await service.signDossier(`${V3}_c2`, SIGNATURE, 'uid-signer');
-    await service.startCorrection(`${V3}_c2`, [CASE_1], 'uid-admin');
-    const c4 = await service.startCorrection(V3, [CASE_1], 'uid-admin');
-    expect(c4).toMatchObject({ id: `${V3}_c4`, correctionNo: 4, supersedes: V3 });
+    await service.startCorrection(`${V3}_c2`, [CASE_1], 'uid-admin', 'A reason.');
+    await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.')).rejects.toThrow(
+      `Validation record '${V3}' cannot be corrected: the correction draft '${V3}_c3' of template '${TEMPLATE_ID}' v3 is open. ` +
+        'Continue that draft or delete it first; only one correction draft of a version is open at a time (R36). Nothing was written.',
+    );
+    expect(await service.getDossier(`${V3}_c4`)).toBeNull();
   });
 
   it('saveCorrectionDraft rebuilds a correction draft in place; it refuses a first dossier and a signed correction', async () => {
     await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
     await service.signDossier(V3, SIGNATURE, 'uid-signer');
-    await service.startCorrection(V3, [{ ...caseCopy(), id: 'case-1-copy' }], 'uid-admin');
+    await service.startCorrection(V3, [{ ...caseCopy(), id: 'case-1-copy' }], 'uid-admin', 'A reason.');
     await service.setDeviations(`${V3}_c2`, [DEVIATION], 'uid-admin');
 
     const rebuilt = await service.saveCorrectionDraft(`${V3}_c2`, [CASE_1], 'uid-admin-2');
```

### 3.2 `git diff` of the tracked files changed

`src/pages/RecorderTemplateBuilderPage.tsx`:

```diff
@@ -14,8 +14,10 @@ import { useNavigate, useParams } from 'react-router-dom';
 import {
   recorderTemplateService,
   TemplateVersionResetBlockedError,
+  TemplateVersionResetValidatedError,
   TemplateVersionDeleteBlockedError,
 } from '../services/recorderTemplateService';
+import { validationDossierService } from '../services/validationDossierService';
 import { getTemplateEquipmentTypeIds } from '../utils/templateEquipmentTypes';
@@ -980,7 +982,8 @@
         `Reset "${original.name}"'s version counter back to 0? The next Publish will become v1 again. ` +
-          `This is refused if any record references this template at any version — nothing is lost silently.`,
+          `This is refused if any record references this template at any version — nothing is lost silently. ` +
+          `It is also refused if this template has a signed Template Validation Record.`,
@@ -991,6 +994,8 @@
         (id) => calibrationRecordService.getRecordCountByTemplateId(id),
+        // Phase 79D (R35): a template with a signed validation record is never reset.
+        (id) => validationDossierService.listDossiers(id).then((all) => all.filter((d) => d.status === 'signed').length),
       );
@@ -999,6 +1004,10 @@
       if (e instanceof TemplateVersionResetBlockedError) {
         showError(`Cannot reset — ${e.recordCount} record(s) reference this template.`);
+      } else if (e instanceof TemplateVersionResetValidatedError) {
+        showError(
+          `Cannot reset — this template has ${e.signedCount} signed Template Validation Record(s). Publish a new version instead.`,
+        );
       } else {
```

`src/services/recorderTemplateService.ts` (git warns that CRLF will become LF the next time git touches it; the
file was CRLF before and is CRLF now, 942 CR / 942 LF):

```diff
@@ -77,6 +77,28 @@ export class TemplateVersionResetBlockedError extends Error {
   }
 }
 
+/**
+ * Phase 79D (owner ruling R35, ADR-018 D11): thrown by resetTemplateVersion
+ * when the template has a SIGNED Template Validation Record, of any version and
+ * any correction number. A signed validation record names a version snapshot
+ * and is never deleted; a reset would delete that snapshot and let a later
+ * publish put another one under the same version number. Such a template is
+ * never reset again: a change is a new published version.
+ */
+export class TemplateVersionResetValidatedError extends Error {
+  readonly signedCount: number;
+
+  constructor(signedCount: number) {
+    super(
+      `Cannot reset this template's version — the template has ${signedCount} signed Template Validation Record(s). ` +
+        `A signed validation record is never deleted, so this template's versions cannot be reset. ` +
+        `Publish a new version instead (ADR-018 D11, R35).`,
+    );
+    this.name = 'TemplateVersionResetValidatedError';
+    this.signedCount = signedCount;
+  }
+}
+
@@ -697,17 +719,29 @@ export const recorderTemplateService = {
    * same as before.
+   *
+   * **Phase 79D (R35): `countSignedValidationRecords`, optional.** When
+   * given, it is checked next to the record count, both times; above 0 the
+   * reset throws TemplateVersionResetValidatedError and writes nothing. It is
+   * injected for the same reason as the record count: validationDossierService
+   * imports this service, so this service cannot import it back. Without it
+   * the reset behaves exactly as before (older callers and tests).
    */
   async resetTemplateVersion(
     id: string,
     resetBy: string,
     countRecordsReferencingTemplate: (templateId: string) => Promise<number>,
+    countSignedValidationRecords?: (templateId: string) => Promise<number>,
   ): Promise<void> {
     try {
       const recordCount = await countRecordsReferencingTemplate(id);
       if (recordCount > 0) {
         throw new TemplateVersionResetBlockedError(recordCount);
       }
+      if (countSignedValidationRecords) {
+        const signedCount = await countSignedValidationRecords(id);
+        if (signedCount > 0) throw new TemplateVersionResetValidatedError(signedCount);
+      }
@@ -721,6 +755,10 @@
       if (recheckedCount > 0) {
         throw new TemplateVersionResetBlockedError(recheckedCount);
       }
+      if (countSignedValidationRecords) {
+        const recheckedSigned = await countSignedValidationRecords(id);
+        if (recheckedSigned > 0) throw new TemplateVersionResetValidatedError(recheckedSigned);
+      }
@@ -768,6 +806,7 @@
       if (error instanceof TemplateVersionResetBlockedError) throw error;
+      if (error instanceof TemplateVersionResetValidatedError) throw error;
       if (error.message) throw error;
```

`docs/adr/ADR-018-recorder-template-validation.md`: `git diff` of this file also shows the earlier uncommitted
79A–79R amendments (69 lines in total). The 79D hunk alone, added after the 79R note (old :234-236):

```diff
 Firestore collection, document ids and stored data keep the word 'dossier'.
 
+**Amended 2026-11-12 (Phase 79D, owner rulings R35-R38).** Only the newest signed
+validation record of a version is corrected, and only one correction draft of a version
+is open at a time, so the history is one line (`_v2` -> `_v2_c2` -> `_v2_c3`). A
+correction carries a written reason (`correctionReason`), which may be changed while it
+is a draft and is frozen with it when it is signed, and it starts with the corrected
+record's deviations. A template with a signed validation record is never reset
+(`resetTemplateVersion` refuses it): a change is a new published version. Implemented in
+`src/services/validationDossierService.ts` and `src/services/recorderTemplateService.ts`;
+`firestore.rules` is unchanged.
+
 ### D12 — Authorization: single admin, no separation of duties
```

`firestore.rules` and `firestore.indexes.json`: not edited. Their last-modified time is 2026-11-11 22:23
(before this session); `git diff --stat` on them shows only the earlier uncommitted 79A–79C changes.

## 4. Reading of `firestore.rules:360-444`

Create (:416-421):

```
      allow create: if isAdmin() &&
        request.resource.data.status == 'draft' &&
        request.resource.data.signature == null &&
        request.resource.data.createdBy == request.auth.uid &&
        request.resource.data.updatedBy == request.auth.uid &&
        (isFirstDossier(request.resource.data) || isCorrection(request.resource.data));
```

Update (:422-433) fixes `templateId`, `version`, `correctionNo`, `supersedes`, `createdAt`, `createdBy`, needs the
stored `status == 'draft'`, and allows `status` 'draft' with `signature == null` or 'signed' with
`signature.signedByUid == request.auth.uid`. `isFirstDossier` (:395-399) and `isCorrection` /
`correctsSignedDossier` (:401-413) read only `correctionNo`, `supersedes`, `templateId`, `version` and the corrected
record's `status`, `templateId`, `version`. No rule uses `keys()`, `hasOnly`, `hasAll` or `diff`, and no rule
reads `deviations` or `correctionReason`. So by reading:
- a create with `correctionReason` (string or null) and a non-empty `deviations` list is accepted;
- `setCorrectionReason`'s update (`correctionReason`, `updatedAt`, `updatedBy`) is accepted on a draft and refused
  on a signed record (stored status).

Not verified against a real Firestore or the emulator (none is configured). What the rules do NOT enforce, and
this phase did not add (rules were not to change): a correction without a reason, a second open correction draft,
and a correction of a signed record that is not the newest. Those are refused by the service only (§6).

## 5. Refusal messages, verbatim

`startCorrection`, in this order (`<id>` = the record asked to be corrected):
1. `Validation record '<id>' is a draft. Only a signed validation record is corrected; change the draft itself.` (unchanged)
2. `Validation record '<id>' cannot be corrected without a reason: a correction needs a written reason why the signed validation record is corrected (R37). Nothing was written.`
3. `Validation record '<id>' cannot be corrected: the correction draft '<draft id>' of template '<templateId>' v<version> is open. Continue that draft or delete it first; only one correction draft of a version is open at a time (R36). Nothing was written.`
4. `Validation record '<id>' cannot be corrected: it is not the newest signed validation record of template '<templateId>' v<version>. Only '<newest signed id>' may be corrected (R36). Nothing was written.`

`setCorrectionReason`:
- `Validation record '<id>': a correction needs a written reason why the signed validation record is corrected (R37); the reason given is blank. Nothing was written.`
- `Validation record '<id>' is not a correction, so it has no reason for correction (R37). Nothing was written.`
- a signed record: the existing `Validation record '<id>' is signed. A signed validation record is never changed or deleted (R15); start a correction instead.`
- a missing record: the existing `Validation record '<id>' does not exist.`

`resetTemplateVersion` (`TemplateVersionResetValidatedError`):
- `Cannot reset this template's version — the template has <N> signed Template Validation Record(s). A signed validation record is never deleted, so this template's versions cannot be reset. Publish a new version instead (ADR-018 D11, R35).`

Builder page toast: `Cannot reset — this template has <N> signed Template Validation Record(s). Publish a new version instead.`

On screen (validation page):
- Start correction without a reason: `Write the reason for the correction first: a correction needs a written reason (R37).`
- blank reason while changing it: `The reason cannot be blank: a correction needs a written reason (R37).` (Save reason disabled)
- signing blocked: `Save or discard the change to the reason for correction first.`
- R39 confirm: `<Run again | Delete draft> throws away your unsaved changes to <the deviations | the reason for correction | the deviations and the reason for correction>. Throw them away?`

## 6. What proved wrong in this prompt, and what is left open

Wrong or inexact in the prompt (evidence):
1. **Task 1d / Task 5.3: "Show the diff of this file" and "the git diff of every tracked file".**
   `phase79aDossierStorage.test.ts` is not tracked — `git ls-files --error-unmatch` answers "did not match any
   file(s) known to git" for it, and for `validationDossierService.ts`, `validationDossier.ts` and
   `TemplateValidationPage.tsx`. `git diff` therefore shows nothing for them. I did not stop for this (it changes
   no code); the 79A diff in §3.1 was rebuilt with `diff -u`. The ADR's `git diff` mixes in the earlier
   uncommitted amendments; §3.2 shows the 79D hunk alone.
2. Small line references: `TemplateVersionResetBlockedError` is at `recorderTemplateService.ts:66-78` (doc comment
   from :58), not :59-75; `handleResetVersion` ends at :1008, not :1005. The other stated facts I checked were
   right (service line ranges, the 79A test lines :820/:854/:864, the 3-argument callers, the page line ranges,
   the 79B `actionButtons()` list and the `_v2` `getDossier` call).
3. **Gap in Task 3b/3e** (a design question, not a stated fact): the page's existing reset of unsaved deviation
   changes is keyed on the record's `updatedAt`, so saving the reason (which reloads the record) would silently
   throw away unsaved deviation changes. I did not change that 79C behaviour: "Save reason" is disabled, with a
   note, while the deviations have unsaved changes. Saving the deviations does not touch an unsaved reason change
   (the reason form is reset only when another record is shown or the record is signed).

Process note: I wrote the Task 2 edit (builder page) before the Task 1 gate run, against "nothing else starts
until 1e passes". The gate run (289 / 5172, tsc 0) included that edit; no screen work (Task 3) started before it.

Choices I made that the owner may want to rule on:
- The "Correct this validation record" button is shown only when the template has a built-in reference case
  (the same row as Run), because `startCorrection` needs cases. On a signed record without one, there is no
  button.
- In `startCorrection` the R37/R36 checks now come before reading the published version, so for a record whose
  version is gone, the R36 refusal (if any) is given first.
- R39 asks its question first; Run again and Delete draft then still ask their 79B question (two dialogs when
  something is unsaved, one otherwise, as the 79B tests require).
- Opening "Change reason" counts as an unsaved change (blocks signing, triggers R39) until saved or discarded, as an
  open deviation form already does.

Left open:
- The R36 checks run on a query outside the transaction (as the prompt asked). Two admins starting at once get the
  same `_c${n}`; the second is refused by "already exists". A client that bypasses the service could still create
  a correction the service refuses; the unchanged rules would accept it (§4).
- `firestore.rules` does not enforce R36/R37 (see §4).
- The builder page now imports `validationDossierService` (and with it `validationDossierBuild`); not the
  3,498-line built-in case. Bundle size not measured.
- No browser check: the page needs an admin sign-in on the live project, and "Correct" would write live data. The
  hand check below is the owner's.
- The Phase 80 PDF does not print the reason yet (R37 names Phase 80).

## 7. The owner's hand check list (from "Done when")

1. `docs/PHASE_79D_RESULT.md` exists: full suite passes with only the three 79A tests changed (diff shown), tsc 0,
   `firestore.rules` not changed.
2. The owner deploys hosting (`npm test` runs first; if a known flaky test fails, run it again), then on the Force
   template's validation page (signed `QEib8ZCJMfvIcreCVYNJ_v2`):
   - a. "Correct this validation record" is shown; "Start correction" with an empty reason is refused.
   - b. With a reason: draft `QEib8ZCJMfvIcreCVYNJ_v2_c2` appears, says "Corrects ..._v2", shows the reason and the
     deviations of `_v2`; Run again gives 1116 pass / 0 fail / 10 not checked.
   - c. The Other validation records table shows `_v2` with "Replaced by" `_v2_c2`.
   - d. Change a deviation without saving, click Delete draft: a warning appears; Cancel keeps everything.
   - e. Delete draft (confirm): the page shows the signed `_v2` again, with the Correct button; `_c2` is gone.
   - f. **Do NOT sign the correction draft** — a signed record can never be deleted (R25).
   - g. Reset Version on the Force template is refused (by its records or by the signed validation record).

I deployed nothing and committed nothing.
