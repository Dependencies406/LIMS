# Phase 79C — Validation Dossier: deviations and signing — RESULT

**Date:** 2026-11-11 · **Branch:** `feature/trace-ui` (HEAD 4cf4cb4) · **Folder:** `C:\Users\seela\Desktop\LIMS-New`
· **Model:** Claude Opus 5.5

**What was done:**
- **Task 1 (the gate):** the storage refusals and their tests. Full suite green before any screen work.
- **Task 2:** the rules and the index override. Not deployed.
- **Task 3:** the screen, plus the page tests.
- Nothing was committed, deployed, signed, or written to the live Firestore.

**One stop, one owner ruling.** Task 1d's `signatureDataRoom(dossier, uid)` cannot compute the room: the signed
document also holds the signer's name and Position. The owner ruled **Option A**: a third parameter, the signature
without its data (§8 item 1).

**The final full suite: STOP CONDITION (a)?** The first full run after Task 3 had **2 failures in
`src/pages/__tests__/phase77WorkEntryPage.test.tsx`**, a Phase 77 file this phase does not touch. Details and the
second run are in §2. Read §2 before anything else.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

`git branch`:
```
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
```

`git worktree list` (full paths):
```
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
```
The phase-75 worktree is the leftover the owner ruled to leave alone in Phase 75. It was not touched.

**Node processes** (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
```
ProcessId   : 21940
CommandLine : "C:\Program Files\nodejs\node.exe"  "C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"
ProcessId   : 9748
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio
ProcessId   : 35344
CommandLine : "C:\Program Files\nodejs\node.exe"  "C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"
```
- **No dev server:** `netstat -ano | Select-String ":5173"` printed nothing. The only node processes are the PDF
  viewer's MCP server.
- **Nothing from LIMS-New-Backup:** no command line names `LIMS-New-Backup`, the folder nested inside the project.

**`git status --short` at pre-work.** At the end of the session it is the same, plus the new test file and this RESULT:
```
 D docs/CROSSHEAD_E2658_SPEC.md
 D docs/SERIAL_BRACKET_FIX_GUIDE.md
 M docs/adr/ADR-018-recorder-template-validation.md
 M docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
 M firestore.indexes.json
 M firestore.rules
 M functions/package-lock.json
 M functions/package.json
 M functions/src/index.ts
 M src/App.tsx
 M src/components/CustomerModal.tsx
 M src/components/Layout.tsx
 M src/components/LoginPage.tsx
 M src/components/customers/CustomerCardView.tsx
 M src/components/customers/InstrumentLogForm.tsx
 M src/contexts/AuthContext.tsx
 M src/pages/CustomerDetailPage.tsx
 M src/pages/CustomerInstrumentPage.tsx
 M src/pages/InstrumentLogEntryPage.tsx
 M src/pages/RecorderTemplatesListPage.tsx
 M src/pages/SettingsPage.tsx
 M src/services/__tests__/fixtures/forceIso7500Excel.ts
 M src/services/__tests__/referenceStandardVariables.test.ts
 M src/services/customerService.ts
 M src/services/firebase.ts
 M src/services/forceUnits.ts
 M src/types/index.ts
?? LIMS-Note.txt
?? docs/PHASE_79B_STATUS.md
?? docs/PHASE_79C_PROMPT_DEVIATIONS_SIGNING.md
?? docs/completed/CROSSHEAD_E2658_SPEC.md
?? docs/completed/PHASE_71_PROMPT_CUSTOMER_NUMBER_COUNTER.md
?? docs/completed/PHASE_71_RESULT.md
?? docs/completed/PHASE_72_PROMPT_CUSTOMER_OFFICE_PHONE_TAX_ID.md
?? docs/completed/PHASE_72_RESULT.md
?? docs/completed/PHASE_73A_PROMPT_CUSTOMER_IMPORT.md
?? docs/completed/PHASE_73A_RESULT.md
?? docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json
?? docs/completed/PHASE_73B_PROMPT_DELETE_IMPORTED_CUSTOMERS.md
?? docs/completed/PHASE_73B_RESULT.md
?? docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx
?? docs/completed/PHASE_73_PROMPT_CUSTOMER_MATCH_REPORT.md
?? docs/completed/PHASE_73_RESULT.md
?? docs/completed/PHASE_74_PROMPT_TEST_EMAIL.md
?? docs/completed/PHASE_74_RESULT.md
?? docs/completed/PHASE_75_PROMPT_EMAIL_CODE_LOGIN.md
?? docs/completed/PHASE_75_RESULT.md
?? docs/completed/PHASE_76_STATUS.md
?? docs/completed/PHASE_77_PROMPT_WORK_ENTRY_PAGE.md
?? docs/completed/PHASE_77_RESULT.md
?? docs/completed/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md
?? docs/completed/PHASE_78_RESULT.md
?? docs/completed/PHASE_78_WORKBOOK_VALUES.md
?? docs/completed/PHASE_79A_PROMPT_DOSSIER_STORAGE.md
?? docs/completed/PHASE_79A_RESULT.md
?? docs/completed/PHASE_79B_PROMPT_DOSSIER_SCREEN.md
?? docs/completed/PHASE_79B_RESULT.md
?? docs/completed/SERIAL_BRACKET_FIX_GUIDE.md
?? docs/validation-reports/platform-validation-local-2026-11-05T07-54-36-884Z-4cf4cb45941e.md
?? docs/validation-reports/platform-validation-local-2026-11-06T03-46-24-402Z-4cf4cb45941e.md
?? docs/validation-reports/platform-validation-local-2026-11-09T10-23-06-202Z-4cf4cb45941e.md
?? functions/src/loginCode.ts
?? functions/src/loginCodeRules.ts
?? functions/src/sendEmail.ts
?? functions/src/sendTestEmail.ts
?? serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json
?? src/components/LeaveGuard.tsx
?? src/components/__tests__/phase71CustomerModalNumbering.test.tsx
?? src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx
?? src/components/__tests__/phase75LoginPage.test.tsx
?? src/components/__tests__/phase77LeaveGuard.test.tsx
?? src/modules/validation/
?? src/pages/InstrumentLogFormPage.tsx
?? src/pages/TemplateValidationPage.tsx
?? src/pages/__tests__/phase77WorkEntryPage.test.tsx
?? src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
?? src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
?? src/services/__tests__/phase74EmailService.test.ts
?? src/services/__tests__/phase75LoginCodeRules.test.ts
?? src/services/__tests__/phase75LoginCodeService.test.ts
?? src/services/__tests__/phase78ReferenceCaseComparison.test.ts
?? src/services/__tests__/phase79aDossierStorage.test.ts
?? src/services/__tests__/phase79bDossierScreen.test.tsx
?? src/services/dossierTrace.ts
?? src/services/dossierView.ts
?? src/services/emailService.ts
?? src/services/loginCodeService.ts
?? src/services/referenceCaseComparison.ts
?? src/services/referenceCases/
?? src/services/validationDossierBuild.ts
?? src/services/validationDossierService.ts
?? src/types/validationDossier.ts
?? src/utils/flashMessage.ts
```

## 2. Tests and tsc, before and after

All full runs used `npx vitest run --testTimeout=30000` (Phase 61B: the suite can time out at 5 s under load).

| Run | `npx vitest run` | `npx tsc --noEmit` |
|---|---|---|
| Before (start 22:06:07, 275 s) | Test Files **287 passed** (287); Tests **5129 passed** (5129); **0 failed**; exit 0 | exit 0, no output |
| After Task 1, the gate (13 new tests) | Test Files **288 passed** (288); Tests **5142 passed** (5142); **0 failed**; exit 0 | exit 0, no output |
| After Task 3, first run (start 22:29:37, 349 s) | Test Files 1 failed, 287 passed (288); Tests **2 failed**, 5155 passed (5157); exit 1 | exit 0, no output |
| After Task 3, second run (start 22:38:01, 358 s) | Test Files **288 passed** (288); Tests **5157 passed** (5157); **0 failed**; exit 0 | (not changed since: exit 0) |

**The baseline is 5129, not the prompt's 5128.** The 79B RESULT §10 records this. After the owner's first live run,
one more test was added to `phase79bDossierScreen.test.tsx` (now 41 tests), and the full suite was not run again. This
run shows that file with 41 tests.

**After = before + the new tests only.** I sorted the per-file lines (`✓ <file> (<n> tests)`) of the baseline run and
of the second run after Task 3, and diffed them. The only difference is the added line
`✓ src/services/__tests__/phase79cDeviationsSigning.test.tsx (28 tests)`. 5129 + 28 = 5157. The 79A file (48 tests)
and the 79B file (41 tests) are unchanged, and both pass.

**The two failures in the first run after Task 3.** Both are in `src/pages/__tests__/phase77WorkEntryPage.test.tsx`:
- `summary → Save calls createInstrumentLog once and lands on the instrument page with the message`
- `opening and leaving without typing shows no dialog (Cancel, ← Back, bottom bar, browser Back)`

Both fail at the same step. After `await act(async () => window.history.back())`, `findByRole('button', { name: 'Add
work entry' })` did not find the instrument page within its 1-second wait (:276 and :334).

Evidence that this phase did not cause them:
- **Nothing it uses changed.** That test file renders `App` with every page but the instrument pages stubbed. `App.tsx`
  loads `TemplateValidationPage` lazily, only on its own route, which these tests never visit. Nothing in Phase 77
  imports a file changed here (§3).
- **It passes alone.** The same file run on its own passed 10/10 three times in a row.
- **It passes in a full run.** The second full run passed everything.
- **The suite was under more load.** The new 79C file adds about 45 s of heavy rendering (the 1116-line case), and the
  first run took 349 s against 275 s for the baseline.

My reading is a timing flake under load. That is not proven: I did not find a deterministic cause. **The owner rules
whether stop condition (a) applies.** I stopped no further work for it, because every change was already made when
it appeared. If the planner wants it, the next step is to run the full suite again on the owner's PC.

**tsc of the new test file.** `tsconfig.json` excludes `src/**/__tests__/**/*` and `*.test.tsx`, as 79A §2 found.
A scratch config in the session scratchpad (not in the repo) extends the repo's config and includes the four changed
TypeScript files and the new test file:

```json
{
  "extends": "C:/Users/seela/Desktop/LIMS-New/tsconfig.json",
  "compilerOptions": {},
  "include": [
    "C:/Users/seela/Desktop/LIMS-New/src/types/validationDossier.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/validationDossierBuild.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/validationDossierService.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/pages/TemplateValidationPage.tsx",
    "C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase79cDeviationsSigning.test.tsx"
  ],
  "exclude": []
}
```
`npx tsc --noEmit -p <scratchpad>/tsconfig.phase79c.json` gives exit 0, no output.

**On its own:** `phase79cDeviationsSigning.test.tsx` has 28 tests, all passed, in about 46 s.

## 3. Files created or changed

`find . -newer <a file written at 22:11, before the first edit> -type f` lists exactly these seven files, and nothing
else in the project (`node_modules`, `.git` and `test-results` were left out of the search):

| File | Before (lines / bytes / md5) | After (lines / bytes / md5) |
|---|---|---|
| `src/types/validationDossier.ts` | 73 / 2,820 / 35f20228327237e1051b068b59926b35 | 80 / 3,235 / 60825fd9b0e7a59aa413dac1882917af |
| `src/services/validationDossierBuild.ts` | 244 / 10,964 / 4c01e6e99705f362035fa6f2dfc661b3 | 315 / 14,571 / f256cfb9245ab5c44535e087862c4de8 |
| `src/services/validationDossierService.ts` | 474 / 19,792 / 7201311d4b8209e4a78ddc76ffbf4428 | 555 / 23,627 / 8b122bbb523d48016311d72e84f88a08 |
| `src/pages/TemplateValidationPage.tsx` | 537 / 24,250 / 64aeef6c4a9bc678387c3a3816ed1549 | 951 / 41,717 / 6432821dfea8afe1cb670c7009fe9200 |
| `firestore.rules` | 1234 / 62,104 / c1db899caae7724f87d11c78aea20f2f | 1235 / 62,267 / d1f8ce8961f0cb3d5c877ef26fa271ab |
| `firestore.indexes.json` | 106 / 2,127 / 241961b0452ed573d8e9975dc2bf00f3 | 111 / 2,248 / c6dcdee97ff1daf54feaf4dfd98499d4 |
| NEW `src/services/__tests__/phase79cDeviationsSigning.test.tsx` | — | 1023 / 46,257 / b370e42602102af94625b00bab764780 |
| NEW `docs/PHASE_79C_RESULT.md` | — | this file |

All files are LF only (0 CR bytes, counted with `tr`). Not touched (none is in the list above): `RecordSignOffModal.tsx`,
`SignatureCanvas.tsx`, `src/services/referenceCases/*`, the `__tests__/fixtures` files, `fakeFirestore.ts`, ADR-018,
and every other docs file and existing test.

**Why the diffs are not `git diff`.** None of the six existing files can be shown with `git diff`:
- Four are untracked: the types, the builder, the service and the page.
- The other two (the rules and the indexes) already differ from HEAD by earlier phases.

So I rebuilt each file's pre-79C copy in the scratchpad by undoing this session's edits, and checked the copies:
- Four copies match the prompt's md5s **exactly**: the service, the page, `firestore.rules` and
  `firestore.indexes.json`.
- The types file and the builder have no md5 in the prompt. Their copies match the line and byte counts in 79A RESULT
  §3 (73 / 2,820 and 244 / 10,964).

The diffs below are `diff -u <pre-79C copy> <file now>`.

### 3.1 `firestore.rules` (the three role lines and one comment, nothing else)

```diff
--- a/firestore.rules (before 79C)
+++ b/firestore.rules
@@ -386,9 +386,10 @@
     // and signing cannot share a transaction with a trace write (getAfter()
     // would see 'signed').
     match /recorderTemplateValidations/{dossierId} {
+      // Phase 79C (R26): the role is compared case-insensitively, as the app does (AuthContext.tsx:107).
       function isAdmin() {
         return request.auth != null &&
-          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
+          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin';
       }
       // `${templateId}_v${version}`: the first dossier of a version; it corrects nothing.
       function isFirstDossier(data) {
@@ -435,10 +436,10 @@
       match /traces/{traceId} {
         allow read: if request.auth != null;
         allow create, update: if request.auth != null &&
-          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' &&
+          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin' &&
           getAfter(/databases/$(database)/documents/recorderTemplateValidations/$(dossierId)).data.status == 'draft';
         allow delete: if request.auth != null &&
-          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' &&
+          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin' &&
           get(/databases/$(database)/documents/recorderTemplateValidations/$(dossierId)).data.status == 'draft';
       }
     }
```

### 3.2 `firestore.indexes.json`

```diff
--- a/firestore.indexes.json (before 79C)
+++ b/firestore.indexes.json
@@ -100,6 +100,11 @@
       "collectionGroup": "traces",
       "fieldPath": "traceJson",
       "indexes": []
+    },
+    {
+      "collectionGroup": "recorderTemplateValidations",
+      "fieldPath": "signature",
+      "indexes": []
     }
   ]
 }
```

### 3.3 `src/types/validationDossier.ts`

```diff
--- a/src/types/validationDossier.ts (before 79C)
+++ b/src/types/validationDossier.ts
@@ -39,6 +39,13 @@
   caseId: string;
   caseTitle: string;
   source: ReferenceCaseSource;
+  /**
+   * Phase 79C, owner ruling R23: what the case shows and does not show, stored with the
+   * evidence so the signed dossier says it. LEGACY_WORKBOOK_STATEMENT (validationDossierBuild.ts)
+   * for a 'legacy-workbook' case, null for any other source. A draft stored before 79C has no
+   * such field and reads as null; signDossier refuses it for a legacy-workbook case.
+   */
+  sourceStatement: string | null;
   passed: boolean;
   counts: ReferenceCaseRun['counts'];
   referenceCaseJson: string;   // JSON.stringify(ReferenceCase) - stored as text so Firestore cannot alter it
```

### 3.4 `src/services/validationDossierBuild.ts`

```diff
--- a/src/services/validationDossierBuild.ts (before 79C)
+++ b/src/services/validationDossierBuild.ts
@@ -5,6 +5,10 @@
  * Dossier stores for one Recorder Template version, built from that version's
  * own snapshot and the Reference Cases run on it. Pure: no Firestore, no dates.
  *
+ * Phase 79C (owner rulings R22, R23): it also holds the R6 statement stored with
+ * a legacy-workbook case, and the pure checks signDossier and the screen share:
+ * failedCasesWithoutDeviation, legacyCasesWithoutStatement, signatureDataRoom.
+ *
  * WHERE EVERY VALUE COMES FROM. Per case, `runReferenceCase(snapshot, case)` -
  * the comparison (Phase 78). Per enabled direction of the case (the same
  * `enabledDirections` the comparison runs), `traceRecord` with the inputs the
@@ -22,8 +26,14 @@
  * dossier would show one number and judge another, so nothing is built.
  */
 
-import type { RecorderTemplate, RecorderTemplateVersion, TemplateDirection } from '../types';
-import type { DossierCaseEvidence, DossierDirectionTrace } from '../types/validationDossier';
+import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion, TemplateDirection } from '../types';
+import type {
+  DossierCaseEvidence,
+  DossierDeviation,
+  DossierDirectionTrace,
+  DossierSignature,
+  ValidationDossier,
+} from '../types/validationDossier';
 import { runReferenceCase, type ReferenceCase, type ReferenceCaseRun } from './referenceCaseComparison';
 import { traceRecord, type RecordTrace } from './recordCalculationTrace';
 import { effectiveDirectionUuc, enabledDirections, environmentToEnvMap } from './recordEnvironment';
@@ -40,6 +50,16 @@
  */
 export const MAX_DOSSIER_DOCUMENT_BYTES = 900_000;
 
+/**
+ * Owner ruling R6 (79B, Option C): a case from a legacy workbook shows only that
+ * the application reproduces that workbook. Owner ruling R23 (79C): the sentence
+ * is stored with the case's evidence (`sourceStatement`), so the signed dossier
+ * itself says it. The text is the one 79B showed on screen, unchanged.
+ */
+export const LEGACY_WORKBOOK_STATEMENT =
+  'This case comes from a legacy workbook. It shows only that the application reproduces that workbook; ' +
+  'it does not show that the workbook is right (ADR-018 D6, owner ruling R6).';
+
 /** UTF-8 bytes of the JSON of `value`: the measure R16's limit applies to. */
 export function documentBytes(value: unknown): number {
   return utf8Bytes(JSON.stringify(value));
@@ -95,6 +115,7 @@
       caseId: referenceCase.id,
       caseTitle: referenceCase.title,
       source: referenceCase.source,
+      sourceStatement: referenceCase.source === 'legacy-workbook' ? LEGACY_WORKBOOK_STATEMENT : null,
       passed: run.passed,
       counts: { stored: { ...run.counts.stored }, reported: { ...run.counts.reported } },
       referenceCaseJson: JSON.stringify(referenceCase),
@@ -228,6 +249,56 @@
   return mismatches;
 }
 
+// -- Signing (Phase 79C) --------------------------------------------------------------
+
+/**
+ * Owner ruling R22: the ids of the cases that did not pass and that no deviation
+ * names - a case is named when a deviation's `appliesTo` contains its caseId.
+ * signDossier refuses while this is not empty; the screen gives the same reason.
+ */
+export function failedCasesWithoutDeviation(cases: DossierCaseEvidence[], deviations: DossierDeviation[]): string[] {
+  return cases
+    .filter((c) => c.passed === false && !deviations.some((d) => d.appliesTo !== null && d.appliesTo.includes(c.caseId)))
+    .map((c) => c.caseId);
+}
+
+/**
+ * Owner ruling R23: the ids of the legacy-workbook cases whose stored evidence
+ * has no R6 statement (a draft stored before 79C). Running the cases again
+ * stores it. signDossier refuses while this is not empty.
+ */
+export function legacyCasesWithoutStatement(cases: DossierCaseEvidence[]): string[] {
+  return cases.filter((c) => c.source === 'legacy-workbook' && c.sourceStatement === null).map((c) => c.caseId);
+}
+
+const MEASURED_UPDATED_AT = new Date('2026-01-01T00:00:00.000Z');
+
+/**
+ * The largest `signatureData` length, in characters, whose signed document stays
+ * at or under MAX_DOSSIER_DOCUMENT_BYTES: the signed dossier measured with
+ * documentBytes exactly as signDossier measures it ({ ...dossier, status 'signed',
+ * signature, updatedAt now, updatedBy uid }), with an empty signatureData.
+ *
+ * The rest of the signature (signer name, position, date) is a parameter because
+ * it is part of the measured document: a longer name, or a Thai one (3 bytes a
+ * letter), leaves less room (owner ruling, 79C Task 1d, Option A). Any
+ * signatureData the signature holds is ignored. The count is in characters of a
+ * data URL, one byte each (base64 and its prefix are ASCII and JSON escapes none
+ * of them); a text outside ASCII takes more bytes, which signDossier still refuses.
+ * 0 when even an empty signature does not fit.
+ */
+export function signatureDataRoom(
+  dossier: ValidationDossier,
+  uid: string,
+  signature: Omit<DigitalSignature, 'signatureData'> & { signatureData?: string },
+): number {
+  const signed: DossierSignature = { ...signature, signatureData: '', signedByUid: uid };
+  // signDossier measures with updatedAt = now. Any Date of the years 0-9999 is the same
+  // 24 characters of JSON, so a fixed one measures the same and keeps this file free of "now".
+  const bytes = documentBytes({ ...dossier, status: 'signed', signature: signed, updatedAt: MEASURED_UPDATED_AT, updatedBy: uid });
+  return Math.max(0, MAX_DOSSIER_DOCUMENT_BYTES - bytes);
+}
+
 /** UTF-8 length of a JS string: a surrogate pair is 4 bytes, a lone surrogate 3 (as TextEncoder writes U+FFFD). */
 function utf8Bytes(text: string): number {
   let bytes = 0;
```

### 3.5 `src/services/validationDossierService.ts`

```diff
--- a/src/services/validationDossierService.ts (before 79C)
+++ b/src/services/validationDossierService.ts
@@ -16,7 +16,9 @@
  * WHAT MAY CHANGE (R15). A draft may be rebuilt, given deviations, signed or
  * deleted. A signed dossier is never changed or deleted; a correction is a new
  * dossier. Every function refuses here first; firestore.rules is the last line,
- * not the only one.
+ * not the only one. Phase 79C (R22, R23): signDossier also refuses a draft that
+ * changed since the signer opened it, a failed case no deviation names, and a
+ * legacy-workbook case stored without the R6 statement.
  *
  * SIZE (R16). No document is written over MAX_DOSSIER_DOCUMENT_BYTES (900,000),
  * measured by documentBytes on the dossier as this file returns it (dates as
@@ -59,6 +61,8 @@
 import {
   buildDossierEvidence,
   documentBytes,
+  failedCasesWithoutDeviation,
+  legacyCasesWithoutStatement,
   MAX_DOSSIER_DOCUMENT_BYTES,
   type DossierEvidence,
 } from './validationDossierBuild';
@@ -97,6 +101,8 @@
         caseId: c.caseId,
         caseTitle: c.caseTitle,
         source: c.source,
+        // Phase 79C (R23): a draft stored before 79C has no such field (the live `_v2` draft).
+        sourceStatement: c.sourceStatement ?? null,
         passed: c.passed,
         counts: {
           stored: { pass: c.counts.stored.pass, fail: c.counts.stored.fail },
@@ -146,6 +152,7 @@
       caseId: c.caseId,
       caseTitle: c.caseTitle,
       source: c.source,
+      sourceStatement: c.sourceStatement,
       passed: c.passed,
       counts: {
         stored: { pass: c.counts.stored.pass, fail: c.counts.stored.fail },
@@ -383,17 +390,56 @@
   return readDossier(dossierId);
 }
 
-/** Replaces the deviations of a draft. */
+const quotedIds = (ids: string[]): string => ids.map((id) => `'${id}'`).join(', ');
+
+/**
+ * Phase 79C: the deviations as they are stored - `appliesTo` trimmed, an empty
+ * one null (the whole dossier). Refuses a deviation with no text (QMS procedure
+ * §5 step 5: a deviation records the reason a difference is acceptable) and two
+ * deviations with the same id.
+ */
+function checkedDeviations(dossierId: string, deviations: DossierDeviation[]): DossierDeviation[] {
+  const blank = deviations.filter((d) => typeof d.text !== 'string' || d.text.trim() === '').map((d) => d.id);
+  if (blank.length > 0) {
+    throw new Error(
+      `Dossier '${dossierId}': a deviation must say what differs and why that is acceptable; these have no text: ` +
+        `${quotedIds(blank)}. Nothing was written.`,
+    );
+  }
+  const seen = new Set<string>();
+  const shared = new Set<string>();
+  for (const d of deviations) {
+    if (seen.has(d.id)) shared.add(d.id);
+    seen.add(d.id);
+  }
+  if (shared.size > 0) {
+    throw new Error(
+      `Dossier '${dossierId}': each deviation needs its own id; more than one has the id ${quotedIds([...shared])}. ` +
+        'Nothing was written.',
+    );
+  }
+  return deviations.map((d) => {
+    const appliesTo = (d.appliesTo ?? '').trim();
+    return { id: d.id, text: d.text, appliesTo: appliesTo === '' ? null : appliesTo };
+  });
+}
+
+/**
+ * Replaces the deviations of a draft. Phase 79C: refuses, writing nothing, a
+ * deviation with no text and two deviations with the same id; stores
+ * `appliesTo` trimmed, an empty one as null.
+ */
 async function setDeviations(dossierId: string, deviations: DossierDeviation[], uid: string): Promise<ValidationDossier> {
+  const stored = checkedDeviations(dossierId, deviations);
   await runTransaction(db, async (transaction) => {
     const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
     refuseOverSize(
       dossierId,
       'the dossier document',
-      documentBytes({ ...current, deviations, updatedAt: new Date(), updatedBy: uid }),
+      documentBytes({ ...current, deviations: stored, updatedAt: new Date(), updatedBy: uid }),
     );
     transaction.update(dossierRef(dossierId), {
-      deviations: deviationsToDocument(deviations),
+      deviations: deviationsToDocument(stored),
       updatedAt: serverTimestamp(),
       updatedBy: uid,
     });
@@ -403,13 +449,48 @@
 
 /**
  * Signs a draft: status 'signed' and signature = { ...signature, signedByUid: uid }.
- * Touches no trace document. Refuses when the signed document would be over
- * 900,000 bytes (an uploaded signature image can be).
+ * Touches no trace document. Every refusal writes nothing. Refuses, on the
+ * stored draft read inside the transaction (Phase 79C):
+ *   - when `viewedUpdatedAt` is given and the draft was written since (rebuilt,
+ *     or its deviations changed): the signer would sign what they did not see.
+ *     The screen passes the updatedAt of the dossier it shows; the parameter is
+ *     optional for callers that show nothing (the 79A tests);
+ *   - R22: a case that did not pass, named by no deviation's `appliesTo`;
+ *   - R23: a legacy-workbook case stored without the R6 statement;
+ *   - when the signed document would be over 900,000 bytes (an uploaded
+ *     signature image can be).
  */
-async function signDossier(dossierId: string, signature: DigitalSignature, uid: string): Promise<ValidationDossier> {
+async function signDossier(
+  dossierId: string,
+  signature: DigitalSignature,
+  uid: string,
+  viewedUpdatedAt?: Date,
+): Promise<ValidationDossier> {
   const signed: DossierSignature = { ...signature, signedByUid: uid };
   await runTransaction(db, async (transaction) => {
     const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
+    if (viewedUpdatedAt !== undefined && current.updatedAt.getTime() !== viewedUpdatedAt.getTime()) {
+      throw new Error(
+        `Dossier '${dossierId}' changed since you opened it (you opened the version of ` +
+          `${viewedUpdatedAt.toISOString()}; it was updated at ${current.updatedAt.toISOString()}). ` +
+          'Reload the page and check it again before signing. Nothing was written.',
+      );
+    }
+    const unexplained = failedCasesWithoutDeviation(current.cases, current.deviations);
+    if (unexplained.length > 0) {
+      throw new Error(
+        `Dossier '${dossierId}' cannot be signed: these cases did not pass and no deviation names them in ` +
+          `'Applies to': ${quotedIds(unexplained)}. Record why each difference is acceptable as a deviation ` +
+          'first (R22). Nothing was written.',
+      );
+    }
+    const unstated = legacyCasesWithoutStatement(current.cases);
+    if (unstated.length > 0) {
+      throw new Error(
+        `Dossier '${dossierId}' cannot be signed: these legacy-workbook cases were stored without the R6 ` +
+          `statement: ${quotedIds(unstated)}. Run the reference cases again before signing (R23). Nothing was written.`,
+      );
+    }
     refuseOverSize(
       dossierId,
       'the signed dossier document',
```

### 3.6 `src/pages/TemplateValidationPage.tsx`

```diff
--- a/src/pages/TemplateValidationPage.tsx (before 79C)
+++ b/src/pages/TemplateValidationPage.tsx
@@ -6,8 +6,14 @@
  * Reference Cases on it and saves the result as a draft, runs them again
  * (replacing the draft) or deletes the draft, and reads the stored evidence:
  * per case the counts, the comparison lines, what was not checked, and the
- * stored Calculation Trace of any value. No deviations, signing or
- * corrections here (79C).
+ * stored Calculation Trace of any value.
+ *
+ * Phase 79C (owner rulings R21-R26): the admin writes the deviations of a draft
+ * (kept on screen until 'Save deviations') and signs it with RecordSignOffModal.
+ * Sign dossier is disabled, with the reason, for everything signDossier refuses
+ * (validationDossierBuild.ts holds the shared checks), and the service is given
+ * the updatedAt of the dossier on screen, so a draft changed meanwhile is refused.
+ * No corrections here (79D).
  *
  * Firestore only through recorderTemplateService and validationDossierService.
  * The stored evidence is read through dossierView.ts, which refuses anything
@@ -20,23 +26,31 @@
 import { recorderTemplateService } from '../services/recorderTemplateService';
 import { validationDossierService } from '../services/validationDossierService';
 import { BUILT_IN_REFERENCE_CASES } from '../services/referenceCases';
+import {
+  failedCasesWithoutDeviation,
+  LEGACY_WORKBOOK_STATEMENT,
+  legacyCasesWithoutStatement,
+  signatureDataRoom,
+} from '../services/validationDossierBuild';
 import { readDossierView, refName, traceFor, type DossierCaseView, type DossierDirectionView } from '../services/dossierView';
 import type { ComparisonLine } from '../services/referenceCaseComparison';
 import { DossierTraceViewer, type DossierTraceViewerProps } from '../modules/validation/components/DossierTraceViewer';
+import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
 import { useAuth } from '../contexts/AuthContext';
 import { useToast } from '../hooks/useToast';
 import { useUsers } from '../hooks/useUsers';
-import type { RecorderTemplate, RecorderTemplateVersion } from '../types';
-import type { DossierDirectionTrace, ValidationDossier } from '../types/validationDossier';
+import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion } from '../types';
+import type { DossierDeviation, DossierDirectionTrace, DossierSignature, ValidationDossier } from '../types/validationDossier';
 
 /**
  * Owner ruling R6 (79B, Option C): a case from a legacy workbook shows only that
- * the application reproduces that workbook. The screen says so in writing; whether
- * the signed dossier must also store the sentence is decided in 79C.
+ * the application reproduces that workbook. The screen says so in writing. Owner
+ * ruling R23 (79C): the signed dossier stores the sentence too, as the case's
+ * `sourceStatement`; the constant moved to validationDossierBuild.ts, which writes
+ * it, and is exported here under the same name. The screen shows the stored
+ * sentence, and the constant for a draft stored before 79C (which cannot be signed).
  */
-export const LEGACY_WORKBOOK_STATEMENT =
-  'This case comes from a legacy workbook. It shows only that the application reproduces that workbook; ' +
-  'it does not show that the workbook is right (ADR-018 D6, owner ruling R6).';
+export { LEGACY_WORKBOOK_STATEMENT } from '../services/validationDossierBuild';
 
 type LineFilter = 'all' | 'failed' | 'deviation';
 
@@ -60,6 +74,26 @@
   return date.toLocaleString();
 }
 
+/** The record page's words for a blank Position (RecordEntryPage.tsx positionGateReason). */
+const POSITION_BLANK = 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.';
+
+/** D1, D2, ...: one more than the highest number in use. */
+function nextDeviationId(deviations: DossierDeviation[]): string {
+  const numbers = deviations
+    .map((d) => /^D(\d+)$/.exec(d.id))
+    .filter((m): m is RegExpExecArray => m !== null)
+    .map((m) => Number(m[1]));
+  return `D${Math.max(0, ...numbers) + 1}`;
+}
+
+/** The deviation being written: a new one (`isNew`) or an edit of the one with `id`. */
+interface DeviationForm {
+  id: string;
+  isNew: boolean;
+  text: string;
+  appliesTo: string;
+}
+
 export const TemplateValidationPage: React.FC = () => {
   const { templateId = '' } = useParams<{ templateId: string }>();
   const navigate = useNavigate();
@@ -80,6 +114,11 @@
   const [loadError, setLoadError] = useState<string | null>(null);
   const [working, setWorking] = useState(false);
   const [viewer, setViewer] = useState<Omit<DossierTraceViewerProps, 'onClose'> | null>(null);
+  // 79C: deviation changes kept on screen until 'Save deviations' (null = none), the
+  // deviation being written, and whether the sign-off modal is open.
+  const [editedDeviations, setEditedDeviations] = useState<DossierDeviation[] | null>(null);
+  const [deviationForm, setDeviationForm] = useState<DeviationForm | null>(null);
+  const [signing, setSigning] = useState(false);
 
   const load = useCallback(async () => {
     setLoading(true);
@@ -122,6 +161,55 @@
 
   const latest = loaded?.latest ?? null;
   const dossier = loaded?.dossier ?? null;
+
+  // A dossier read again (saved, rebuilt, signed, deleted) starts with no unsaved deviation change.
+  const dossierVersion = dossier ? `${dossier.id}@${dossier.updatedAt.getTime()}@${dossier.status}` : '';
+  useEffect(() => {
+    setEditedDeviations(null);
+    setDeviationForm(null);
+    setSigning(false);
+  }, [dossierVersion]);
+
+  const deviations = editedDeviations ?? dossier?.deviations ?? [];
+  const deviationsChanged = editedDeviations !== null || deviationForm !== null;
+
+  // 79C Task 3b: who signs, and the room their signature has (signatureDataRoom, as signDossier measures).
+  const uid = currentUser?.uid ?? '';
+  const signerName = uid ? userName(uid).trim() : '';
+  const signerPosition = currentUser?.position?.trim() ?? '';
+  const signatureRoom = useMemo(
+    () =>
+      dossier?.status === 'draft' && uid
+        ? signatureDataRoom(dossier, uid, {
+            signerName,
+            ...(signerPosition ? { signerPosition } : {}),
+            signedDate: new Date(),
+          })
+        : 0,
+    [dossier, uid, signerName, signerPosition],
+  );
+  const signBlockedBy: string[] = [];
+  if (dossier?.status === 'draft') {
+    if (!uid) signBlockedBy.push('You are not signed in.');
+    if (!signerPosition) signBlockedBy.push(POSITION_BLANK);
+    if (deviationsChanged) signBlockedBy.push('Save or discard the deviation changes first.');
+    // The SAVED deviations: signDossier checks what is stored.
+    for (const caseId of failedCasesWithoutDeviation(dossier.cases, dossier.deviations)) {
+      signBlockedBy.push(
+        `Case ${caseId} did not pass and no saved deviation names it in 'Applies to'. ` +
+          'Record why the difference is acceptable as a deviation, then save it.',
+      );
+    }
+    for (const caseId of legacyCasesWithoutStatement(dossier.cases)) {
+      signBlockedBy.push(
+        `Case ${caseId} was stored before the R6 statement was kept with the evidence. ` +
+          "Run the reference cases again first ('Run again').",
+      );
+    }
+    if (uid && signatureRoom === 0) signBlockedBy.push('This dossier is too large to hold any signature.');
+    if (working) signBlockedBy.push('Wait for the current work to finish.');
+  }
+
   const cases = useMemo(
     () => (latest ? BUILT_IN_REFERENCE_CASES.filter((c) => c.templateName === latest.snapshot.name).map((c) => c.referenceCase) : []),
     [latest],
@@ -171,6 +259,76 @@
     }
   };
 
+  // -- 79C Task 3a: deviations, kept on screen until saved -----------------------------
+
+  const openNewDeviation = () =>
+    setDeviationForm({ id: nextDeviationId(deviations), isNew: true, text: '', appliesTo: '' });
+  const openEditDeviation = (d: DossierDeviation) =>
+    setDeviationForm({ id: d.id, isNew: false, text: d.text, appliesTo: d.appliesTo ?? '' });
+  const keepDeviationForm = () => {
+    if (!deviationForm || !deviationForm.text.trim()) return;
+    const entry: DossierDeviation = {
+      id: deviationForm.id,
+      text: deviationForm.text,
+      appliesTo: deviationForm.appliesTo.trim() || null,
+    };
+    setEditedDeviations(
+      deviationForm.isNew ? [...deviations, entry] : deviations.map((d) => (d.id === entry.id ? entry : d)),
+    );
+    setDeviationForm(null);
+  };
+  const removeDeviation = (id: string) => setEditedDeviations(deviations.filter((d) => d.id !== id));
+  const discardDeviations = () => {
+    setEditedDeviations(null);
+    setDeviationForm(null);
+  };
+
+  const saveDeviations = async () => {
+    if (!dossier || editedDeviations === null) return;
+    if (!uid) {
+      showError('You are not signed in.');
+      return;
+    }
+    setWorking(true);
+    try {
+      await validationDossierService.setDeviations(dossier.id, editedDeviations, uid);
+      success(`Deviations of "${dossier.id}" saved`);
+      setEditedDeviations(null);
+      setDeviationForm(null);
+      await load();
+    } catch (e: any) {
+      showError(e?.message || 'Failed to save the deviations');
+    } finally {
+      setWorking(false);
+    }
+  };
+
+  // -- 79C Task 3b: signing -------------------------------------------------------------
+
+  const sign = async (signature: DigitalSignature) => {
+    if (!dossier || !uid) return;
+    // Measured again with the signature as it will be stored (the date is the signing moment).
+    const room = signatureDataRoom(dossier, uid, signature);
+    if (signature.signatureData.length > room) {
+      showError(
+        `The signature is ${signature.signatureData.length.toLocaleString('en-US')} characters, but this dossier ` +
+          `can hold at most ${room.toLocaleString('en-US')}. Draw it again, or upload a smaller image.`,
+      );
+      return;
+    }
+    setWorking(true);
+    try {
+      await validationDossierService.signDossier(dossier.id, signature, uid, dossier.updatedAt);
+      success(`Dossier "${dossier.id}" signed`);
+      setSigning(false);
+      await load();
+    } catch (e: any) {
+      showError(e?.message || 'Failed to sign the dossier');
+    } finally {
+      setWorking(false);
+    }
+  };
+
   const openTrace = (direction: DossierDirectionView, line: ComparisonLine) => {
     try {
       const node = traceFor(direction, line);
@@ -195,7 +353,7 @@
           <h1 className="text-2xl font-bold text-gray-900 mt-2">Validation Dossier</h1>
           <p className="text-sm text-gray-500 mt-1">
             Runs the built-in reference cases on the template&rsquo;s latest published version and keeps the result as a
-            draft. Signing comes later.
+            draft; the deviations are written and the dossier is signed on this page.
           </p>
         </div>
 
@@ -292,13 +450,43 @@
                 view={view}
                 onOpenTrace={openTrace}
                 userName={userName}
-              />
+              >
+                <DeviationsSection
+                  deviations={deviations}
+                  readOnly={dossier.status !== 'draft'}
+                  form={deviationForm}
+                  failedCaseIds={dossier.cases.filter((c) => !c.passed).map((c) => c.caseId)}
+                  changed={deviationsChanged}
+                  working={working}
+                  onAdd={openNewDeviation}
+                  onEdit={openEditDeviation}
+                  onRemove={removeDeviation}
+                  onFormChange={setDeviationForm}
+                  onKeep={keepDeviationForm}
+                  onCancelForm={() => setDeviationForm(null)}
+                  onSave={saveDeviations}
+                  onDiscard={discardDeviations}
+                />
+                {dossier.status === 'draft' && (
+                  <SigningSection room={signatureRoom} blockedBy={signBlockedBy} onSign={() => setSigning(true)} />
+                )}
+              </DossierSection>
             )}
           </>
         ) : null}
       </div>
 
       {viewer && <DossierTraceViewer {...viewer} onClose={() => setViewer(null)} />}
+      {signing && dossier?.status === 'draft' && currentUser?.uid && (
+        <RecordSignOffModal
+          title={`Sign Validation Dossier ${dossier.id}`}
+          signerName={userName(currentUser.uid)}
+          signerPosition={currentUser.position}
+          onCancel={() => setSigning(false)}
+          onConfirm={sign}
+          isSubmitting={working}
+        />
+      )}
     </div>
   );
 };
@@ -308,11 +496,14 @@
   view,
   onOpenTrace,
   userName,
+  children,
 }: {
   dossier: ValidationDossier;
   view: { cases: DossierCaseView[] } | { error: string } | null;
   onOpenTrace: (direction: DossierDirectionView, line: ComparisonLine) => void;
   userName: (uid: string) => string;
+  /** 79C: the deviations and signing, between the dossier's header and its cases. */
+  children?: React.ReactNode;
 }) {
   return (
     <section className="space-y-4">
@@ -335,6 +526,9 @@
         {dossier.status === 'signed' && <p className="text-emerald-700">Signed. A signed dossier is never changed or deleted.</p>}
       </div>
 
+      {dossier.status === 'signed' && dossier.signature && <SignatureBlock signature={dossier.signature} />}
+      {children}
+
       {view && 'error' in view ? (
         <p role="alert" className="text-sm font-medium text-red-700">
           The stored evidence cannot be shown: {view.error}
@@ -346,6 +540,225 @@
   );
 }
 
+/** 79C Task 3c: the stored signature of a signed dossier, as it was frozen at signing. */
+function SignatureBlock({ signature }: { signature: DossierSignature }) {
+  return (
+    <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3.5 text-sm space-y-1" aria-label="Signature">
+      <p>
+        Signed by <span className="font-semibold" title={`uid ${signature.signedByUid}`}>{signature.signerName}</span>
+      </p>
+      {signature.signerPosition && <p className="text-gray-700">Position: {signature.signerPosition}</p>}
+      <p className="text-gray-700">Signed at {when(signature.signedDate)}</p>
+      <img
+        src={signature.signatureData}
+        alt={`Signature of ${signature.signerName}`}
+        className="max-h-24 max-w-xs border border-gray-100 rounded bg-white"
+      />
+    </div>
+  );
+}
+
+/** 79C Task 3a: the deviations - editable on a draft (until saved), read-only once signed. */
+function DeviationsSection({
+  deviations,
+  readOnly,
+  form,
+  failedCaseIds,
+  changed,
+  working,
+  onAdd,
+  onEdit,
+  onRemove,
+  onFormChange,
+  onKeep,
+  onCancelForm,
+  onSave,
+  onDiscard,
+}: {
+  deviations: DossierDeviation[];
+  readOnly: boolean;
+  form: DeviationForm | null;
+  failedCaseIds: string[];
+  changed: boolean;
+  working: boolean;
+  onAdd: () => void;
+  onEdit: (deviation: DossierDeviation) => void;
+  onRemove: (id: string) => void;
+  onFormChange: (form: DeviationForm) => void;
+  onKeep: () => void;
+  onCancelForm: () => void;
+  onSave: () => void;
+  onDiscard: () => void;
+}) {
+  const busy = working || form !== null;
+  return (
+    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-3" aria-label="Deviations">
+      <h2 className="text-base font-semibold text-gray-900">Deviations</h2>
+      {!readOnly && (
+        <p className="text-xs text-gray-500">
+          Any difference from the expected result is recorded here, with the reason it is acceptable. A case that did
+          not pass needs a deviation whose &ldquo;Applies to&rdquo; names its case id before the dossier can be signed.
+        </p>
+      )}
+      {deviations.length === 0 ? (
+        <p className="text-gray-600">No deviations</p>
+      ) : (
+        <table className="text-sm w-full" aria-label="Deviation list">
+          <thead>
+            <tr className="text-left text-xs text-gray-500">
+              <th className="pr-4">Id</th>
+              <th className="pr-4">Applies to</th>
+              <th className="pr-4">Text</th>
+              {!readOnly && <th />}
+            </tr>
+          </thead>
+          <tbody>
+            {deviations.map((d) => (
+              <tr key={d.id} className="align-top">
+                <td className="pr-4 font-mono">{d.id}</td>
+                <td className="pr-4">{d.appliesTo ?? 'Whole dossier'}</td>
+                <td className="pr-4 whitespace-pre-wrap">{d.text}</td>
+                {!readOnly && (
+                  <td className="whitespace-nowrap space-x-2">
+                    <button
+                      type="button"
+                      aria-label={`Edit ${d.id}`}
+                      onClick={() => onEdit(d)}
+                      disabled={busy}
+                      className="text-primary-700 underline hover:text-primary-900 disabled:opacity-40"
+                    >
+                      Edit
+                    </button>
+                    <button
+                      type="button"
+                      aria-label={`Remove ${d.id}`}
+                      onClick={() => onRemove(d.id)}
+                      disabled={busy}
+                      className="text-red-600 underline hover:text-red-800 disabled:opacity-40"
+                    >
+                      Remove
+                    </button>
+                  </td>
+                )}
+              </tr>
+            ))}
+          </tbody>
+        </table>
+      )}
+
+      {!readOnly &&
+        (form ? (
+          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2" aria-label="Deviation form">
+            <p className="font-medium text-gray-900">{form.isNew ? `New deviation ${form.id}` : `Edit deviation ${form.id}`}</p>
+            <div className="flex flex-col lg:flex-row gap-3">
+              <div className="flex-1 space-y-2">
+                <label className="block">
+                  <span className="block text-xs text-gray-600 mb-0.5">Text: what differs, and why it is acceptable</span>
+                  <textarea
+                    aria-label="Deviation text"
+                    rows={4}
+                    value={form.text}
+                    onChange={(e) => onFormChange({ ...form, text: e.target.value })}
+                    className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm"
+                  />
+                </label>
+                <label className="block">
+                  <span className="block text-xs text-gray-600 mb-0.5">Applies to (empty = the whole dossier)</span>
+                  <input
+                    type="text"
+                    aria-label="Applies to"
+                    value={form.appliesTo}
+                    onChange={(e) => onFormChange({ ...form, appliesTo: e.target.value })}
+                    className="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm"
+                  />
+                </label>
+              </div>
+              <div className="lg:w-72 space-y-1" aria-label="Cases that did not pass">
+                <p className="text-xs text-gray-600">Cases that did not pass (copy an id into &ldquo;Applies to&rdquo;):</p>
+                {failedCaseIds.length === 0 ? (
+                  <p className="text-xs text-gray-500">None. Every case passed.</p>
+                ) : (
+                  <ul className="space-y-0.5">
+                    {failedCaseIds.map((id) => (
+                      <li key={id} className="font-mono text-xs select-all">
+                        {id}
+                      </li>
+                    ))}
+                  </ul>
+                )}
+              </div>
+            </div>
+            <div className="flex gap-2">
+              <button
+                type="button"
+                onClick={onKeep}
+                disabled={!form.text.trim()}
+                className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}
+              >
+                {form.isNew ? 'Add to list' : 'Update in list'}
+              </button>
+              <button type="button" onClick={onCancelForm} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
+                Cancel
+              </button>
+            </div>
+          </div>
+        ) : (
+          <button type="button" onClick={onAdd} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
+            Add deviation
+          </button>
+        ))}
+
+      {!readOnly && changed && (
+        <div className="flex flex-wrap items-center gap-2">
+          <span className="text-amber-700">
+            {form ? 'Add the deviation to the list, or cancel it, before saving.' : 'Unsaved changes: the list above is not stored yet.'}
+          </span>
+          <button
+            type="button"
+            onClick={onSave}
+            disabled={working || form !== null}
+            className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}
+          >
+            Save deviations
+          </button>
+          <button type="button" onClick={onDiscard} disabled={working} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
+            Discard changes
+          </button>
+        </div>
+      )}
+    </section>
+  );
+}
+
+/** 79C Task 3b: what signing means, the size limit, and why the button is disabled (if it is). */
+function SigningSection({ room, blockedBy, onSign }: { room: number; blockedBy: string[]; onSign: () => void }) {
+  return (
+    <section className="rounded-xl border border-amber-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Signing">
+      <h2 className="text-base font-semibold text-gray-900">Signing</h2>
+      <p className="font-medium text-gray-900">Once signed, this dossier can never be changed or deleted.</p>
+      <p className="text-gray-700" data-testid="signature-room">
+        The largest signature this dossier can hold is {room.toLocaleString('en-US')} characters (roughly{' '}
+        {Math.floor((room * 3) / 4 / 1000).toLocaleString('en-US')} kB of an uploaded image).
+      </p>
+      <button
+        type="button"
+        onClick={onSign}
+        disabled={blockedBy.length > 0}
+        className={`${BUTTON} bg-emerald-600 text-white hover:bg-emerald-700`}
+      >
+        Sign dossier
+      </button>
+      {blockedBy.length > 0 && (
+        <ul className="list-disc pl-5 text-amber-800 space-y-0.5" aria-label="Why the dossier cannot be signed yet">
+          {blockedBy.map((reason) => (
+            <li key={reason}>{reason}</li>
+          ))}
+        </ul>
+      )}
+    </section>
+  );
+}
+
 function CaseSection({
   view,
   onOpenTrace,
@@ -367,9 +780,10 @@
         <p className="text-xs text-gray-500 font-mono">{evidence.caseId}</p>
         <p className="text-sm text-gray-700">Source: {evidence.source}</p>
         <p className="text-sm text-gray-700 whitespace-pre-wrap">Source note: {referenceCase.sourceNote}</p>
-        {evidence.source === 'legacy-workbook' && (
+        {(evidence.sourceStatement !== null || evidence.source === 'legacy-workbook') && (
           <p className="text-sm font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
-            {LEGACY_WORKBOOK_STATEMENT}
+            {/* 79C (R23): the stored sentence; the constant for a draft stored before 79C. */}
+            {evidence.sourceStatement ?? LEGACY_WORKBOOK_STATEMENT}
           </p>
         )}
         <p className="text-sm text-gray-700">
```


## 4. Task 1: the refusals

Every refusal below writes nothing. Each test takes a copy of the whole fake store (every path, write count and data)
before the call, and checks it is equal afterwards. All tests are in
`src/services/__tests__/phase79cDeviationsSigning.test.tsx`. `<id>` is the dossier id, `<ids>` the quoted ids
joined by `, `, for example `'D2', 'D3'`.

**Where the checks run:**
- `setDeviations` checks its list before the transaction starts.
- `signDossier` checks inside the transaction, on the stored draft, in this order: missing or signed → changed since
  opened → R22 → R23 → size.
- The R22 and R23 checks are pure helpers in `validationDossierBuild.ts`: `failedCasesWithoutDeviation` and
  `legacyCasesWithoutStatement`. The screen uses the same two helpers, so it cannot disagree with the service.

| # | Refusal | Message (verbatim) | Test |
|---|---|---|---|
| 1 | 1b: a deviation whose `text.trim()` is empty | `Dossier '<id>': a deviation must say what differs and why that is acceptable; these have no text: <ids>. Nothing was written.` | `1b. setDeviations refuses a deviation with no text and two with the same id; nothing is written` |
| 2 | 1b: two deviations share an `id` | `Dossier '<id>': each deviation needs its own id; more than one has the id <ids>. Nothing was written.` | same test |
| 3 | 1c: `viewedUpdatedAt` given and not equal to the stored `updatedAt` | `Dossier '<id>' changed since you opened it (you opened the version of <ISO viewed>; it was updated at <ISO stored>). Reload the page and check it again before signing. Nothing was written.` | `1c. signDossier refuses a draft rebuilt after the signer opened it; it signs with the matching viewedUpdatedAt` |
| 4 | 1c R22: a case with `passed === false` that no deviation's `appliesTo` contains | `Dossier '<id>' cannot be signed: these cases did not pass and no deviation names them in 'Applies to': <ids>. Record why each difference is acceptable as a deviation first (R22). Nothing was written.` | `1c. R22: a failed case is refused with no deviation and with a deviation for another case; signed once one names it` |
| 5 | 1c R23: a `legacy-workbook` case whose `sourceStatement` is null | `Dossier '<id>' cannot be signed: these legacy-workbook cases were stored without the R6 statement: <ids>. Run the reference cases again before signing (R23). Nothing was written.` | `1a. saveDraft stores the statement; a stored draft without the field reads as null and signing it is refused` |
| 6 | existing, unchanged: not a draft | `Dossier '<id>' is signed. A signed dossier is never changed or deleted (R15); start a correction instead.` (and `Dossier '<id>' does not exist.`) | `1c. the existing refusals stay: a signed dossier is not signed again (with or without viewedUpdatedAt)`; the 79A tests |
| 7 | existing, unchanged: size | `Dossier '<id>': the signed dossier document would be <n> bytes, over the 900000 a dossier document may hold (R16). Nothing was written.` | `1d. signDossier accepts signatureData of exactly signatureDataRoom characters and refuses one more` |

**The other Task 1 tests:**
- **1a. The statement:** the constant is the 79B text unchanged, and the page still exports the same value. Case no. 1
  evidence carries it exactly. A copy of case no. 1 with `source: 'hand-calculation'` carries `null`.
- **1a. An old draft:** a stored draft whose `sourceStatement` field was deleted reads as `null`. Signing it is
  refused, with and without `viewedUpdatedAt`. After **Run again** the field is stored and the draft signs.
- **1b. Trimming:** `appliesTo` is stored trimmed. One made only of spaces is stored as `null`, and so is `null`
  itself. The text is stored as given, not trimmed (the prompt asks only for `appliesTo`).
- **1c. Signing:** succeeds with the matching `viewedUpdatedAt`. The 79A tests still call it with three arguments, and
  all 48 pass.
- **1e. The failed case:** one expected value in a copy of case no. 1 was raised by 1. That value is T row 1 `M_F1`
  (stored value 0, so the copy expects 1). The run then fails on exactly that one line: stored fail 1, reported fail 0.
  - Signing is refused with no deviation.
  - Signing is refused with deviations for another case id (`force-iso-7500-1-rev3-case-1 T row 1`) and for the whole
    dossier (`appliesTo: null`).
  - Signing succeeds once a deviation's `appliesTo` contains `altered-copy-of-case-1`.
- **1d. The room:** `signDossier` accepts `signatureData` of exactly `signatureDataRoom` characters. The signed
  document read back is then exactly 900,000 bytes. One more character is refused with the size
  message ("would be 900001 bytes").
  - A second test shows the room depends on the signer. A Thai name of 4 letters leaves 8 bytes less than a 4-letter
    Latin name. A 2-letter Position takes `,"signerPosition":"QM"` (22 bytes).

**The Task 4 figures** (printed by the test `Task 4 figures: ...`):
- **The room:** `signatureDataRoom` for case no. 1 is **631,953 characters**. That is roughly 473 kB of an uploaded
  image. It was measured with a 30-character name (`Signer Name With Thirty Chars.`), a 20-character position
  (`Quality Manager, QMS`) and uid `uid-signer`. The draft is `force-iso-7500-1-rev3_v3`, stored by `saveDraft` from
  the fake store.
- **The size with a 100,000-character signature:** the main document of case no. 1 is now **367,974 B**. This uses the
  object the 79A test 3d measured, with the same fields and dates. 79A gave 367,778 B. The test checks the difference
  exactly: 196 bytes, the length of `,"sourceStatement":"<the R6 sentence>"`.
- The room (631,953) and 79A's headroom (632,222) were measured on different objects: a stored draft and its signer,
  against 79A's hand-built object. I did not break that difference down.

## 5. Task 2: rules and indexes (not deployed)

**firestore.rules.** The new lines, verbatim. Line 389 is new; lines 392, 439 and 442 replace 391, 438 and 441:

```
      // Phase 79C (R26): the role is compared case-insensitively, as the app does (AuthContext.tsx:107).
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin';
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin' &&
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('role', '').lower() == 'admin' &&
```

- I read the block (:360-446) myself. It has no `hasOnly` key whitelist, so the new `cases[].sourceStatement` field
  needs no rules change.
- Admin checks outside the block are unchanged and still exact, for example :357.
- **Not compiled.** There is no rules emulator or compile step in this session. `Map.get(key, default)` and
  `string.lower()` are in the Firestore rules language as I know it, but I have not compiled them. The first
  `firebase deploy --only firestore:rules` compiles the file and refuses it if it is wrong.

**firestore.indexes.json.** The new fieldOverride, verbatim (the fourth entry of `fieldOverrides`):

```json
    {
      "collectionGroup": "recorderTemplateValidations",
      "fieldPath": "signature",
      "indexes": []
    }
```

The file parses as JSON (`node -e "require('./firestore.indexes.json')"`, 4 fieldOverrides). Nothing was deployed.

## 6. Screen states and the tests that cover them

Page tests are in the same new file (`Task 3 - TemplateValidationPage: deviations and signing`). The services are
spied on, as in 79B.

`RecordSignOffModal` is used unchanged, so stop condition (d) did not apply. In the page tests it is replaced by a
stand-in. The stand-in records the props it is given and confirms with a set signature, because jsdom cannot draw
on a canvas. One test then renders the **real** modal with the props the page gave. The real modal shows the title,
the name and the Position, and its Confirm is disabled until something is drawn.

| State | What the screen shows | Test |
|---|---|---|
| Draft, every case passed, Position set | Deviations "No deviations" + **Add deviation**; Signing: "Once signed, this dossier can never be changed or deleted."; "The largest signature this dossier can hold is N characters (roughly K kB of an uploaded image)."; **Sign dossier** enabled; 79B buttons kept; header says signing is on this page | `a draft whose cases passed: ...` |
| Position missing or only spaces | Sign dossier disabled; "Your Position is blank in User Management. Ask an admin to fill it in, then sign." | `no Position at all: ...`, `a Position of spaces: ...` (it.each) |
| Unsaved deviation changes (form open, or list changed) | Sign dossier disabled; "Save or discard the deviation changes first."; **Save deviations** / **Discard changes**; Discard drops everything, no service call | `unsaved deviation changes disable signing; Discard changes drops them and writes nothing` |
| Add / Edit / Remove / Save | New id one above the highest (D1, D7 → D8); form: text area, "Applies to" (empty = the whole dossier), list of cases that did not pass; **Add to list** / **Update in list** / **Cancel**; Save disabled while the form is open; Save calls `setDeviations(id, list, uid)` with "Applies to" trimmed (empty → null), then reloads | `'Add deviation' / 'Save deviations': ...` |
| A failed case no saved deviation names | Sign dossier disabled; "Case <id> did not pass and no saved deviation names it in 'Applies to'. Record why the difference is acceptable as a deviation, then save it."; the form lists the case id; enabled once a saved deviation names it | `a failed case no saved deviation names: ...` |
| Legacy case stored before 79C | Sign dossier disabled; "Case <id> was stored before the R6 statement was kept with the evidence. Run the reference cases again first ('Run again')."; the case still shows the R6 sentence (the constant) | `a legacy case stored before 79C ...` |
| Work in progress | Sign dossier disabled; "Wait for the current work to finish." | `work in progress disables Sign dossier` |
| Sign dossier → modal | `RecordSignOffModal` with title `Sign Validation Dossier <id>`, signerName = `userName(uid)`, signerPosition = `currentUser.position` | `Sign dossier opens RecordSignOffModal (title, name, Position); the real modal shows them` |
| Confirm | `signDossier(dossier.id, signature, uid, dossier.updatedAt)` (4th argument = the shown dossier's updatedAt), reload, signed view | `Confirm calls signDossier(...)` |
| Confirm, signature over the room | Toast: "The signature is N characters, but this dossier can hold at most M. Draw it again, or upload a smaller image."; no service call; the modal stays open | `an over-size signature is refused on screen: ...` |
| Service refusal | The error as a toast (as 79B); dossier stays a draft | `a service refusal is shown as a toast, ...` |
| Signed | Existing line "Signed. A signed dossier is never changed or deleted." word for word; then a Signature box: "Signed by <name>", "Position: <position>" (only if any), "Signed at <when()>", the signature image; then Deviations read-only ("Whole dossier" for null); no Add / Edit / Remove / Save / Discard / Sign control, no text area, no Signing section | `the signed view: ...`, `the signed view of a dossier with no deviations reads 'No deviations'` |
| 3d: stored `sourceStatement` | The stored sentence, in the same amber box as 79B; the constant when it is null on a legacy case (exactly as 79B renders case no. 1, still covered by the 79B test at :645) | `3d. the case shows the stored statement when there is one`, the legacy test above |

Other screen behaviour:
- **Several reasons at once:** every reason is listed under the button, for example unsaved changes plus a failed
  case.
- **Which deviations count:** the failed-case reason uses the **saved** deviations, because `signDossier` checks what
  is stored.
- **One more reason, not in the prompt's list:** "This dossier is too large to hold any signature." It appears when
  the room is 0. No test reaches it, because case no. 1 has about 632,000 characters of room.
- **The 1116 lines:** they are all still shown (R27). The Deviations and Signing sections sit between the dossier's
  header box and the cases.

## 7. The owner's hand-check list

Copied from the prompt's "Done when", with what I learned added in *italics*.

**A. From this file (the owner, then the planner VERIFY):**
1. Section 1 shows branch `feature/trace-ui`, the dev-server path (or "no node process"), and nothing running from
   LIMS-New-Backup. *(No dev server was running: the only node processes were the PDF MCP server.)*
2. Section 2: tests after = 5128 + the new tests only, **0 failed**; tsc exit 0 before and after. *(The baseline is
   **5129**, not 5128: the 79B RESULT §10 says a late extra 79B test makes it 5129. After = 5129 + 28.)*
3. Section 3: no file outside the Constraints list; the rules diff is the three role lines plus one comment.
4. Section 4: every refusal is listed with its message, and each one has a passing test.

**B. Before deploying (after planner VERIFY):** open Firebase console → Firestore → Rules, copy the rules that are
live now, and paste them into the planner chat. The planner diffs them against the 79B baseline (md5
c1db899caae7724f87d11c78aea20f2f). Deploy only after the planner says it is clean. *(The rules were not compiled in
this session: the deploy is the first compile. If it reports an error, stop and bring it to the planner.)*

**C. Deploy (owner, R18):**
1. Run `firebase deploy --only firestore:rules`.
2. Run `firebase deploy --only firestore:indexes`. If it asks to delete indexes that are not in the file, answer **No**.

*The screen is not on the hosting site until hosting is deployed. Step D uses the dev server
(`C:\Users\seela\Desktop\LIMS-New`, `npm run dev`).*

**D. Hand check on the dev server as admin.** This writes to the live Firestore.

Steps 1-4 do NOT sign:
1. Open the Validation page of "Force ISO 7500-1 Rev.3" v2. The existing draft shows **Sign dossier** disabled with
   "run the reference cases again" (the draft was stored before R23). *(The exact reason reads: "Case
   force-iso-7500-1-rev3-case-1 was stored before the R6 statement was kept with the evidence. Run the reference cases
   again first ('Run again')." If your Position is blank, a second reason is listed too.)*
2. **Run again** → still **1116 pass / 0 fail / 10 not checked**. Sign dossier is now enabled, or disabled only for
   a blank Position. If the Position is blank, fill it in under User Management first. *(The screen shows the 1116
   as two rows: "Stored values 812 pass, 0 fail" and "Printed text 304 pass, 0 fail"; "Not checked 10".)*
3. **Add deviation**, type a test text, **Discard changes** → nothing saved.
   - If you want to see a save: add one, **Save deviations**, reload, check it is listed, then **Remove** it and
     **Save deviations** again so the list is empty. *(After typing, click **Add to list** first: **Save
     deviations** stays disabled while the form is open.)*
   - Write only the real deviations you want in the signed record (R25).
4. Open **Sign dossier**, check that your name and Position are shown and that the size limit is stated, then
   **Cancel**. *(The size limit is stated on the page above the button, not in the modal. For case no. 1 it is about
   630,000 characters, roughly 470 kB of an uploaded image; the exact figure depends on your name and Position. The modal's own upload accepts up to 5 MB, so a large
   uploaded image is refused by the page with the size message, and nothing is written.)*

Step 5 is the real signing, only when you are ready (R25). It cannot be undone:
5. Sign. The page shows signed, with your name, Position, date, the signature and the R6 sentence. Every edit button
   is gone. In Firebase console the dossier shows `status: signed`.
6. If any step shows a "permission denied" error, or anything you did not expect, stop and bring the exact message to
   the planner. Do not sign around it. *(A "changed since you opened it" toast means the draft was written after the
   page loaded. Reload the page and check it again.)*

## 8. What proved wrong in this prompt, and what is open

**Wrong or incomplete in the prompt:**
1. **Task 1d, the helper's parameters (stopped and asked).** The prompt gives `signatureDataRoom(dossier, uid)`. The
   signed document's size also depends on the rest of the signature: the signer name, the position and the date.
   - A Thai name takes 3 bytes a letter, so two arguments cannot give the room.
   - Task 4 itself asks for the room "signed by a 30-character name with a 20-character position".
   - **Owner ruling (Option A):** `signatureDataRoom(dossier, uid, signature)`. The third argument is the signature
     without (or ignoring) its data.
   - The screen passes the current user's name and Position to show the limit, and measures again on Confirm with the
     real signature.
2. **The test count.** The prompt says 287 / 5128. The baseline today is 287 / **5129**. The 79B RESULT §10 records
   why: a late 79B test brought that file to 41 tests, and the full suite was not run again. The 79B file has 41 tests
   in this run.
3. **A line reference.** The second "Delete draft" block is at :255-261, not :254-260. This changes nothing.
4. **Missing exports in the copied fake.** The 79A Firebase fake (:14-50) does not export `auth` or `deleteField`,
   which the page's imports need. The copy in the new test file adds both, as the 79B test (:20-23) does.

**Learned:**
5. **The shared fake's clock.** In `fakeFirestore.ts`, `serverTimestamp()` resolves to `Timestamp.now()`, whose
   `toDate()` reads the clock on **every call**. So a stored `updatedAt` moves between two reads; a real Firestore
   Timestamp does not. The first run of the new tests failed for this reason: the stale-draft check refused every
   signature. The new service tests freeze `Date` (`vi.useFakeTimers({ toFake: ['Date'] })`) and move it on purpose.
   The fake was not changed. Any later test that compares a stored `updatedAt` must do the same.
6. **The stale check's precision.** It compares milliseconds (`Date.getTime()`). Two writes in the same millisecond
   would look the same. I treat this as not a practical risk.

**Open for 79D / 80:**
7. **Unsaved deviations can be lost.** Clicking **Run again** or **Delete draft** drops unsaved deviation changes
   when the page reloads. The confirm dialogs (79B wording, kept) do not mention them. Saved deviations survive
   **Run again**, because `saveDraft` keeps them. Should those buttons be disabled while deviations are unsaved?
8. **Corrections on screen.** `startCorrection` and `saveCorrectionDraft` are not called from the page (79D). A signed
   dossier cannot be corrected from the screen yet.
9. **The PDF (80).** The signed record is the Firestore document. Nothing prints it yet.
10. **Admin checks outside the dossier block.** They still compare the role exactly (`== 'admin'`), for example
    :357, while the app compares case-insensitively. R26 covers only the dossier block, as the prompt says.
11. **The upload limit.** `SignatureCanvas` accepts uploads up to 5 MB, about 7 million characters as a data URL,
    which is far over the room. The page refuses such an image with the size message, but only after it has been
    chosen and Confirm pressed. Telling the user the limit inside the modal would need a change to the modal, which
    this phase forbids.
12. **Untrimmed text.** Deviation text is stored as typed, untrimmed (the prompt trims only `appliesTo`). The service
    refuses text that is only spaces.
