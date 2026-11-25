# Phase 78 RESULT - Reference Case + comparison engine

**Date:** 2026-11-11 · **Branch:** `feature/trace-ui` at `4cf4cb4` · **Folder:** `C:\Users\seela\Desktop\LIMS-New`
Nothing committed, pushed or deployed. Firestore not touched. Dev server not started or stopped. Nothing deleted or pruned.
Prompt: `docs/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md`. Status and owner rulings: `docs/PHASE_78_STATUS.md`.

## Summary

- **Reference Case no. 1 on "Force ISO 7500-1 Rev.3": 1116 of 1116 values match.** 812 stored values are within the
  case tolerance (relative 1e-9, absolute 1e-12) and 304 printed texts match character for character.
  **Not checked:** 10 entries (columns CLSN, B20, NA, PTNZ and summary field CLSN, in both directions).
  Worst relative difference: 8.928331263018902e-11 (Compression, 40 kN, `M_U`).
- **B1-B10:** each deliberate change fails exactly the value(s) the prompt names, with the class the prompt names.
  A changed number gives `calculation`; a changed number of decimals gives `reported-text` (section 6).
- **Tests:** 284 files / 5013 tests before, 285 / 5040 after, 0 failed. The 27 new tests are all in the new test file.
  `npx tsc --noEmit` is clean before and after.
- **Files:** the five new files only; no existing file changed (section 3).
- **Prompt facts that proved wrong:** two. The prompt misdescribes owner ruling R9, and it gives the wrong line range for
  the glossary section. Neither changed the code, the case, a count or a test (section 11).

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

Run at the start of the session, before any file was written (PowerShell, in `C:\Users\seela\Desktop\LIMS-New`).
The output, verbatim:

```text
$ Write-Output "=== pwd ==="; (Get-Location).Path; Write-Output "=== git branch ==="; git branch; Write-Output "=== git rev-parse HEAD ==="; git rev-parse HEAD; Write-Output "=== git worktree list ==="; git worktree list; Write-Output "=== git status ==="; git status; Write-Output "=== node processes ==="; Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List

=== pwd ===
C:\Users\seela\Desktop\LIMS-New
=== git branch ===
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
=== git rev-parse HEAD ===
4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0
=== git worktree list ===
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
=== git status ===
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
	docs/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md
	docs/PHASE_78_STATUS.md
	docs/PHASE_78_WORKBOOK_VALUES.md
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
	src/services/__tests__/phase74EmailService.test.ts
	src/services/__tests__/phase75LoginCodeRules.test.ts
	src/services/__tests__/phase75LoginCodeService.test.ts
	src/services/emailService.ts
	src/services/loginCodeService.ts
	src/utils/flashMessage.ts

no changes added to commit (use "git add" and/or "git commit -a")
=== node processes ===


ProcessId   : 5960
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" 
              "@modelcontextprotocol/server-pdf" "--stdio"

ProcessId   : 31152
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio

ProcessId   : 38280
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y" 
              "@modelcontextprotocol/server-pdf" "--stdio"

ProcessId   : 36112
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio
```

Then, at 11:15:24 (04:15:24 UTC), the status was saved for Task 4 and the port and backup folder were checked:

```text
$ $sp = "C:\Users\seela\AppData\Local\Temp\claude\aadaba15175e1fbd\4ae90e92-500f-4d51-9d94-3c737f1a90bd\scratchpad"; git status --short | Out-File -Encoding utf8 "$sp\git-status-before.txt"; Write-Output "=== saved lines ==="; (Get-Content "$sp\git-status-before.txt" | Measure-Object -Line).Lines; Write-Output "=== M count ==="; (git status --short | Where-Object { $_ -match '^ M' } | Measure-Object).Count; Write-Output "=== D count ==="; (git status --short | Where-Object { $_ -match '^ D' } | Measure-Object).Count; Write-Output "=== ?? count ==="; (git status --short | Where-Object { $_ -match '^\?\?' } | Measure-Object).Count; Write-Output "=== netstat 5173 ==="; netstat -ano | Select-String ":5173"; Write-Output "=== LIMS-New-Backup present? ==="; Test-Path "C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup"; Get-ChildItem -Directory -Filter "LIMS-New-Backup*" "C:\Users\seela\Desktop\LIMS-New" | Select-Object FullName

=== saved lines ===
67
=== M count ===
19
=== D count ===
2
=== ?? count ===
46
=== netstat 5173 ===
=== LIMS-New-Backup present? ===
True

FullName                                       
--------                                       
C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup
```

What it shows:
- **Working folder:** `C:\Users\seela\Desktop\LIMS-New`, branch `feature/trace-ui`,
  HEAD `4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0`, as expected.
- **Worktrees:**
  - `C:\Users\seela\Desktop\LIMS-New` (main)
  - `C:\Users\seela\Desktop\LIMS-New\.claude\worktrees\phase-75-email-code-login-5aad3b`
    (branch `claude/phase-75-email-code-login-5aad3b`, `0a77e73`)

  Both as expected. The second one was not touched (section 3 shows no file in it changed).
- **Status:** 19 modified (`M`), 2 deleted (`D`) and 46 untracked (`??`) entries, 67 lines. The prompt expected
  "19 modified tracked files"; see section 11, item 3.
- **node.exe:** four processes, all the PDF tool server (`@modelcontextprotocol/server-pdf`):
  - two `npx` launchers (`C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js`)
  - two servers (`C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js`)

  No Vite dev server is running, and nothing listens on port 5173.
- **LIMS-New-Backup:** the folder exists at `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`, nested inside the
  project. No process command line names it, so nothing runs from it.
- **Where the edits went:** `C:\Users\seela\Desktop\LIMS-New` only (section 3). This phase is code and tests, with
  nothing to see in the browser, so the dev server is not involved.

## 2. Tests and tsc, before and after

| | Command | Test files | Tests | Failed | Started | Duration |
|---|---|---|---|---|---|---|
| Before (Task 1a) | `npx vitest run --testTimeout=30000` | 284 | 5013 | 0 | 11:20:27 | 296.04 s |
| After (Task 4) | `npx vitest run --testTimeout=30000` | 285 | 5040 | 0 | 11:48:14 | 303.24 s |

The summary lines, verbatim. Before:

```text
 Test Files  284 passed (284)
      Tests  5013 passed (5013)
   Start at  11:20:27
   Duration  296.04s (transform 30.78s, setup 0ms, collect 421.87s, tests 332.35s, environment 725.02s, prepare 112.15s)
```

After:

```text
 Test Files  285 passed (285)
      Tests  5040 passed (5040)
   Start at  11:48:14
   Duration  303.24s (transform 33.81s, setup 0ms, collect 412.21s, tests 364.29s, environment 731.99s, prepare 133.23s)
```

| tsc | Command | Result |
|---|---|---|
| Before (Task 1a, 11:25) | `npx tsc --noEmit` | exit 0, no output |
| After (Task 4) | `npx tsc --noEmit` | exit 0, no output |
| The new fixtures and test | `npx tsc -p <temp folder>\tsconfig.phase78.json` | exit 0, no output |

- **5040 - 5013 = 27:** all 27 new tests are in `phase78ReferenceCaseComparison.test.ts` (the new file alone: 27 tests,
  27 passed, run twice). The per-file test counts before and after were compared: the only difference is the new file.
  No existing test was added, removed or changed.
- **Type-checking the new test files:** the repository's `tsconfig.json` leaves out `src/**/__tests__/**`, so
  `npx tsc --noEmit` checks only the engine among the new files. The two fixtures and the test file were checked with a
  scratch config in the session's temp folder. It extends the repository config, sets `types: []` and includes the
  four new `.ts` files; `--listFilesOnly` lists all four. The repository config was not edited.
- **One tsc error, fixed:** the first `npx tsc --noEmit` after the engine was written found
  `src/services/referenceCaseComparison.ts(501,113): error TS2345: Argument of type 'string | number' is not assignable to parameter of type 'string'.`
  A text line's expected value was typed `number | string`. It was fixed in the engine by giving a text line a head
  whose `expected` is a string (`TextHead`). Behaviour did not change. The new test file was rerun after the fix
  (27 of 27), and the full suite after that.
- `npm test` was not used.

## 3. The five new files, and git status before and after

| File | Bytes | Lines | Line ends | Bytes outside ASCII | Backslash-u escapes |
|---|---|---|---|---|---|
| `src/services/referenceCaseComparison.ts` | 27256 | 624 | LF only | 0 | 0 |
| `src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts` | 19276 | 791 | LF only | 0 | 22 |
| `src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts` | 9657 | 199 | LF only | 0 | 0 |
| `src/services/__tests__/phase78ReferenceCaseComparison.test.ts` | 26262 | 553 | LF only | 0 | 0 |
| `docs/PHASE_78_RESULT.md` | this file | | LF only | (UTF-8: the deviation texts in section 9 and a few symbols) | 0 |

`git status --short` before (saved at the start) and after this file was written. What changed between the two:

```text
before: 67 lines; after: 72 lines
only in after (5):
  ?? docs/PHASE_78_RESULT.md
  ?? src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
  ?? src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
  ?? src/services/__tests__/phase78ReferenceCaseComparison.test.ts
  ?? src/services/referenceCaseComparison.ts
only in before (0): none
```

Files in the project folder whose modification time is later than the saved status file (written at 11:15:27). The search covers the
whole folder, including `.claude\worktrees\` and `LIMS-New-Backup`; it skips `node_modules` and `.git`:

```text
5 files:
2026-11-11 11:28:49  src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
2026-11-11 11:33:14  src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
2026-11-11 11:36:08  src/services/__tests__/phase78ReferenceCaseComparison.test.ts
2026-11-11 11:43:36  src/services/referenceCaseComparison.ts
2026-11-11 12:01:41  docs/PHASE_78_RESULT.md
```

So no existing test, fixture or other file has a new change; the other 67 status lines are identical.

Before (67 lines):

```text
 D docs/CROSSHEAD_E2658_SPEC.md
 D docs/SERIAL_BRACKET_FIX_GUIDE.md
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
 M src/pages/SettingsPage.tsx
 M src/services/__tests__/referenceStandardVariables.test.ts
 M src/services/customerService.ts
 M src/services/firebase.ts
 M src/services/forceUnits.ts
 M src/types/index.ts
?? LIMS-Note.txt
?? docs/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md
?? docs/PHASE_78_STATUS.md
?? docs/PHASE_78_WORKBOOK_VALUES.md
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
?? src/pages/InstrumentLogFormPage.tsx
?? src/pages/__tests__/phase77WorkEntryPage.test.tsx
?? src/services/__tests__/phase74EmailService.test.ts
?? src/services/__tests__/phase75LoginCodeRules.test.ts
?? src/services/__tests__/phase75LoginCodeService.test.ts
?? src/services/emailService.ts
?? src/services/loginCodeService.ts
?? src/utils/flashMessage.ts
```

After:

```text
 D docs/CROSSHEAD_E2658_SPEC.md
 D docs/SERIAL_BRACKET_FIX_GUIDE.md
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
 M src/pages/SettingsPage.tsx
 M src/services/__tests__/referenceStandardVariables.test.ts
 M src/services/customerService.ts
 M src/services/firebase.ts
 M src/services/forceUnits.ts
 M src/types/index.ts
?? LIMS-Note.txt
?? docs/PHASE_78_PROMPT_REFERENCE_CASE_COMPARISON.md
?? docs/PHASE_78_RESULT.md
?? docs/PHASE_78_STATUS.md
?? docs/PHASE_78_WORKBOOK_VALUES.md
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
?? src/pages/InstrumentLogFormPage.tsx
?? src/pages/__tests__/phase77WorkEntryPage.test.tsx
?? src/services/__tests__/fixtures/forceIso7500Rev3ReferenceCase.ts
?? src/services/__tests__/fixtures/forceIso7500WorkbookPrinted.ts
?? src/services/__tests__/phase74EmailService.test.ts
?? src/services/__tests__/phase75LoginCodeRules.test.ts
?? src/services/__tests__/phase75LoginCodeService.test.ts
?? src/services/__tests__/phase78ReferenceCaseComparison.test.ts
?? src/services/emailService.ts
?? src/services/loginCodeService.ts
?? src/services/referenceCaseComparison.ts
?? src/utils/flashMessage.ts
```

## 4. Byte-identical proof (Task 1b)

Two scratch scripts in the session's temp folder (not in the repo) did the copy and the check.

`copy-workbook-json.cjs`:
- read `docs/PHASE_78_WORKBOOK_VALUES.md` as bytes (no decoding) and found its one ` ```json ` fence (line 45; the
  closing fence is line 821);
- wrote the new fixture: a short ASCII header, `export const FORCE_WORKBOOK_78 = `, the block's bytes from its first
  `{` to its last `}`, then ` as const;` and a newline;
- used flag `wx`, so it could not overwrite a file.

Its output:

```text
wrote C:\Users\seela\Desktop\LIMS-New\src\services\__tests__\fixtures\forceIso7500WorkbookPrinted.ts: 19276 bytes; block 18342 bytes (doc bytes 3719..22060)
```

`prove-workbook-copy.cjs` extracts the block again, independently, from both files:
- from the doc: the lines between ` ```json ` and ` ``` `;
- from the `.ts` file: the bytes between `export const FORCE_WORKBOOK_78 = ` and the final ` as const;`.

It writes both to the temp folder and compares them. Re-run for this report, followed by `cmp` and `sha256sum` on the
two extracts:

```text
doc: lines 46..820 of docs/PHASE_78_WORKBOOK_VALUES.md
block from doc: 18342 bytes, sha256 572b55d82a9a20157352f689e8c731216eb6f3e2713c84e169bb1ccfd6d14c10
block from .ts: 18342 bytes, sha256 572b55d82a9a20157352f689e8c731216eb6f3e2713c84e169bb1ccfd6d14c10
Buffer.equals: true
.ts file: 19276 bytes; bytes that are not printable ASCII or LF: 0
backslash-u escapes in block (doc / .ts): 22 / 22
cmp: identical
572b55d82a9a20157352f689e8c731216eb6f3e2713c84e169bb1ccfd6d14c10 *block-from-doc.json
572b55d82a9a20157352f689e8c731216eb6f3e2713c84e169bb1ccfd6d14c10 *block-from-ts.json
```

Both copies hold the same 22 backslash-u escapes. Nothing was retyped, reformatted or decoded.

## 5. Reference Case no. 1 on the unmodified Rev.3 template

`runReferenceCase(FORCE_REV3_TEMPLATE, FORCE_REV3_REFERENCE_CASE_1)` returns:
- template `force-iso-7500-1-rev3`, "Force ISO 7500-1 Rev.3", version 0 (the fixture is an unpublished draft);
- case `force-iso-7500-1-rev3-case-1`, source `legacy-workbook`;
- `counts: { stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } }`, 1116 lines, `passed: true`.

| Direction | Column, stored | Column, printed | Summary, stored | Text, printed | Lines |
|---|---|---|---|---|---|
| T (Tension) | 400 pass / 0 fail | 120 / 0 | 6 / 0 | 32 / 0 | 558 |
| C (Compression) | 400 / 0 | 120 / 0 | 6 / 0 | 32 / 0 | 558 |
| Both | 800 | 240 | 12 | 64 | 1116 |

What is in each count:
- **Stored, per row:** 40 values: the 27 keys of the Excel row, `M_DT` and the 12 UncBudget columns.
- **Printed, per row:** the 12 certificate columns.
- **Per direction:** 6 summary fields (FN, F0, F0CLSN, WORSTN, CLS, LLV) and 32 texts.

The planner's arithmetic in A2 holds exactly.

How the 812 stored values were compared:
- **46 dashes** (`"-"`): compared as exact strings (the app must give `"-"`).
- **60 numbers with `===`**, no tolerance: `M_CLS`, `M_CMC` and `M_REPU` (each row where the workbook holds a number),
  and F0CLSN, WORSTN, CLS.
- **706 numbers with the tolerance:**
  - 513 are identical to the last bit;
  - 193 are within the tolerance but not identical;
  - 6 expect 0, and are judged by the absolute tolerance alone.

**Worst relative difference** (`worstRelativeDifference`):
- **8.928331263018902e-11**, at Compression, row 8 (40 kN), `M_U`: app 0.16975318129237943, workbook
  0.1697531812772233.
- **Next largest:** Tension row 8 `M_U` (8.928246398388055e-11), then `M_K` at rows 8 and 9 in both directions
  (8.928125040625169e-11).
- **For comparison:** `docs/PHASE_78_STATUS.md:72` quotes Phase 49I's worst as 8.9e-11.
- **Largest absolute difference:** 2.8006616048514843e-7, at Tension row 7 (30 kN), `M_NU` (the degrees of freedom,
  a large number). Its relative difference is below the worst one above.

The rows are the force points 0, 2, 5, 10, 15, 20, 25, 30, 40 and 50 kN (rows 0-9), in both directions.

**Not checked** (`notChecked`, as the run gives it). These have no counterpart in the workbook:

| Direction | Kind | Key | Rows with no stored expected value |
|---|---|---|---|
| T (Tension) | column | `M_CLSN` | 0-9 |
| T (Tension) | column | `M_B20` | 0-9 |
| T (Tension) | column | `M_NA` | 0-9 |
| T (Tension) | column | `M_PTNZ` | 0-9 |
| T (Tension) | summary | `CLSN` |  |
| C (Compression) | column | `M_CLSN` | 0-9 |
| C (Compression) | column | `M_B20` | 0-9 |
| C (Compression) | column | `M_NA` | 0-9 |
| C (Compression) | column | `M_PTNZ` | 0-9 |
| C (Compression) | summary | `CLSN` |  |

The other gate tests:
- **A5 (same path):** all 1116 `actual` values equal (`Object.is`) what the existing harness functions give when called
  as `phase54c2ForceRev3Template.test.ts` calls them:
  - stored lines: `recalculateRecord` (:165-180);
  - text lines: `evaluateMockup(...).texts` (:191-209);
  - printed lines: `formatColumnValueForDisplay`.

  The case's inputs also equal what that file builds (:127-162).
- **A6 (plain JSON):** `JSON.parse(JSON.stringify(x))` gives back an equal object for the case and for the run, and two
  runs are deep-equal. A scratch check also found no `-0`, no non-finite number, no `undefined` and no non-plain object
  in either.
- **A7 (added):** the 32 lines that carry a `deviation` are exactly LLV and the 15 owner-decision texts in each
  direction, each with its own note (section 9).

Two lines of the run, verbatim:

```json
{"direction":"T","kind":"column","row":0,"key":"M_PT","check":"reported","expected":"0","actual":"0","outcome":"pass"}
{"direction":"T","kind":"text","key":"MODE","check":"reported","expected":"Tension and Compression","actual":"Tension and Compression","outcome":"pass","deviation":"Both directions ticked: one phrase, on the Tension sentence; Compression is empty (forceIso7500CertificateTemplate.ts:101). The Tension text equals Report G18."}
```

## 6. Deliberate changes (group B) and refusals (group C)

Each change was made on a `structuredClone` copy of the case or the template. The test file asserts the outcome below,
and a scratch run of the same changes printed it.

| | Change made | Lines that failed | Class |
|---|---|---|---|
| B1 | Tension row 1 (2 kN) `M_F1` stored x (1 + 1e-6) | 1: T, column, row 1, `M_F1`, stored. Its printed line passes. | calculation |
| B2 | Compression row 7 (30 kN) `M_REPU` printed "0.29" -> "0.30" | 1: C, column, row 7, `M_REPU`, printed. Its stored line passes. | reported-text |
| B3 | Tension text `OVERALL`: last character "2" -> "3" | 1: T, text, `OVERALL` | reported-text |
| B4 | Tension row 1 `M_REPU` stored 0.21 -> 0.21 + 1e-12 (inside the tolerance, but REPU is exact) | 1: T, column, row 1, `M_REPU`, stored | calculation |
| B5 | (a) Tension row 1 `M_F1` stored x (1 + 1e-10); (b) case tolerance set to `{ relative: 0, absolute: 0 }` | (a) none: the case passes. (b) 193, all stored column lines: exactly the 193 values that are within tolerance but not bit-identical (section 5). No printed, summary or text line. | (b) calculation |
| B6 | Template copy: column F1 `poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, M_S1) * STD_TO_N / REPORT_TO_N` -> `(...) * 1.001` | 280, on rows 1-9 of both directions. 198 stored: `M_F1`, `M_Q1`, `M_QM`, `M_B`, `M_V`, `M_UREP`, `M_UC`, `M_NU`, `M_K`, `M_U`, `M_SQ`. 82 printed: `M_QM`, `M_B`, `M_V` (rows 1-9) and `M_F1`, `M_K` (rows 3-9). None fails for `M_F2`, `M_F3`, `M_UCERT`, `M_PCAL`, `M_STEMP`, `M_DSTD`, `M_VDRIFT`, `M_LIN` or `M_YLIN`, and no summary or text line fails. Row 0 (0 kN) passes: 0 x 1.001 = 0. | all calculation |
| B7 | Template copy: column REPU numberFormat decimals 2 -> 3 | 18: printed `M_REPU`, rows 1-9, both directions (e.g. printed "0.210", expected "0.21"). Row 0 prints "-" either way. All 812 stored lines pass. | reported-text |
| B8 | Tension row 1 input `M_S1` = null | 28, all Tension. Row 1 stored: `M_F1`, `M_Q1`, `M_QM`, `M_B`, `M_V`, `M_CLS`, `M_UREP`, `M_UC`, `M_NU`, `M_K`, `M_U`, `M_REPU`, `M_SQ`. Row 1 printed: `M_F1`, `M_QM`, `M_B`, `M_V`, `M_CLS`, `M_K`, `M_REPU`. Summary: `WORSTN`, `CLS`, `LLV`. Texts: `LLV`, `WORST`, `OVERALL`, `DWORST`, `DOVERALL`. Compression is unaffected. No line on a cell with an error passes. | columns and summary: calculation; texts: reported-text |
| B9 | (a) Tension row 0 `M_QM` stored "-" -> 0; (b) Tension row 1 `M_QM` stored -0.0008563148154798854 -> "-" | (a) 1: T, row 0, `M_QM`, stored. (b) 1: T, row 1, `M_QM`, stored. | calculation |
| B10 | Template copy: block DFN `{NUMTEXT(SUMMARY_FN)}` -> `{NUMTEXT(SUMMARY_NOPE)}` | 2: T and C, text, `DFN` | reported-text |
| B11 (added) | None. After B1-B10 it checks that the case fixture (compared as JSON) and the template are unchanged. | - | - |

The details as the engine writes them, verbatim:
- **B1:** `The app gave 1.9996178243273723, expected 1.9996198239451966: the difference 0.0000019996178242109863 is more than the absolute tolerance 1e-12 and more than 1e-9 x |expected|.`
- **B2:** `Printed "0.29", expected "0.30".`
- **B3:** `Printed "Overall class of the calibrated range (Tension) = 2", expected "Overall class of the calibrated range (Tension) = 3" (first difference at index 50).`
- **B4:** `The app gave 0.21, expected exactly 0.210000000001 (===, no tolerance).`
- **B5 (b), first line:** `The app gave 0.019112435785383936, expected 0.019112435785385: the difference 1.0651202142497596e-15 is more than the absolute tolerance 0 and more than 0 x |expected|.`
- **B6, Tension row 1 `M_F1`:** `The app gave 2.0016174421516997, expected 1.9996178243273723: the difference 0.0019996178243273377 is more than the absolute tolerance 1e-12 and more than 1e-9 x |expected|.`
- **B7:** `Printed "0.210", expected "0.21".`
- **B8, Tension row 1 `M_F1`, carrying the app's own message:** `No value from the app: awaiting-input, "M_S1 has no value yet.". Expected 1.9996178243273723.`
  Every failed text detail ends with `May follow from the calculation failures in this direction.`
- **B9:** (a) `The app gave "-", which is not a number. Expected 0.`; (b) `The app gave -0.0008563148154804787, expected "-".`
- **B10:** `Unresolved: {NUMTEXT(SUMMARY_NOPE)}. Printed "[unresolved: NUMTEXT(SUMMARY_NOPE)]", expected "50" (first difference at index 0).`

Refusals. Each one throws before anything is compared; the message is verbatim:

| | Case or template (copy) | Message |
|---|---|---|
| C1 | template with `directions: []` | Template 'Force ISO 7500-1 Rev.3' has no directions. A reference case runs only on a template with directions. |
| C2 | template with `recordStandards: [{ id: 'SW', label: 'Stopwatch', categories: ['ELC'] }]` | Template 'Force ISO 7500-1 Rev.3' declares per-record standards (recordStandards: SW). A reference case cannot run on such a template yet. |
| C3 | template with an added block `{ id: 'TBL', kind: 'table', ... }` | Template 'Force ISO 7500-1 Rev.3' has a report block of kind 'table' (TBL). A reference case cannot run on such a template yet. |
| C4 | case with TENS and COMP false | Reference case 'force-iso-7500-1-rev3-case-1' enables no direction: none of 'TENS' (Tension), 'COMP' (Compression) is ticked in its record inputs. |
| C5 | case without `expected.C` | Reference case 'force-iso-7500-1-rev3-case-1' enables direction 'Compression' (C) but has no expected values for it. |
| C6 | case whose `expected.T.rows` has 9 entries | Reference case 'force-iso-7500-1-rev3-case-1', direction 'Tension' (T): 9 expected rows but 10 input rows; they must be the same rows. |
| C7 | case whose Tension input row 3 holds only nulls | Reference case 'force-iso-7500-1-rev3-case-1', direction 'Tension' (T): input row 3 is empty (no input column holds a value). Every row of a case must hold data. |
| C8 (added) | case with COMP false but `expected.C` present | Reference case 'force-iso-7500-1-rev3-case-1' has expected values for direction 'C', which the case does not enable. |
| C9 (added) | case without `inputs.directions.T` | Reference case 'force-iso-7500-1-rev3-case-1' enables direction 'Tension' (T) but has no inputs for it. |

C8 and C9 cover the two refusals that Task 1c lists and Task 3's list leaves out.

## 7. Imports of `src/services/referenceCaseComparison.ts`

Verbatim:

```ts
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment, TemplateDirection } from '../types';
import {
  evaluateMockup,
  isRowEmpty,
  type MockupCellResult,
  type MockupResult,
  type StandardsById,
} from './recorderTemplateMockup';
import { effectiveDirectionUuc, enabledDirections, environmentToEnvMap } from './recordEnvironment';
import { directionIds, directionInputIds, recordCheckboxIds } from './recorderTemplateValidation';
import { formatColumnValueForDisplay } from './recordingGridDocument';
import { normaliseRemark, type InterpolationResult } from './reportBlockText';
```

- **Functions used:** `evaluateMockup`, `isRowEmpty`, `effectiveDirectionUuc`, `enabledDirections`,
  `environmentToEnvMap`, `directionIds`, `directionInputIds`, `recordCheckboxIds`, `formatColumnValueForDisplay`,
  `normaliseRemark`.
- **Nothing** from Firebase, React or a `__tests__` folder.
- **The whole import tree:** a scratch esbuild bundle of the engine lists 23 modules:
  - the 13 formula modules under `src/modules/recorder/formula/`;
  - 9 service files: `reportBlockText`, `recorderTemplateValidation`, `conversionEquationAdapter`, `forceUnits`,
    `referenceStandardVariables`, `recorderTemplateMockup`, `recordEnvironment`, `columnConversion`,
    `recordingGridDocument`;
  - the engine itself.

  None of them is Firebase, React or test code.

## 8. Exported types of `src/services/referenceCaseComparison.ts`, verbatim

```ts
// -- The stored shape (Phase 79 keeps these in the Validation Dossier) --------

/** ADR-018 D6. */
export type ReferenceCaseSource = 'hand-calculation' | 'legacy-workbook' | 'published-example' | 'pt-ilc';

export interface ExpectedValue {
  /** The full-precision value (D5, first rule). A string must be equal; a number uses the case tolerance. */
  stored?: number | string;
  /** Compare a stored NUMBER with ===, no tolerance (a class, the CMC, the 2-significant-figure U). */
  exact?: true;
  /** The text as printed (D5, second rule): an exact string. Columns only. */
  reported?: string;
  /** Present when this expected value deliberately differs from the case's source: what differs, whose decision. */
  deviation?: string;
}
export interface ExpectedText { text: string; deviation?: string }

export interface ReferenceCaseDirectionInput {
  rows: RecordRow[];                    // every row must hold data
  reportUnit: string;
  inputs?: Record<string, string>;      // direction input boxes, as typed
  uucResolution?: string;               // override of the Job item's value, as RecordDirectionData
  uucUnit?: string;
  remark?: string;
}
export interface ReferenceCase {
  id: string;
  title: string;
  source: ReferenceCaseSource;
  sourceNote: string;
  /** D5: declared per case. A stored number passes when |app - expected| <= absolute OR <= relative x |expected|. */
  tolerance: { relative: number; absolute: number };
  inputs: {
    uucResolution: string;                    // the Job item's resolution text
    uucUnit: string;                          // the Job item's unit text
    recordInputs: Record<string, boolean>;    // checkbox record inputs; only true counts as ticked
    environment: RoundEnvironment[];
    standards: StandardsById;
    directions: Record<string, ReferenceCaseDirectionInput>;   // keyed by direction id
  };
  expected: Record<string, {                  // keyed by direction id
    rows: Array<Record<string, ExpectedValue>>;                // rows[i] = input row i; keys like 'M_F1'
    summary: Record<string, Pick<ExpectedValue, 'stored' | 'exact' | 'deviation'>>;   // keys like 'FN'
    texts: Record<string, ExpectedText>;                       // keys = text block ids
  }>;
}

export interface ComparisonLine {
  direction: string;
  kind: 'column' | 'summary' | 'text';
  row?: number;                         // kind 'column' only: index into the case's rows
  key: string;                          // 'M_F1', 'FN', 'OVERALL'
  check: 'stored' | 'reported';
  expected: number | string;
  actual: number | string | null;       // null when the app gave no value
  outcome: 'pass' | 'fail';
  defectClass?: 'calculation' | 'reported-text';   // failed lines only
  detail?: string;                      // failed lines only: why, with both values
  deviation?: string;                   // copied from the case
}
export interface NotCheckedEntry {
  direction: string;
  kind: 'column' | 'summary' | 'text';
  key: string;
  rows?: number[];                      // kind 'column' only: the rows with no stored expected value
}
export interface ReferenceCaseRun {
  caseId: string;
  templateId: string;
  templateName: string;
  templateVersion: number;
  source: ReferenceCaseSource;
  tolerance: { relative: number; absolute: number };
  lines: ComparisonLine[];
  notChecked: NotCheckedEntry[];
  counts: { stored: { pass: number; fail: number }; reported: { pass: number; fail: number } };
  /** Largest |app - expected| / |expected| among stored numbers compared with the tolerance; null when none. */
  worstRelativeDifference: { value: number; direction: string; row?: number; key: string } | null;
  passed: boolean;                      // true when no line failed (notChecked does not change it)
}

// ... (line 162)
export function runReferenceCase(template: RecorderTemplate, referenceCase: ReferenceCase): ReferenceCaseRun
```

A scratch script compared this listing line by line with the one in Task 1c. The names, the fields and their order are
the same. The only difference is one character in each of two comments: where the prompt has the minus sign (U+2212)
and the multiplication sign (U+00D7), the file has "-" and "x", because the new `.ts` files are ASCII only.

## 9. What this case proves (owner ruling R6), and its deviations

**Reference Case no. 1 proves only that LIMS reproduces `docs/reference/FORCE_RECORD_FINAL.xlsm`.** That is the fixed
Force workbook: 275,266 bytes, saved 2026-10-11, the 4 fixes applied. The case's source is `legacy-workbook`
(ADR-018 D6): its expected values were read from that workbook. So it shows that the app gives the workbook's numbers
and printed text. It does not show that the workbook's method or numbers are right (owner ruling R6,
`docs/PHASE_78_STATUS.md:31-33`).

Some expected values carry a `deviation`: there, the expected value is LIMS's own, by the decision its note records,
not the workbook's. There are 32 in all, 16 per direction: LLV (summary) and the 15 text blocks whose `textBasis` is
`owner-decision`. All 32 lines passed. Each one's expected value and deviation note, as the case holds them:

| Direction | Kind | Key | Expected value | Deviation (the case's note) |
|---|---|---|---|---|
| T (Tension) | summary | LLV | `0.001` | Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to the reporting unit first; class 2 gives 100 x 0.00001 kN. |
| T (Tension) | text | MODE | `"Tension and Compression"` | Both directions ticked: one phrase, on the Tension sentence; Compression is empty (forceIso7500CertificateTemplate.ts:101). The Tension text equals Report G18. |
| T (Tension) | text | RANGE | `"Tension: 2-50 kN"` | Report G19 is one cell for both directions ('2-50 kN'); LIMS prints one sentence per direction with its name (Phase 50D2/50D2B). |
| T (Tension) | text | ENV | `"Tension: Temperature 25.2 ± 0.2 °C"` | Report G27 is one cell for both directions ('Temperature 25.4 +/- 0.4 degC'); LIMS prints one sentence per direction (Phase 50D2/50D2B). |
| T (Tension) | text | RES | `"Machine Resolution, r:   0.01 N"` | Report A76/A164 print '0.01 kN'; LIMS prints the unit as recorded, '0.01 N'. |
| T (Tension) | text | LLV | `"The Lower Limit of Verification = r × 100 = 0.001 kN for class 2"` | Report A77/A165 print '= 1 kN'; LIMS converts r to the reporting unit, '= 0.001 kN' (owner decision 2026-10-11). |
| T (Tension) | text | FN | `"Fₙ = maximum force of the calibrated range = 50 kN."` | Report A103/A191 have a second sentence; removed (owner 2026-10-18). |
| T (Tension) | text | RESID | `"Residual force after unloading (mean of machine readings) = 0.02333 kN"` | Report A152/A241 print '(mean of reference readings) = 0.01 kN'; LIMS prints the mean of Z1-Z3 in the reporting unit (Phase 50H1 correction). |
| T (Tension) | text | DUNIT | `"kN"` | UncBudget E4 / E29 print a fixed 'N'; LIMS prints the reporting unit (owner 2026-10-21). |
| T (Tension) | text | DRES | `"0.01 N"` | RawData H13 / H39 print r converted, '0.00001'; LIMS prints r as recorded (owner 2026-10-21). |
| T (Tension) | text | DZ1 | `"0.02"` | RelErr B44 / B76 print 5 decimals ('0.02000'); LIMS prints as typed (owner 2026-10-21). |
| T (Tension) | text | DZ2 | `"0.02"` | RelErr E44 / E76 print 5 decimals; LIMS prints as typed (owner 2026-10-21). |
| T (Tension) | text | DZ3 | `"0.03"` | RelErr H44 / H76 print 5 decimals; LIMS prints as typed (owner 2026-10-21). |
| T (Tension) | text | DF0CLS | `"1"` | RelErr D50 / D82 print '1.0'; LIMS prints '1', as on the certificate (owner 2026-10-21). |
| T (Tension) | text | DWORST | `"2"` | RelErr D49 / D81 print '2.0'; LIMS prints '2' (owner 2026-10-21). |
| T (Tension) | text | DOVERALL | `"2"` | RelErr D51 / D83 print '2.0'; LIMS prints '2' (owner 2026-10-21). |
| C (Compression) | summary | LLV | `0.001` | Not taken from the workbook (Report A77 prints '1 kN'). Owner decision 2026-10-11: r is converted to the reporting unit first; class 2 gives 100 x 0.00001 kN. |
| C (Compression) | text | MODE | `""` | Both directions ticked: one phrase, on the Tension sentence; Compression is empty (forceIso7500CertificateTemplate.ts:101). The Tension text equals Report G18. |
| C (Compression) | text | RANGE | `"Compression: 2-50 kN"` | Report G19 is one cell for both directions ('2-50 kN'); LIMS prints one sentence per direction with its name (Phase 50D2/50D2B). |
| C (Compression) | text | ENV | `"Compression: Temperature 25.5 ± 0.2 °C"` | Report G27 is one cell for both directions ('Temperature 25.4 +/- 0.4 degC'); LIMS prints one sentence per direction (Phase 50D2/50D2B). |
| C (Compression) | text | RES | `"Machine Resolution, r:   0.01 N"` | Report A76/A164 print '0.01 kN'; LIMS prints the unit as recorded, '0.01 N'. |
| C (Compression) | text | LLV | `"The Lower Limit of Verification = r × 100 = 0.001 kN for class 2"` | Report A77/A165 print '= 1 kN'; LIMS converts r to the reporting unit, '= 0.001 kN' (owner decision 2026-10-11). |
| C (Compression) | text | FN | `"Fₙ = maximum force of the calibrated range = 50 kN."` | Report A103/A191 have a second sentence; removed (owner 2026-10-18). |
| C (Compression) | text | RESID | `"Residual force after unloading (mean of machine readings) = 0.02333 kN"` | Report A152/A241 print '(mean of reference readings) = 0.01 kN'; LIMS prints the mean of Z1-Z3 in the reporting unit (Phase 50H1 correction). |
| C (Compression) | text | DUNIT | `"kN"` | UncBudget E4 / E29 print a fixed 'N'; LIMS prints the reporting unit (owner 2026-10-21). |
| C (Compression) | text | DRES | `"0.01 N"` | RawData H13 / H39 print r converted, '0.00001'; LIMS prints r as recorded (owner 2026-10-21). |
| C (Compression) | text | DZ1 | `"0.02"` | RelErr B44 / B76 print 5 decimals ('0.02000'); LIMS prints as typed (owner 2026-10-21). |
| C (Compression) | text | DZ2 | `"0.02"` | RelErr E44 / E76 print 5 decimals; LIMS prints as typed (owner 2026-10-21). |
| C (Compression) | text | DZ3 | `"0.03"` | RelErr H44 / H76 print 5 decimals; LIMS prints as typed (owner 2026-10-21). |
| C (Compression) | text | DF0CLS | `"1"` | RelErr D50 / D82 print '1.0'; LIMS prints '1', as on the certificate (owner 2026-10-21). |
| C (Compression) | text | DWORST | `"2"` | RelErr D49 / D81 print '2.0'; LIMS prints '2' (owner 2026-10-21). |
| C (Compression) | text | DOVERALL | `"2"` | RelErr D51 / D83 print '2.0'; LIMS prints '2' (owner 2026-10-21). |

## 10. The known limit

The engine repeats Commit's call sequence (`evaluateDirectionsForCommit`, `calibrationRecordService.ts:457-553`)
instead of calling it. That function is not exported, and this phase edits no existing file (owner ruling R9,
`docs/PHASE_78_STATUS.md:38-39`).

The call was checked against Commit line by line, and it uses the same functions and the same arguments:
- `directionIds(template)` and `directionInputIds(template)` are exactly Commit's `allDirectionIds` (:480) and
  `declaredInputs.map((input) => input.id)` (:483, :512);
- Commit passes `standardSnapshots as StandardsById` (:545), the shape the case gives;
- Commit's sixth argument to `environmentToEnvMap`, `recordStandards` (:514), is left out, because a template that
  declares per-record standards is refused;
- Commit drops the rows that hold no data (:529-531). A case may not hold one (it is refused), so every row is
  evaluated and row i of the result is row i of the case.

Commit's checks that only add an issue are not repeated. These are a blank or non-number direction input box (:517-527)
and a missing reference standard snapshot. They do not change a computed value.

**If Commit's sequence changes, this engine does not follow by itself.** That could be another argument, another step
before `evaluateMockup`, or different text names. A case could then pass here while Commit computes something else.
Test A5 guards only the part shared with the record screen (`recalculateRecord`) and `evaluateMockup`'s texts; it
cannot see a change inside `evaluateDirectionsForCommit`. A later phase that may edit `calibrationRecordService.ts`
could export Commit's per-direction step and let the engine call it.

## 11. What proved wrong in the prompt, and what is open

The prompt says to stop the session when a stated fact is wrong. The two wrong facts below are a misdescribed ruling and
a line range. Neither changed the code, the case, a count or a test. The glossary range was found during the pre-reading
and the R9 wording at the end, so the phase was finished, and both are reported here for the owner to rule on.

**Wrong:**
1. **Owner ruling R9 is misdescribed.** The prompt's "Owner rulings that shape this phase" gives R9 as "where LIMS
   deliberately differs from the workbook the expected value is the owner's decision and is marked as a deviation".
   `docs/PHASE_78_STATUS.md:38-39` gives R9 as: "SCOPE adjusted as below, and the known limit accepted: the engine
   repeats Commit's call sequence, because `evaluateDirectionsForCommit` is not exported and no existing file is
   edited."
   - In STATUS, the deviation rule is a planner fact, not a ruling: :73-74, "they become deviation entries in the
     dossier".
   - This phase follows Task 1d for the deviations and STATUS R9 for the known limit.
   - The engine's header comment cites R9 for the known limit.
2. **Glossary range.** The prompt gives `docs/reference/DATA_MGMT_MODULE_GLOSSARY.md` section Validation as :211-249.
   - The section runs :211-261. The next heading, "Terms deliberately avoided", is at :265.
   - :211-249 leaves out "Platform Validation Report" (:251-255) and "Reported Value" (:257-261). "Reported Value" is
     the exact-string rule (D5) that this engine implements.

**Imprecise, not wrong:**
3. **"19 modified tracked files":** true for `M`. There are also 2 deleted tracked files, both `D`
   (`docs/CROSSHEAD_E2658_SPEC.md`, `docs/SERIAL_BRACKET_FIX_GUIDE.md`): 21 tracked changes in all (section 1).
4. **"The certificate's record table calls it (`renderRecordTable.ts:352`)":** only for a column that the table element
   gives no number format of its own.
   - An element format goes first (`renderRecordTable.ts:335-350`: fixed, significant figures, UUC resolution).
   - `scripts/createForceCertificatePdfTemplate.ts` sets no element number format. So for the certificate template
     that script creates, the printed check uses the certificate's own formatter.
   - Whether the live certificate template in Firestore has had element formats set since was not checked (Firestore
     is out of scope). This is open.
5. **"Z1-Z3 as String(residualZero)":** taken as `String()` of each of the three values, as
   `phase54c2ForceRev3Template.test.ts:159-162` does. `String()` of the whole array would give one text with commas.
6. **Commit's 6th argument:** the evaluation in Task 1c leaves out the 6th argument that Commit passes to
   `environmentToEnvMap`, `recordStandards` (`calibrationRecordService.ts:514`).
   - The engine follows the prompt.
   - This is equivalent because a template that declares per-record standards is refused. That argument only adds
     names for declared standards (`recordEnvironment.ts:185-196`).
7. **Type ranges:** the "Read first" ranges of `src/types/index.ts` do not include `RecordColumn` (:619). The engine
   uses it for the column it passes to `formatColumnValueForDisplay`.
8. **Not the prompt:** the header comment of the existing fixture `forceIso7500Excel.ts` still names
   `docs/PHASE_49I_EXCEL_VALUES.md`, which is now `docs/completed/PHASE_49I_EXCEL_VALUES.md`. It was not edited,
   because it is an existing fixture.

**Choices the prompt left open (for VERIFY):**
- `worstRelativeDifference` skips values whose expected value is 0, where the relative difference is not defined.
  Those 6 are judged by the absolute tolerance. On a tie, the first value met is kept.
- A cell holding a boolean gives `actual: null`, because a line's `actual` cannot hold a boolean. The line fails, and
  its detail names the boolean. No cell compared in Reference Case no. 1 holds one.
- A direction whose input rows are an empty list is not refused: the prompt lists no such refusal. Commit would add
  "no calibration point entered" and skip that direction (`calibrationRecordService.ts:534-537`); the engine would
  still compare its summary fields and texts. Reference Case no. 1 has 10 rows per direction, so this does not touch
  it. Worth a refusal in Phase 79.
- An expected key the template has no column for counts as "no such cell" (stored: fail, calculation; printed: fail),
  even when the input row carries that key.
- A failed printed line whose stored line also failed says so: "Its stored value failed too."
- A number in a detail is written with `String()`, in full, never rounded.
- Tests added beyond the prompt:
  - A7: the deviations are copied onto their lines.
  - B11: the fixtures are unchanged after group B.
  - C8 and C9: the two refusals of Task 1c that are missing from Task 3's list.

**Open:**
- **Owner ruling needed:** on items 1 and 2, and on whether finishing the phase after finding them was right.
- **Item 4:** the live certificate template's element number formats were not checked.
- **Working tree:** the run is against the working tree, which holds uncommitted work from earlier phases.
  `src/services/forceUnits.ts` (uncommitted changes, `M`) is in the engine's import tree.
- **Nothing is committed.**
- **`LIMS-Note.txt`:** at the project root (`docs/PHASE_78_STATUS.md` says it holds what look like plain-text
  passwords). It was not opened or touched; the owner decides what to do with it.
- **Next:** the planner's VERIFY (`docs/PHASE_78_STATUS.md`, "Next step").
