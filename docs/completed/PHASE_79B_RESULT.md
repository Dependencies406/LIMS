# Phase 79B - RESULT: Validation Dossier screen (run, view, draft; no signing)

**Status: built and tested; nothing deployed, nothing committed, nothing written to Firestore.**

Two stops on 2026-11-11, both ruled by the owner in the chat (details in §9):
1. **R6 sentence: Option C.** The stored `sourceNote` does not say what R6 requires, so the page shows a fixed R6
   sentence under each `legacy-workbook` case. 79C decides whether the signed dossier must store it too.
2. **Entered columns: Option A.** For a 'column' line on an entered column (`M_PT`), `traceFor` gives `null`, and
   the page says "Entered value: no calculation to trace".

The owner gave no wording for the R6 sentence, so the page uses the example from the stop report. It is one
constant, `LEGACY_WORKBOOK_STATEMENT` in `src/pages/TemplateValidationPage.tsx`:

> This case comes from a legacy workbook. It shows only that the application reproduces that workbook; it does not
> show that the workbook is right (ADR-018 D6, owner ruling R6).

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8), 2026-11-11

```
> git branch
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

> git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]

> git rev-parse HEAD
4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0
```

- **Project folder:** `C:\Users\seela\Desktop\LIMS-New`.
- **Branch:** `feature/trace-ui` at 4cf4cb4, as expected.
- **Phase-75 worktree:** present. I did not touch it, or any branch, or `LIMS-Note.txt`.
- **git status before:** 85 entries, the uncommitted work of Phases 71-79A (25 `M`, 2 `D`, the rest untracked).
- **Node processes:**

  | PID | Command line |
  |---|---|
  | 47076 | `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev` |
  | 36060 | `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (listens on `[::1]:5173`) |
  | 46276, 29064 | `npx -y @modelcontextprotocol/server-pdf --stdio` (Claude's PDF viewer) |
  | 47068, 7220 | `...\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio` (same) |

- **Folder the dev server serves:** `GET http://localhost:5173/src/services/validationDossierService.ts` returned 200.
  That file is untracked and exists only in the main folder, so vite serves `C:\Users\seela\Desktop\LIMS-New`.
- **LIMS-New-Backup:** the folder exists inside the project. No node process runs from it.
- **The dev server:** I did not open the page in a browser, as the Constraints forbid.
- **79A RESULT location:** still at `docs/PHASE_79A_RESULT.md`, so I read it there.

## 2. Tests and tsc, before and after

| | `npx vitest run` | `npx tsc --noEmit` |
|---|---|---|
| Before (start 16:14:17, 263 s) | Test Files **286 passed** (286); Tests **5088 passed** (5088); **0 failed**; exit 0 | exit 0, no output |
| After (start 16:41:25, 340 s) | Test Files **287 passed** (287); Tests **5128 passed** (5128); **0 failed**; no errors; exit 0 | exit 0, no output |

- **After = before + the new tests only.** I sorted the per-file lines (`✓ <file> (<n> tests)`) of both runs and diffed them. The only difference:

  ```
  > src/services/__tests__/phase79bDossierScreen.test.tsx (40 tests)
  ```

  That is 5088 + 40 = 5128.
- **Stderr noise:** both runs print the same stderr lines from existing tests. For example, phase71's "Error saving customer: ... already exists" with a vitest stack (`runWithTimeout`) appears once in each run. These are logs from tests that pass, not failures.

**tsc of the new files, test file included.** `tsconfig.json` excludes `__tests__` and `*.test.tsx`, so I used a
scratch config, as 79A §2 did. It lives in the session scratchpad, not the repo, and `tsconfig.json` is unchanged.
`npx tsc --noEmit -p <scratchpad>/tsconfig.phase79b.json` gives **exit 0, no output**:

```json
{
  "extends": "C:/Users/seela/Desktop/LIMS-New/tsconfig.json",
  "compilerOptions": {},
  "include": [
    "C:/Users/seela/Desktop/LIMS-New/src/services/dossierView.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/pages/TemplateValidationPage.tsx",
    "C:/Users/seela/Desktop/LIMS-New/src/modules/validation/components/DossierTraceViewer.tsx",
    "C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase79bDossierScreen.test.tsx"
  ],
  "exclude": []
}
```

**On its own:** `phase79bDossierScreen.test.tsx` has 40 tests, all passed, in about 35 s.
- **Its slowest tests** render case no. 1's page, which has 1116 lines and takes about 1-2 s each. The viewer test
  over every entry of one direction (447 entries) takes about 3 s; there are two of them.
- **Why the queries are plain DOM queries:** with `getByRole` / `getByText` over the 1116-row table, a single test
  took 11-36 s and two hit the 30 s timeout. The assertions held even then (all 894 links counted); only the
  queries changed.

## 3. Files

### 3.1 Created (LF line endings, 0 CR)

| File | Lines | Bytes | Characters above 0x7F |
|---|---|---|---|
| `src/services/dossierView.ts` | 140 | 6,493 | 0 |
| `src/pages/TemplateValidationPage.tsx` | 523 | 23,617 | 2 (`…`, as the list page writes "Loading…") |
| `src/modules/validation/components/DossierTraceViewer.tsx` | 286 | 11,124 | 3 (`’`, `←`, `−`) |
| `src/services/__tests__/phase79bDossierScreen.test.tsx` | 739 | 37,379 | 5 (`…`, `←`) |
| `docs/PHASE_79B_RESULT.md` | this file | | |

`src/modules/validation/` is a new folder. It holds only the viewer.

### 3.2 Changed (targeted edits; LF, 0 CR)

| File | What | Lines now | Bytes now |
|---|---|---|---|
| `src/App.tsx` | 3a only: one `React.lazy` constant, one route | 226 | 8,874 |
| `src/pages/RecorderTemplatesListPage.tsx` | 3b only: one button | 287 | 12,378 |
| `firestore.rules` | 2a only: two lines in create, one in update, the comment extended | 1,234 | 62,104 |
| `firestore.indexes.json` | 2b only: `fieldOverrides` | 106 | 2,127 |

No other file changed. I did not touch:
- **79A files:** `validationDossierService.ts`, `validationDossierBuild.ts`, `dossierTrace.ts`,
  `types/validationDossier.ts`, `referenceCases/*`, `referenceCaseComparison.ts`.
- **The record screen:** `CalculationTraceModal.tsx`, `DirectionPanel.tsx`, `RecordEntryPage.tsx`,
  `recordCalculationTrace.ts`, `trace.ts`.
- **Service and config:** `recorderTemplateService.ts`, any existing test, `tsconfig.json`, `package.json`.

### 3.3 The diffs of the existing files

**`src/App.tsx`.** `git diff` against HEAD also shows the Phase 77 hunks (the `InstrumentLogFormPage` import and two
routes). Those were already uncommitted before 79B. The 79B hunks are only these two:

```diff
@@ -35,6 +36,12 @@ import { ToastContainer } from './components/Toast';
 import { useToast } from './hooks/useToast';
 import './index.css';

+// Phase 79B: loaded on demand, so App's import graph stays free of the dossier
+// services (and so of services/firebase.ts) and of the built-in Reference Cases.
+const TemplateValidationPage = React.lazy(() =>
+  import('./pages/TemplateValidationPage').then((module) => ({ default: module.TemplateValidationPage })),
+);
+
 // Protected Route Component
@@ -166,6 +176,16 @@ const AppContent: React.FC = () => {
               </AdminRoute>
             }
           />
+          <Route
+            path="recorder-templates/:templateId/validation"
+            element={
+              <AdminRoute>
+                <React.Suspense fallback={<div className="p-8 text-sm text-gray-400">Loading…</div>}>
+                  <TemplateValidationPage />
+                </React.Suspense>
+              </AdminRoute>
+            }
+          />
```

The route uses `React.Suspense` through the existing `React` import, so no import line changed.

**`src/pages/RecorderTemplatesListPage.tsx`** (the whole diff against HEAD). It imports nothing new:

```diff
@@ -203,6 +203,15 @@ export const RecorderTemplatesListPage: React.FC = () => {
                   >
                     {canEdit ? 'Edit' : 'View'}
                   </button>
+                  {template.version > 0 && (
+                    <button
+                      type="button"
+                      onClick={() => navigate(`/recorder-templates/${template.id}/validation`)}
+                      className="px-2.5 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
+                    >
+                      Validation
+                    </button>
+                  )}
                   {canEdit && template.status === 'active' && (
```

**`firestore.rules`.** `git diff` against HEAD is one hunk, `@@ -359,0 +360,86 @@`: the whole dossier block. That
block was new in 79A and is not at HEAD. Of its 86 lines, 79B wrote these five:

```diff
     // The 900,000-byte limit (R16) is enforced in validationDossierService.ts:
-    // rules cannot measure a document's bytes.
+    // rules cannot measure a document's bytes. Phase 79B (owner ruling R19):
+    // the caller's uid must be createdBy and updatedBy on create, and updatedBy
+    // on every update.
 ...
         request.resource.data.signature == null &&
+        request.resource.data.createdBy == request.auth.uid &&
+        request.resource.data.updatedBy == request.auth.uid &&
         (isFirstDossier(request.resource.data) || isCorrection(request.resource.data));
       allow update: if isAdmin() &&
         resource.data.status == 'draft' &&
+        request.resource.data.updatedBy == request.auth.uid &&
```

The whole block is in §5.

**`firestore.indexes.json`** (the whole diff against HEAD):

```diff
@@ -85,6 +85,22 @@
       ]
     }
   ],
-  "fieldOverrides": []
+  "fieldOverrides": [
+    {
+      "collectionGroup": "recorderTemplateValidations",
+      "fieldPath": "snapshotJson",
+      "indexes": []
+    },
+    {
+      "collectionGroup": "recorderTemplateValidations",
+      "fieldPath": "cases",
+      "indexes": []
+    },
+    {
+      "collectionGroup": "traces",
+      "fieldPath": "traceJson",
+      "indexes": []
+    }
+  ]
 }
```

### 3.4 git status after

92 entries. Before 79B there were 85. Added since: this file, the four new paths (`src/modules/validation/` is one untracked folder), and two files that became `M`:
- `src/pages/RecorderTemplatesListPage.tsx`, not modified before 79B;
- `firestore.indexes.json`, not modified before 79B.

`src/App.tsx` and `firestore.rules` were already `M`.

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
?? docs/PHASE_79A_PROMPT_DOSSIER_STORAGE.md
?? docs/PHASE_79A_RESULT.md
?? docs/PHASE_79B_PROMPT_DOSSIER_SCREEN.md
?? docs/PHASE_79B_RESULT.md
?? docs/PHASE_79_STATUS.md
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

### 3.5 Production code imports nothing from a `__tests__` folder

```
> grep -rnE "from ['\"][^'\"]*__tests__" src --include=*.ts --include=*.tsx | grep -v "/__tests__/"
(no output; grep exit 1)
```

Two more checks:
- **No `.json` import** in the new files.
- **No `onChange`, `<input>`, `<select>` or `<textarea>` in the viewer**, by grep, and a test confirms that the
  fully expanded viewer contains no form element.

## 4. Task 1: the gate

All the checks below come from `buildDossierEvidence(versionDoc(2), [case no. 1])`, where `versionDoc(2)` has the
snapshot `{ ...FORCE_REV3_TEMPLATE, version: 2 }`. The result is wrapped as `ValidationDossier` and
`DossierDirectionTrace[]` exactly as the service stores them (JSON texts), then read through `readDossierView`.

**Counts.**
- `run.counts` is `{ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } }`, so **1116 pass and 0
  fail**. All 1116 lines are `pass`.
- **10 not checked:** `M_CLSN`, `M_B20`, `M_NA`, `M_PTNZ` and summary `CLSN`, in each direction.
- `templateVersion` is **2** and `passed` is **true**.
- **the case:** `referenceCase` is `toStrictEqual` to `FORCE_ISO_7500_REV3_CASE_1`.

**Cut references: 894 checked.** Of these, 842 point at row cells and 52 at summary fields, the same as 79A §5.2.
Each one resolves through `entryAt` to exactly one entry (an own property, not an inherited one), and
`leaf.value ===` that entry's value.

**The three traceFor counts.** The run has **1040 'column', 12 'summary' and 64 'text'** lines.
- `traceFor` gives a node for all 12 summary lines and for 1020 of the column lines, 1032 in all.
- It gives `null` for all 64 text lines.
- It gives `null` for the 20 column lines on the entered column `M_PT` (its `reported` printed text, 10 rows x 2
  directions; owner ruling, Option A).
- For every 'stored' line, the node's value is `===` the value the comparison judged.

**How Option A decides a column is entered.** `readDossierView` now also parses `snapshotJson` and gives each
direction `enteredColumnKeys`: the snapshot's columns that are not `type: 'formula'` with an expression, the same
test `dossierTrace.ts` cuts by. For Force Rev.3 these are `M_PT`, `M_STD`, `M_U1`, `M_S1`, `M_U2`, `M_S2`, `M_U3`,
`M_S3`, `M_U3R` and `M_S3R`. A formula column whose entry is missing still throws, and that is tested.

**Summary keys.** The run's summary lines and the stored `trace.summary` both use the field id without the prefix:
`FN, F0, F0CLSN, WORSTN, CLSN, CLS, LLV`. No key starts with `SUMMARY_`, and every summary line's key is present in
both directions. This matches 79A §5.1: inputs are labelled `SUMMARY_<id>`, and the summary is keyed `<id>`.

**The refusals that fire**, each with the dossier and the id in the message:
- a listed trace document is missing;
- a trace document is listed by no case;
- a trace document's `caseId` is not that of the case that lists it (added: a trace must not be shown under another
  case);
- `referenceCaseJson`, `runJson`, `traceJson` or `snapshotJson` does not parse;
- `entryAt` on a missing row, a missing key, a missing summary, or an inherited name (`toString`);
- `traceFor` on a line of the other direction.

**Through the real service.** The same evidence also goes through `validationDossierService` on the fake Firestore
used in phase59:
- `saveDraft(templateId, 2, [case no. 1], 'admin1')` writes it; `getVersion` is spied to return `versionDoc(2)`.
- Read back with `getDossier` and `getDossierTraces`, then `readDossierView`: again 812 + 304 pass, 0 fail,
  10 not checked, v2. `createdBy` and `updatedBy` are both `admin1`.
- `runJson` and both `traceJson` texts are identical to the builder's.
- `deleteDraft` then leaves no dossier and no trace.

## 5. Task 2: rules (R19) and index exemptions

**The whole dossier block, verbatim** (`firestore.rules` lines 360-444; not deployed, not compiled):

```
    // Recorder Template Validations collection (ADR-018 D11 as amended
    // 2026-11-11, Phase 79A; owner rulings R11, R15, R16) - one Validation
    // Dossier per validated Recorder Template version. Its id is
    // `${templateId}_v${version}` (correctionNo 1), or
    // `${templateId}_v${version}_c${n}` (correctionNo n >= 2) for a correction
    // of a SIGNED dossier of the same template version, which `supersedes`
    // names. Read: any authenticated user. Create, update, delete: admins only.
    // A dossier is created as an unsigned draft. A draft may be changed,
    // signed (signature.signedByUid must be the caller) or deleted. A signed
    // dossier is never changed or deleted (R15): update and delete need the
    // STORED status to be 'draft', so nothing turns 'signed' back. templateId,
    // version, correctionNo, supersedes, createdAt and createdBy never change.
    // The 900,000-byte limit (R16) is enforced in validationDossierService.ts:
    // rules cannot measure a document's bytes. Phase 79B (owner ruling R19):
    // the caller's uid must be createdBy and updatedBy on create, and updatedBy
    // on every update.
    //
    // traces/{traceId}: one Calculation Trace per case per direction, always
    // written in the SAME transaction as its dossier. Create and update check
    // the dossier with getAfter(): that transaction may be creating the
    // dossier, and get() reads the database as it was BEFORE the transaction,
    // where a new dossier does not exist yet; getAfter() reads it as the
    // transaction will leave it - a draft. Delete checks it with get():
    // deleteDraft deletes the dossier in the same transaction, so getAfter()
    // would find no dossier at all, while get() sees it as it was before - a
    // draft. Either way no trace of a signed dossier is written or deleted,
    // and signing cannot share a transaction with a trace write (getAfter()
    // would see 'signed').
    match /recorderTemplateValidations/{dossierId} {
      function isAdmin() {
        return request.auth != null &&
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      }
      // `${templateId}_v${version}`: the first dossier of a version; it corrects nothing.
      function isFirstDossier(data) {
        return data.correctionNo == 1 &&
          data.supersedes == null &&
          dossierId == data.templateId + '_v' + string(data.version);
      }
      // `${templateId}_v${version}_c${n}`, n >= 2: corrects a signed dossier of the same template version.
      function isCorrection(data) {
        return data.correctionNo is int &&
          data.correctionNo >= 2 &&
          dossierId == data.templateId + '_v' + string(data.version) + '_c' + string(data.correctionNo) &&
          data.supersedes is string &&
          correctsSignedDossier(data);
      }
      function correctsSignedDossier(data) {
        let corrected = get(/databases/$(database)/documents/recorderTemplateValidations/$(data.supersedes)).data;
        return corrected.status == 'signed' &&
          corrected.templateId == data.templateId &&
          corrected.version == data.version;
      }

      allow read: if request.auth != null;
      allow create: if isAdmin() &&
        request.resource.data.status == 'draft' &&
        request.resource.data.signature == null &&
        request.resource.data.createdBy == request.auth.uid &&
        request.resource.data.updatedBy == request.auth.uid &&
        (isFirstDossier(request.resource.data) || isCorrection(request.resource.data));
      allow update: if isAdmin() &&
        resource.data.status == 'draft' &&
        request.resource.data.updatedBy == request.auth.uid &&
        request.resource.data.templateId == resource.data.templateId &&
        request.resource.data.version == resource.data.version &&
        request.resource.data.correctionNo == resource.data.correctionNo &&
        request.resource.data.supersedes == resource.data.supersedes &&
        request.resource.data.createdAt == resource.data.createdAt &&
        request.resource.data.createdBy == resource.data.createdBy &&
        ((request.resource.data.status == 'draft' && request.resource.data.signature == null) ||
         (request.resource.data.status == 'signed' &&
          request.resource.data.signature.signedByUid == request.auth.uid));
      allow delete: if isAdmin() && resource.data.status == 'draft';

      match /traces/{traceId} {
        allow read: if request.auth != null;
        allow create, update: if request.auth != null &&
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' &&
          getAfter(/databases/$(database)/documents/recorderTemplateValidations/$(dossierId)).data.status == 'draft';
        allow delete: if request.auth != null &&
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin' &&
          get(/databases/$(database)/documents/recorderTemplateValidations/$(dossierId)).data.status == 'draft';
      }
    }
```

**`fieldOverrides`, verbatim:**

```json
"fieldOverrides": [
  {
    "collectionGroup": "recorderTemplateValidations",
    "fieldPath": "snapshotJson",
    "indexes": []
  },
  {
    "collectionGroup": "recorderTemplateValidations",
    "fieldPath": "cases",
    "indexes": []
  },
  {
    "collectionGroup": "traces",
    "fieldPath": "traceJson",
    "indexes": []
  }
]
```

**How I know the format is right.** I checked it against the Firebase CLI on this machine, 15.34.0, in
`C:\Users\seela\AppData\Roaming\npm\node_modules\firebase-tools\lib\firestore\api.js`, rather than from memory:
- `validateField` (:284-315) requires `collectionGroup`, `fieldPath` and `indexes` on each override. Every entry in
  `indexes` needs `order` or `arrayConfig`, and an empty list has none to check.
- `patchField` (:316-) sends `indexConfig: { indexes: [] }` for an empty list, which means no single-field index on
  that field.
- I ran the CLI's own `validateSpec` on the file, offline: `firebase-tools validateSpec: ok; 6 indexes, 3
  fieldOverrides`. This ran no deploy and made no network call.

**What I am not certain of:**
- **Whether exempting `cases` exempts the maps inside it.** `cases` is an array of maps that holds the long
  `referenceCaseJson` and `runJson` texts. I expect an exemption on the field to cover what is inside it, but I have
  not seen Firestore do it. The owner's first real write (hand check D2) will show whether the write is accepted.
- **Questions the deploy can ask.** It compares the file's field overrides with the project's, as it does for
  indexes (`api.js` :123-140). If the project has field overrides that are not in the file, the deploy asks whether
  to delete them, so answer **No** there too.
- **Whether the rules compile.** I did not compile the rules block; it can only be compiled by the emulator or by
  the deploy. A rules deploy that fails to compile changes nothing that is live.

The `indexes` list is untouched (6 indexes).

## 6. Task 3: the phase77 finding and the two tests

**Would an eager import load `services/firebase.ts` into phase77? Yes.**

**Method.** A read-only script in the session scratchpad bundles `src/App.tsx` with the project's own esbuild. It
stops at every module that phase77 `vi.mock`s (all 35 paths, read from the test file) and does not follow
`import()` calls. It runs no test and writes nothing.

| App.tsx | Modules in the static import graph | `services/firebase.ts` loaded |
|---|---|---|
| before 79B | 21 | no |
| with an eager import of the page (the page's own graph) | — | **yes**: `TemplateValidationPage` -> `validationDossierService.ts` -> `recorderTemplateService.ts` -> `firebase.ts` |
| after 79B (`React.lazy`) | 21; one `import()` left out, `./pages/TemplateValidationPage` | no |

With `import()` followed as well, the graph has 57 modules and does reach `firebase.ts`. That code runs only when the
validation route is opened, and phase77 never opens it.

**Both tests pass, unchanged:**
- `phase59RecorderTemplatesHideArchived.test.tsx`: 6 passed;
- `phase77WorkEntryPage.test.tsx`: 10 passed.

They ran together on their own, and again in the full suite (§2).

## 7. Screen states and the tests that cover them

All tests are in `src/services/__tests__/phase79bDossierScreen.test.tsx`.

| State / behaviour | Test |
|---|---|
| List page: "Validation" only on a template with version > 0; it opens `/recorder-templates/<id>/validation` | Task 3 - "shown only on a template with version > 0 ..." |
| Not published: "This template is not published, so there is no version to validate."; no button | Task 4 - "not published ..." |
| No built-in case for the latest version's `snapshot.name`: "No built-in reference case for this template"; no Run button | Task 4 - "no built-in case ..." |
| No dossier: "Run reference cases and save draft" calls `saveDraft(templateId, 2, [case no. 1], 'admin1')`, then shows the draft | Task 4 - "no dossier: Run calls saveDraft ..." |
| `template.version` differs from the highest published version: both shown, highest used | Task 4 - "template.version differs ..." |
| Draft: "Run again (replaces this draft)" calls `saveDraft` only after the confirm is accepted, not after cancel | Task 4 - "draft: Run again ..." |
| Draft: "Delete draft" calls `deleteDraft(id)` only after the confirm is accepted, not after cancel | Task 4 - "draft: Delete draft ..." |
| A service error is shown as it is (toast) | Task 4 - "a service error is shown as it is ..." |
| Buttons disabled while working | Task 4 - "buttons are disabled while a save runs" |
| Signed: read-only, no button | Task 4 - "signed: ..." |
| Other dossiers of the template: listed read-only by id, status and updatedAt | Task 4 - "other dossiers ..." |
| Stored evidence that `readDossierView` refuses: the reason is shown and no evidence; the draft can still be replaced or deleted | Task 4 - "stored evidence that cannot be read ..." |
| Header and counts: 812 + 304 pass, 0 fail, "1116 of 1116 passed", 10 not checked, passed, worst `8.928331263018902e-11 (C, row 9, M_U)` | Task 4 - "header and counts ..." |
| The case's title, source, full sourceNote, the R6 sentence, tolerance and reference standards | Task 4 - "case: title, source ..." |
| Lines by direction (558 each); filter all / failed (0) / with a deviation note (32 in all); not-checked list | Task 4 - "lines by direction ..." |
| Clicking a column line's Trace opens the viewer on that cell; text lines say "trace not stored" (32 per direction); `M_PT` lines say "Entered value: no calculation to trace" (10 per direction) | Task 4 - "a column line opens ..." |
| Clicking a summary line's Trace opens the viewer on that field | Task 4 - "a summary line opens ..." |
| Viewer: a leaf is one line with its value; "see row n, key" opens that entry; Back returns | Viewer - "a leaf shows one line ..." |
| Viewer: a summary leaf's "see summary X" opens it | Viewer - "a summary leaf link ..." |
| Viewer: no form element | Viewer - "has no form input ..." |
| Viewer: every row cell and summary field of case no. 1, fully expanded, renders without throwing: 447 entries, 1941 lines and 447 "see" links per direction, 894 links in all | Viewer - "renders every stored row cell ..., direction T / C" |

**Two more things the page shows.**
- **The viewer** shows each node's label, name, parameter, value at full precision (`String()`), `displayValue`,
  provenance, `expression`, `substituted`, `error`, `notEvaluated`, `rootCause`, a custom function's name and
  parameters, and an aggregate's function, column and row count. A reference-standard node shows "standard identity
  not stored (see the case's reference standards)".
- **An "Expand all" button** in the viewer opens every level at once. The prompt did not ask for it. It is how the
  render test reaches every nested node, and it saves the hand checker many clicks.

## 8. The owner's hand-check list

**A. From this file (the owner, then the planner VERIFY):**
1. §1 shows branch `feature/trace-ui`, the dev-server path, and nothing from LIMS-New-Backup.
2. §2: tests after = 5088 + the new tests only, **0 failed**; tsc exit 0 before and after.
3. §4: **1116 pass, 0 fail, 10 not checked**; every leaf reference resolves, with a count (894).
4. §3: no file outside the Constraints list was touched.

**B. Before deploying (after planner VERIFY):** open Firebase console → Firestore → Rules, copy the rules that are
live now, and paste them into the planner chat. The planner diffs them against the repo file. The only difference
allowed is the dossier block (79A + R19). Deploy only after the planner says the diff is clean.

**C. Deploy (owner, R18):** `firebase deploy --only firestore:rules`, then `firebase deploy --only
firestore:indexes`.
- If the indexes deploy asks whether to delete indexes that exist in the console but not in the file, answer **No**.
- *Changed:* answer **No** to the same question about **field overrides** too (`api.js` :123-140).
- *Changed:* also deploy **hosting** (or use the dev server) so the page and button exist. The prompt's list does
  not say so; the dev server is enough for D.

**D. Hand check on the dev server as admin (writes to the live Firestore; a draft can be deleted):**
1. Recorder Templates → "Force ISO 7500-1 Rev.3" shows v2 → **Validation** opens the page for v2.
   - *Changed:* the button shows on every template with version > 0, archived ones included when "Show archived" is
     ticked.
   - *Changed:* if the page says "No built-in reference case for this template", the live v2 snapshot's name is not
     exactly `Force ISO 7500-1 Rev.3`. That is the expected behaviour (the prompt says so), not a bug.
2. **Run reference cases and save draft** → draft `<templateId>_v2`. Expected **1116 pass / 0 fail / 10 not checked**
   if the live v2 computes like the proven fixture. Any failed line is a finding: bring it to the planner, do not
   fix it.
3. Click a value's trace → its one-line trace opens; a "see ..." link opens the line it names; Back returns.
   - *Changed:* the click is on the **Trace** link in the last column of a line.
   - *Changed:* report-text lines show "trace not stored", and `M_PT` lines show "Entered value: no calculation to
     trace" (Option A); neither has a link.
4. Reload the page → the same draft is shown. In Firebase console: one document in `recorderTemplateValidations`
   and two documents in its `traces`.
5. **Delete draft** → all three disappear in the console. **Run** again and keep that draft for 79C.
6. If any step shows a "permission denied" error, stop and bring the exact message to the planner.
   - *Changed:* first check that your `users/<uid>` document has `role` exactly `admin`, lower case. The dossier
     rules compare it exactly; the app accepts any case (§9).

## 9. What proved wrong in this prompt, and what is open for 79C

### 9.1 Wrong in the prompt (with evidence)

1. **Stop 1: "the full sourceNote (R6: it states the evidence only shows the app reproduces the workbook)".**
   - **What the case holds:** the stored `sourceNote` (`forceIso7500Rev3Case1.ts:30`) lists the source files only:
     "docs/reference/FORCE_RECORD_FINAL.xlsm (275,266 bytes, saved 2026-10-11, the 4 fixes applied). Calculated
     values: docs/completed/PHASE_49I_EXCEL_VALUES.md. Printed table text, UncBudget values and report texts:
     docs/completed/PHASE_78_WORKBOOK_VALUES.md."
   - **Where the statement is:** only in the file's code comment (:9-12), which is not stored.
   - **What R6 requires** (`docs/PHASE_79_STATUS.md:35-37`): "The report must say so in writing."
   - **Ruling:** Option C (see the top of this file).
2. **Stop 2: "traceFor returns a node for every 'column' and 'summary' line".**
   - **What is wrong:** 20 column lines are the printed text of `M_PT`, an entered column (`type: 'number'`). The
     stored trace holds formula cells only (44 keys per row), so it has no entry for them.
   - **Ruling:** Option A (§4).
3. **"delete confirmation pattern `window.confirm(...)` :124".** It is at `RecorderTemplatesListPage.tsx`
   **:122** (Delete draft) and **:108** (Archive); line 124 is `try {`.
4. **The "Unverified" phase77 item:** settled as "yes" (§6). That is why `React.lazy` is needed.

Every other fact and line anchor in the prompt checked out. The list is in the stop-1 version of this report, and
the main ones are repeated here:
- **79A code:** `validationDossierService.ts` :276/:278/:337/:429/:438/:444/:452/:464-474 and `versionEvidence`
  :308-320; `dossierTrace.ts` :49-72 and :169-170; the types' line ranges.
- **The rest of the code:** `App.tsx` :58 and :157-172; `AuthContext.tsx:107`; `recorderTemplateService.ts`
  :299/:504/:839/:843; no `React.lazy` in `src`.
- **Firestore:** `firestore.rules` :360-439 (before 79B), :413-416, :417-427 and :1225-1226;
  `firestore.indexes.json:88`.

### 9.2 Open for 79C (and the owner)

1. **R6 in the signed record (ruling C).** Should the signed dossier store the R6 sentence (for example in the
   case's `sourceNote`, which would change `referenceCases/*` and the Phase 78 fixture, or in a new dossier field)?
   Today it is screen text only.
2. **The R6 wording.** It is my example sentence; the owner may want other words.
3. **Role case.** The dossier rules' `isAdmin()` (`firestore.rules` :387-390) compares `role == 'admin'` exactly,
   while the app's `isAdmin` lower-cases it (`AuthContext.tsx:107`). A user stored as `Admin` sees the page and gets
   "permission denied" on save. This is the same mismatch noted in Phase 50G3.
4. **Signature image and indexes.** A signature's `image` data URL can be up to 632,222 characters (79A §8.2 item
   6) and sits in the dossier document. 79C should consider a `signature` field exemption next to the three made
   here.
5. **79A §8.2 items 7-10** stay for 79C (R17): version ids reused after a reset, correction forks, what you see is
   what you sign, and signing a failed case.
   - For item 9, the page already has the draft's `updatedAt` on screen. 79C can pass it to `signDossier`.
6. **The rules have not been compiled.** Neither 79A's block nor the three R19 lines has been compiled or emulated.
   The first rules deploy compiles them.
7. **The page shows every line.** Case no. 1 has 1116 lines, two tables of 558. That is fine in a browser, but if
   cases grow, 79C may want to collapse the directions or show only failed lines by default.

## 10. After the first live run (owner feedback, 2026-11-11)

**What the owner saw.** The owner ran the page and saved draft `QEib8ZCJMfvIcreCVYNJ_v2`. The header showed
"Created by" and "updated by" as uids, not names. The prompt asked for exactly that ("created/updated by uid and
time"), but the owner wants names.

**The change (`TemplateValidationPage.tsx` only):**
- The page reads the users with `useUsers()` and names them as `InstrumentLogEntryPage.tsx` does: display name, else
  first + last name, else email, else the uid.
- The uid is kept as the hover title (`uid ...`) of each name, so the stored identity can still be seen.
- A uid with no user document is shown as it is.

**What did not change.** The stored dossier still holds uids. The page only reads; no 79A file changed.

**Tests:**
- The header test now expects "Created by Admin One" and no uid in the text.
- A new test covers a user who has a display name, and the uid fallback.
- `useUsers` is mocked in the 79B test file.
- `phase79bDossierScreen.test.tsx` (now 41 tests), phase59 (6) and phase77 (10): 57 passed.
- `npx tsc --noEmit` exits 0, and so does the scratch tsc of the new files including the test (§2).
- The full suite was not run again after this change, so the full-suite figure in §2 is still 5128 (40 new tests);
  with the extra test it would be 5129.
