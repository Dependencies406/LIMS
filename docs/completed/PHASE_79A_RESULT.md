# Phase 79A - RESULT: Validation Dossier storage (no screen)

Run 2026-11-11 in Claude Code (Claude Opus 5.5, maximum effort), in `C:\Users\seela\Desktop\LIMS-New`, branch
`feature/trace-ui` at `4cf4cb4`. Prompt: `docs/PHASE_79A_PROMPT_DOSSIER_STORAGE.md`.

**Outcome: every gate passed; no STOP condition was met.**
- Task 1 gate: `FORCE_ISO_7500_REV3_CASE_1` deep-equals the Phase 78 fixture `FORCE_REV3_REFERENCE_CASE_1`
  (`toStrictEqual`), and its file is ASCII only (0 bytes above 0x7F).
- Task 3d gate: the largest document is 520,280 bytes (trace document, Tension). The main signed dossier is 367,778
  bytes with a 100,000-character signature. All three documents are under 900,000 bytes.
- Case no. 1 through `buildDossierEvidence`: **1116 pass, 0 fail, 10 not checked**, passed. Worst relative
  difference 8.928331263018902e-11 (Compression, row 8, `M_U`), the same as Phase 78.
- Tests: 285 files / 5040 tests before; 286 / 5088 after (+1 file, +48 tests, all in
  `phase79aDossierStorage.test.ts`); 0 failed. `npx tsc --noEmit` exit 0 before and after. The new files, including
  the test file, also pass tsc.
- Nothing committed, nothing deployed, nothing written to Firestore. The rules block is not deployed and has not been
  compiled: no rules tool exists, and none was added.
- Task 4's question: re-running a correction draft is its own function, `saveCorrectionDraft(dossierId, cases, uid)`.
  `saveDraft` writes only `${templateId}_v${version}`.
- Wrong or stale facts in the prompt: §8.1. One is a wrong line anchor (":176" for the refusals); it changed nothing,
  because the edit location was given separately and correctly. The rest are stale paths outside the allowed lines,
  an outdated comment that the prompt cites for a fact that is itself right, and a planner estimate in
  `docs/PHASE_79_STATUS.md` that does not hold for the stored form (17 rows per direction, not 22). I did not stop
  for them; the planner may judge otherwise.

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

Run before any edit, 2026-11-11 14:40 (+07:00), working directory `C:\Users\seela\Desktop\LIMS-New`.

```
--- git branch
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
--- git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
--- git rev-parse HEAD
4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0
```

`git status` (before):

```
On branch feature/trace-ui
Your branch is ahead of 'origin/feature/trace-ui' by 8 commits.
  (use "git push" to publish your local commits)

Changes not staged for commit:
  (use "git add/rm <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	deleted:    docs/CROSSHEAD_E2658_SPEC.md
	deleted:    docs/SERIAL_BRACKET_FIX_GUIDE.md
	modified:   functions/package-lock.json
	modified:   functions/package.json
	modified:   functions/src/index.ts
	modified:   src/App.tsx
	modified:   src/components/CustomerModal.tsx
	modified:   src/components/Layout.tsx
	modified:   src/components/LoginPage.tsx
	modified:   src/components/customers/CustomerCardView.tsx
	modified:   src/components/customers/InstrumentLogForm.tsx
	modified:   src/contexts/AuthContext.tsx
	modified:   src/pages/CustomerDetailPage.tsx
	modified:   src/pages/CustomerInstrumentPage.tsx
	modified:   src/pages/InstrumentLogEntryPage.tsx
	modified:   src/pages/SettingsPage.tsx
	modified:   src/services/__tests__/referenceStandardVariables.test.ts
	modified:   src/services/customerService.ts
	modified:   src/services/firebase.ts
	modified:   src/services/forceUnits.ts
	modified:   src/types/index.ts

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	LIMS-Note.txt
	docs/PHASE_79A_PROMPT_DOSSIER_STORAGE.md
	docs/PHASE_79_STATUS.md
	docs/completed/CROSSHEAD_E2658_SPEC.md
	docs/completed/PHASE_71_PROMPT_CUSTOMER_NUMBER_COUNTER.md
	docs/completed/PHASE_71_RESULT.md
	docs/completed/PHASE_72_PROMPT_CUSTOMER_OFFICE_PHONE_TAX_ID.md
	docs/completed/PHASE_72_RESULT.md
	docs/completed/PHASE_73A_PROMPT_CUSTOMER_IMPORT.md
	docs/completed/PHASE_73A_RESULT.md
	docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json
	docs/completed/PHASE_73B_PROMPT_DELETE_IMPORTED_CUSTOMERS.md
	docs/completed/PHASE_73B_RESULT.md
	docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx
	docs/completed/PHASE_73_PROMPT_CUSTOMER_MATCH_REPORT.md
	docs/completed/PHASE_73_RESULT.md
	docs/completed/PHASE_74_PROMPT_TEST_EMAIL.md
	docs/completed/PHASE_74_RESULT.md
	docs/completed/PHASE_75_PROMPT_EMAIL_CODE_LOGIN.md
	docs/completed/PHASE_75_RESULT.md
	docs/completed/PHASE_76_STATUS.md
	docs/completed/PHASE_77_PROMPT_WORK_ENTRY_PAGE.md
	docs/completed/PHASE_77_RESULT.md
	docs/completed/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md
	docs/completed/PHASE_78_RESULT.md
	docs/completed/PHASE_78_WORKBOOK_VALUES.md
	docs/completed/SERIAL_BRACKET_FIX_GUIDE.md
	docs/validation-reports/platform-validation-local-2026-11-05T07-54-36-884Z-4cf4cb45941e.md
	docs/validation-reports/platform-validation-local-2026-11-06T03-46-24-402Z-4cf4cb45941e.md
	docs/validation-reports/platform-validation-local-2026-11-09T10-23-06-202Z-4cf4cb45941e.md
	functions/src/loginCode.ts
	functions/src/loginCodeRules.ts
	functions/src/sendEmail.ts
	functions/src/sendTestEmail.ts
	serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json
	src/components/LeaveGuard.tsx
	src/components/__tests__/phase71CustomerModalNumbering.test.tsx
	src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx
	src/components/__tests__/phase75LoginPage.test.tsx
	src/components/__tests__/phase77LeaveGuard.test.tsx
	src/pages/InstrumentLogFormPage.tsx
	src/pages/__tests__/phase77WorkEntryPage.test.tsx
	src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
	src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
	src/services/__tests__/phase74EmailService.test.ts
	src/services/__tests__/phase75LoginCodeRules.test.ts
	src/services/__tests__/phase75LoginCodeService.test.ts
	src/services/__tests__/phase78ReferenceCaseComparison.test.ts
	src/services/emailService.ts
	src/services/loginCodeService.ts
	src/services/referenceCaseComparison.ts
	src/utils/flashMessage.ts

no changes added to commit (use "git add" and/or "git commit -a")
```

19 modified and 2 deleted tracked files, as `docs/PHASE_79_STATUS.md` "Repo state" says (it gives the counts).

Node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List`)
and port 5173 (`netstat -ano | findstr :5173`):

```
ProcessId   : 47076
CommandLine : "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev

ProcessId   : 36060
CommandLine : "node"   "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"

  TCP    [::1]:5173             [::]:0                 LISTENING       36060
  TCP    [::1]:5173             [::1]:50632            ESTABLISHED     36060
  TCP    [::1]:50632            [::1]:5173             ESTABLISHED     18860
```

A process command line does not show which folder vite serves, so I fetched a file that exists only in the main
folder through the dev server:

```
C:\Users\seela\Desktop\LIMS-New exists=True file=True
C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup exists=True file=False
C:\Users\seela\Desktop\LIMS-New\Backup-API-Gdrive-Key exists=True file=False
C:\Users\seela\Desktop\LIMS-New\.claude\worktrees\phase-75-email-code-login-5aad3b exists=True file=False
GET http://localhost:5173/src/services/referenceCaseComparison.ts -> HTTP 200, length 65787 (the transformed module)
```

(`file` = `src\services\referenceCaseComparison.ts` under that folder.)

- **Dev server:** PID 36060 (vite, from `C:\Users\seela\Desktop\LIMS-New\node_modules`), started by `npm run dev`
  (PID 47076). It serves `C:\Users\seela\Desktop\LIMS-New`, the folder this phase edited.
- **LIMS-New-Backup:** nothing runs from it.
- **Phase-75 worktree, branches, `LIMS-Note.txt`:** not touched. `LIMS-Note.txt` was not opened.

---

## 2. Tests and tsc, before and after

| | `npx vitest run` | `npx tsc --noEmit` |
|---|---|---|
| Before (14:41:32, 421 s) | Test Files 285 passed (285); Tests 5040 passed (5040); **0 failed**; Errors 1 (see below); exit 1 | exit 0, no output |
| After (15:31:37, 314 s) | Test Files 286 passed (286); Tests 5088 passed (5088); **0 failed**; no errors; exit 0 | exit 0, no output |

- **Before baseline:** equals `docs/completed/PHASE_78_RESULT.md` §2 (285 / 5040).
- **The before run's one error:** a vitest runner timeout, not a test. Every test passed, and it did not recur in
  the after run:

  ```
  Error: [vitest-worker]: Timeout calling "onTaskUpdate"
   ❯ Object.onTimeoutError node_modules/vitest/dist/chunks/rpc.-pEldfrD.js:53:10
   ❯ Timeout._onTimeout node_modules/vitest/dist/chunks/index.B521nVV-.js:59:62
  ```
- **After = before + the new tests only.** I took the per-file lines (`✓ <file> (<n> tests)`) of both runs, sorted
  them and diffed them. The only difference:

  ```
  > src/services/__tests__/phase79aDossierStorage.test.ts 48 ✓
  ```
- **Stderr noise:** both runs print the same stderr lines from existing tests (for example `Could not load the
  pop-up list unitList: Error: [vitest] No "getDocs" export is defined on the "../../services/firebase" mock`). These
  are not failures and are not new.

**tsc of the new test file.** `tsconfig.json` excludes `src/**/__tests__/**/*`, `src/**/*.test.ts` and
`src/**/*.test.tsx`, so `npx tsc --noEmit` does not check the test file. A scratch config in the session scratchpad
(not in the repo; `tsconfig.json` unchanged) extends the repo's config and includes the seven new files:

```json
{
  "extends": "C:/Users/seela/Desktop/LIMS-New/tsconfig.json",
  "compilerOptions": {},
  "include": [
    "C:/Users/seela/Desktop/LIMS-New/src/services/referenceCases/forceIso7500Rev3Case1.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/referenceCases/index.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/types/validationDossier.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/dossierTrace.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/validationDossierBuild.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/validationDossierService.ts",
    "C:/Users/seela/Desktop/LIMS-New/src/services/__tests__/phase79aDossierStorage.test.ts"
  ],
  "exclude": []
}
```

`npx tsc --noEmit -p <scratchpad>/tsconfig.phase79a.json` gives exit 0 with no output.

This differs from Phase 78's method, which set `"types": []`. With that setting the check gives 8 errors of the form
`src/config/firebase.ts(14..21,34): error TS2339: Property 'env' does not exist on type 'ImportMeta'`.
`validationDossierService.ts` imports Firebase, whose config reads `import.meta.env`; that is declared by
`vite/client`, which `types: []` removes. Inheriting the repo's own `"types": ["vite/client"]`, the check passes.

**The 48 new tests** (`npx vitest list`): Task 1: 3, Task 2: 4, Task 3b: 13, Task 3c: 10, Task 3d: 2, Task 4: 16.

```
Task 1 - Reference Case no. 1 is built into the application (R12) > 1d. FORCE_ISO_7500_REV3_CASE_1 deep-equals the Phase 78 fixture FORCE_REV3_REFERENCE_CASE_1 (toStrictEqual)
Task 1 - Reference Case no. 1 is built into the application (R12) > 1d. its sourceNote names docs/completed/PHASE_78_WORKBOOK_VALUES.md (the stale path is fixed)
Task 1 - Reference Case no. 1 is built into the application (R12) > 1c. BUILT_IN_REFERENCE_CASES holds exactly case no. 1, written for "Force ISO 7500-1 Rev.3" (R13)
Task 2 - an enabled direction whose input rows are an empty list is refused > 2a. Tension with rows: [] and expected rows: [] is refused, naming the case and the direction
Task 2 - an enabled direction whose input rows are an empty list is refused > 2b. with its 10 expected rows left in place, the same refusal comes first (before the row-count check)
Task 2 - an enabled direction whose input rows are an empty list is refused > 2c. Compression with rows: [] is refused, naming Compression
Task 2 - an enabled direction whose input rows are an empty list is refused > 2d. case no. 1 itself still runs: 812 + 304 = 1116 lines pass, 0 fail, 10 entries not checked
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. case no. 1 runs two directions: Tension (T) and Compression (C)
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. T: 447 cut references (421 to row cells, 26 to summary fields); each holds === the value of the entry its ref names
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. C: 447 cut references (421 to row cells, 26 to summary fields); each holds === the value of the entry its ref names
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. T: every row cell and summary field of the whole trace is present, and nothing but the cut references changed
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. C: every row cell and summary field of the whole trace is present, and nothing but the cut references changed
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. T: no computed input labelled with a formula-column key or SUMMARY_<id> still carries inputs
Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE) > 3b. C: no computed input labelled with a formula-column key or SUMMARY_<id> still carries inputs
Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess) > a trace holding report-block cells
Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess) > a column aggregate whose input count is not the number of rows, so an input names no single row
Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess) > a formula column read by a summary field outside a column aggregate
Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess) > a row reference whose entry the trace does not hold
Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess) > a row reference whose entry holds another value
Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess) > a summary reference whose summary field the trace does not hold
Task 3c - buildDossierEvidence > 3c. case no. 1 on a version whose snapshot is { ...FORCE_REV3_TEMPLATE, version: 3 }: templateVersion 3, 1116 pass, 0 fail, 10 not checked, passed
Task 3c - buildDossierEvidence > 3c. every stored text is the engine's own value as JSON: the run, the case, the snapshot
Task 3c - buildDossierEvidence > 3c. two trace documents, Tension then Compression, each the cut trace of its direction as JSON text
Task 3c - buildDossierEvidence > 3c. the traces show every value the comparison judged; a changed or missing entry is named
Task 3c - buildDossierEvidence > 3c. refuses an empty case list, naming the version
Task 3c - buildDossierEvidence > 3c. refuses a version whose snapshot is another template's (snapshot.id !== templateId)
Task 3c - buildDossierEvidence > 3c. refuses a version whose snapshot says another version (snapshot.version !== version)
Task 3c - buildDossierEvidence > 3c. refuses two cases with the same id
Task 3c - buildDossierEvidence > 3c. a case the engine refuses is refused here too, with the engine message (nothing is built)
Task 3c - buildDossierEvidence > 3c. refuses, naming the line, when a stored trace would not show a value the comparison judged (flattenRecordTrace altered through a mock)
Task 3d - the size gate (R16: no document over 900,000 bytes) > documentBytes is the UTF-8 length of the JSON, as TextEncoder counts it
Task 3d - the size gate (R16: no document over 900,000 bytes) > 3d. the main dossier document of case no. 1 (signature of 100,000 characters) and both trace documents are under 900,000 bytes
Task 4 - validationDossierService (Firebase faked) > the fake used here refuses a transaction read after a write, and an undefined value, as Firestore does
Task 4 - validationDossierService (Firebase faked) > saveDraft writes the draft `${templateId}_v3` and one trace document per direction; it reads back with Dates
Task 4 - validationDossierService (Firebase faked) > saveDraft refuses a version that is not published, and a case list the builder refuses; nothing is written
Task 4 - validationDossierService (Firebase faked) > draft -> sign: status signed, signature = { ...signature, signedByUid }, signedDate a Date; no trace document touched
Task 4 - validationDossierService (Firebase faked) > a signature without a signer position is stored without one (Firestore refuses undefined)
Task 4 - validationDossierService (Firebase faked) > signing twice is refused and changes nothing
Task 4 - validationDossierService (Firebase faked) > setDeviations, deleteDraft and saveDraft on a signed dossier are refused and change nothing
Task 4 - validationDossierService (Firebase faked) > setDeviations replaces the deviations of a draft
Task 4 - validationDossierService (Firebase faked) > deleteDraft deletes a draft and every trace document under it, and nothing else
Task 4 - validationDossierService (Firebase faked) > saveDraft over a draft replaces it: createdAt, createdBy and deviations kept; trace documents not rewritten are deleted
Task 4 - validationDossierService (Firebase faked) > startCorrection: refused on a draft; signed _v3 -> draft _v3_c2 (supersedes _v3); signed _c2 -> _v3_c3 (supersedes _c2)
Task 4 - validationDossierService (Firebase faked) > the correction number counts every dossier of the version: correcting _v3 again after _c3 gives _c4
Task 4 - validationDossierService (Firebase faked) > saveCorrectionDraft rebuilds a correction draft in place; it refuses a first dossier and a signed correction
Task 4 - validationDossierService (Firebase faked) > the size refusal writes nothing: a trace document over 900,000 bytes is named with its size
Task 4 - validationDossierService (Firebase faked) > a signature that would take the dossier document over 900,000 bytes is refused, naming the document and its size
Task 4 - validationDossierService (Firebase faked) > getDossier of a missing id is null; listDossiers keeps to its template, by version then correction
```

**How Firebase is faked in Task 4.** The mock follows `certificateNumberConfigService.test.ts`:
`vi.mock('../firebase', ...)` with the repo's `createFakeFirestore`. Its `runTransaction` is wrapped so that it
behaves as Firestore does in two ways the plain fake does not:
- a transaction read after a write throws "Firestore transactions require all reads to be executed before all
  writes.";
- a `set` or `update` holding an `undefined` value throws "Unsupported field value: undefined".

The first Task 4 test proves the wrapper refuses both.

---

## 3. Files created or changed

### 3.1 Created (all LF line endings, 0 CR, 0 bytes above 0x7F)

| File | Lines | Bytes | What it is |
|---|---|---|---|
| `src/services/referenceCases/forceIso7500Rev3Case1.ts` | 3498 | 89,115 | `FORCE_ISO_7500_REV3_CASE_1`, one plain object literal (Task 1b) |
| `src/services/referenceCases/index.ts` | 15 | 704 | `BUILT_IN_REFERENCE_CASES` (Task 1c) |
| `src/types/validationDossier.ts` | 73 | 2,820 | the prompt's interfaces, unchanged (Task 3a) |
| `src/services/dossierTrace.ts` | 205 | 9,374 | `flattenRecordTrace`, pure (Task 3b) |
| `src/services/validationDossierBuild.ts` | 244 | 10,964 | `buildDossierEvidence`, `documentBytes`, `MAX_DOSSIER_DOCUMENT_BYTES`, pure (Task 3c/3d) |
| `src/services/validationDossierService.ts` | 474 | 19,792 | the Firestore service (Task 4) |
| `src/services/__tests__/phase79aDossierStorage.test.ts` | 938 | 45,372 | all 48 tests of this phase |
| `docs/PHASE_79A_RESULT.md` | 1237 | 72,389 | this file |

### 3.2 Changed (targeted edits only)

| File | In git? | Before: lines / bytes | After: lines / bytes | Change |
|---|---|---|---|---|
| `src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts` | untracked | 199 / 9,657 | 199 / 9,667 | line 181: path (1a) |
| `src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts` | untracked | 791 / 19,276 | 791 / 19,286 | line 10: path (1a) |
| `src/services/__tests__/fixtures/forceIso7500Excel.ts` | tracked | 1003 / 24,447 (HEAD) | 1003 / 24,457 | line 6: path (1a) |
| `src/services/referenceCaseComparison.ts` | untracked | 624 / 27,256 | 629 / 27,443 | +5 lines after line 245 (Task 2) |
| `firestore.rules` | tracked | 1148 / 57,020 (HEAD) | 1229 / 61,780 | +81 lines after line 359 (5a) |
| `docs/adr/ADR-018-recorder-template-validation.md` | tracked | 282 / 15,381 (HEAD) | 305 / 17,099 | +23 lines after line 210 (5b) |
| `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` | tracked | 275 / 12,539 (HEAD) | 279 / 12,774 | +4 lines after line 237 (5b) |

`git diff --numstat` for the tracked files: ADR-018 `23 0`, glossary `4 0`, `firestore.rules` `81 0`,
`forceIso7500Excel.ts` `1 1`. All four keep LF line endings. The rules, ADR and glossary held non-ASCII characters
before this phase and still do (180 / 126 / 48 bytes above 0x7F now); every line this phase added to them is ASCII.

**The "before" side of the three untracked files.** git holds no earlier copy of these files. The before side
used in the diffs below was rebuilt from the edited file by reversing the one edit:
- the two fixtures: `sed 's#docs/completed/PHASE_78_WORKBOOK_VALUES.md#docs/PHASE_78_WORKBOOK_VALUES.md#'`;
- `referenceCaseComparison.ts`: a node one-liner that removes the inserted 5-line block, checking it occurs
  exactly once.

The rebuilt sizes and line counts are exactly those `docs/completed/PHASE_78_RESULT.md` recorded for the three
files at the end of Phase 78:

| File | PHASE_78_RESULT | Rebuilt |
|---|---|---|
| `referenceCaseComparison.ts` | 27256 bytes, 624 lines | 27256 bytes, 624 lines |
| `forceIso7500WorkbookPrinted.ts` | 19276 bytes, 791 lines | 19276 bytes, 791 lines |
| `forceIso7500Rev3ReferenceCase.ts` | 9657 bytes, 199 lines | 9657 bytes, 199 lines |

### 3.3 The diff of every existing file changed

Three fixtures and `referenceCaseComparison.ts`:

```diff
--- a/src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts (before, untracked)
+++ b/src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
@@ -178,7 +178,7 @@
   source: 'legacy-workbook',
   sourceNote:
     `${EXCEL.source}. Calculated values: docs/completed/PHASE_49I_EXCEL_VALUES.md. ` +
-    'Printed table text, UncBudget values and report texts: docs/PHASE_78_WORKBOOK_VALUES.md.',
+    'Printed table text, UncBudget values and report texts: docs/completed/PHASE_78_WORKBOOK_VALUES.md.',
   tolerance: { relative: 1e-9, absolute: 1e-12 },
   inputs: {
     uucResolution: EXCEL.job.uucResolution,
--- a/src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts (before, untracked)
+++ b/src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
@@ -7,7 +7,7 @@
  * LIMS must print them, with where each text comes from (texts, textBasis). Read cell by
  * cell by the planner on 2026-11-11 (owner rulings R6-R8, docs/PHASE_78_STATUS.md).
  *
- * The object below is the JSON block of docs/PHASE_78_WORKBOOK_VALUES.md, copied by a
+ * The object below is the JSON block of docs/completed/PHASE_78_WORKBOOK_VALUES.md, copied by a
  * script, byte for byte (the proof is in docs/PHASE_78_RESULT.md, section 4). That file
  * says what each part means. Characters outside ASCII stay escaped (a backslash, u and
  * four hex digits), exactly as there. Never retype, reformat or "correct" a value here:
diff --git a/src/services/__tests__/fixtures/forceIso7500Excel.ts b/src/services/__tests__/fixtures/forceIso7500Excel.ts
index bced43a..989a4e1 100644
--- a/src/services/__tests__/fixtures/forceIso7500Excel.ts
+++ b/src/services/__tests__/fixtures/forceIso7500Excel.ts
@@ -3,7 +3,7 @@
  *
  * Phase 49I: the inputs and expected values of the fixed Force Excel
  * (docs/reference/FORCE_RECORD_FINAL.xlsm), copied unchanged from the JSON block
- * of docs/PHASE_49I_EXCEL_VALUES.md. `null` or "-" in an `excel` object means
+ * of docs/completed/PHASE_49I_EXCEL_VALUES.md. `null` or "-" in an `excel` object means
  * Excel shows a dash or blank, so the app must give "-".
  */
 
--- a/src/services/referenceCaseComparison.ts (before, untracked)
+++ b/src/services/referenceCaseComparison.ts
@@ -243,6 +243,11 @@
     const name = `'${direction.label}' (${direction.id})`;
     const rows = referenceCase.inputs.directions[direction.id].rows;
     const expectedRows = referenceCase.expected[direction.id].rows;
+    if (rows.length === 0) {
+      throw new Error(
+        `${caseName}, direction ${name}: no input rows. Every enabled direction of a case must hold at least one row.`,
+      );
+    }
     if (expectedRows.length !== rows.length) {
       throw new Error(
         `${caseName}, direction ${name}: ${expectedRows.length} expected rows but ${rows.length} input rows; they must be the same rows.`,
```

**Where the Task 2 check goes.** The prompt asks for it "before the empty-row check" (line 252). It is also before
the row-count check (line 246). With `rows: []` and 10 expected rows, the row-count message ("10 expected rows but 0
input rows") would name the symptom; the new message names the cause. Test 2b proves the order. No other line of
the file changed.

`firestore.rules` is one pure insertion:

```
@@ -359,0 +360,81 @@ service cloud.firestore {
```

The 81 added lines are lines 360-440 of the new file: the block in §7 (lines 360-439) and one blank line (440).
Proof that the added lines are exactly those lines (no output from `diff` = identical):

```
git diff -U0 -- firestore.rules | grep '^+' | grep -v '^+++' | sed 's/^+//' > rules-added.txt
sed -n '360,440p' firestore.rules | diff rules-added.txt -   ->  identical (81 lines)
```

ADR-018 and the glossary:

```diff
diff --git a/docs/adr/ADR-018-recorder-template-validation.md b/docs/adr/ADR-018-recorder-template-validation.md
index 90eea25..fc66b65 100644
--- a/docs/adr/ADR-018-recorder-template-validation.md
+++ b/docs/adr/ADR-018-recorder-template-validation.md
@@ -208,6 +208,29 @@ Immutability, consistent with ADR-005's treatment of committed records: a signed
 dossier is never edited. A correction produces a new dossier that supersedes it and
 links back.
 
+**Amended 2026-11-11 (Phase 79A, owner rulings R11, R15, R16).** The first dossier
+of a version keeps the id `${templateId}_v${version}` (correctionNo 1). A correction
+of a signed dossier is a new dossier `${templateId}_v${version}_c${n}`, n = 2, 3, ...
+(one more than the highest correctionNo among the dossiers of that version), whose
+`supersedes` names the signed dossier it corrects; the signed dossier is not
+touched. A dossier is first saved as a draft, without a signature: an admin may
+rebuild it, set its deviations, delete it or sign it. Once signed it is never
+changed or deleted. The dossier keeps a copy of the snapshot it validated
+(`snapshotJson`), because a version document is not permanent:
+`resetTemplateVersion` deletes every version of the template, and the next publish
+re-creates `_v1` from whatever the template then holds. The Calculation Trace of
+each case is stored one line per formula (D3): every row cell and summary field
+keeps its own node, and a formula inside it that reads another formula column or a
+summary field keeps that value and the name of the entry that holds its line, not a
+second copy of its working. It is stored one document per case per direction, in
+the dossier's `traces` subcollection, because the fully expanded trace of Reference
+Case no. 1 is about 9.2 MB (about 9.4 MB with the display names and values the
+record screen adds) and a Firestore document holds at most 1 MiB; cut to one line
+per formula, each of its two directions is about 0.52 MB. A write that would make
+any dossier document larger than 900,000 bytes (the UTF-8 bytes of its JSON) is
+refused and writes nothing. Implemented in `src/services/validationDossierService.ts`
+and `firestore.rules`.
+
 ### D12 — Authorization: single admin, no separation of duties
 
 Owner decision, 2026-08-25. One admin may author, validate and sign a template
diff --git a/docs/reference/DATA_MGMT_MODULE_GLOSSARY.md b/docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
index bd7fb47..24fdd04 100644
--- a/docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
+++ b/docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
@@ -235,6 +235,10 @@ The retained evidence that one Recorder Template Version was validated: its
 reference cases, the traces produced, the comparison outcome, any deviations, and
 the signature. One per version, immutable once signed, stored at
 `recorderTemplateValidations/${templateId}_v${version}` and rendered to PDF.
+A correction of a signed dossier is a new dossier at
+`recorderTemplateValidations/${templateId}_v${version}_c${n}` (n = 2, 3, ...), and
+each dossier keeps its traces, one document per case per direction, in its `traces`
+subcollection.
 *Never edited.* A correction produces a new dossier that supersedes the old one.
 
 **Superseded Dossier**
```

### 3.4 git status after

Taken after this file was written:

```
On branch feature/trace-ui
Your branch is ahead of 'origin/feature/trace-ui' by 8 commits.
  (use "git push" to publish your local commits)

Changes not staged for commit:
  (use "git add/rm <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	deleted:    docs/CROSSHEAD_E2658_SPEC.md
	deleted:    docs/SERIAL_BRACKET_FIX_GUIDE.md
	modified:   docs/adr/ADR-018-recorder-template-validation.md
	modified:   docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
	modified:   firestore.rules
	modified:   functions/package-lock.json
	modified:   functions/package.json
	modified:   functions/src/index.ts
	modified:   src/App.tsx
	modified:   src/components/CustomerModal.tsx
	modified:   src/components/Layout.tsx
	modified:   src/components/LoginPage.tsx
	modified:   src/components/customers/CustomerCardView.tsx
	modified:   src/components/customers/InstrumentLogForm.tsx
	modified:   src/contexts/AuthContext.tsx
	modified:   src/pages/CustomerDetailPage.tsx
	modified:   src/pages/CustomerInstrumentPage.tsx
	modified:   src/pages/InstrumentLogEntryPage.tsx
	modified:   src/pages/SettingsPage.tsx
	modified:   src/services/__tests__/fixtures/forceIso7500Excel.ts
	modified:   src/services/__tests__/referenceStandardVariables.test.ts
	modified:   src/services/customerService.ts
	modified:   src/services/firebase.ts
	modified:   src/services/forceUnits.ts
	modified:   src/types/index.ts

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	LIMS-Note.txt
	docs/PHASE_79A_PROMPT_DOSSIER_STORAGE.md
	docs/PHASE_79A_RESULT.md
	docs/PHASE_79_STATUS.md
	docs/completed/CROSSHEAD_E2658_SPEC.md
	docs/completed/PHASE_71_PROMPT_CUSTOMER_NUMBER_COUNTER.md
	docs/completed/PHASE_71_RESULT.md
	docs/completed/PHASE_72_PROMPT_CUSTOMER_OFFICE_PHONE_TAX_ID.md
	docs/completed/PHASE_72_RESULT.md
	docs/completed/PHASE_73A_PROMPT_CUSTOMER_IMPORT.md
	docs/completed/PHASE_73A_RESULT.md
	docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json
	docs/completed/PHASE_73B_PROMPT_DELETE_IMPORTED_CUSTOMERS.md
	docs/completed/PHASE_73B_RESULT.md
	docs/completed/PHASE_73_EXPRESS_CUSTOMERS.xlsx
	docs/completed/PHASE_73_PROMPT_CUSTOMER_MATCH_REPORT.md
	docs/completed/PHASE_73_RESULT.md
	docs/completed/PHASE_74_PROMPT_TEST_EMAIL.md
	docs/completed/PHASE_74_RESULT.md
	docs/completed/PHASE_75_PROMPT_EMAIL_CODE_LOGIN.md
	docs/completed/PHASE_75_RESULT.md
	docs/completed/PHASE_76_STATUS.md
	docs/completed/PHASE_77_PROMPT_WORK_ENTRY_PAGE.md
	docs/completed/PHASE_77_RESULT.md
	docs/completed/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md
	docs/completed/PHASE_78_RESULT.md
	docs/completed/PHASE_78_WORKBOOK_VALUES.md
	docs/completed/SERIAL_BRACKET_FIX_GUIDE.md
	docs/validation-reports/platform-validation-local-2026-11-05T07-54-36-884Z-4cf4cb45941e.md
	docs/validation-reports/platform-validation-local-2026-11-06T03-46-24-402Z-4cf4cb45941e.md
	docs/validation-reports/platform-validation-local-2026-11-09T10-23-06-202Z-4cf4cb45941e.md
	functions/src/loginCode.ts
	functions/src/loginCodeRules.ts
	functions/src/sendEmail.ts
	functions/src/sendTestEmail.ts
	serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json
	src/components/LeaveGuard.tsx
	src/components/__tests__/phase71CustomerModalNumbering.test.tsx
	src/components/__tests__/phase72CustomerOfficePhoneTaxId.test.tsx
	src/components/__tests__/phase75LoginPage.test.tsx
	src/components/__tests__/phase77LeaveGuard.test.tsx
	src/pages/InstrumentLogFormPage.tsx
	src/pages/__tests__/phase77WorkEntryPage.test.tsx
	src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
	src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
	src/services/__tests__/phase74EmailService.test.ts
	src/services/__tests__/phase75LoginCodeRules.test.ts
	src/services/__tests__/phase75LoginCodeService.test.ts
	src/services/__tests__/phase78ReferenceCaseComparison.test.ts
	src/services/__tests__/phase79aDossierStorage.test.ts
	src/services/dossierTrace.ts
	src/services/emailService.ts
	src/services/loginCodeService.ts
	src/services/referenceCaseComparison.ts
	src/services/referenceCases/
	src/services/validationDossierBuild.ts
	src/services/validationDossierService.ts
	src/types/validationDossier.ts
	src/utils/flashMessage.ts

no changes added to commit (use "git add" and/or "git commit -a")
```

**Before vs after.** I normalised both lists (one `deleted` / `modified` / `untracked` path per line, sorted) and
diffed them. Nothing was removed or changed. The 11 added lines are exactly the files of the Constraints list:

```
> modified docs/adr/ADR-018-recorder-template-validation.md
> modified docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
> modified firestore.rules
> modified src/services/__tests__/fixtures/forceIso7500Excel.ts
> untracked docs/PHASE_79A_RESULT.md
> untracked src/services/__tests__/phase79aDossierStorage.test.ts
> untracked src/services/dossierTrace.ts
> untracked src/services/referenceCases/
> untracked src/services/validationDossierBuild.ts
> untracked src/services/validationDossierService.ts
> untracked src/types/validationDossier.ts
```

`src/services/referenceCases/` holds exactly `forceIso7500Rev3Case1.ts` and `index.ts`
(`git status --short --untracked-files=all`). The three untracked files edited in place
(`forceIso7500Rev3ReferenceCase.ts`, `forceIso7500WorkbookPrinted.ts`, `referenceCaseComparison.ts`) are untracked
before and after, so the list cannot show them; their only changes are the diffs in §3.3.

### 3.5 What was not touched

- **The files the Constraints forbid:** `git status --short` on `calibrationRecordService.ts`,
  `recordCalculationTrace.ts`, `trace.ts`, `DirectionPanel.tsx`, `RecordEntryPage.tsx`,
  `recorderTemplateService.ts`, `tsconfig.json`, `package.json` and `package-lock.json` prints nothing.
- **No route, no UI, no dependency, no `.json` import.**
- **The phase-75 worktree, the branches and `LIMS-Note.txt`:** not touched.
- **No production import from a `__tests__` folder.** I searched for import, export and require lines whose
  specifier names `__tests__`, then filtered by the FILE path, so a test path inside an import is not filtered away:

  ```
  grep -rnE "(from|import|require)[[:space:]]*\(?[[:space:]]*['\"][^'\"]*__tests__" src --include=*.ts --include=*.tsx \
    | awk -F: '$1 !~ /\/__tests__\//'
  -> matches: 0
  (the same search inside __tests__ folders finds 46 lines, so the pattern does match such imports)
  ```

  Every import of the six new production files:

  ```
  src/services/referenceCases/forceIso7500Rev3Case1.ts:24:import type { ReferenceCase } from '../referenceCaseComparison';
  src/services/referenceCases/index.ts:10:import type { ReferenceCase } from '../referenceCaseComparison';
  src/services/referenceCases/index.ts:11:import { FORCE_ISO_7500_REV3_CASE_1 } from './forceIso7500Rev3Case1';
  src/types/validationDossier.ts:22:import type { DigitalSignature } from './index';
  src/types/validationDossier.ts:23:import type { ReferenceCaseRun, ReferenceCaseSource } from '../services/referenceCaseComparison';
  src/services/dossierTrace.ts:44:import type { ComputedTraceNode, TraceNode } from '../modules/recorder/formula';
  src/services/dossierTrace.ts:45:import type { RecorderTemplate } from '../types';
  src/services/dossierTrace.ts:46:import type { RecordTrace, TraceRootCause } from './recordCalculationTrace';
  src/services/validationDossierBuild.ts:25:import type { RecorderTemplate, RecorderTemplateVersion, TemplateDirection } from '../types';
  src/services/validationDossierBuild.ts:26:import type { DossierCaseEvidence, DossierDirectionTrace } from '../types/validationDossier';
  src/services/validationDossierBuild.ts:27:import { runReferenceCase, type ReferenceCase, type ReferenceCaseRun } from './referenceCaseComparison';
  src/services/validationDossierBuild.ts:28:import { traceRecord, type RecordTrace } from './recordCalculationTrace';
  src/services/validationDossierBuild.ts:29:import { effectiveDirectionUuc, enabledDirections, environmentToEnvMap } from './recordEnvironment';
  src/services/validationDossierBuild.ts:30:import { directionIds, recordCheckboxIds } from './recorderTemplateValidation';
  src/services/validationDossierBuild.ts:31:import { formatColumnValueForDisplay } from './recordingGridDocument';
  src/services/validationDossierBuild.ts:32:import { flattenRecordTrace, type DossierTrace } from './dossierTrace';
  src/services/validationDossierService.ts:37:import {   (db, collection, doc, getDoc, getDocs, query, where, runTransaction, serverTimestamp, Timestamp) from './firebase'
  src/services/validationDossierService.ts:49:import type { DigitalSignature } from '../types';
  src/services/validationDossierService.ts:50:import type {   (DossierCaseEvidence, DossierDeviation, DossierDirectionTrace, DossierSignature, ValidationDossier) from '../types/validationDossier'
  src/services/validationDossierService.ts:57:import type { ReferenceCase } from './referenceCaseComparison';
  src/services/validationDossierService.ts:58:import { recorderTemplateService } from './recorderTemplateService';
  src/services/validationDossierService.ts:59:import {   (buildDossierEvidence, documentBytes, MAX_DOSSIER_DOCUMENT_BYTES, type DossierEvidence) from './validationDossierBuild'
  ```

  `forceIso7500Rev3Case1.ts` names a `__tests__` path only in its header comment (where it came from, what proves it).
- **Scratch work outside the repo:** the session scratchpad holds the throwaway generator `gen-case1.ts`, the
  measurement probes, `sig-measure.html`, the scratch tsconfig, the rebuilt before-copies and the test logs.
- **The browser:** I used the built-in browser once, to measure the size of a signature PNG. That was a script on a
  detached canvas in a `localhost:5173` tab; nothing in the app was clicked or changed, and the tab was closed.

---

## 4. Task 1 equality and the non-ASCII check; Task 3d size table

### 4.1 Task 1

**How the file was made.** A throwaway script in the session scratchpad (`gen-case1.ts`, run once with the repo's
own `tsx`, not saved in the repo) did the following:
- imported `FORCE_REV3_REFERENCE_CASE_1` after the 1a path fix;
- took `JSON.stringify(case, null, 2)`, so every number is exactly as `JSON.stringify` writes it;
- replaced each UTF-16 code unit above 0x7F with a backslash-u escape: 22 of them, the 22 non-ASCII characters the
  planner counted;
- wrote it after the header comment and `import type { ReferenceCase } from '../referenceCaseComparison';`.

The file imports types only.

**Equality.** Both Task 1 tests pass in the after run:
- `1d. FORCE_ISO_7500_REV3_CASE_1 deep-equals the Phase 78 fixture FORCE_REV3_REFERENCE_CASE_1 (toStrictEqual)`
- `1d. its sourceNote names docs/completed/PHASE_78_WORKBOOK_VALUES.md (the stale path is fixed)`

`toStrictEqual` also fails on any of the following, so the JSON round trip lost nothing:
- an `undefined` property;
- a sparse array;
- a class instance in place of a plain object;
- a number that `Object.is` tells apart: `-0`, or `NaN`, which JSON would turn into `null`.

**The non-ASCII check:**

```
$ LC_ALL=C tr -d '\000-\177' < src/services/referenceCases/forceIso7500Rev3Case1.ts | wc -c
0
$ node -e "<count bytes > 0x7F, characters > U+007F, CR bytes and backslash-u escapes>" src/services/referenceCases/forceIso7500Rev3Case1.ts
node: bytes 89115 | bytes > 0x7F 0 | chars > U+007F 0 | CR bytes 0 | backslash-u escapes 22
```

### 4.2 Task 3d: the size table

**How sizes are measured:** `documentBytes(x)` = UTF-8 bytes of `JSON.stringify(x)`, which is R16's measure. A test
checks it against `TextEncoder`.

**Inputs:** case no. 1 on `FORCE_REV3_TEMPLATE`, built by `buildDossierEvidence` with `names` and `formatDisplay`,
as the record screen gives them.

| Document | Bytes | Under 900,000? |
|---|---|---|
| Main dossier document `..._v3`, case no. 1, **signed**, `signatureData` of 100,000 characters | **367,778** | yes (532,222 to spare) |
| Trace document `force-iso-7500-1-rev3-case-1__T` (Tension) | **520,280** | yes (379,720 to spare) |
| Trace document `force-iso-7500-1-rev3-case-1__C` (Compression) | **519,855** | yes (380,145 to spare) |

Parts of the main document:

| Part | Bytes |
|---|---|
| `snapshotJson` field | 25,887 |
| `cases` (both JSON texts of the case inside it: `referenceCaseJson` 45,437 B of text, `runJson` 159,257 B of text) | 241,384 |
| The whole document with an empty `signatureData` | 267,778 |

So `signatureData` may take up to **632,222** characters before the main document reaches 900,000 bytes.

**Why a 100,000-character signature.** Record sign-off captures signatures with `src/components/SignatureCanvas.tsx`:
a 400 x 150 CSS-pixel canvas times `devicePixelRatio`, saved as `canvas.toDataURL('image/png')`. In the built-in
browser I drew a synthetic cursive signature on a detached canvas with that component's exact settings: stroke
#374151, lineWidth 2, round caps and joins, one path per pointer move. Its data URL:

| devicePixelRatio | Data URL length (characters) |
|---|---|
| 1 | 26,322 |
| 2 | 60,966 |
| 3 | 97,830 |

100,000 covers a drawn signature on a devicePixelRatio-3 phone or tablet, with margin. The same component also
accepts an uploaded image up to 5 MB (`SignatureCanvas.tsx:203`), whose data URL can reach about 6.99 million
characters. No document can hold that. `signDossier` refuses it with the size message (Task 4 test "a signature that
would take the dossier document over 900,000 bytes is refused"). See §8.2.

Measured again on the final code; the result is identical:

```
"sizes": { "max": 900000,
  "evidenceSizes": { "snapshotJson": 25887, "cases": 241384,
    "traces": { "force-iso-7500-1-rev3-case-1__T": 520280, "force-iso-7500-1-rev3-case-1__C": 519855 } },
  "mainSigned": 367778, "mainNoSignatureObject": 267630, "mainSignatureDataEmpty": 267778,
  "headroomForSignatureData": 632222 }
```

---

## 5. Task 3: the two "Unverified" items, the cut references, the exported types

### 5.1 The two "Unverified" items (checked before `flattenRecordTrace` was written)

**1. Does a `column-aggregate` node's row input carry its row index? No.**
- **The code:** `recordCalculationTrace.ts:325-334` (`spliceNode`) says so in its own comment: "Aggregate inputs are
  the consumed row values, IN ROW ORDER ... array position is the row index, so no separate rowIndex field is
  needed". It splices input `i` from `ctx.rowScopes[i]`. Aggregates never skip a row (`evaluator.ts:827`:
  "aggregates do NOT skip empties").
- **Case no. 1:** each direction has 50 formula-column inputs inside column aggregates (5 aggregates x 10 rows).
  0 of them carry a `rowIndex` or `row` field. Every aggregate with formula-column inputs has exactly as many as the
  trace has rows (10).
- **What the cut does:** position `i` names row `i`, and only when the aggregate's input count equals the number of
  rows. Otherwise the trace is refused, with an Error naming where (tested). Position is not row when rows are blank:
  Phase 49G pre-row fields aggregate over the rows that hold data only (`recordCalculationTrace.ts:495-512`). A
  Reference Case can hold no blank row (`runReferenceCase` refuses one), so this cannot happen for a case.
- **A formula column read outside an aggregate:** read by a row formula, it is the same row's cell, since column
  aggregates are refused in column formulas. Read by a summary field outside an aggregate, it names no single row,
  and the trace is refused (tested).

**2. Are summary inputs labelled `SUMMARY_<id>` or `<id>`? `SUMMARY_<id>`.**
- **Labels:** inputs are labelled `SUMMARY_<id>` (`recordCalculationTrace.ts:552` and `:599`:
  ``const label = `SUMMARY_${fieldId}` ``).
- **Keys:** `trace.summary` is keyed by the field id without the prefix (`recordCalculationTrace.ts:151`: "keyed
  by field id (no `SUMMARY_` prefix ...)").
- **Case no. 1:** 122 inputs per direction are labelled `SUMMARY_*`; 110 have origin `column-aggregate` and 12
  have `expression`. The summary keys are `FN, F0, F0CLSN, WORSTN, CLSN, CLS, LLV`.
- **What the cut does:** a `SUMMARY_<id>` input becomes a leaf with `ref: { kind: 'summary', key: '<id>' }`.

**And the prompt's statement that no `reference` origin survives splicing:** confirmed. The full traces of case
no. 1 hold, per direction, 3,628 `expression`, 1,242 `custom-function` and 112 `column-aggregate` computed nodes,
and 0 `reference`. The cut therefore goes by label.

**Wording of 3b.** "A summary-field label" is read as the label the trace gives a summary reference,
`SUMMARY_<id>`, not the field's display label. The cut set is the template's formula-column keys,
`${sectionId}_${columnId}` for columns of type `formula`, plus `SUMMARY_<id>` for every summary field.

### 5.2 Cut references checked: 894

**447 per direction**: 421 point at row cells and 26 at summary fields. Both directions together: **894**. Each
leaf's value is `===` the value of the entry its `ref` names: tests 3b, one per direction. No value differed, so
STOP (c) was not met.

`flattenRecordTrace` also checks every ref itself after cutting (`checkRefs`): it refuses the whole trace if an
entry is missing or holds another value (tested).

The other 3b checks pass for both directions:
- every row cell (440 = 10 rows x 44) and summary field (7) of the full trace is present;
- every kept field equals the full trace's (`toStrictEqual`);
- every non-computed node is the same object as in the full trace;
- no computed input with a cut-set label still carries `inputs`.

`buildDossierEvidence` adds one more check (`traceRunMismatches`). Every value the comparison judged — a stored
column cell or summary field with a number or text — must be `===` the same entry of the stored trace; otherwise
nothing is built. For case no. 1 the list of mismatches is empty in both directions. The test that alters the trace
through a mock gets the refusal: `Reference case 'force-iso-7500-1-rev3-case-1', direction 'Tension' (T): the trace
does not show the values the comparison judged (1): row 0, M_F1: trace 999, comparison 0.`

### 5.3 The exported types of the new files, verbatim

`src/types/validationDossier.ts` (all of its exports):

```ts
export type DossierStatus = 'draft' | 'signed';

export interface DossierDeviation {
  id: string;
  text: string;
  appliesTo: string | null;    // free text, e.g. "T row 3 M_F1"; null = the whole dossier
}

/** R14: the record sign-off's DigitalSignature (signer position frozen), plus who signed. */
export interface DossierSignature extends DigitalSignature {
  signedByUid: string;
}

export interface DossierCaseEvidence {
  caseId: string;
  caseTitle: string;
  source: ReferenceCaseSource;
  passed: boolean;
  counts: ReferenceCaseRun['counts'];
  referenceCaseJson: string;   // JSON.stringify(ReferenceCase) - stored as text so Firestore cannot alter it
  runJson: string;             // JSON.stringify(ReferenceCaseRun)
  traceDocIds: string[];       // ids in the traces subcollection, `${caseId}__${directionId}`
}

export interface ValidationDossier {
  id: string;
  templateId: string;
  templateName: string;
  version: number;
  correctionNo: number;        // 1 for `${templateId}_v${version}`, n for `_c${n}`
  supersedes: string | null;   // null when correctionNo is 1
  status: DossierStatus;
  snapshotJson: string;        // JSON.stringify of the RecorderTemplateVersion.snapshot that was run
  cases: DossierCaseEvidence[];
  deviations: DossierDeviation[];
  createdAt: Date;
  createdBy: string;           // uid
  updatedAt: Date;
  updatedBy: string;           // uid
  signature: DossierSignature | null;
}

export interface DossierDirectionTrace {
  id: string;
  caseId: string;
  directionId: string;
  directionLabel: string;
  traceJson: string;           // JSON.stringify of { rows, summary } in the one-line-per-formula form
}
```

`src/services/dossierTrace.ts`:

```ts
/** The entry that holds a cut reference's own line: `rows[rowIndex][key]`, or `summary[key]` (a field id). */
export type DossierTraceRef = { kind: 'row'; rowIndex: number; key: string } | { kind: 'summary'; key: string };

/** A computed input cut to one line: every field of its node except expression, substituted, inputs and notEvaluated. */
export type DossierTraceLeaf = Omit<ComputedTraceNode, 'expression' | 'substituted' | 'inputs' | 'notEvaluated'> & {
  ref: DossierTraceRef;
};

/**
 * A computed node kept whole, its inputs flattened: a row cell or summary field
 * (with `rootCause` when it has one), or an input outside the cut set - a custom
 * function call, a column aggregate, a compound argument.
 */
export type DossierComputedNode = Omit<ComputedTraceNode, 'inputs'> & {
  inputs: DossierTraceNode[];
  rootCause?: TraceRootCause;
};

export type DossierTraceNode = Exclude<TraceNode, ComputedTraceNode> | DossierComputedNode | DossierTraceLeaf;

/** What a dossier's trace document holds (as JSON text): one direction of one case. */
export interface DossierTrace {
  rows: Array<Record<string, DossierComputedNode>>;
  summary: Record<string, DossierComputedNode>;
}

export function flattenRecordTrace(template: RecorderTemplate, trace: RecordTrace): DossierTrace {
```

`src/services/validationDossierBuild.ts`:

```ts
export const MAX_DOSSIER_DOCUMENT_BYTES = 900_000;

/** UTF-8 bytes of the JSON of `value`: the measure R16's limit applies to. */
export function documentBytes(value: unknown): number {

export interface DossierEvidenceSizes {
  /** documentBytes(snapshotJson): the field as it sits in the dossier document. */
  snapshotJson: number;
  /** documentBytes(cases). */
  cases: number;
  /** Per trace document id: documentBytes of that DossierDirectionTrace (each is a document of its own). */
  traces: Record<string, number>;
}

export interface DossierEvidence {
  snapshotJson: string;
  cases: DossierCaseEvidence[];
  traces: DossierDirectionTrace[];
  sizes: DossierEvidenceSizes;
}

export function buildDossierEvidence(version: RecorderTemplateVersion, cases: ReferenceCase[]): DossierEvidence {

export function caseDirectionTrace(
  template: RecorderTemplate,
  referenceCase: ReferenceCase,
  direction: TemplateDirection,
): RecordTrace {

export function traceRunMismatches(run: ReferenceCaseRun, direction: string, trace: DossierTrace): string[] {
```

`src/services/validationDossierService.ts`. The service object (last) is the export; each of its members is a
module-level function, whose signature line is shown in file order:

```ts
export const VALIDATION_DOSSIERS_COLLECTION = 'recorderTemplateValidations';
export const DOSSIER_TRACES_SUBCOLLECTION = 'traces';

async function saveDraft(templateId: string, version: number, cases: ReferenceCase[], uid: string): Promise<ValidationDossier> {
async function startCorrection(signedDossierId: string, cases: ReferenceCase[], uid: string): Promise<ValidationDossier> {
async function saveCorrectionDraft(dossierId: string, cases: ReferenceCase[], uid: string): Promise<ValidationDossier> {
async function setDeviations(dossierId: string, deviations: DossierDeviation[], uid: string): Promise<ValidationDossier> {
async function signDossier(dossierId: string, signature: DigitalSignature, uid: string): Promise<ValidationDossier> {
async function deleteDraft(dossierId: string): Promise<void> {
async function getDossier(id: string): Promise<ValidationDossier | null> {
async function listDossiers(templateId: string): Promise<ValidationDossier[]> {
async function getDossierTraces(id: string): Promise<DossierDirectionTrace[]> {

export const validationDossierService = {
  saveDraft,
  startCorrection,
  saveCorrectionDraft,
  setDeviations,
  signDossier,
  deleteDraft,
  getDossier,
  listDossiers,
  getDossierTraces,
};
```

`src/services/referenceCases/index.ts` and `forceIso7500Rev3Case1.ts`:

```ts
export const BUILT_IN_REFERENCE_CASES: ReadonlyArray<{ referenceCase: ReferenceCase; templateName: string }> = [
  { referenceCase: FORCE_ISO_7500_REV3_CASE_1, templateName: 'Force ISO 7500-1 Rev.3' },
];

export const FORCE_ISO_7500_REV3_CASE_1: ReferenceCase = {
```

**How the service behaves** (Task 4; all tested with the fake):
- **Transactions and dates:** every write that touches more than one document is one `runTransaction`, with all
  reads first. Dates are stored as Firestore Timestamps (`serverTimestamp()` for `createdAt`/`updatedAt`,
  `Timestamp.fromDate` for `signature.signedDate`) and read back as `Date`. A stored date that is not a Timestamp
  throws `Dossier '<id>': <field> is not a date.`; no date is ever invented.
- **The size check, and what a refusal writes.** Every document is checked against 900,000 bytes before anything
  is written: each trace document, the dossier document, and the signed dossier document. A refusal names the
  document and its size, e.g. `Dossier '<id>': trace document '<traceId>' would be 1035092 bytes, over the 900000 a
  dossier document may hold (R16). Nothing was written.` (the 20-row test case).
- **`saveDraft`, building:** it reads the version with `recorderTemplateService.getVersion`. A missing version is
  refused: `Template '<id>' has no published version <n>, so there is nothing to validate.` The evidence is built
  from that version's own snapshot, and `templateName` is the snapshot's `name`.
- **`saveDraft`, replacing:** it refuses a signed dossier with `Dossier '<id>' is signed. A signed dossier is never
  changed or deleted (R15); start a correction instead.` Replacing a draft keeps `createdAt` (the stored Timestamp
  itself), `createdBy` and `deviations`. It deletes the draft's trace documents that are not rewritten, found both
  by query and through `traceDocIds`.
- **Corrections:**
  - `startCorrection` refuses a draft. It numbers the new dossier 1 + the highest `correctionNo` of all dossiers of
    the same template and version.
  - `saveCorrectionDraft` refuses a first dossier (`correctionNo` 1) and a signed one.
  - Inside the transaction, a correction refuses an id that already exists ("another correction was started at the
    same time"). It also checks again that the dossier it supersedes is still signed, with the same template and
    version.
- **`signDossier`:** writes only `status`, `signature` (`{ ...signature, signedByUid: uid }`, with no `undefined`
  field, so a signature without `signerPosition` is stored without one), `updatedAt` and `updatedBy`. It touches no
  trace document.

---

## 6. Case no. 1 through `buildDossierEvidence`

| | Result |
|---|---|
| `counts` | `{ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } }` |
| Lines | **1116 pass, 0 fail** |
| Not checked | **10** |
| `passed` | `true` |
| `templateVersion` | 3 (version document whose snapshot is `{ ...FORCE_REV3_TEMPLATE, version: 3 }`, test 3c); 0 on `FORCE_REV3_TEMPLATE` itself; all other numbers equal |
| Worst relative difference | **8.928331263018902e-11**, Compression, row 8 (40 kN), `M_U` |
| Trace documents | 2: `force-iso-7500-1-rev3-case-1__T`, `force-iso-7500-1-rev3-case-1__C` |

This is the same as Phase 78: `docs/completed/PHASE_78_RESULT.md:9-12` and `:488` give 1116 of 1116, 10 not
checked, and worst 8.928331263018902e-11 at Compression, 40 kN, `M_U`.

The same numbers come through the service's read path. In the Task 4 test, `saveDraft` reads a version stored in
the fake Firestore through `getVersion`, and the stored `runJson` and `snapshotJson` equal what
`buildDossierEvidence` gives for that version.

The 10 entries not checked are the same as Phase 78's: columns `CLSN`, `B20`, `NA`, `PTNZ` and summary field `CLSN`,
in both directions.

---

## 7. The new rules block, verbatim (firestore.rules lines 360-439; not deployed)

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
    // rules cannot measure a document's bytes.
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
        (isFirstDossier(request.resource.data) || isCorrection(request.resource.data));
      allow update: if isAdmin() &&
        resource.data.status == 'draft' &&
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

Notes on the block:
- **Placement:** inserted after `recorderTemplateActiveLocks` (lines 354-358); nothing else in the file changed
  (§3.3).
- **Constructs it uses:**
  - Admin is the existing pattern, `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role ==
    'admin'`.
  - Functions inside a `match` block are already used in this file (e.g. `getUserRole`, `callerRole`), and so are
    `let` bindings (15 at HEAD), under `rules_version = '2'`.
  - `getAfter` is new: 0 uses at HEAD, as the prompt said.
- **Not compiled, not deployed:** the block has not been compiled by any Firebase tool. No emulator or rules test
  tool exists, and none may be added. It is not deployed; 79B does that with the owner, after the hand checks.

---

## 8. What proved wrong in this prompt, and what is open for 79B

### 8.1 What proved wrong or stale (with evidence)

1. **"Refusals :176-259" (Facts, and the "Read first" list) is wrong at the start.** In the original
   `referenceCaseComparison.ts`:
   - line 176 is `return {` inside `runReferenceCase`;
   - the refusals are `refuseUnsupported`: section comment at :191, doc comment at :193-199, function at :200-260
     (its `return enabled;` is :259).

   The rest of that sentence was right: `runReferenceCase` :162, `templateVersion` from `template.version` (:180),
   the per-direction checks :242-258, `rows` :244 and the empty-row check :252. Since the edit location was given by
   those correct anchors, the error changed nothing.
2. **Stale paths that the prompt did not name are left as they are**, because the Constraints allow only the three
   lines in 1a:
   - `forceIso7500WorkbookPrinted.ts:8` names `docs/PHASE_78_STATUS.md`. That file no longer exists; it is now
     `docs/PHASE_79_STATUS.md`, whose line 5 says "This file was `PHASE_78_STATUS.md` until Phase 78 closed."
   - `forceIso7500WorkbookPrinted.ts:11` names `docs/PHASE_78_RESULT.md`, now `docs/completed/PHASE_78_RESULT.md`.
   - `referenceCaseComparison.ts:197` names `docs/PHASE_78_STATUS.md`.

   None of them is inside the stored case: its `sourceNote` names only existing files (checked).
3. **`docs/PHASE_79_STATUS.md:70` is wrong for the stored form.** It says: "About 41 KB per row per direction in the
   cut form: a direction with more than about 22 rows would pass 900,000 B." Measured on the real trace document,
   which has `ref`, `names` and `formatDisplay`:

   | Rows per direction | Trace document (T) | Trace document (C) |
   |---|---|---|
   | 10 | 520,280 B | 519,855 B |
   | 20 (case no. 1's rows twice) | 1,035,092 B | 1,034,238 B |

   That is 51,481 B per row (T) and 51,438 B (C), so **a direction of 18 or more rows is refused; the most is 17**.
   The refusal is not silent: the service names the document and its size and writes nothing (tested with 20
   rows).
4. **"Unverified: sizes with names and formatDisplay added — Task 1 measures them" (Facts, line 60).** Task 1 has no
   size step; the prompt's own line 144 puts the size half of the gate in Task 3d. They were measured there (§4.2).
5. **The planner's cut figure (Tension rows 408,044 B + summary 8,034 B) holds only without the `ref` field that 3b
   requires.** Measured on the same plain trace (no `names`, no `formatDisplay`):

   | Tension | Rows | Summary |
   |---|---|---|
   | My cut, without `ref` | 408,044 B (the planner's figure, exactly) | 8,034 B (exactly) |
   | With `ref` | 428,218 B | 8,790 B |

   So `ref` adds 20,174 B to the rows and 756 B to the summary. Compression: 407,684 + 8,034 without `ref`.
6. **The expanded figure 9,168,162 B reproduces exactly** when rows, summary and blocks are measured separately and
   added (T 4,589,264 + C 4,578,898). Measured as one `{ rows, summary }` object per direction it is 9,168,198 B.
   With `names` and `formatDisplay` it is 9,390,206 B (T 4,700,956 + C 4,689,250); that is the "about 9.4 MB" in the
   ADR amendment.
   - Also reproduced: largest row 343,960 B (T) and `LLV` 581,539 B (T); run 159,257 B, template 23,189 B and 22
     non-ASCII characters.
   - The case is now 45,437 B, not 45,427 B: 1a added `completed/` (10 bytes) to its `sourceNote`. This is expected,
     not an error.
7. **The prompt cites `firestore.rules:322-341` for "resetTemplateVersion :701 deletes all version documents and
   the next publish re-creates `_v1`".** The prompt's fact is right, but that comment is outdated. The comment says
   resetTemplateVersion "now deletes that old v1 document itself". The code deletes every version of the template:
   `recorderTemplateService.ts` queries `where('templateId', '==', id)` and deletes each one in
   `for (const versionRef of versionRefs) { transaction.delete(versionRef); }` (:751-753). The comment is left as
   it is, because 5a allows only the new block.

Every other anchor in the prompt was checked and is right:
- `forceIso7500Rev3ReferenceCase.ts:175`, :179-181, :33-45;
- `recordCalculationTrace.ts:157-161`, :166-178, :1161;
- `trace.ts` :111, :189-204, :206-240;
- `DirectionPanel.tsx:240-268`; `RecordEntryPage.tsx:595-611`; `recordingGridDocument.ts:449`;
- `types/index.ts:191-203`, :1257-1264;
- `recorderTemplateService.ts` :471, :504-518, :701, :839;
- `firestore.rules` :315-320, :342-349, :354-358 (no `getAfter` at HEAD);
- `certificateNumberConfigService.test.ts:4`; `package.json:9` (no `@firebase/rules-unit-testing`); no
  `resolveJsonModule`;
- no `recorderTemplateValidations` at HEAD;
- ADR-018 D2/D3/D5/D7/D11/D12 line ranges; glossary :211-261 and :236-238;
- branch, HEAD and the 19 + 2 counts.

### 8.2 Open for 79B

**Rules and Firestore limits (nothing here was run against real Firestore):**
1. **Compile, check by hand, then deploy.** The rules block has not been compiled, emulated or deployed. 79B
   deploys it with the owner after the hand checks.
2. **Document-access calls per transaction.** The Firestore documentation, as I know it, limits a transaction or
   batch to 20 document-access calls (10 per operation); this was not checked here. Counting each `get()` /
   `getAfter()` once:
   - the dossier write costs 1 call (2 for a correction);
   - each trace write or delete costs 2.

   Case no. 1 then needs 5 calls (6 for a correction). A dossier with 5 cases (10 trace documents) would need 21.
   It needs 23 if a replaced draft has old traces to delete. Whether repeated reads of the same document count once
   is not known here. 79B must try a real multi-case write before allowing more than one or two cases per dossier.
3. **Request size.** Firestore's documented request limit (10 MiB, not checked here) bounds the cases per
   transaction to roughly what fits. Case no. 1's write is about 1.3 MB.
4. **Indexes.** The large JSON texts (`snapshotJson`, the texts inside `cases`, `traceJson`) are indexed by default.
   Whether Firestore's index-entry limits accept them, especially inside the `cases` array of maps, was not
   checked: the test fake does not model indexes. 79B should do one real write on the emulator or live, and
   consider single-field index exemptions for these fields in `firestore.indexes.json`.

**Sizes:**
5. **17 rows per direction** at most for Force Rev.3 (§8.1 item 3). A longer case is refused, not truncated. If a
   longer case is ever needed, a direction's trace must be split across documents.
6. **Uploaded signatures.** A signature whose data URL is longer than 632,222 characters is refused at signing: an
   uploaded image over about 474 kB, while `SignatureCanvas` allows up to 5 MB. The screen should say so before the
   admin signs, or limit the image for dossiers.

**Owner decisions:**
7. **Version ids are reused after a reset.** After `resetTemplateVersion`, the next publish re-creates `_v1` from
   the current template. A signed dossier `${templateId}_v1` from before the reset then names a different snapshot:
   - `saveDraft(templateId, 1)` is refused ("is signed");
   - `startCorrection` of it builds `_v1_c2` from the NEW `_v1`, superseding a dossier of another snapshot. Nothing
     refuses this today.

   Options include refusing a correction whose snapshot differs, refusing a reset while a signed dossier exists, or
   ids that do not reuse version numbers.
8. **Correction forks.** Correcting `_v3` again after `_c2` and `_c3` exist gives `_c4`, which also supersedes
   `_v3` (tested, and allowed by the rules). Should only the latest signed dossier of a chain be correctable?
9. **What you see is what you sign.** `signDossier` does not check that the draft is unchanged since the signer
   viewed it; another admin could rebuild it in between. 79B can pass the viewed `updatedAt` and refuse inside the
   transaction if it changed.
10. **Signing a dossier with a failed case** is allowed by the service and the rules. Owner decision; for example,
    require a deviation that names each failing case.

**Smaller gaps:**
11. **Reference-standard nodes carry `standard: null`.** A case has standard values but no standard documents, so
    the builder passes no `standardIdentityById` (`recordCalculationTrace.ts:171`: "Absent means nodes carry
    `standard: null`"). The 79B screen should show the case's standards from `referenceCaseJson`.
12. **The rules do not check who writes.** `createdBy` / `updatedBy` are not checked against `request.auth.uid`;
    the service writes the caller's uid. 79B may add the check.
13. **Orphaned traces cannot be deleted under the rules.** A trace whose dossier no longer exists fails
    `get(...).data`. The service never leaves one (traces and dossier are deleted in one transaction).
14. **The Force Rev.3 version number is still unknown (R13).** 79B needs it to make the first real dossier.
    `templateName` is taken from the version's snapshot; `BUILT_IN_REFERENCE_CASES` matches templates by name, which
    a rename would break.
15. **Stale comments and paths.** The stale paths in §8.1 item 2 and the outdated rules comment in §8.1 item 7 are
    left for the owner to decide.
16. **Before-run runner error.** The before run had the vitest runner error `Timeout calling "onTaskUpdate"` (§2);
    the after run did not.
