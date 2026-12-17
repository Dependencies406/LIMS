# Phase 95E — RESULT: ADR-023 Excel Recorder, QMS procedure, glossary

Run: 2026-12-09, Claude Code (Claude Opus 5.5). Docs only: no code, rules, config or test file opened for writing; no
commit, no deploy, no delete.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` (expected) |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 53b74df [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` — not touched |
| `git status --short` lines | 33 (expected 33) |
| outside docs/ | 20 (expected 20) |
| node.exe | PID 28220 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 10740 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |

Nothing runs from LIMS-New-Backup: the only vite process runs from `C:\Users\seela\Desktop\LIMS-New\node_modules`. No
file served by the dev server was changed (docs only).

## 2. Baseline — not run, docs only

Only files in docs/ changed. Per PROJECT_INSTRUCTION "Checks", vitest and tsc run only when a file outside docs/
changes, and build only when source or config changes. None did: no vitest, tsc or build.

## 3. Task 1 — Gate (PASSED, before any file was written)

### 1a. md5 and absence

| File | Expected | Found | Lines | CR | BOM | Match |
|---|---|---|---|---|---|---|
| docs/adr/README.md | fa0706afb512ce74f84486ee1f98ee7e | fa0706afb512ce74f84486ee1f98ee7e | 39 | 0 | no | yes |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | 7fbc590931491727d0ac60df01623a29 | 7fbc590931491727d0ac60df01623a29 | 275 | 0 | no | yes |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | f2c5a57b1595b630f778837ec2db1efb | f2c5a57b1595b630f778837ec2db1efb | 352 | 0 | no | yes |

`docs/adr/ADR-023-excel-recorder.md`, `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` and `docs/PHASE_95E_RESULT.md`
did not exist (Test-Path False). The three files are tracked and were clean. Also checked: the prompt's md5
6e9c4fd9830079b3966be5c0ca083195, 260 lines, 0 CR = the STATUS file's record of it.

### 1b. Code anchors

| Anchor | What it says (read) | Matches |
|---|---|---|
| A1 | excelRecorderWorkbook.ts:51-60 `EXCEL_RECORDER_FORMAT = 'LIMS-EXCEL-RECORDER'`, `_FORMAT_VERSION = 1`, `MAX_CELL_CHARS = 32767`, `SPARE_ROW_COUNT = 20` (X15/X18), sheets 'Record', 'Data', 'Lists', '_meta'; :66 `MAX_FROZEN_ROW = 12` | yes |
| A2 | excelRecorderReader.ts:30-54 `ExcelReadProblemCode`: the 12 codes listed, in that order | yes |
| A3 | excelRecorderImportCheck.ts:54-86 `ExcelImportProblemCode`: the 16 codes listed (comments R1-R10, X3, X11/C1/C2, X12, C3, C4, C5); :364 `export async function checkExcelRecorderImport` | yes |
| A4 | draftFingerprint.ts:166 `export async function draftFingerprint(template, record)` | yes |
| A5 | excelRecorderImportService.ts:40 `EXCEL_IMPORT_MAX_BYTES = 10 * 1024 * 1024`; :50-51 `excelImportPathOf` returns `records/${recordId}/excelImports/${sha256}`; :209-230 `storeOriginalFile` (same sha256 + size reused at :221, else `STORED_FILE_MISMATCH` "It cannot be replaced (D4)"); :165 `prepareExcelImport`; :261 `saveExcelImport`; :336 `runTransaction`; :412 `action: 'excelImport.jobItemUpdated'` | yes |
| A6 | storage.rules:155-170 `match /records/{recordId}/excelImports/{sha256}`: read if signed in; create if signed in, record exists and status 'draft', size 1 B-10 MiB, xlsx contentType, name `^[0-9A-F]{64}$` = metadata sha256; `allow update, delete: if false` | yes |
| A7 | types/index.ts:1579 `excelExport?: ExcelExportInfo`; :1586 `excelImports?: ExcelImportInfo[]` with the comment as stated; :1595-1607 `ExcelExportInfo`; :1610-1615 `ExcelImportJobItemChange` (calibrationDate / uucResolution / uucUnit); :1622 `ExcelImportInfo` with the 12 fields listed. **Real end line: 1635** | yes |
| A8 | calibrationRecordService.ts:1721 `async recordExcelExport`; :1735 `transaction.update(recordRef, { excelExport: info })` | yes |
| A9 | RecordEntryPage.tsx:1184 export handler comment (saves the Draft first, B2); :2013 'Export Excel'; :2039 'Export first: only a file exported from this record can be imported.'; :2044 'Import Excel'; :1990 `<ExcelImportList imports={record.excelImports} />` | yes |
| A10 | ExcelImportModal.tsx:41-58 `THAI_HINTS` "Owner ruling E2", e.g. VALUE_NOT_NUMBER 'ช่องนี้ต้องเป็นตัวเลข' (the object continues past :58; not read) | yes |
| A11 | ExcelImportList.tsx:51-53 Performed by / Remark; :72-75 Download button; :89 'Excel imports' | yes |
| A12 | grep (src, *.ts/*.tsx, excluding __tests__) for `excelImports|excelExport`: exactly RecordEntryPage.tsx, calibrationRecordService.ts, draftFingerprint.ts, excelRecorderImportCheck.ts, excelRecorderImportService.ts, types/index.ts. backupExportService.ts and driveBackupService.ts exist, 0 matches | yes |

One extra read for RULE 1: `ExcelInputTarget` (named in the ADR's "Revisit when") exists, excelRecorderImportCheck.ts:48.

## 4. Files

| File | State | Lines | md5 | CR | BOM |
|---|---|---|---|---|---|
| docs/adr/ADR-023-excel-recorder.md | new | 246 | e08a566f3c28d92d148adad90c3b36ff | 0 | no |
| docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md | new | 170 | 88ea08344236f70e134a30d2d66f4725 | 0 | no |
| docs/adr/README.md | edited | 40 | fa3a03a5d8e2463add9d8689c03ab66f | 0 | no |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | edited | 276 | d6e8ac140aee128246b2a997263120b4 | 0 | no |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | edited | 430 | 10d9fde7541a950f08c86ffd2c3a990f | 0 | no |
| docs/PHASE_95E_RESULT.md | new (this file) | see section 9 | see section 9 | 0 | no |

## 5. Diffs

`git diff --stat`:

```
 docs/adr/README.md                              |  1 +
 docs/reference/DATA_MGMT_MODULE_GLOSSARY.md     | 78 +++++++++++++++++++++++++
 docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md |  5 +-
 3 files changed, 82 insertions(+), 2 deletions(-)
```

4a — docs/adr/README.md, inserted after line 35 (the ADR-022 row), as new line 36:

```
| [023](ADR-023-excel-recorder.md) | Excel Recorder: offline recording in an exported Excel file, checked and imported back into the Draft | Accepted |
```

4b — docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md (`git diff -U0`):

```
@@ -6 +6 @@
-Supporting technical decisions: `docs/adr/ADR-018-recorder-template-validation.md` (Tier 1 and the Calculation Trace) and `docs/adr/ADR-022-template-verification.md` (Template Verification)
+Supporting technical decisions: `docs/adr/ADR-018-recorder-template-validation.md` (Tier 1 and the Calculation Trace) and `docs/adr/ADR-022-template-verification.md` (Template Verification) Recording on site in an exported Excel file has its own procedure: `QMS_PROCEDURE_EXCEL_RECORDER.md` (ADR-023).
@@ -39 +39 @@
-| 7.11.6 | Calculations and data transfers shall be checked in an appropriate and systematic manner | Sections 5.2 to 5.5 — Template Verification; the transfer to the printed certificate: section 8 |
+| 7.11.6 | Calculations and data transfers shall be checked in an appropriate and systematic manner | Sections 5.2 to 5.5 — Template Verification; the transfer to the printed certificate: section 8; the import of an Excel Recorder file: `QMS_PROCEDURE_EXCEL_RECORDER.md` |
@@ -271,0 +272 @@
+| 12 | The Excel Recorder import (a data transfer into calibration records, `QMS_PROCEDURE_EXCEL_RECORDER.md`) is checked by the application's automated tests, and was exercised on the live site only up to Check file. The first real Save import is its first live use. | Open — watch the first real import |
```

Line 6: the original line ends without a full stop, so the appended sentence follows ")" directly, exactly as the
prompt's append text gives it. Row 12 also names the new procedure file in its parentheses (one line, nothing else
changed).

4c — docs/reference/DATA_MGMT_MODULE_GLOSSARY.md: 78 lines added, none removed. A new section "## Excel Recorder
(ADR-023)" (13 bold terms: Excel Recorder; Excel Recorder file; Export (Excel) / export record; Export id; Draft
fingerprint; Import (Excel) / import entry; Stored original; Check file / Save import; Refusal; Job item difference;
Spare rows; Performed by; Record Remark) followed by a "---" separator, inserted before "## Terms deliberately
avoided"; two rows appended to that table ("Excel template" -> Excel Recorder file; "upload" / "sync" for an import
-> Import). Refusal names the two code lists by "ADR-023 D4" without copying them.

## 6. Ruling coverage

"QMS" = docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md. "—" = not a technician matter; the ADR text is the record.

| Ruling | ADR-023 | QMS |
|---|---|---|
| X1 record page only | D1 | 2 |
| X2 one file per item | D1; D4 table (WRONG_RECORD) | 2; 5.1 step 2 |
| X3 Draft changed refuses | D3, D4 (DRAFT_CHANGED, bullet X3) | 5.1 step 4; 5.4 |
| X4 original kept with SHA-256, downloadable | D6, D7; Consequences | 3 (7.5); 5.3 step 5; 6 |
| X5 devices | D1 | 2 |
| X6 locked cells, import is the gate | D2; D4 table; Consequences | 7 item 1 |
| X7 standards from dropdowns, checked at import | D2; D4 table | 5.2 step 4 |
| X8 stays Draft, commit as usual | D6; D4 table (RECORD_NOT_DRAFT) | 4; 5.3 step 6 |
| X9 resolution / unit difference, no new field | D5 | 5.2 step 6; 5.3 step 4 |
| X10 Remark | D2 | 5.2 step 7 |
| X11 Job / item data changed refuses | D4 (bullet X11) | 5.1 step 4; 5.4 |
| X12 latest export only, never twice | D4 (bullet X12) | 5.6 |
| X13 header: company data | D2 | — |
| X14 operator + Performed by | D2; D4 table | 5.2 step 5 |
| X15 spare rows, blank rows dropped | D2 | — (glossary "Spare rows") |
| X16 calibration date difference | D4 table; D5 | 5.2 step 5; 5.3 step 4 |
| X17 form code / revision in the Builder | D2 | — |
| X18 20 spare rows | D2 | — |
| X19 permission = edit a Draft | D1 | 4 |
| X20 English labels, Thai hints | D2 | — |
| X21 export writes current values; import replaces the Draft | D3; D6; D4 table | 5.3 step 1 |
| X22 split 95A-95E | Context | — |
| A1 form code optional | D2 | — |
| A2 two fields, no effective date | D2 | — |
| A3 revision free text | D2 | — |
| B1 input cells are text | D2; D4 table | — |
| B2 export saves the Draft first | D3 | 5.1 step 2 |
| B3 blank header cells, Export allowed | D2 | — |
| B4 owner tests on devices | D1 | — |
| B5 sheets | D2 | — |
| B6 no logo | D2 | — |
| B7 frozen header rule | D2 | — |
| B8 vitest exit ruling (95B test runs) | not used: a test-run ruling, no content for these documents | — |
| C1 resolution / unit / date changed in LIMS refuses | D4 (bullet X11 with C1/C2) | 5.1 step 4 ("most changes") |
| C2 changes that do not refuse | D4 (same bullet) | 5.1 step 4 ("most changes") |
| C3 whole file refused, every bad cell listed | D4 (first line, table) | 5.3 step 3 |
| C4 Performed by / date blank refuses | D4 (table, bullet C4) | 5.2 step 5 |
| C5 Reporting unit cannot be cleared | D4 (table, bullet C5); Consequences | 7 item 5 |
| D1 95D split | Context | — |
| D2 confirm all differences or cancel | D5 | 5.3 step 4 |
| D3 blank resolution / unit = not typed | D5 | — |
| D4 stored original never overwritten or deleted | D6; Consequences | 6; 7 item 4 |
| D5 every import kept | D6 | 6 |
| E1 no Remark box when the certificate prints no REMARK | D2 | 5.2 step 7 ("where the file has one") |
| E2 English message + Thai hint | D7 | — |
| E3 live test by the planner | Consequences; Open question 1 | 7 item 3 |
| F1 separate QMS document + cross-references | Context | the document itself; validation procedure line 6, row 7.11.6, section 8 item 12 |
| F2 only when LIMS cannot be reached | Context; Consequences | 2 |
| F3 refused because LIMS changed: new export, copy, keep refused file | Consequences | 5.4; 6; 7 item 2 |
| F5 bad value: Save As copy first, keep it, correct, import | Consequences | 5.5; 6; 7 item 2 |
| F4 | not applicable (hosting deploy after 95E) | — |

## 7. Findings: the prompt against the STATUS file and the code

1. **F3's list in the prompt includes "wrong record".** The prompt's F3 (Context) lists the refusals it covers as
   "Draft changed, Job / Job item changed, not the latest export, wrong record, template version". The STATUS file's F3
   says only "A file refused because LIMS changed after the export". `WRONG_RECORD` (excelRecorderImportCheck.ts:57-58)
   means the file's record / Job / item / template id is not this record's; usually that is the file of another item,
   not a change in LIMS. Applying F3 to it would copy one item's observations into another item's record. This is a
   reading of the ruling's scope, not a fact contradicted by the code, so I did not stop. QMS 5.4 applies F3 to the
   other four causes (template version kept, as the prompt lists it), and the "different record" case is written as
   "[To be decided by the laboratory: ...]". **Owner decision needed.**
2. **Stale statement in the prompt.** Context says the F rulings are "not yet in the STATUS file". The STATUS file
   (written 3 seconds after the prompt, 10:54:33 against 10:54:30) has them at lines 156-164. Their substance is the
   same; no contradiction.
3. **Label collisions.** The prompt uses A1-A12 for code anchors and A1-A3 for owner rulings, and the owner's D1-D5
   share names with ADR sections D1-D7. In ADR-023 code is cited by file:line only, never by a letter, and the
   owner's D rulings are always written "ruling D1" ... "ruling D5" (stated at the top of the ADR).
4. **Two statements beyond the prompt's D list, both from recorded sources:** D3 "the file is handed out only after
   its export record is written" (RecordEntryPage.tsx:1185-1187 comment) and D6 "the checks of D4 run again inside
   that transaction" (planner decision 95D1, agreed; STATUS 95D1 VERIFY). The second backs the Consequence "a stale
   file cannot overwrite a Draft". Remove them if the planner wants the D list exactly.
5. **Backup statement kept narrow.** A12 shows only that the backup code does not name `excelImports` / `excelExport`.
   The ADR and QMS say the stored original *files* are not in an in-app backup "as far as known". Whether the record
   documents (with these fields) are in a backup was not checked in this phase.
6. **A10:** the Thai hint object continues past line 58 (a `.xlsx` hint is defined at :45 but used after :58). Not
   read further; the ADR says "a fixed list of commonly confusing codes" without listing it.

### "[To be decided by the laboratory]" items written (constraint "do not invent decisions")

| Where | Item |
|---|---|
| QMS 5.3 step 4 | What the technician does when a difference should not be applied (the import cannot be saved) |
| QMS 5.4 step 3 | Whether a second person checks the values copied from the refused file into the new file |
| QMS 5.4, last paragraph | The "different record" refusal (finding 1) |
| QMS 5.6 | What the technician does next for an already-imported or non-Excel-Recorder file, and for a refusal because the record is no longer a Draft or the Job / item is not found (no ruling covers these) |

ADR-023 Open questions: open points 13 and 14 only, as the prompt asks.

## 8. Contradictions between the STATUS file and this prompt

None in substance. See findings 1 (scope of F3) and 2 (stale "not yet in the STATUS file").

## 9. Task 5 — final checks

md5, CR and BOM of the five files: section 4 (CR 0 in each, no BOM; all end with LF).

```
git status --short | Measure-Object -Line                          -> 38 before this RESULT was written
git status --short -- . ":(exclude)docs" | Measure-Object -Line    -> 20 (unchanged)
```

git status lines added by this phase (before the RESULT): ` M docs/adr/README.md`,
` M docs/reference/DATA_MGMT_MODULE_GLOSSARY.md`, ` M docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md`,
`?? docs/adr/ADR-023-excel-recorder.md`, `?? docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` (33 + 5 = 38).

After this RESULT: see the closing lines below.

```
git status --short | Measure-Object -Line                          -> 39 (33 + 5 + this RESULT; expected 39)
git status --short -- . ":(exclude)docs" | Measure-Object -Line    -> 20 (expected 20)
```

No vitest, tsc or build (docs only). Nothing committed or deployed. The exported test .xlsx in docs/ is untouched.
