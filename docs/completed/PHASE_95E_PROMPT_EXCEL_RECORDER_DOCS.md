# Phase 95E — Docs: ADR-023 Excel Recorder, QMS procedure, glossary

## Model and effort
**Claude Opus 5.5 · Effort: High**
Docs only; no code changes. The hard part is fidelity: about fifty owner rulings (X1-X22, A1-A3, B1-B8, C1-C5,
D1-D5, E1-E3, F1-F5) become text that goes into the laboratory's quality documents, and one misstated ruling is a
wrong procedure an auditor will read. Every sentence must trace to a ruling or a code anchor listed here. Stop (do not
work around) if any anchor in Task 1 does not say what this prompt says, if a file's md5 differs from the table, or if
a ruling in the STATUS file contradicts this prompt.

## Context for a fresh session
- Series status, every owner ruling and the open points: `docs/PHASE_95D2_STATUS.md` (read it whole; it is the content
  source together with this prompt). Do NOT edit it.
- ADR style to follow: `docs/adr/ADR-022-template-verification.md` (headings: Context; Decision with D1..Dn, each
  ending with a "Source:" line; Consequences with "Positive" / "Negative and accepted"; Open questions; Revisit when).
- QMS draft style to follow: `docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md` (plain language, "Draft procedure for
  the quality manual", clause table, responsibility table, records table, limitations table with Status).
- No earlier ADR covers the Excel Recorder. The highest ADR is 022 (`docs/adr/README.md` last table row).

Files, as read by the planner on 2026-12-09 (all LF, 0 CR, no BOM):

| File | Lines | md5 |
|---|---|---|
| docs/adr/README.md | 39 | fa0706afb512ce74f84486ee1f98ee7e |
| docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md | 275 | 7fbc590931491727d0ac60df01623a29 |
| docs/reference/DATA_MGMT_MODULE_GLOSSARY.md | 352 | f2c5a57b1595b630f778837ec2db1efb |

Not present (to be created): `docs/adr/ADR-023-excel-recorder.md`, `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md`.

### Owner rulings for 95E (2026-12-09, choices) — not yet in the STATUS file; they bind this phase
- **F1** The QMS text is a NEW separate document for technicians (`docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md`),
  plus short cross-references in the validation procedure.
- **F2** The Excel Recorder is used ONLY when LIMS cannot be reached at the site. Recording directly in LIMS stays the
  normal method.
- **F3** A file REFUSED at import because LIMS changed after the export (Draft changed, Job / Job item changed, not
  the latest export, wrong record, template version): the technician exports a new file from the record page, copies
  the values from the refused file into it, and imports the new file. The refused file is kept in the laboratory's
  quality records OUTSIDE LIMS, as original observations (it is not stored by LIMS).
- **F4** Hosting deploy of the series is done after 95E closes, in the planner chat. Not part of this prompt.
- **F5** A file refused for a bad value that can be corrected in the same file (e.g. "1,000" in a number cell, Performed
  by blank, a date not typed as yyyy-mm-dd): BEFORE correcting, the technician saves a copy of the file as it was
  (Save As) and keeps that copy in the quality records outside LIMS; then corrects and imports. LIMS stores only the
  file actually imported.
- Note: the "(F4)" inside the STATUS file's "Planner decisions for 95C" is an older label from 95C planning, not ruling F4.

### Code anchors (planner-read 2026-12-09, HEAD 53b74df + uncommitted 95A-95D2 work; checked again in Task 1)
- A1 `src/services/excelRecorder/excelRecorderWorkbook.ts:51-60`: `EXCEL_RECORDER_FORMAT = 'LIMS-EXCEL-RECORDER'`,
  `EXCEL_RECORDER_FORMAT_VERSION = 1`, `MAX_CELL_CHARS = 32767`, `SPARE_ROW_COUNT = 20`, sheets 'Record', 'Data',
  'Lists', '_meta'; `:66` `MAX_FROZEN_ROW = 12` (B7).
- A2 `src/services/excelRecorder/excelRecorderReader.ts:30-54`: read problem codes NOT_XLSX, NO_META_SHEET,
  META_KEY_MISSING, META_KEY_DUPLICATE, WRONG_FORMAT, WRONG_FORMAT_VERSION, BAD_META_JSON, SHEET_MISSING,
  BAD_CELL_ADDRESS, BAD_LIST_RANGE, CELL_VALUE, LABEL_NOT_IN_LIST.
- A3 `src/services/excelRecorder/excelRecorderImportCheck.ts:54-86`: import problem codes RECORD_NOT_DRAFT,
  WRONG_RECORD, TEMPLATE_VERSION_MISMATCH, NOT_LATEST_EXPORT, ALREADY_IMPORTED, DRAFT_CHANGED, JOB_ITEM_NOT_FOUND,
  JOB_ITEM_CHANGED, VALUE_NOT_NUMBER, VALUE_NOT_ALLOWED, VALUE_BAD_DATE, VALUE_UNCLEAR, CELL_MAP_MISMATCH,
  REPORT_UNIT_CLEARED, PERFORMED_BY_BLANK, CALIBRATION_DATE_BLANK; `:364` `checkExcelRecorderImport`.
- A4 `src/services/excelRecorder/draftFingerprint.ts:166` `draftFingerprint(template, record)`.
- A5 `src/services/excelRecorder/excelRecorderImportService.ts`: `:40` `EXCEL_IMPORT_MAX_BYTES = 10 * 1024 * 1024`;
  `:50-51` path `records/${recordId}/excelImports/${sha256}`; `:209-230` `storeOriginalFile` (a same-path file with the
  same SHA-256 and size is reused; a different one is refused, "It cannot be replaced (D4)"); `:165`
  `prepareExcelImport`, `:261` `saveExcelImport`; `:336` one `runTransaction`; `:412` jobLogs action
  `'excelImport.jobItemUpdated'`.
- A6 `storage.rules:155-170`: `match /records/{recordId}/excelImports/{sha256}`: read when signed in; create only when
  the record exists and is 'draft', 1 B to 10 MiB, contentType xlsx, name = 64 uppercase hex = metadata sha256;
  `allow update, delete: if false`. Deployed live 2026-12-09 (STATUS, 95D2 Done-when 3).
- A7 `src/types/index.ts`: `:1579` `excelExport?: ExcelExportInfo`; `:1586` `excelImports?: ExcelImportInfo[]`
  (comment: every import, oldest first; written only while Draft; never copied to a revision); `:1595-1607`
  `ExcelExportInfo`; `:1610-1615` `ExcelImportJobItemChange` (field calibrationDate | uucResolution | uucUnit);
  `:1622` `ExcelImportInfo` (exportId, importedAt, importedBy, importedByName, fileName, storagePath, sha256, bytes,
  templateVersion, performedBy, recordRemark, jobItemChanges) — end line unverified, confirm.
- A8 `src/services/calibrationRecordService.ts:1721` `recordExcelExport`; `:1735` the transaction writes
  `{ excelExport: info }` only.
- A9 `src/pages/RecordEntryPage.tsx`: `:1184` Export Excel handler comment (saves the Draft first, B2); `:2013` label
  'Export Excel'; `:2039` disabled title 'Export first: only a file exported from this record can be imported.';
  `:2044` 'Import Excel'; `:1990` `<ExcelImportList imports={record.excelImports} />`.
- A10 `src/modules/recorder/components/ExcelImportModal.tsx:41-58` THAI_HINTS (E2), e.g. VALUE_NOT_NUMBER
  'ช่องนี้ต้องเป็นตัวเลข'.
- A11 `src/modules/recorder/components/ExcelImportList.tsx`: `:51-53` Performed by / Remark; `:72-75` Download;
  `:89` heading 'Excel imports'.
- A12 Under `src/` (tests excluded) only six files mention `excelImports` or `excelExport`: RecordEntryPage.tsx,
  calibrationRecordService.ts, draftFingerprint.ts, excelRecorderImportCheck.ts, excelRecorderImportService.ts,
  types/index.ts. So `src/services/backupExportService.ts` and `src/services/driveBackupService.ts` do not name them
  (whether the stored original files are in any backup: not built, as far as this grep shows).

The problem: the Excel Recorder (Phases 95A-95D2) is built and its Storage rule is live, but no ADR records its
decisions, the laboratory has no written procedure for technicians, the validation procedure does not mention this
data transfer, and the glossary has none of its terms.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified) and RULE 9 (markdown in docs/)
  - docs/PHASE_95E_PROMPT_EXCEL_RECORDER_DOCS.md — this file (rulings F1-F5 and anchors A1-A12)
  - docs/PHASE_95D2_STATUS.md — whole; the rulings X, A-E, the planner decisions and open points 8, 12, 13, 14
  - docs/adr/ADR-022-template-verification.md lines 1-60 and 239-290 — style only
  - docs/adr/README.md — whole (39 lines)
  - docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md lines 1-58 and 231-275 — style, and the places to edit
  - docs/reference/DATA_MGMT_MODULE_GLOSSARY.md lines 1-12, 172-196, 211-215, 335-352 — style, and the places to edit
  - for Task 1 only: the cited lines of anchors A1-A11, and the grep of A12; nothing more
Do NOT read docs/completed/ or other STATUS files. Do not survey the code base.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status --short | Measure-Object -Line
    git status --short -- . ":(exclude)docs" | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected: branch
feature/trace-ui at 53b74df; `git status --short` 33 lines (the 95A-95D2 work, the series files, the exported test
.xlsx in docs/ and this prompt); outside docs/ 20 lines. Two worktrees: the main folder and
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b (prunable). Do not touch the second.

## BASELINE — not run
This phase changes files in docs/ only. PROJECT_INSTRUCTION "Checks": vitest / tsc run only when a file outside docs/
changes; build only when source or config changes. None does. Say so in the RESULT.

## Task 1 — Gate (nothing else starts until it passes)
1a. md5 (Get-FileHash -Algorithm MD5) of the three files must equal the table in "Context"; the two new files must
    not exist. Any difference -> STOP.
1b. Read ONLY the cited lines of A1-A11 and run the A12 grep (src, *.ts and *.tsx, excluding __tests__). One row per
    anchor in the RESULT: anchor, what it says (short), matches yes/no. Any "no" -> STOP and report. A7's end line:
    report the real one.

## Task 2 — New file docs/adr/ADR-023-excel-recorder.md
Title: "ADR-023: Excel Recorder — offline data recording in an exported Excel file, imported back into the Draft".
Date 2026-12-09, Status Accepted. ADR-022's structure. Every D ends with a "Source:" line naming the rulings and
anchors it rests on. Content, in this order (wording yours, substance exactly this; no decision not listed here):
  Context: the goal of the series in the owner's words (STATUS "Goal of the series"), F2, built in Phases 95A-95D2.
  D1 Where and who: record page only (X1), one file per item = one record (X2), Draft only, permission = who may edit
     a Draft, no new key (X19); devices Excel on Windows/Mac/tablet/phone, not Google Sheets, not paper first (X5, B4).
  D2 The file: format/version and sheets (A1, B5); header = company data from Settings + form code / revision of the
     pinned template version, blank when not set, Export still allowed, no logo (X13, X17, A1-A3, B3, B6); English
     labels with Thai hints (X20); input cells are text cells, typed text kept exactly (B1); every other cell locked,
     protection without a password, so the import check is the real gate (X6); standards picked from dropdowns listed
     from Equipment Control at export, checked again at import (X7); 20 spare rows where rows may be added, blank rows
     dropped at import (X15, X18); frozen header rule (B7); not in the file: formula columns, summary fields, text
     blocks; operator: assigned staff printed + a Performed by box (X14); Remark: template without directions -> one
     record Remark box (X10), template with directions -> the direction's remark box only when the certificate prints
     REMARK (E1, open point 8); the hidden _meta sheet carries exportId, record / Job / item / template ids, template
     version, draft fingerprint and the cell map.
  D3 Export: saves the Draft first, builds the file from what was saved, writes the Draft's current values (B2, X21);
     records `excelExport` on the Draft, latest export only (A7, A8); Draft fingerprint (A4).
  D4 Checks at import, whole file refused on any problem, every bad cell listed (C3); the read codes (A2) and import
     codes (A3) as a table "code — when — ruling"; X3 via the fingerprint; X11 with the C1 / C2 split; X12 (latest
     export only, never twice); C4; C5; grid cells parsed as the record page would store them (VALUE_UNCLEAR, open
     point 12); dates typed as text yyyy-mm-dd (a date-formatted cell is CELL_VALUE).
  D5 Differences to confirm: calibration date (X16) and, for a template without directions, UUC resolution / unit
     (X9); every difference must be confirmed or the whole import is cancelled (D2 ruling); blank resolution / unit =
     not typed (D3 ruling); written to the Job item with a jobLogs entry (A5 :412); no new resolution / unit field on
     the record (X9).
  D6 Save: original stored at the A5/A6 path with its SHA-256, never overwritten or deleted, Admin included (X4, D4
     ruling, A6); one transaction for the Draft content (replaced whole, X21), the `excelImports` entry (every import
     kept, D5 ruling, A7) and the Job item changes; Performed by and the record Remark kept on the import entry,
     trimmed, not in the Draft content; a file uploaded before a failed save stays unreferenced and a retry of the
     same bytes reuses it (A5 :209-230); the record stays Draft, results checked and committed as usual, the commit's
     own checks unchanged (X8, open point 6).
  D7 Screen: Import Excel beside Export Excel, disabled until an export exists (A9); overlay with the "replaces the
     whole Draft" warning, nothing saved before Save import; autosave held while open; English message + Thai hint
     for the listed codes (E2, A10); "Excel imports" list for every record status with Performed by, Remark, SHA-256,
     Download (X4, A11).
  Consequences — Positive: site work without network; original observations kept with SHA-256 (ISO/IEC 17025:2017
  7.5); stale or foreign files cannot overwrite a Draft. Negative and accepted: sheet protection is not security
  (X6); a refused file is not stored by LIMS — the QMS procedure keeps it (F3, F5); the Reporting unit cannot be
  cleared through an import (C5); stored originals cannot be deleted, even a file imported by mistake (D4); the
  stored originals are not named by the backup code (A12); `excelExport` / `excelImports` are not copied to a
  revision (A7 comment); Save import was not exercised on the live site before release — the first real import is
  the first live save (open point 14); the overlay shows the cell twice in some messages (open point 13, cosmetic).
  Open questions: open points 13 and 14 only. Revisit when: a new kind of input is added to Recorder Templates (the
  cell map and `ExcelInputTarget` must cover it); the file format changes (formatVersion); Google Sheets or another
  app is wanted on site.

## Task 3 — New file docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md
Title "Recording on site with the Excel Recorder", subtitle "Draft procedure for the quality manual — plain language",
date drafted 2026-12-09, supporting decision ADR-023, the same adapt-to-house-style note as the validation procedure.
Plain language for a technician; no code names, file paths or field names except the on-screen labels (Export Excel,
Import Excel, Check file, Save import, Excel imports, Performed by). Sections:
  1 Purpose. 2 Scope: when LIMS cannot be reached at the site (F2); direct recording in LIMS is the normal method; one
    file per item. 3 Requirements addressed (table like the validation procedure): 7.5 (original observations kept,
    with SHA-256), 7.11.6 (data transfer checked by the import checks), 7.11.2 (the import function is part of the
    platform covered by the validation procedure), 8.4 (records, section 6).
  4 Responsibility: technician (anyone who may edit the Draft, X19); the person who commits checks the results as
    usual (X8); Quality Manager maintains this procedure.
  5 Method — 5.1 Before going to site: open the record page of each item, Export Excel, open the file on the device
    to be used, do not change the record in LIMS after exporting (X3, X11; changing it means a new export). 5.2 On
    site: type only in the unlocked cells; numbers without thousands separators; dates as text yyyy-mm-dd; standards
    from the dropdowns; fill Performed by and the calibration date (C4); resolution / unit as read on site; Remark.
    5.3 Back in reach of LIMS: record page, Import Excel, Check file, confirm each difference (all or the import is
    cancelled, D2), Save import, check the calculated results, commit as usual. 5.4 Refused because LIMS changed
    after the export: F3, step by step. 5.5 Refused for a bad value in the file: F5, step by step. 5.6 Refused
    because the file was already imported or is not an Excel Recorder file: do not import it again; ask the Quality
    Manager (state this as "[To be decided by the laboratory]" only if you find no ruling covering it).
  6 Records (table): the imported original file + SHA-256 (in the application, with the record, not deletable); the
    import list on the record; Job item changes in the Job's log; refused files and copies before correction (in the
    laboratory's quality records outside the application, F3/F5) — retention "per the laboratory's retention period".
  7 Known limitations and accepted risks (table, Status column): sheet protection; refused files outside LIMS; first
    live save not exercised before release (open point 14; "Open — watch the first real import"); stored originals
    cannot be deleted; Reporting unit cannot be cleared by an import; stored originals not in the in-app backup as
    far as known (A12; "Open").
  8 Revision: "To be completed by the laboratory in its usual format."

## Task 4 — Targeted edits (no other line changes)
4a. docs/adr/README.md: after the ADR-022 row insert
    | [023](ADR-023-excel-recorder.md) | Excel Recorder: offline recording in an exported Excel file, checked and imported back into the Draft | Accepted |
4b. docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md:
    - line 6 ("Supporting technical decisions: ..."): append " Recording on site in an exported Excel file has its own
      procedure: `QMS_PROCEDURE_EXCEL_RECORDER.md` (ADR-023)."
    - clause table row 7.11.6 (line 39): append to its last cell "; the import of an Excel Recorder file:
      `QMS_PROCEDURE_EXCEL_RECORDER.md`".
    - section 8 table: after row 11 add row 12: the Excel Recorder import (a data transfer into calibration records)
      is checked by the application's automated tests and was exercised on the live site only up to Check file; the
      first real Save import is its first live use (open point 14). Status "Open — watch the first real import".
4c. docs/reference/DATA_MGMT_MODULE_GLOSSARY.md: a new section "## Excel Recorder (ADR-023)" inserted before
    "## Terms deliberately avoided" (with the "---" separator style used there), in the bold-term + definition style
    of the Validation section: Excel Recorder; Excel Recorder file; Export (Excel) and the export record; Export id;
    Draft fingerprint; Import (Excel) and the import entry; Stored original; Check file / Save import; Refusal (name
    the two code lists by ADR-023 D4, do not copy them); Job item difference; Spare rows; Performed by; Record Remark.
    In "Terms deliberately avoided" add two rows: "Excel template" -> Excel Recorder file (bare "template" is
    ambiguous; the Recorder Template is the LIMS definition); "upload" / "sync" for an import -> Import (an import is
    checked and can be refused; nothing is synchronised).

## Task 5 — Final checks
    Get-FileHash -Algorithm MD5 on the five files (two new, three edited)
    CR count = 0 in each (LF only), no BOM
    git status --short | Measure-Object -Line          (expected 39: 33 + 2 new + 3 edited + this RESULT; explain any other number)
    git status --short -- . ":(exclude)docs" | Measure-Object -Line   (expected 20, unchanged)
    git diff --stat -- docs/adr/README.md docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md docs/reference/DATA_MGMT_MODULE_GLOSSARY.md
      (if a file is untracked, show a line count before/after instead)
No vitest, tsc or build (docs only).

## Task 6 — Report
Write docs/PHASE_95E_RESULT.md: pre-work output with HEAD; baseline "not run, docs only"; the Task 1 tables (md5,
anchors with real A7 end line); for each of the five files: path, lines, md5; the three diffs (stat + the inserted
lines verbatim for 4a and 4b); a ruling-coverage table "ruling -> ADR-023 section / QMS section" for X1-X22, A1-A3,
B1-B8, C1-C5, D1-D5, E1-E3, F1-F3, F5 (F4 not applicable); anything in the STATUS file that seemed to contradict this
prompt; the Task 5 output.

## Constraints
  - Touch ONLY: docs/adr/ADR-023-excel-recorder.md (new), docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md (new),
    docs/adr/README.md, docs/reference/QMS_PROCEDURE_LIMS_VALIDATION.md, docs/reference/DATA_MGMT_MODULE_GLOSSARY.md,
    docs/PHASE_95E_RESULT.md (new). Anything else, stop and ask.
  - No code, rules, config or test file is opened for writing. No git commit, no deploy, no delete (the exported test
    .xlsx in docs/ stays).
  - Do NOT edit docs/PHASE_95D2_STATUS.md, other ADRs, or anything in docs/completed/.
  - Do not invent decisions: what is not covered by a ruling or an anchor is written as an open question or as
    "[To be decided by the laboratory: ...]", and listed in the RESULT.
  - English, LF line endings.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. Planner VERIFY of `docs/PHASE_95E_RESULT.md` on disk passes: pre-work as expected; gate all "yes"; only the six
   named files are new or changed (md5 of everything else unchanged); every ruling in the coverage table points to
   real text; F2, F3 and F5 appear in the QMS procedure as the owner chose them.
2. The owner closes 95E. Then, in the same planner chat (F4): the batched hosting deploy of the series, with a
   planner Chrome check on the live site (read only).
