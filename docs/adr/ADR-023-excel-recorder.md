# ADR-023: Excel Recorder — offline data recording in an exported Excel file, imported back into the Draft

Date: 2026-12-09
Status: Accepted

Rulings cited as X1-X22, A1-A3, B1-B8, C1-C5, D1-D5, E1-E3 and F1-F5 are the owner's rulings of the Phase 95
series, recorded in the series status file (`docs/PHASE_95D2_STATUS.md` at the time of writing). "Planner
decision" means a decision the phase planner stated to the owner and the owner agreed, recorded in the same file.
Rulings A1-A3 are owner rulings for Phase 95A; code is cited by file and line, never by a letter. The owner's
rulings D1-D5 are always written "ruling D1" ... "ruling D5"; a bare D1-D7 is a decision of this ADR.

## Context

The owner's goal for the series: when a technician is on site and cannot reach LIMS, the technician uses an Excel
file exported from the record as a back-up data recorder — export, record the values in Excel, import into LIMS
when it can be reached. On import the values go into the places the record's Recorder provides and LIMS does the
calculation. The import must be refused when the Recorder Template version is not compatible or the Job data do
not match the exported file.

The Excel Recorder is used ONLY when LIMS cannot be reached at the site. Recording directly in LIMS stays the normal
method (F2).

It was built in Phases 95A-95D2, each in its own chat (X22; 95D split into 95D1 and 95D2 by ruling D1): 95A form code and
revision per Recorder Template, 95B the export, 95C reading the file and the import checks, 95D1 the save service
and its Storage rule, 95D2 the import screen. The Storage rule for the stored files was deployed to the live site
on 2026-12-09. The technicians' procedure is `docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md` (F1).

## Decision

### D1 — Where, who and on what

- Export and import are done only on the record page of one item; the record must exist (opening the record page
  creates the Draft). There is no export from Job Details and no "export every item of a Job" (X1).
- One Excel file per item, that is per record (X2).
- Only a Draft can be exported or imported.
- Permission: whoever may edit a Draft may export and import; there is no new permission key (X19).
- Devices on site: Excel on Windows or Mac, and Excel on a tablet or phone. Not Google Sheets; not paper first
  (X5). The owner tests the file on Excel for Windows, iPad/iPhone and Android (B4).

Source: X1, X2, X5, X19, B4; `src/services/calibrationRecordService.ts:1721-1736` (export refused unless the record
is a Draft); `src/services/excelRecorder/excelRecorderImportCheck.ts:54-56` (`RECORD_NOT_DRAFT`).

### D2 — The file

- Format `LIMS-EXCEL-RECORDER`, format version 1. Sheet names Record, Data, Lists and `_meta`. One sheet per
  direction; general data on the first sheet ("Data" sheet for a template without directions) (B5).
- Content asked by the owner: company header and related data; the Job the file was exported from; the item
  calibrated; entry boxes for the record inputs (preliminary checklist), the machine's resolution and unit (typed on
  site), environmental conditions, the data of the template, a Remark box, the operator's name.
- Header: company data from Settings (X13) and the form code / revision of the record's pinned template version.
  Form code and revision are set per Recorder Template in the Builder, as a Cosmetic template change (X17); they are
  optional, with no Verify warning and no publish block (A1); two fields only, no effective date (A2); the revision
  is free text (A3). When they are not set the header cells are blank and Export is still allowed (B3). No company
  logo (B6).
- Labels in English (the template's own names) with Thai filling hints (X20).
- Input cells are text cells: what is typed is kept exactly (10.50 stays 10.50); bad numbers are caught at import
  (B1).
- Every other cell is locked. The sheets are protected without a password: the import check (D4) is the real gate,
  because an Excel sheet password is easy to remove (X6; planner decision 95B).
- Standards (row standards, temperature instrument, per-record standards such as the stopwatch) are picked from
  dropdowns, listed from Equipment Control at export and checked again at import (X7).
- A template that allows adding rows gets 20 spare blank rows in each grid; blank rows are dropped at import (X15,
  X18).
- Grid header rows are frozen only when the header row is at most row 12; a direction sheet with many inputs
  above its grid is not frozen, to keep room to scroll on a phone (B7).
- Not in the file: formula columns, summary fields, text blocks.
- Operator: the assigned staff from the Job are printed, and a Performed by box takes the name(s) of who actually
  did the work (X14).
- Remark: a template without directions has one record Remark box (X10). A template with directions has the
  direction's own remark box, and only when the certificate prints REMARK, as on the screen; a template with
  directions whose certificate does not print REMARK has no Remark box in the file (E1, closing open point 8).
- The hidden `_meta` sheet carries the export id, the record, Job, item and template ids, the template version, the
  Draft fingerprint (D3) and the cell map by which the import reads the file.

Source: series goal; X6, X7, X10, X13, X14, X15, X17, X18, X20, A1-A3, B1, B3, B5, B6, B7, E1; planner decision 95B
(protection without a password; cell map in `_meta`);
`src/services/excelRecorder/excelRecorderWorkbook.ts:51-60` (format, version, 32767 characters per cell, 20 spare
rows, sheet names) and `:66` (`MAX_FROZEN_ROW = 12`).

### D3 — Export

- Export Excel first saves the Draft (the same save Commit does), then builds the file from what was saved, so the
  file carries the Draft's current values (B2, X21).
- The export record `excelExport` is written on the Draft: export id, time, user, template version, Draft
  fingerprint and format version. It is written only while the record is a Draft, holds the latest export only
  (each export replaces it), and the transaction writes `excelExport` and nothing else. The file is handed out only
  after its export record is written.
- The Draft fingerprint is a SHA-256 (64 uppercase hexadecimal characters) of the normalised Draft content, in
  which trailing blank rows, blank against absent, and formula cells are ignored. It is the basis of the X3 check
  (D4).

Source: B2, X21; planner decision 95B (fingerprint); `src/pages/RecordEntryPage.tsx:1184` (handler comment);
`src/types/index.ts:1579` and `:1595-1607` (`ExcelExportInfo`); `src/services/calibrationRecordService.ts:1721`
and `:1735`; `src/services/excelRecorder/draftFingerprint.ts:166` (`draftFingerprint(template, record)`).

### D4 — Checks at import

Any problem refuses the WHOLE file, and every bad cell is listed with its sheet, cell and reason (C3). Nothing is
saved before the user saves an accepted file (D7).

| Code | When | Ruling |
|---|---|---|
| **Reading the file** | | |
| `NOT_XLSX` | The bytes are not a workbook that can be loaded | X6 |
| `NO_META_SHEET` | No `_meta` sheet: not an Excel Recorder file | X6 |
| `META_KEY_MISSING` | A required `_meta` key is missing | X6 |
| `META_KEY_DUPLICATE` | A `_meta` key is there twice | X6 |
| `WRONG_FORMAT` | The format is not LIMS-EXCEL-RECORDER | X6 |
| `WRONG_FORMAT_VERSION` | The format version is not "1" | X6 |
| `BAD_META_JSON` | The context, cell map or lists in `_meta` are not valid or not the expected shape | X6 |
| `SHEET_MISSING` | A sheet the cell map names, or the Lists sheet, is not in the file | X6 |
| `BAD_CELL_ADDRESS` | A cell address in the cell map is not valid | X6 |
| `BAD_LIST_RANGE` | A list range is not valid, or is not one of the `_meta` lists' ranges | X6 |
| `CELL_VALUE` | A cell holds a formula, a date, a true/false, an error value or another non-text value | C3, B1 |
| `LABEL_NOT_IN_LIST` | A dropdown cell holds a label that is not in its list | C3, X7 |
| **Checking against LIMS** | | |
| `RECORD_NOT_DRAFT` | The record is no longer a Draft | X21; D1 of this ADR (Draft only) |
| `WRONG_RECORD` | The file's record, Job, item or template id is not this record's | X2 |
| `TEMPLATE_VERSION_MISMATCH` | The file's template version is not the record's pinned version | Series goal |
| `NOT_LATEST_EXPORT` | The Draft has no export, or the file is not its latest export | X12 |
| `ALREADY_IMPORTED` | This export was already imported | X12 |
| `DRAFT_CHANGED` | The Draft was changed in LIMS since the export | X3 |
| `JOB_ITEM_NOT_FOUND` | The Job, or the Job item, is not found | X11 |
| `JOB_ITEM_CHANGED` | The Job or Job item was changed in LIMS since the export | X11, C1, C2 |
| `VALUE_NOT_NUMBER` | A number cell holds something that is not a number | C3, B1 |
| `VALUE_NOT_ALLOWED` | A value not allowed now: a pick not in its list, a Yes/No that is neither | C3, X7 |
| `VALUE_BAD_DATE` | The calibration date is not yyyy-mm-dd of a real date | C3, X16 |
| `VALUE_UNCLEAR` | A grid cell the record page would not store as typed | C3; planner decision 95C |
| `CELL_MAP_MISMATCH` | The file's cell map does not match the pinned template (file damaged) | X6 |
| `REPORT_UNIT_CLEARED` | The Reporting unit is blank in the file while the Draft has one | C5 |
| `PERFORMED_BY_BLANK` | Performed by is blank | C4, X14 |
| `CALIBRATION_DATE_BLANK` | The calibration date is blank | C4, X16 |

- X3: the Draft fingerprint at import is compared with the one stored at export; any change of the Draft in LIMS
  after the export refuses the file (`DRAFT_CHANGED`) and the user exports again.
- X11 with the C1 / C2 split: descriptive Job / item data changed in LIMS after the export (serial number, model,
  customer, ...) refuse the file, naming the fields that differ. This includes the Job item's resolution, unit and
  calibration date (C1). Changes that do NOT refuse: the item's certificate number, the Job's assigned staff, the
  customer contact, email and phone (C2).
- X12: only the latest export of a record can be imported, and the same export can never be imported twice; each
  file carries its own export id.
- C4: a blank Performed by or a blank calibration date refuses the file.
- C5: the record-level Reporting unit cannot be cleared through the Draft save, so a file whose Reporting unit is
  blank while the Draft has one is refused.
- Grid cells are read as the record page would store them: `123` typed in a text column is stored as the number
  123, and a text the page would turn into another value (`1-2`, `5%`, `1,000`, `12/08/2026`, `$5`, only spaces) is
  refused as `VALUE_UNCLEAR` (open point 12).
- Dates are typed as text yyyy-mm-dd. A cell formatted as an Excel date is refused (`CELL_VALUE`).

Source: C1-C5, X3, X6, X7, X11, X12, X14, X16, series goal; planner decision 95C (grid cells stored as the page
would store them); open point 12; `src/services/excelRecorder/excelRecorderReader.ts:30-54` (read codes);
`src/services/excelRecorder/excelRecorderImportCheck.ts:54-86` (import codes) and `:364`
(`checkExcelRecorderImport`); `src/services/excelRecorder/draftFingerprint.ts:166`.

### D5 — Differences to confirm

- The calibration date is typed in the file. If it differs from the Job item, the import shows the difference and
  the user confirms an update of the Job item (X16).
- Template without directions: the UUC resolution and unit are typed in the file. If they differ from the Job item,
  the import shows the difference and the user confirms an update of the Job item (X9). A BLANK resolution or unit in
  the file means "not typed": it is not a difference and the Job item value is kept (ruling D3).
- Every difference must be confirmed; not confirming ALL of them cancels the whole import (ruling D2).
- Confirmed changes are written to the Job item, with a Job log entry recording that they came from the import (X9).
- No new resolution / unit field on the record (X9).

Source: X9, X16, ruling D2, ruling D3; `src/types/index.ts:1610-1615` (`ExcelImportJobItemChange`: calibrationDate,
uucResolution, uucUnit); `src/services/excelRecorder/excelRecorderImportService.ts:412` (Job log action
`excelImport.jobItemUpdated`).

### D6 — Save

- The original file is stored at `records/{recordId}/excelImports/{SHA-256}` with its SHA-256, as the laboratory's
  original observations (X4). It can never be overwritten or deleted, by anyone, Admin included (ruling D4). The Storage rule
  allows read when signed in, and create only while the record exists and is a Draft, for an .xlsx file of 1 byte to
  10 MiB whose name is its 64-character uppercase SHA-256, equal to the file's own SHA-256 metadata; update and
  delete are never allowed.
- One transaction writes the Draft content, replaced whole by the file's values (X21), the import entry on the
  record, and the confirmed Job item changes (D5). The checks of D4 run again inside that transaction (planner
  decision 95D1).
- Every import is kept as an entry in the record's import list, oldest first, not only the latest (ruling D5). The list is
  written only while the record is a Draft and is never copied to a revision.
- Performed by and the record Remark are kept on the import entry, trimmed of outer spaces, not in the Draft content
  (planner decisions 95C and 95D1).
- A file uploaded before a save that then fails stays in Storage, referenced by nothing (ruling D4). A retry with the same
  bytes reuses it; a different file at the same path is refused ("It cannot be replaced").
- After the import the record stays a Draft: the technician checks the results in LIMS and commits as usual (X8). The
  commit's own checks are unchanged (open point 6).

Source: X4, X8, X21, ruling D4, ruling D5; planner decisions 95C and 95D1; open point 6;
`src/services/excelRecorder/excelRecorderImportService.ts:40` (10 MiB), `:50-51` (path), `:165`
(`prepareExcelImport`), `:209-230` (`storeOriginalFile`), `:261` (`saveExcelImport`), `:336` (one transaction);
`storage.rules:155-170`; `src/types/index.ts:1586` (`excelImports`) and `:1622-1635` (`ExcelImportInfo`).

### D7 — Screen

- Import Excel sits beside Export Excel on the record page. It is disabled until the Draft has an export, with the
  title "Export first: only a file exported from this record can be imported."
- Import Excel opens an overlay that warns that the import replaces the whole Draft. Nothing is saved before Save
  import. Autosave is held off while the overlay is open.
- A refusal shows the English message and, for a fixed list of commonly confusing codes, a Thai hint line (E2).
- An "Excel imports" list on the record page shows every import, for every record status, with Performed by, the
  Remark, the SHA-256 and a Download button for the stored original (X4).

Source: X4, E2; planner decisions 95D2; `src/pages/RecordEntryPage.tsx:2013` (Export Excel), `:2039` (disabled
title), `:2044` (Import Excel), `:1990` (import list); `src/modules/recorder/components/ExcelImportModal.tsx:41-58`
(Thai hints); `src/modules/recorder/components/ExcelImportList.tsx:51-53` (Performed by, Remark), `:72-75`
(Download), `:89` (heading "Excel imports").

## Consequences

Positive:

- Work on site can go on without a network connection (F2).
- The original observations are kept with their SHA-256 and can be downloaded from the record page (ISO/IEC
  17025:2017 7.5; X4, D6).
- A stale or foreign file cannot overwrite a Draft: it must be the latest export of this record, never imported
  before, with the Draft and the Job data unchanged since the export (D4).

Negative and accepted:

- Sheet protection is not security: anyone can unprotect a sheet. The import check is the control (X6).
- A refused file is not stored by LIMS. The QMS procedure keeps it in the laboratory's quality records outside LIMS
  (F3, F5).
- The Reporting unit cannot be cleared through an import (C5).
- Stored originals cannot be deleted, even a file imported by mistake (ruling D4).
- The stored original files are not named by the backup code (`src/services/backupExportService.ts` and
  `src/services/driveBackupService.ts` do not mention `excelImports` or `excelExport`): as far as known they are not
  in any in-app backup.
- `excelExport` and `excelImports` are not copied to a revision (`src/types/index.ts:1575-1586`).
- Save import was not exercised on the live site before release: the live check (E3, owner choice) stopped at
  Check file. The first real import is the first live save (open point 14).
- The overlay shows the cell twice in some messages (open point 13; cosmetic).

## Open questions

1. **First live save** (open point 14). Save import, the Storage upload under the new rule, the Draft replace, the
   Job item and Job log write, the reload after it, the "Excel imports" list with Download and `ALREADY_IMPORTED`
   were not exercised on the live site. Watch the first real import.
2. **Cell shown twice** (open point 13). The overlay prefixes the sheet and cell to messages that already begin with
   them. Cosmetic; owner choice: fix with the next small change to this screen.

## Revisit when

- A new kind of input is added to Recorder Templates → the cell map and `ExcelInputTarget` must cover it.
- The file format changes → raise the format version (`EXCEL_RECORDER_FORMAT_VERSION`).
- Google Sheets or another application is wanted on site → revisit D1 and D2.
