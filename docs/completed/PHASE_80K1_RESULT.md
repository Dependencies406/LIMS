# Phase 80K1 — RESULT: old Template Validation Record feature removed, new Reset guard

Date: 2026-11-25. Branch `feature/trace-ui`, HEAD f78d7d6. Nothing staged, committed, pushed or deployed.
No template was reset; nothing was written to Firestore or Storage.

**Outcome:** every gate passed and every task is done. Final run: 313 files / 5650 tests, 0 failed. tsc 0, build 0,
and every dist check passes. The owner checks (dev server and live site), the hosting deploy and the Force reset
(V133) are still to do.

## 1. Pre-work

```
git branch            -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                         feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                         recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> f78d7d6
git worktree list
  C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
  C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
git status --short (16 lines, exactly the expected ones)
   D docs/PHASE_80J2_STATUS.md
   D docs/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md
   D docs/PHASE_80J3_RESULT.md
  ?? .agents/
  ?? "Claude outputs/"
  ?? LIMS-Note.txt
  ?? docs/PHASE_80J3_STATUS.md
  ?? docs/PHASE_80K1_PROMPT_REMOVE_OLD_VALIDATION.md
  ?? docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json
  ?? docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx
  ?? docs/completed/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md
  ?? docs/completed/PHASE_80J3_RESULT.md
  ?? docs/validation-reports/platform-validation-local-2026-11-25T06-18-24-951Z-f78d7d6a7da5.md
  ?? docs/validation-reports/platform-validation-local-2026-11-25T06-31-47-152Z-f78d7d6a7da5.md
  ?? serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json
  ?? skills-lock.json
Get-CimInstance Win32_Process node.exe -> no node process at all
netstat :5173                         -> nothing listening
```
Working folder: `C:\Users\seela\Desktop\LIMS-New`. `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` exists, and nothing
runs from it (no node process exists). No dev server ran during this phase. The worktree
`.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched. LIMS-Note.txt was not opened.

## 2. Baseline (before any edit)

- `npx vitest run --reporter=dot`: **324 files / 5902 tests passed, 0 failed** (exit 0, 423 s). There were no failures,
  so no file needed an alone-run.
- `npx tsc --noEmit`: exit 0.

## 3. Task 1 — Gate

### 1a. md5 / lines / CR of the 15 files — all equal the table
```
src/App.tsx | 7bda261e40134756fd9b67e6060d7db2 | 252 | 0
src/pages/RecorderTemplatesListPage.tsx | 4df134b7986da600771f32dc495d671d | 296 | 0
src/pages/RecorderTemplateBuilderPage.tsx | 919271f2289a1ab43bdf9baddaab6a18 | 3408 | 0
src/services/recorderTemplateService.ts | 9c6be60180175d97d80799ef8f9bbd81 | 942 | 942
src/services/templateVerificationService.ts | dadc271948725f5a150f9f41b66c1f2b | 1626 | 0
src/services/templateVerification/preparerModel.ts | a56480ec80b99985ae004fb2e45314b5 | 149 | 0
src/services/templateVerification/reviewModel.ts | 5c94b71f56177ba09346d3e708e34c99 | 330 | 0
src/services/templateVerification/mockupInputSet.ts | 949426ebf239ba69a4089782970eb51a | 173 | 0
src/services/templateVerification/verificationRecord.ts | 73af3572d41e799b7f38a21620111a45 | 501 | 0
src/pages/TemplateVerificationPage.tsx | 36b24f22e9bf084709f5db6e3d375dc5 | 1186 | 0
src/services/__tests__/phase80hVerificationRecord.test.ts | c016a0ba460d56f3c8722824a7ea5210 | 630 | 0
src/services/__tests__/phase80i2bPreparerModel.test.ts | 1437320de7096ed179cd9453ed9d66a2 | 256 | 0
src/services/__tests__/phase80i3bReviewModel.test.ts | 9153f428793f65dd4c73f37330b35769 | 371 | 0
src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts | c1ac1e3b263e259ec8d62722791d0c09 | 199 | 0
src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx | 77c82636fe69cdb13d9cf2cdc9843628 | 653 | 0
```
(md5 by `md5sum`, lines by `wc -l`, CR by counting `\r` bytes; every file ends with a newline.)

### 1b. The 28 files to delete (CLAUDE.md RULE 2)
```
git ls-files -- <28 paths> | wc -l      -> 28
git diff HEAD --stat -- <28 paths>      -> (empty)
git log --oneline -1 -- <28 paths>      -> f78d7d6 Phases 71-84, 80F-80J3: template verification, report, mobile fixes; old report downloads removed
cat <28 paths> | wc -l                  -> 17528
src/modules/validation        -> components/DossierTraceViewer.tsx only
src/services/referenceCases   -> forceIso7500Rev3Case1.ts, index.ts
src/services/validationReport -> the six files only
```

### 1c. Search (src/, scripts/, functions/src; *.ts, *.tsx), hits outside the 28 files
```
src/App.tsx:41, :42, :210
src/pages/RecorderTemplateBuilderPage.tsx:20, :1012
src/pages/TemplateVerificationPage.tsx:115, :218                       (comments)
src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx:110
src/services/recorderTemplateService.ts:726                            (comment, in :723-728)
src/services/templateVerification/mockupInputSet.ts:14                 (comment)
src/services/templateVerification/preparerModel.ts:11 (comment), :22, :43 (comment), :47 (comment)
src/services/templateVerification/reviewModel.ts:33
src/services/templateVerification/verificationRecord.ts:15             (comment, in :14-15)
src/services/templateVerificationService.ts:96
src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts:42    (in :37-42)
src/services/__tests__/phase80hVerificationRecord.test.ts:26
src/services/__tests__/phase80i2bPreparerModel.test.ts:31
src/services/__tests__/phase80i3bReviewModel.test.ts:19
```
Every hit is in the Context list. There is no other hit. Three listed comment lines (App.tsx:39-40 and :44) contain none of
the searched names, so the search does not show them; they were edited anyway in 4c. scripts/ and functions/src: no hits.

### 1d. partOfWork gate
New file `src/services/__tests__/phase80k1RemoveOldValidation.test.tsx`, with the harness copied from
phase80cPartOfWork.test.ts :19-122 and :226-248.
- **Input used for g1:** the column card "Expand column CAL_N" (`aria-label`) is clicked to open column N's full
  editor. Then the **"Display label" text input** (`placeholder="e.g. Indicated value"`,
  Builder :1577-1579 before edits, `onChange → updateColumn(sIdx, cIdx, { label })`) is changed from `No part` to
  `No part (edited in 80K1)`. Then Save is clicked, and the test waits until the stored label changes.
- g1 checks `partsOf(stored)` against the given list. It also checks, with `toStrictEqual`, that the stored columns equal
  the stored columns from before the Save except column N's label (so an `undefined` key would also be caught).
- g2 publishes after that Save and checks that the v1 snapshot's `partsOf` equals the same list.
- **Run alone before any source edit: 2 passed.** The first run also reported 2 uncaught errors:
  `scrollIntoView is not a function`. jsdom has no `Element.scrollIntoView`, and the Builder's `focusColumn` calls it in
  a `requestAnimationFrame` after a card is expanded. I added a no-op stub to the new test file only (section 9). After
  that: 2 passed, no errors.

## 4. Task 2 — the size measure moved

New file `src/services/templateVerification/documentSize.ts`: a header comment, then validationDossierBuild.ts :44-51,
:63-66 and :302-315 copied byte for byte. Compare against the HEAD version of the old file (run after the deletion):
```
diff <(git show HEAD:src/services/validationDossierBuild.ts | sed -n '44,51p;63,66p;302,315p') \
     <(sed -n '10,17p;19,22p;24,37p' src/services/templateVerification/documentSize.ts)
-> (no output) IDENTICAL
```
The six import lines after the edit:
```
templateVerificationService.ts:96          import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './templateVerification/documentSize';
templateVerification/preparerModel.ts:22    import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './documentSize';
templateVerification/reviewModel.ts:33      import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './documentSize';
__tests__/phase80hVerificationRecord.test.ts:26   import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
__tests__/phase80i2bPreparerModel.test.ts:31      import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
__tests__/phase80i3bReviewModel.test.ts:19        import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
```
(preparerModel.ts's import is on line 21 after the 4f comment edit; the line itself is the one shown.)

## 5. Task 3 — the Reset guard (V129, V136)

recorderTemplateService.ts was edited with a byte-level script that splits on CRLF and writes CRLF back. After the edit it
still has 942 lines and 942 CR. The class name, the field `signedCount` and the :809 rethrow are unchanged. The logic is
unchanged: only the parameter is renamed, and it is checked next to the record count both times. The diffs are in
section 10.

Tests (second describe, `80K1 (V129, V136) - Reset version and approved Template Verifications`):
- r1: the 4th argument resolving 1 - TemplateVersionResetValidatedError (signedCount 1, the V129 message); nothing changes
- r2: the 4th argument resolving 0 - the reset happens
- r3: Builder, one APPROVED verification - the refused toast; the version stays 2
- r4: Builder, only draft and prepared verifications - the reset happens
- r5: the confirm text names an approved Template Verification, not the old record

In r3 and r4, `listForTemplate` is spied on the real `templateVerificationService` object. The Builder reaches that same
object through its `import()`, and r3 asserts `listForTemplate` was called with the template id. So r3 fails if the
Builder's guard is not wired: the reset would go through and the toast would be 'Version reset to 0.'. The app-wide
toast list is emptied before each click, so "exactly one toast" is checked against a clean list.

## 6. Task 4 — the old feature's places removed

Diffs of every edited file are in section 10. Alone-run of the new test file after 4a (with x1 added in 4g):
**8 passed** (g1, g2, r1-r5, x1), 0 failed, no errors.
x1 opens the template, waits for column NOM's full editor (where the 80C select used to be), then expands column N. It
checks that there is no element labelled 'Part of work' and no text 'ส่วนของงาน / Part of work'.

## 7. Task 5 — deletion

Deleted with `Remove-Item` (no git rm), exactly the 28 files of the Context list, then the emptied folders
`src/modules/validation/components`, `src/modules/validation`, `src/services/referenceCases`,
`src/services/validationReport` (each checked empty before removal). The two fixtures were kept.

5b search (same names; src/, scripts/, functions/src, plus *.json / *.ts / *.js / *.cjs / *.mjs at the root):
**no hit**. The first 5b run had one hit: the header comment I had written in documentSize.ts named
`validationDossierBuild.ts`. I reworded that comment so it no longer names the file, and the rerun had no hit
(section 9).

`git status --short` after Task 5: 28 × `D` (the deleted files), 15 × `M` (the Context table), 2 × `??`
(documentSize.ts, phase80k1RemoveOldValidation.test.tsx), plus the 16 pre-work lines unchanged. The full listing is in
section 10.

## 8. Final checks

- `npx vitest run --reporter=dot`: **313 files / 5650 tests passed, 0 failed** (exit 0). Expected 324 − 12 + 1 = 313
  and 5902 − 260 + 8 = 5650: both equal. There are 8 new tests (g1, g2, r1-r5, x1).
- `npx tsc --noEmit`: **exit 0**.
- `npm run build`: **exit 0** (built 14:34; the usual >500 kB chunk warning only).

Dist checks (PowerShell):
```
Get-ChildItem dist\assets -Filter "TemplateValidationPage-*"        -> (nothing)
Get-ChildItem dist\assets -Filter "templateVerificationService-*"  -> templateVerificationService-BULaMo1L.js
Get-ChildItem dist\assets -Filter "TemplateVerificationPage-*"     -> TemplateVerificationPage-CSAoFfAn.js
Select-String ... "signed Template Validation Record","ส่วนของงาน / Part of work","Add deviation" -> (nothing)
Select-String ... "approved Template Verification(s)"               -> index-Bd3vNubU.js: line 4080
```
Cross-check with grep. Windows PowerShell 5.1 can mangle a Thai pattern typed on the command line, so I checked again:
`grep -lF "ส่วนของงาน / Part of work"`, `"ยังไม่แบ่งส่วน"` and `"Part of work"` find nothing in dist/assets/*.js. A
positive control, the Thai text `ผลต่างสัมพัทธ์` (still in src), is found in `verificationReportDownload-BwMp9gRG.js`, so
the Thai search does work. `grep -oF` finds the whole new toast text
`approved Template Verification(s). Publish a new version instead.` in `index-Bd3vNubU.js`.

## 9. Where the prompt was wrong, and choices it did not decide

1. **`src/hooks/useToast.ts` does not exist; the file is `src/hooks/useToast.tsx`.** Its content is as described (one
   app-wide list, `useSyncExternalStore`). This changes no edit, so I did not stop.
2. **A /validation reference the Context does not list:** `phase80i1TemplateVerificationPage.test.tsx:328` (test
   "80I1 3b ... the old validation route stays admin-only") opens `/recorder-templates/<id>/validation` as a non-admin
   and expects "Jobs page" and no "Old validation page". It is not a module name, so 1c could not find it. It still
   passes after the removal: the URL now reaches the catch-all `*` → /jobs instead of AdminRoute's redirect. Its title
   ("stays admin-only") is now stale. Task 4d said "Nothing else in the file", so it is unchanged. The planner may want
   to retitle it.
3. **jsdom has no `scrollIntoView`.** g1 and x1 must expand column N, and the Builder then calls
   `scrollIntoView` in a `requestAnimationFrame`. Without a stub, vitest reports uncaught errors (the tests still pass).
   I added one guarded line to the new test file only:
   `if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};`.
4. **documentSize.ts header.** My first header named `validationDossierBuild.ts`, which then hit the 5b search. I
   reworded it ("Moved here in Phase 80K1 from the old Template Validation Record code ..."). The prompt's 2a and 5b
   together imply this, but the prompt does not say it.
5. **Fixture types (4e).** Copied byte for byte, so the five types keep their `export` keyword. They now sit between the
   fixture's import lines (the imports :43-45 follow them). That is valid TypeScript/ESM, because imports are hoisted.
   tsc does not check test files (known), but the full vitest run loads the fixture through phase80gBranchCoverage.
6. **The "templateVerificationService-* → one file (loaded on demand)" check does not by itself prove the Builder's
   import is lazy.** Before this phase the service already had its own chunk (`templateVerificationService-B8MlT__X.js`,
   shared by the lazy Template Verification pages). What shows the Builder does not import it at load time is the
   source: the only reference in the Builder is the `import()` call. Vite also printed no "dynamically imported ... but
   also statically imported" warning.
7. **Test harness choices.** The new file uses phase80c's plain fake Firestore, not 79D's stricter transaction fake
   (refuses reads after writes and undefined values). `publishedTwice` uses this file's `SECTIONS_WITH_PARTS` template
   instead of 79D's `resetTestTemplate`. `afterEach` also runs `vi.restoreAllMocks()` so the `confirm` /
   `listForTemplate` spies do not leak between tests.
8. **Doc-comment wording (3a).** The prompt gave the content, not the words. Mine is in the section 10 diff.
9. Git prints `CRLF will be replaced by LF the next time Git touches it` for recorderTemplateService.ts. The working
   file is CRLF as before; this is git's existing line-ending setting, not something this phase changed.
10. **Not verified by running:** the owner checks in the browser (Done-when 2 and 3: no Validation button, the old URL
    going to Jobs as an admin, no Part of work select). No dev server was started, because it would talk to the live
    project. The `/validation` → /jobs redirect is shown only by the 80I1 test above (non-admin) and by reading App.tsx
    (the `*` route).

## 10. Diffs and status

### git diff of the 15 edited files (recorderTemplateService.ts shown with CR stripped)

```diff
diff --git a/src/App.tsx b/src/App.tsx
index 7fd924b..9e3a919 100644
--- a/src/App.tsx
+++ b/src/App.tsx
@@ -36,12 +36,7 @@ import { ToastContainer } from './components/Toast';
 import { useToast } from './hooks/useToast';
 import './index.css';
 
-// Phase 79B: loaded on demand, so App's import graph stays free of the dossier
-// services (and so of services/firebase.ts) and of the built-in Reference Cases.
-const TemplateValidationPage = React.lazy(() =>
-  import('./pages/TemplateValidationPage').then((module) => ({ default: module.TemplateValidationPage })),
-);
-// Phase 80I1: the Template Verification page, loaded on demand as the validation page is.
+// Phase 80I1: the Template Verification page, loaded on demand.
 const TemplateVerificationPage = React.lazy(() =>
   import('./pages/TemplateVerificationPage').then((module) => ({ default: module.TemplateVerificationPage })),
 );
@@ -202,17 +197,6 @@ const AppContent: React.FC = () => {
               </AdminRoute>
             }
           />
-          <Route
-            path="recorder-templates/:templateId/validation"
-            element={
-              <AdminRoute>
-                <React.Suspense fallback={<div className="p-8 text-sm text-gray-400">Loading…</div>}>
-                  <TemplateValidationPage />
-                </React.Suspense>
-              </AdminRoute>
-            }
-          />
-
           {/* Voided Records (Admin Only, ADR-016) */}
           <Route
             path="records/voided"
diff --git a/src/pages/RecorderTemplateBuilderPage.tsx b/src/pages/RecorderTemplateBuilderPage.tsx
index 866f78f..9881de3 100644
--- a/src/pages/RecorderTemplateBuilderPage.tsx
+++ b/src/pages/RecorderTemplateBuilderPage.tsx
@@ -17,7 +17,6 @@ import {
   TemplateVersionResetValidatedError,
   TemplateVersionDeleteBlockedError,
 } from '../services/recorderTemplateService';
-import { validationDossierService } from '../services/validationDossierService';
 import { getTemplateEquipmentTypeIds } from '../utils/templateEquipmentTypes';
 import { calibrationRecordService } from '../services/calibrationRecordService';
 import { certificateNumberConfigService } from '../services/certificateNumberConfigService';
@@ -65,7 +64,6 @@ import { useAuth } from '../contexts/AuthContext';
 import type {
   CalibrationRecord,
   CertificateNumberConfig,
-  ColumnPartOfWork,
   CustomFunction,
   DirectionInputField,
   EnvironmentRoundSetting,
@@ -117,19 +115,6 @@ function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
 
 const COLUMN_TYPES: RecordColumn['type'][] = ['text', 'number', 'selection', 'formula', 'standard'];
 
-/**
- * Phase 80C (R59): the column's part of work. '' = not split into parts, which
- * stores nothing (owner ruling O1). Editable like every other column property
- * (owner ruling A, 2026-11-12): a change becomes a new version on the next
- * Publish, and an already-published version keeps its own snapshot (ADR-005).
- */
-export const PART_OF_WORK_OPTIONS: Array<{ value: ColumnPartOfWork | ''; label: string }> = [
-  { value: '', label: 'ยังไม่แบ่งส่วน / Not split into parts' },
-  { value: 'calibrationResults', label: 'ผลการสอบเทียบ / Calibration results' },
-  { value: 'uncertaintyBudget', label: 'Uncertainty budget' },
-  { value: 'helperValues', label: 'ค่าช่วยคำนวณ / Helper values (not printed in report)' },
-];
-
 /** ADR-017 D1: block columns match section columns MINUS 'standard'. */
 const BLOCK_COLUMN_TYPES: ReportBlockColumn['type'][] = ['text', 'number', 'selection', 'formula'];
 
@@ -997,7 +982,7 @@ export const RecorderTemplateBuilderPage: React.FC = () => {
       !window.confirm(
         `Reset "${original.name}"'s version counter back to 0? The next Publish will become v1 again. ` +
           `This is refused if any record references this template at any version — nothing is lost silently. ` +
-          `It is also refused if this template has a signed Template Validation Record.`,
+          `It is also refused if this template has an approved Template Verification.`,
       )
     ) {
       return;
@@ -1008,8 +993,11 @@ export const RecorderTemplateBuilderPage: React.FC = () => {
         templateId,
         currentUser?.uid || '',
         (id) => calibrationRecordService.getRecordCountByTemplateId(id),
-        // Phase 79D (R35): a template with a signed validation record is never reset.
-        (id) => validationDossierService.listDossiers(id).then((all) => all.filter((d) => d.status === 'signed').length),
+        // Phase 80K1 (V129): a template with an APPROVED Template Verification is never reset.
+        (id) =>
+          import('../services/templateVerificationService').then(({ templateVerificationService }) =>
+            templateVerificationService.listForTemplate(id).then((all) => all.filter((r) => r.status === 'approved').length),
+          ),
       );
       success('Version reset to 0.');
       const refreshed = await recorderTemplateService.getTemplateById(templateId);
@@ -1020,7 +1008,7 @@ export const RecorderTemplateBuilderPage: React.FC = () => {
         showError(`Cannot reset — ${e.recordCount} record(s) reference this template.`);
       } else if (e instanceof TemplateVersionResetValidatedError) {
         showError(
-          `Cannot reset — this template has ${e.signedCount} signed Template Validation Record(s). Publish a new version instead.`,
+          `Cannot reset — this template has ${e.signedCount} approved Template Verification(s). Publish a new version instead.`,
         );
       } else {
         showError(e.message || 'Failed to reset version');
@@ -1619,19 +1607,6 @@ export const RecorderTemplateBuilderPage: React.FC = () => {
                           )}
                         </div>
 
-                        <div className="w-72">
-                          <label className="block text-[10px] font-medium text-gray-500 mb-0.5">ส่วนของงาน / Part of work</label>
-                          <select
-                            aria-label="Part of work"
-                            value={column.partOfWork ?? ''}
-                            disabled={readOnly}
-                            onChange={(e) => updateColumn(sIdx, cIdx, { partOfWork: (e.target.value || undefined) as ColumnPartOfWork | undefined })}
-                            className="input text-xs w-full"
-                            title="Which part of the work this column belongs to, for the Verification Report. Not split into parts stores nothing. A change becomes a new version on the next Publish.">
-                            {PART_OF_WORK_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
-                          </select>
-                        </div>
-
                         {/*
                           Phase 26 Task 1: Notation/Decimals now serve FORMULA
                           columns as well as number columns — a computed column
diff --git a/src/pages/RecorderTemplatesListPage.tsx b/src/pages/RecorderTemplatesListPage.tsx
index 1c3a165..4a40541 100644
--- a/src/pages/RecorderTemplatesListPage.tsx
+++ b/src/pages/RecorderTemplatesListPage.tsx
@@ -203,15 +203,6 @@ export const RecorderTemplatesListPage: React.FC = () => {
                   >
                     {canEdit ? 'Edit' : 'View'}
                   </button>
-                  {template.version > 0 && (
-                    <button
-                      type="button"
-                      onClick={() => navigate(`/recorder-templates/${template.id}/validation`)}
-                      className="px-2.5 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
-                    >
-                      Validation
-                    </button>
-                  )}
                   {template.version > 0 && (
                     <button
                       type="button"
diff --git a/src/pages/TemplateVerificationPage.tsx b/src/pages/TemplateVerificationPage.tsx
index ff62136..ae5bbf0 100644
--- a/src/pages/TemplateVerificationPage.tsx
+++ b/src/pages/TemplateVerificationPage.tsx
@@ -112,7 +112,7 @@ function unusedPhotosDone(result: { deleted: number; named: number; recent: numb
   return `${counts} Kept, not recognised as calculator photos of this draft: ${result.unrecognised.map((p) => `'${p}'`).join(', ')}.`;
 }
 
-/** Full precision: String() of a number, never rounded; a text in quotes (as TemplateValidationPage.tsx shows values). */
+/** Full precision: String() of a number, never rounded; a text in quotes. */
 function shown(value: number | string | null | undefined): string {
   if (value === null || value === undefined) return '(no value)';
   return typeof value === 'string' ? `"${value}"` : String(value);
@@ -215,7 +215,7 @@ export const TemplateVerificationPage: React.FC = () => {
   const { hasPermission: canApprove } = usePermission(APPROVE);
   const uid = currentUser?.uid ?? '';
 
-  // As TemplateValidationPage.tsx: display name, else first + last name, else the e-mail, else the uid.
+  // Display name, else first + last name, else the e-mail, else the uid.
   const userName = (id: string | null): string => {
     if (!id) return '—';
     const u = users.find((x) => x.uid === id);
diff --git a/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx b/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
index a2bf439..9a74fbc 100644
--- a/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
+++ b/src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
@@ -107,7 +107,6 @@ vi.mock('../DocumentIndexPage', () => ({ DocumentIndexPage: stub('Documents page
 vi.mock('../RecycleBinPage', () => ({ RecycleBinPage: stub('Recycle bin page') }));
 vi.mock('../SettingsPage', () => ({ SettingsPage: stub('Settings page') }));
 vi.mock('../RecorderTemplateBuilderPage', () => ({ RecorderTemplateBuilderPage: stub('Builder page') }));
-vi.mock('../TemplateValidationPage', () => ({ TemplateValidationPage: stub('Old validation page') }));
 vi.mock('../VoidedRecordsPage', () => ({ VoidedRecordsPage: stub('Voided page') }));
 vi.mock('../RecordEntryPage', () => ({ default: stub('Record page') }));
 vi.mock('../equipment/EquipmentDashboardPage', () => ({ EquipmentDashboardPage: stub('Equipment page') }));
@@ -283,7 +282,7 @@ afterEach(async () => {
 // -- a. The list page -------------------------------------------------------------------
 
 describe('80I1 3a - the Verification button on the Recorder Templates list', () => {
-  it('shown for a published template, absent for a never published one, opens the new route; Validation is still there', async () => {
+  it('shown for a published template, absent for a never published one, opens the new route; no Validation button (V126)', async () => {
     TPL.getAllTemplates.mockResolvedValue([
       { ...templateAt(2), id: 'published-1', name: 'Published one' },
       { ...templateAt(0), id: 'draft-1', name: 'Never published' },
@@ -293,7 +292,6 @@ describe('80I1 3a - the Verification button on the Recorder Templates list', ()
         <Routes>
           <Route path="/recorder-templates" element={<RecorderTemplatesListPage />} />
           <Route path="/recorder-templates/:templateId/verification" element={<p>verification page for the route</p>} />
-          <Route path="/recorder-templates/:templateId/validation" element={<p>validation page for the route</p>} />
         </Routes>
       </MemoryRouter>,
     );
@@ -302,10 +300,10 @@ describe('80I1 3a - the Verification button on the Recorder Templates list', ()
     expect(within(rowOf('Never published')).queryByRole('button', { name: 'Verification' })).toBeNull();
     expect(within(rowOf('Never published')).queryByRole('button', { name: 'Validation' })).toBeNull();
     const published = within(rowOf('Published one'));
-    expect(published.getByRole('button', { name: 'Validation' })).toBeTruthy();
-    // Right after the Validation button.
+    expect(published.queryByRole('button', { name: 'Validation' })).toBeNull();
+    // Right after the Edit / View button.
     const names = published.getAllByRole('button').map((b) => b.textContent);
-    expect(names.indexOf('Verification')).toBe(names.indexOf('Validation') + 1);
+    expect(['Edit', 'View']).toContain(names[names.indexOf('Verification') - 1]);
     fireEvent.click(published.getByRole('button', { name: 'Verification' }));
     expect(screen.getByText('verification page for the route')).toBeTruthy();
   });
diff --git a/src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts b/src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
index ca772a7..3ffdf79 100644
--- a/src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
+++ b/src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
@@ -34,12 +34,51 @@ import type { RecordRow, RoundEnvironment } from '../../../types';
 import type { StandardsById } from '../../recorderTemplateMockup';
 import { makeStandardKey } from '../../referenceStandardVariables';
 import { recordCheckboxIds } from '../../recorderTemplateValidation';
-import type {
-  ExpectedText,
-  ExpectedValue,
-  ReferenceCase,
-  ReferenceCaseDirectionInput,
-} from '../../referenceCaseComparison';
+// The case's types, copied here in Phase 80K1 when the old comparison engine was removed (V126).
+/** ADR-018 D6. */
+export type ReferenceCaseSource = 'hand-calculation' | 'legacy-workbook' | 'published-example' | 'pt-ilc';
+
+export interface ExpectedValue {
+  /** The full-precision value (D5, first rule). A string must be equal; a number uses the case tolerance. */
+  stored?: number | string;
+  /** Compare a stored NUMBER with ===, no tolerance (a class, the CMC, the 2-significant-figure U). */
+  exact?: true;
+  /** The text as printed (D5, second rule): an exact string. Columns only. */
+  reported?: string;
+  /** Present when this expected value deliberately differs from the case's source: what differs, whose decision. */
+  deviation?: string;
+}
+export interface ExpectedText { text: string; deviation?: string }
+
+export interface ReferenceCaseDirectionInput {
+  rows: RecordRow[];                    // every row must hold data
+  reportUnit: string;
+  inputs?: Record<string, string>;      // direction input boxes, as typed
+  uucResolution?: string;               // override of the Job item's value, as RecordDirectionData
+  uucUnit?: string;
+  remark?: string;
+}
+export interface ReferenceCase {
+  id: string;
+  title: string;
+  source: ReferenceCaseSource;
+  sourceNote: string;
+  /** D5: declared per case. A stored number passes when |app - expected| <= absolute OR <= relative x |expected|. */
+  tolerance: { relative: number; absolute: number };
+  inputs: {
+    uucResolution: string;                    // the Job item's resolution text
+    uucUnit: string;                          // the Job item's unit text
+    recordInputs: Record<string, boolean>;    // checkbox record inputs; only true counts as ticked
+    environment: RoundEnvironment[];
+    standards: StandardsById;
+    directions: Record<string, ReferenceCaseDirectionInput>;   // keyed by direction id
+  };
+  expected: Record<string, {                  // keyed by direction id
+    rows: Array<Record<string, ExpectedValue>>;                // rows[i] = input row i; keys like 'M_F1'
+    summary: Record<string, Pick<ExpectedValue, 'stored' | 'exact' | 'deviation'>>;   // keys like 'FN'
+    texts: Record<string, ExpectedText>;                       // keys = text block ids
+  }>;
+}
 import { EXCEL } from './forceIso7500Excel';
 import { FORCE_REV3_TEMPLATE } from './forceIso7500Rev3Template';
 import { FORCE_WORKBOOK_78 } from './forceIso7500WorkbookPrinted';
diff --git a/src/services/__tests__/phase80hVerificationRecord.test.ts b/src/services/__tests__/phase80hVerificationRecord.test.ts
index 4e77ec6..101bff8 100644
--- a/src/services/__tests__/phase80hVerificationRecord.test.ts
+++ b/src/services/__tests__/phase80hVerificationRecord.test.ts
@@ -23,7 +23,7 @@ import {
   type TemplateVerification,
 } from '../../types/templateVerification';
 import type { FormulaValue } from '../../modules/recorder/formula';
-import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../validationDossierBuild';
+import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
 import { ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS } from '../roleService';
 import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
 import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
diff --git a/src/services/__tests__/phase80i2bPreparerModel.test.ts b/src/services/__tests__/phase80i2bPreparerModel.test.ts
index 1f5407d..e274db1 100644
--- a/src/services/__tests__/phase80i2bPreparerModel.test.ts
+++ b/src/services/__tests__/phase80i2bPreparerModel.test.ts
@@ -28,7 +28,7 @@ import {
   withoutPhotoText,
   type SignBlockerArgs,
 } from '../templateVerification/preparerModel';
-import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../validationDossierBuild';
+import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
 import type { MockInputSet } from '../templateVerification/mockupInputSet';
 import type { CoverageReport } from '../templateVerification/mockupGenerator';
 import type { SamplePlan } from '../templateVerification/samplePlan';
diff --git a/src/services/__tests__/phase80i3bReviewModel.test.ts b/src/services/__tests__/phase80i3bReviewModel.test.ts
index dae947c..28ec655 100644
--- a/src/services/__tests__/phase80i3bReviewModel.test.ts
+++ b/src/services/__tests__/phase80i3bReviewModel.test.ts
@@ -16,7 +16,7 @@ import { DEFAULT_TEMPLATE_RANGES } from '../templateVerification/defaultRanges';
 import { buildDraftContent, conclusionOf, planFromSets } from '../templateVerification/verificationRecord';
 import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
 import { isNumericStep } from '../templateVerification/verificationEvidence';
-import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../validationDossierBuild';
+import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../templateVerification/documentSize';
 import {
   REVIEW_TEXT,
   approveBlockers,
diff --git a/src/services/recorderTemplateService.ts b/src/services/recorderTemplateService.ts
index ccadc82..cb41db8 100644
--- a/src/services/recorderTemplateService.ts
+++ b/src/services/recorderTemplateService.ts
@@ -78,21 +78,20 @@ export class TemplateVersionResetBlockedError extends Error {
 }
 
 /**
- * Phase 79D (owner ruling R35, ADR-018 D11): thrown by resetTemplateVersion
- * when the template has a SIGNED Template Validation Record, of any version and
- * any correction number. A signed validation record names a version snapshot
- * and is never deleted; a reset would delete that snapshot and let a later
- * publish put another one under the same version number. Such a template is
- * never reset again: a change is a new published version.
+ * Phase 79D introduced this error for signed old validation records. Since
+ * Phase 80K1 (owner ruling V129) resetTemplateVersion throws it when the
+ * template has an APPROVED Template Verification, of any version and any
+ * correction number. The field keeps its name `signedCount` and holds that
+ * count. A reset would delete the version snapshot an approved verification
+ * names, so such a template is never reset: a change is a new published version.
  */
 export class TemplateVersionResetValidatedError extends Error {
   readonly signedCount: number;
 
   constructor(signedCount: number) {
     super(
-      `Cannot reset this template's version — the template has ${signedCount} signed Template Validation Record(s). ` +
-        `A signed validation record is never deleted, so this template's versions cannot be reset. ` +
-        `Publish a new version instead (ADR-018 D11, R35).`,
+      `Cannot reset this template's version — the template has ${signedCount} approved Template Verification(s). ` +
+        `Publish a new version instead (V129).`,
     );
     this.name = 'TemplateVersionResetValidatedError';
     this.signedCount = signedCount;
@@ -720,26 +719,27 @@ export const recorderTemplateService = {
    * eliminated by re-running the count check immediately before the write,
    * same as before.
    *
-   * **Phase 79D (R35): `countSignedValidationRecords`, optional.** When
-   * given, it is checked next to the record count, both times; above 0 the
-   * reset throws TemplateVersionResetValidatedError and writes nothing. It is
-   * injected for the same reason as the record count: validationDossierService
-   * imports this service, so this service cannot import it back. Without it
-   * the reset behaves exactly as before (older callers and tests).
+   * **Phase 80K1 (V129): `countApprovedVerifications`, optional.** When
+   * given, it is checked next to the record count, both times; above 0 (the
+   * template has an APPROVED Template Verification) the reset throws
+   * TemplateVersionResetValidatedError and writes nothing. It is injected for
+   * the same reason as the record count: templateVerificationService imports
+   * this service, so this service cannot import it back. Without it the reset
+   * behaves exactly as before (older callers and tests).
    */
   async resetTemplateVersion(
     id: string,
     resetBy: string,
     countRecordsReferencingTemplate: (templateId: string) => Promise<number>,
-    countSignedValidationRecords?: (templateId: string) => Promise<number>,
+    countApprovedVerifications?: (templateId: string) => Promise<number>,
   ): Promise<void> {
     try {
       const recordCount = await countRecordsReferencingTemplate(id);
       if (recordCount > 0) {
         throw new TemplateVersionResetBlockedError(recordCount);
       }
-      if (countSignedValidationRecords) {
-        const signedCount = await countSignedValidationRecords(id);
+      if (countApprovedVerifications) {
+        const signedCount = await countApprovedVerifications(id);
         if (signedCount > 0) throw new TemplateVersionResetValidatedError(signedCount);
       }
 
@@ -755,8 +755,8 @@ export const recorderTemplateService = {
       if (recheckedCount > 0) {
         throw new TemplateVersionResetBlockedError(recheckedCount);
       }
-      if (countSignedValidationRecords) {
-        const recheckedSigned = await countSignedValidationRecords(id);
+      if (countApprovedVerifications) {
+        const recheckedSigned = await countApprovedVerifications(id);
         if (recheckedSigned > 0) throw new TemplateVersionResetValidatedError(recheckedSigned);
       }
 
diff --git a/src/services/templateVerification/mockupInputSet.ts b/src/services/templateVerification/mockupInputSet.ts
index 5bf5fb7..8e4c505 100644
--- a/src/services/templateVerification/mockupInputSet.ts
+++ b/src/services/templateVerification/mockupInputSet.ts
@@ -11,7 +11,7 @@
  * direction-input checks, the rows that hold data, and the text names
  * DIR_NAME / DIR_UNIT / UUC_UNIT / REMARK. Commit's function is not exported,
  * so the sequence is written out here: if Commit's sequence changes, this file
- * does not follow by itself (the same known limit as referenceCaseComparison.ts).
+ * does not follow by itself.
  *
  * Where Commit records an issue and goes on, this THROWS once, listing every
  * issue, and returns nothing: a mock-up set Commit would refuse is a generator
diff --git a/src/services/templateVerification/preparerModel.ts b/src/services/templateVerification/preparerModel.ts
index 45b742c..6302de9 100644
--- a/src/services/templateVerification/preparerModel.ts
+++ b/src/services/templateVerification/preparerModel.ts
@@ -7,8 +7,7 @@
  *   - `preparedSignatureRoom`: the largest signatureData (characters of a data
  *     URL) the record can take, measured exactly as signPrepared measures it
  *     (templateVerificationService.ts, refuseOverSize of { ...record, status
- *     'prepared', preparedSignature, updatedAt, updatedBy }); the reasoning of
- *     signatureDataRoom (validationDossierBuild.ts).
+ *     'prepared', preparedSignature, updatedAt, updatedBy }).
  *   - `signBlockers`: why Sign as preparer is disabled, one sentence per
  *     reason, mirroring signPrepared's checks so that an empty list means they
  *     pass.
@@ -19,7 +18,7 @@
  * Pure: no Firebase, no React, no clock, no Math.random.
  */
 
-import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../validationDossierBuild';
+import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './documentSize';
 import { isNumericStep } from './verificationEvidence';
 import { latestEntries } from './verificationRecord';
 import type { SamplePlan } from './samplePlan';
@@ -40,11 +39,11 @@ export const PREPARER_TEXT = {
   notSignedIn: 'You are not signed in.',
   noPermission: `You do not hold the permission '${PREPARE_PERMISSION}'.`,
   notSignable: 'Only a draft whose sample is confirmed can be signed by the preparer.',
-  /** TemplateValidationPage.tsx:86 POSITION_BLANK (V81), the same words. */
+  /** The same words as the old validation page's POSITION_BLANK (V81). */
   positionBlank: 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.',
   entriesNotLoaded: 'The hand values are not loaded yet.',
   calculatorNotFilled: 'The calculator used is not filled in. Fill it in and save it, then sign.',
-  /** TemplateValidationPage.tsx:89 PLATFORM_REPORT_NOT_FILLED, the same words. */
+  /** The same words as the old validation page's PLATFORM_REPORT_NOT_FILLED. */
   platformReportNotFilled: 'The Platform Validation Report is not filled in. Fill it in and save it, then sign.',
   correctionWithoutReason: 'This is a correction without a reason.',
   tooLarge: 'This verification record is too large to hold any signature.',
diff --git a/src/services/templateVerification/reviewModel.ts b/src/services/templateVerification/reviewModel.ts
index f763663..fab175d 100644
--- a/src/services/templateVerification/reviewModel.ts
+++ b/src/services/templateVerification/reviewModel.ts
@@ -30,7 +30,7 @@
  * never imported here.
  */
 
-import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../validationDossierBuild';
+import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './documentSize';
 import { APPROVE_PERMISSION } from './cpConfirmationModel';
 import { compareHandValue, conclusionOf } from './verificationRecord';
 import type { CalculationInventory } from './calculationInventory';
diff --git a/src/services/templateVerification/verificationRecord.ts b/src/services/templateVerification/verificationRecord.ts
index cc8177c..4c6379c 100644
--- a/src/services/templateVerification/verificationRecord.ts
+++ b/src/services/templateVerification/verificationRecord.ts
@@ -11,8 +11,7 @@
  *     reads it holds createdAt / updatedAt as Date and, without a description,
  *     `description: undefined` (recorderTemplateService.ts documentToTemplate),
  *     so it is never JSON-safe itself. The record stores
- *     snapshotJson = JSON.stringify(template), as the dossier does
- *     (validationDossierBuild.ts:134), and EVERY calculation runs on
+ *     snapshotJson = JSON.stringify(template), and EVERY calculation runs on
  *     JSON.parse(snapshotJson): the record rebuilds from what it holds.
  *   - `diffSets`, `orderLikeGenerated`: what an edit changed in the sets.
  *   - `planFromSets`: the hand-calculation plan (80G2) from the stored sets.
diff --git a/src/services/templateVerificationService.ts b/src/services/templateVerificationService.ts
index 54e727f..1f28cdf 100644
--- a/src/services/templateVerificationService.ts
+++ b/src/services/templateVerificationService.ts
@@ -93,7 +93,7 @@ import type {
   VerificationSignature,
 } from '../types/templateVerification';
 import { recorderTemplateService } from './recorderTemplateService';
-import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './validationDossierBuild';
+import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from './templateVerification/documentSize';
 import { buildCalculationInventory, type CalculationInventory } from './templateVerification/calculationInventory';
 import type { CoverageReport } from './templateVerification/mockupGenerator';
 import type { MockInputSet } from './templateVerification/mockupInputSet';
```

### git status --short after Task 5

```
 D docs/PHASE_80J2_STATUS.md
 D docs/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md
 D docs/PHASE_80J3_RESULT.md
 M src/App.tsx
 D src/modules/validation/components/DossierTraceViewer.tsx
 M src/pages/RecorderTemplateBuilderPage.tsx
 M src/pages/RecorderTemplatesListPage.tsx
 D src/pages/TemplateValidationPage.tsx
 M src/pages/TemplateVerificationPage.tsx
 M src/pages/__tests__/phase80i1TemplateVerificationPage.test.tsx
 M src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
 D src/services/__tests__/phase78ReferenceCaseComparison.test.ts
 D src/services/__tests__/phase79aDossierStorage.test.ts
 D src/services/__tests__/phase79bDossierScreen.test.tsx
 D src/services/__tests__/phase79cDeviationsSigning.test.tsx
 D src/services/__tests__/phase79dCorrections.test.tsx
 D src/services/__tests__/phase80aReportContentHtml.test.ts
 D src/services/__tests__/phase80bReportDownloads.test.tsx
 D src/services/__tests__/phase80bVerificationReportPdf.test.ts
 D src/services/__tests__/phase80bVerificationReportPdfReal.test.ts
 D src/services/__tests__/phase80cPartOfWork.test.ts
 D src/services/__tests__/phase80dPlatformValidationField.test.tsx
 D src/services/__tests__/phase80eReportForAssessor.test.ts
 M src/services/__tests__/phase80hVerificationRecord.test.ts
 M src/services/__tests__/phase80i2bPreparerModel.test.ts
 M src/services/__tests__/phase80i3bReviewModel.test.ts
 D src/services/dossierTrace.ts
 D src/services/dossierView.ts
 M src/services/recorderTemplateService.ts
 D src/services/referenceCaseComparison.ts
 D src/services/referenceCases/forceIso7500Rev3Case1.ts
 D src/services/referenceCases/index.ts
 M src/services/templateVerification/mockupInputSet.ts
 M src/services/templateVerification/preparerModel.ts
 M src/services/templateVerification/reviewModel.ts
 M src/services/templateVerification/verificationRecord.ts
 M src/services/templateVerificationService.ts
 D src/services/validationDossierBuild.ts
 D src/services/validationDossierService.ts
 D src/services/validationReport/fullResultsHtml.ts
 D src/services/validationReport/pdfLabels.ts
 D src/services/validationReport/pdfThai.ts
 D src/services/validationReport/reportContent.ts
 D src/services/validationReport/reportLabels.ts
 D src/services/validationReport/verificationReportPdf.ts
 D src/types/validationDossier.ts
?? .agents/
?? "Claude outputs/"
?? LIMS-Note.txt
?? docs/PHASE_80J3_STATUS.md
?? docs/PHASE_80K1_PROMPT_REMOVE_OLD_VALIDATION.md
?? docs/PHASE_80K1_RESULT.md
?? docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json
?? docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx
?? docs/completed/PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md
?? docs/completed/PHASE_80J3_RESULT.md
?? docs/validation-reports/platform-validation-local-2026-11-25T06-18-24-951Z-f78d7d6a7da5.md
?? docs/validation-reports/platform-validation-local-2026-11-25T06-31-47-152Z-f78d7d6a7da5.md
?? serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json
?? skills-lock.json
?? src/services/__tests__/phase80k1RemoveOldValidation.test.tsx
?? src/services/templateVerification/documentSize.ts
```

### New files

- `src/services/templateVerification/documentSize.ts` (37 lines)
- `src/services/__tests__/phase80k1RemoveOldValidation.test.tsx` (292 lines, 8 tests)
- `docs/PHASE_80K1_RESULT.md` (this file)
