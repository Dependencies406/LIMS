# Phase 95 series status (file renamed after 95E closed) — Excel Recorder (offline export / import)

**State (2026-12-09):** 95D2 CLOSED by the owner (choice "ปิด 95D2 เลย", 2026-12-09 10:4x) after planner VERIFY,
the Storage rules deploy (live = repo) and the planner Chrome check up to Check file (owner choice; Save import first exercised
live by the first real import). Prompt + RESULT moved to docs/completed/ (md5 before = after: prompt
0833f2bdf418cb301370241ea92262cd, RESULT 2d04b8ce4b05cdf0e3c220604725770b); this file renamed from PHASE_95D1_STATUS.md.
Not committed; hosting NOT deployed (batched at the end of the series, V143). Open point 13 recorded (owner choice: fix later).
**95E (2026-12-09 10:4x-11:xx):** INTERROGATE done in the chat "เริ่ม 95E": owner ruled F1-F5 (choices, section "Owner
rulings for 95E") and agreed the five statements (choice). Planner pre-work (read only): feature/trace-ui 53b74df,
`git status --short` 32 before the prompt (20 outside docs/), worktrees main + phase-75 (prunable). Prompt written:
`docs/PHASE_95E_PROMPT_EXCEL_RECORDER_DOCS.md` (Claude Opus 5.5 · High; 260 lines, LF, md5 6e9c4fd9830079b3966be5c0ca083195;
docs only, no vitest/tsc/build; git status 33 with it, 39 expected after).
**95E planner VERIFY (2026-12-10 10:4x, on disk, read only): PASSED on substance, correction needed.** RESULT
`docs/PHASE_95E_RESULT.md` md5 b8fb30841e44dae114a421da3b4cd078 = the owner upload. HEAD 53b74df, feature/trace-ui; files newer
than the prompt: exactly the five named docs + RESULT + this STATUS; md5 / lines = RESULT (ADR-023 246 e08a566f..., QMS_PROCEDURE_
EXCEL_RECORDER 170 88ea0834..., README 40, QMS validation 276, glossary 430), LF; gate 12/12 yes. Planner read the QMS procedure
whole and ADR-023 D6 / Consequences / Open questions / Revisit when. Planner errors found by Claude Code: the prompt put "wrong
record" under F3 (not the owner's ruling; left [To be decided], now F6) and said F1-F5 were not yet in STATUS (stale).
Planner finding: QMS 5.2 step 2 "without ... dashes" reads as "no negative numbers"; the import accepts -0.5
(excelRecorderImportCheck.ts:151) -> F7. git status 38 (not 39): the exported test .xlsx left docs/ after the run; the owner
moved/deleted it himself (owner answer 2026-12-10). Correction prompt written: `docs/PHASE_95E_CORRECTION_QMS_WORDING.md`
(Claude Sonnet 5.5 · High; 94 lines, LF, md5 28d2560acc82729d4d24df48b9749e49; git status 39 with it, 40 expected after).
**95E correction VERIFY PASSED (2026-12-10 11:0x, on disk):** RESULT md5 d767ab1e9ca5a7d0d695747c146bf81d = owner upload;
QMS_PROCEDURE_EXCEL_RECORDER.md 171 lines, LF, md5 2959b899098c355b394f4c2c1cd6990b; diff = the two passages only; git status 40
(20 outside docs/). Claude Code's two unconfirmed points checked by the planner (read only): every non-grid number cell goes
through parseFiniteNumber = Number(trimmed) (excelRecorderImportCheck.ts:235-238; used :540 record inputs, :553 temperature,
:644 grid number columns, :701 direction inputs), so a leading minus is accepted everywhere; `1-2` is refused by
mayBeReadAsDate (no i/j, so not COMPLEX_LIKE).
**95E CLOSED 2026-12-10 by the owner (choice "ปิด 95E เลย").** Prompt, RESULT, correction prompt and correction RESULT moved
to docs/completed/ (md5 before = after: 6e9c4fd9..., b8fb3084..., 28d2560a..., d767ab1e...); this file renamed from
PHASE_95D2_STATUS.md. Owner: no commit now (owner's timing, as series 89-93).
**Series 95 batched hosting deploy DONE (2026-12-11 11:07-11:08):** owner ran `firebase deploy --only hosting` from C:\Users\seela\Desktop\LIMS-New (owner screenshot 11:17: predeploy finished, 24 files in dist, release complete, "Deploy complete!", project scs-lims). Planner on disk (read only): test-results/vitest-report.json 2026-12-11 04:06:42Z, 1721 suites / 6456 tests / 0 failed (success true; a 2026-12-10 04:06Z npm test run before it was followed by nothing); docs/validation-reports/platform-validation-local-2026-12-11T04-06-53-345Z-53b74df8b49a.md (new, untracked); dist 04:07:40Z; .firebase/hosting.ZGlzdA.cache 04:07:48Z (previous 2026-12-07). git status --short 41 (40 + the validation report).
**Planner Chrome check on the live site (2026-12-11 11:2x, read only, nothing clicked that writes):** https://scs-lims.web.app serves assets/index-DNE8p7AV.js + index-BEjF9hdw.css = dist; excelRecorderImportService-DgqZPBT9.js and excelRecorderWorkbook-DDeHVuKD.js return 200. Jobs list 50 jobs. Jobs > Overview shows the Phase 93 dashboard with the Phase 94 TAT section (Average TAT 13 days (1 job), On time 0 of 2, No completed date 46). Record SCS-CAL-26053 S/N 732721: Export Excel and Import Excel buttons present and enabled with their titles, "Last Excel export: 09 Dec 2026, 10:22 by Sila Sobaeam"; old "Unsaved changes found" bar (open point 9) left untouched. No console errors on the record page or Overview. Observation (not a fault of series 95, not fixed): "Jobs per staff member" shows one entry as a raw user id (xBSZKEoWLzWdFLqnUwTcLQdXWQ03, 1 job) instead of a name.
**Next step:** owner decides when to commit series 95 (owner's timing) and whether this STATUS moves to docs/completed/; the next phase starts in a NEW chat. First real Save import on the live site: watch it (open point 14).
**Earlier next step:** batched hosting deploy (F4), in the chat "เริ่ม 95E": owner runs `firebase deploy --only hosting` from
C:\Users\seela\Desktop\LIMS-New (predeploy: npm test, platform validation report, build); then planner Chrome check on the
live site (read only). Last hosting deploy 2026-12-07 (series 89-93), so this deploy carries Phase 94 (committed in 53b74df)
and series 95 (uncommitted). No Firestore rules change; Storage rule already live (95D2).
**Earlier next step:** owner runs the correction in Claude Code (Sonnet 5.5, High), brings `docs/PHASE_95E_CORRECTION_RESULT.md` back to
the chat "เริ่ม 95E" for VERIFY; then 95E closes and the batched hosting deploy follows in that chat (F4).
**Earlier next step:** owner runs the 95E prompt in Claude Code (Opus 5.5, High), then brings `docs/PHASE_95E_RESULT.md` back to
THE SAME chat "เริ่ม 95E" for VERIFY; after closing 95E, the batched hosting deploy of the series in that chat (F4).
**Earlier next step:** owner opens a NEW chat in this Project and types "เริ่ม 95E" (docs: ADR for the Excel Recorder, QMS
procedure note, glossary), then the batched hosting deploy of the series.
**Earlier (2026-12-08):** 95D1 CLOSED. Planner VERIFY passed (on disk): HEAD 53b74df; tracked diff 7 files 277+/6-
(= 95C's 211+/4- plus storage.rules +19, types +35, calibrationRecordService +12/-2: exactly Tasks 1a, 2, 4);
new files = excelRecorderImportService.ts (429 lines) + the two 95D1 tests; 95B/95C files, earlier tests and both
fakes untouched (mtimes); 21 + 5 = 26 new tests, no .skip/.only; storage.rules minus the new block = the original
SHA-256; the service has one runTransaction (reads before writes, 95C check run again inside), no deleteObject, no
updateDraftRecord / updateJob / jobLoggingService. Gate passed alone 21:36:10, before Task 2 (types edited 21:36:32).
Claude Code's final runs 21:44:52-21:51:49 (after the last code change): 350 files / 6414 tests / 0 failed (exit 0),
tsc 0, build 0. First RESULT copy had sections 7-8 as placeholders; filled by Claude Code before this VERIFY.
Prompt + RESULT moved to docs/completed/ (md5 before = after). Not committed, NOT deployed: the new Storage rule
(records/{recordId}/excelImports/{sha256}) must be deployed in 95D2 before its screen can save.
**95D2 (2026-12-08 22:xx):** INTERROGATE done in the chat "เริ่ม 95D2": owner ruled E1-E3 (choices, section
"Owner rulings for 95D2") and agreed the five statements and the planner decisions (choice). Planner pre-work (read only):
feature/trace-ui 53b74df, `git status --short` 24 before the prompt, worktrees main + phase-75 (prunable in the planner
shell); dev server folder not visible from the planner shell. Prompt written: `docs/PHASE_95D2_PROMPT_EXCEL_IMPORT_SCREEN.md`
(Claude Opus 5.5 · High; 246 lines, LF, md5 0833f2bdf418cb301370241ea92262cd; baseline carried if HEAD 53b74df and nothing
outside docs/ is newer than docs/completed/PHASE_95D1_RESULT.md (planner check: empty); build required; git status 25 with it).
**95D2 planner VERIFY PASSED (2026-12-08 22:4x, on disk, read only):** RESULT `docs/PHASE_95D2_RESULT.md` md5
2d04b8ce4b05cdf0e3c220604725770b = the owner upload. HEAD 53b74df, feature/trace-ui; `git status --short` 31 (25 + RESULT +
5 new code/test files); files newer than the prompt (src, rules, config, functions/src): exactly RecordEntryPage.tsx, ExcelImportModal.tsx,
ExcelImportList.tsx and the three phase95d2 tests; storage.rules SHA-256 (LF) still 49260387...; no .skip/.only, no window.alert/confirm/
prompt, no CR; the modal imports the service as `import type` + dynamic import only (build chunk excelRecorderImportService-*.js 29.8 kB);
Thai hint strings present. Order by mtime: last code change 22:27:34, suite reported 22:28:59-22:36:41 (353 / 6456 / 0, exit 0),
dist 22:30:31 (build 0), tsc 0 — counts reported, not re-run by the planner (test-results/vitest-report.json is an older run, 2026-12-07).
Gate 12/12 at 22:23:02 before Task 2 (14 at the end); six mutants each fail a gate test. Planner error found by Claude Code: the
prompt listed four copies of the Draft; EnvironmentBlock is a fifth (keyed now); loadRecord never throws (returns null now).
**95D2 Done-when 3 MET (2026-12-09):** R18 paste 09:36: live Storage rules 158 lines, SHA-256 (LF) 8e6e2aea... = HEAD
(expected). Owner `firebase deploy --only storage` 09:5x: compiled successfully, released, Deploy complete (project scs-lims).
Paste after deploy 10:16: 177 lines, SHA-256 49260387237a035f... = repo storage.rules. Live Storage rules = repo.
**95D2 Done-when 4 — planner Chrome check (2026-12-09 10:1x-10:3x, dev server, owner choice: up to Check file only):**
No test Job exists on the live database (50 Jobs, all customers' work), so the owner chose to stop at Check file (nothing saved,
no stored original, no Job item change). Record: SCS-CAL-26053 item S/N 732721 (Force ISO 7500-1 Rev.3, old Draft, open point 9;
its "Unsaved changes found" bar left untouched). Before export: Import Excel after Export Excel, greyed, title "Export first: ...";
no "Excel imports" list. Export Excel 10:22 (writes excelExport on the Draft; "Last Excel export: 09 Dec 2026, 10:22 by Sila
Sobaeam"); Import Excel then enabled with its normal title. Owner copied the file to docs/ (ExcelRecorder_SCS-CAL-26053_732721_
20261209-1022.xlsx, SHA-256 b515254f...); planner made copies outside the repo with openpyxl. Overlay: accept .xlsx, "Nothing is
saved before Save import". (1) file as exported: refused "Record!B33 — Record!B33: Performed by is blank ..." + Thai hint, Save
greyed; no DRAFT_CHANGED, so opening the page + export keep the fingerprint. (2) Performed by typed, calibration date 2026-11-26:
accepted, "Performed by: ...", difference "Calibration date: Job item 2026-11-25 -> file 2026-11-26" with "Update the Job item",
the warning; Save greyed -> enabled when ticked -> greyed when unticked; a new pick cleared the earlier result. NOT saved.
(3) "1,000" in Tension!A14 (Cal. point): refused VALUE_NOT_NUMBER + "ช่องนี้ต้องเป็นตัวเลข". Cancel: overlay closed, Import Excel
enabled again, "Saved at 10:22" (no new save), no Excel imports list. Tab closed.
NOT exercised live (owner choice): Save import (Storage upload under the new rule, the Draft replace, the Job item + jobLogs write),
the reload after it, the Excel imports list with Download, ALREADY_IMPORTED. The first real import on site is the first live save.
Cosmetic finding (open): the screen prefixes "<sheet>!<cell> — " to messages that already start with "<sheet>!<cell>:", so the
cell shows twice. Leftover: the exported test file in docs/ (untracked) and in the owner's Downloads.
**Earlier next step:** Done-when 3 (owner: R18 paste of the LIVE Storage rules, planner checks SHA-256 8e6e2aea..., then
`firebase deploy --only storage`, paste again = 49260387...), then Done-when 4 (planner Chrome check, E3, on the test item the owner
names); then the owner closes 95D2 (prompt + RESULT to docs/completed/, this file renamed PHASE_95D2_STATUS.md).

## Goal of the series (owner's words, translated)
When a technician is on site and cannot reach LIMS, he uses an Excel file exported from the record as a
back-up data recorder: export -> record values in Excel -> import into LIMS when it can be reached. On import
the values go into the places the record's Recorder provides and LIMS does the calculation. Import must be
refused when the Recorder Template version is not compatible or the Job data do not match the exported file.

Excel content asked by the owner: company header and related data; the Job the file was exported from; the
item calibrated; field-entry boxes for the preliminary checklist (record inputs), machine/equipment
resolution and unit (typed on site), environmental conditions, the data of the template (NO formula
columns), a Remark box; the operator's name.

## Planned phases
| Phase | Work | State |
|---|---|---|
| 95A | Form code / revision per Recorder Template, set in the Builder (X17) | closed 2026-12-08 (`formCode` / `formRevision` on RecorderTemplate, types :1199-1200) |
| 95B | Export: workbook builder (pure code + tests) + Export button on the record page (Draft only) | closed 2026-12-08 (`src/services/excelRecorder/`, `excelExport` on the record, Export Excel button) |
| 95C | Read an exported workbook + compatibility / match checks (pure code + tests) | closed 2026-12-08 (`excelRecorderReader.ts` `readExcelRecorderWorkbook`, `excelRecorderImportCheck.ts` `checkExcelRecorderImport`) |
| 95D1 | Save service: store the original file + SHA-256 (Storage rule), write the Draft, import list on the record, confirmed Job item changes + jobLogs, one transaction; tests (no screen) | closed 2026-12-08 (`excelRecorderImportService.ts` `prepareExcelImport` / `saveExcelImport`, `excelImports` on the record, Storage rule not deployed) |
| 95D2 | Import screen on the record page: prepare / refusals / differences to confirm / save; show imports + download; Storage rules deploy; planner Chrome check | planner VERIFY passed 2026-12-08; closed 2026-12-09 (Import Excel overlay + Excel imports list on the record page; Storage rule deployed, live = repo; Chrome check up to Check file) |
| 95E | Docs: ADR for the Excel Recorder, QMS procedure note, glossary | closed 2026-12-10 (ADR-023, QMS_PROCEDURE_EXCEL_RECORDER.md, glossary section, validation procedure item 12; correction F6/F7) |

Each phase in a NEW chat (PROJECT_INSTRUCTION agreement 1). Numbers are provisional.

## Owner rulings (2026-12-08, choices)
- **X1** Export and import are done ONLY on the record page (the record must exist; opening the record page
  creates the Draft). Not from Job Details. (So no "export every item of a Job" button.)
- **X2** One Excel file per item (= one record).
- **X3** Import is refused when the Draft was changed in LIMS after the export; the user exports again.
- **X4** The imported file is kept in Storage, linked to the record, with its SHA-256 (original observations,
  ISO/IEC 17025:2017 7.5); viewable / downloadable from the record page.
- **X5** Devices on site: Excel on Windows/Mac and Excel on tablet/phone. Not Google Sheets; not paper first.
- **X6** Every cell locked except the input cells, plus a hidden metadata sheet. The import check is the real
  gate (an Excel sheet password is easy to remove).
- **X7** Standards (row standards, temperature instrument, per-record standards such as the stopwatch) are
  picked from dropdowns in Excel, listed from Equipment Control at export, checked again at import.
- **X8** After import the record stays Draft; the technician checks the results in LIMS and commits as usual.
- **X9** Template without directions: if the resolution / unit typed in Excel differ from the Job item, the
  import shows the difference and the user confirms an update of the Job item (recorded as coming from the
  import). No new resolution / unit field on the record.
- **X10** Template without directions: the Excel Remark is kept in the stored file and shown on the record page
  (not printed on the certificate). Template with directions: it goes into that direction's remark as today.
- **X11** Descriptive Job / item data changed in LIMS after the export (serial no., model, customer, ...):
  import refused, naming the fields that differ.
- **X12** Only the latest export of a record can be imported; each file carries a unique export id; the same
  file cannot be imported twice.
- **X13** Header: company data from Settings + form code / revision.
- **X14** Operator: the assigned staff printed from the Job + an input box for the name(s) of who actually did
  the work (kept in the stored file, shown on the record page).
- **X15** Templates that allow adding rows get spare blank rows; blank rows are dropped at import.
- **X16** Calibration date is typed in Excel; if it differs from the Job item, confirm an update of the Job item
  (as X9).
- **X17** Form code / revision is set per Recorder Template in the Builder (counts as a Cosmetic template change).
- **X18** Spare rows: 20 (owner typed answer).
- **X19** Permission: the same as who may edit a Draft; no new permission key.
- **X20** Labels in English (the template's own names) with Thai filling hints.
- **X21** Export fills in the Draft's current values (and the template's pre-inputs); import replaces the whole
  Draft content with the Excel values.
- **X22** Split 95A-95E as above, each phase in a new chat.

## Owner rulings for 95A (2026-12-08, choices)
- **A1** Form code and revision are optional: no Verify warning, no publish block (what Export does when blank: 95B).
- **A2** Two fields only (form code + revision); no effective date.
- **A3** Revision is free text.

## Owner rulings for 95B (2026-12-08, choices)
- **B1** Input cells are text cells: what is typed is kept exactly (10.50 stays 10.50); bad numbers are caught at import.
- **B2** Export saves the Draft first, then builds the file from what was saved.
- **B3** Form code / revision not set -> header cells blank; Export still allowed.
- **B4** Owner tests the file on Excel for Windows, iPad/iPhone and Android.
- **B5** One sheet per direction; general data on the first sheet ("Data" sheet for a template without directions).
- **B6** No company logo in the file.
- **B7** (asked by Claude Code during the run) Grid header rows are frozen only when the header row is <= 12; a
  direction sheet with many inputs above its grid is not frozen (keeps room to scroll on a phone).
- **B8** (VERIFY) vitest exit 1 caused only by "Timeout calling onTaskUpdate" with 0 failed accepted for 95B.
  The planner's prompt had used plain `npx vitest run`; phases 93-95A used `--reporter=dot` with exit 0.
  Next prompts use `npx vitest run --reporter=dot`.

## Owner rulings for 95C (2026-12-08, choices)
- **C1** A Job item's resolution, unit or calibration date changed in LIMS after the export -> import REFUSED
  (treated as X11; closes open point 1).
- **C2** Changes after the export that do NOT refuse: item certificate number, job assigned staff, customer
  contact / email / phone. Every other context field refuses (X11).
- **C3** Any bad value in the file (bad number, value not in its list, standard no longer allowed, bad date)
  refuses the WHOLE file; every bad cell is listed (sheet, cell, reason).
- **C4** Performed by blank -> refused; Calibration date blank -> refused.
- **C5** (asked by Claude Code during the run, STOP) The record-level Reporting unit cannot be cleared through
  updateDraftRecord (undefined is skipped, calibrationRecordService.ts:1684; '' is not a ForceUnit; the page's
  own KNOWN GAP, RecordEntryPage.tsx:789-800). A file whose Reporting unit is blank while the Draft has one is
  REFUSED (`REPORT_UNIT_CLEARED`). No existing file changed.

## Owner rulings for 95E (2026-12-09, choices)
- **F1** The QMS text for the Excel Recorder is a NEW separate document for technicians
  (`docs/reference/QMS_PROCEDURE_EXCEL_RECORDER.md`), plus short cross-references in the validation procedure.
- **F2** The Excel Recorder is used ONLY when LIMS cannot be reached at the site; direct recording in LIMS stays normal.
- **F3** A file refused because LIMS changed after the export: export a new file, copy the values from the refused file
  into it, import the new file; keep the refused file in the quality records OUTSIDE LIMS as original observations.
- **F4** Hosting deploy of the series: after 95E closes, in the same planner chat.
- **F5** A file refused for a bad value correctable in the same file: Save As a copy before correcting, keep that copy in
  the quality records outside LIMS, then correct and import.
- **F6** (2026-12-10, VERIFY) A file refused because it belongs to a different record (WRONG_RECORD): the technician stops
  and tells the Quality Manager every time; does not import it elsewhere or copy its values.
- **F7** (2026-12-10, VERIFY) QMS 5.2: say that a minus sign in front of a negative value is allowed.
- **F8** (2026-12-10, VERIFY) The other [To be decided by the laboratory] items of the QMS procedure (5.3 step 4, 5.4 step 3,
  5.6) stay; the owner decides them when adopting the procedure into the lab QMS.

## Owner rulings for 95D2 (2026-12-08, choices)
- **E1** Template WITH directions whose certificate does not print REMARK: no Remark box in Excel (as on the screen);
  accepted, nothing changes (closes open point 8).
- **E2** Refusal messages on screen: the service's English message plus a Thai hint line for the commonly confusing
  codes (list in the 95D2 prompt, Task 2).
- **E3** The live import test after the Storage deploy is done by the planner in Chrome (writes allowed) on a test
  item the owner names.

## Planner decisions for 95D2 (stated in the five statements, agreed, NOT separate rulings)
- Import Excel beside Export Excel, Draft only, same visibility as Save Draft (X19); disabled without excelExport.
- The import does not save the Draft first (would refuse DRAFT_CHANGED).
- Modal overlay with the "replaces the whole Draft / unsaved typing is lost" warning; autosave held off while open
  and until the reload after a save is on screen; the local backup is cleared after a save.
- The "Excel imports" list shows for every record status (X4).

## Owner rulings for 95D (2026-12-08, choices)
- **D1** 95D split into 95D1 (save service + Storage rule + tests, no screen) and 95D2 (screen, rules deploy,
  planner Chrome check).
- **D2** Every Job item difference must be confirmed; not confirming ALL of them cancels the whole import.
- **D3** Template without directions: a BLANK UUC resolution / unit in the file is "not typed": not a difference,
  Job item value kept (closes open point 10).
- **D4** The stored original file can never be overwritten or deleted, by anyone (Admin included).
- **D5** Every import is kept (a list on the record), not only the latest.

## Planner decisions for 95D1 (stated in the five statements, agreed, NOT separate rulings)
- performedBy / recordRemark stored trimmed of outer whitespace.
- A file uploaded before a failed save stays in Storage unreferenced (D4); a retry of the same bytes reuses it.
- The 95C check runs again inside the save transaction; the Job item is written in the same transaction, with a
  jobLogs document (action 'excelImport.jobItemUpdated') — X9 "recorded as coming from the import".
- Storage path records/{recordId}/excelImports/{SHA256}; create only while the record is Draft; .xlsx only, 1 B-10 MiB.
- Open point 8 (Remark box of a template with directions that does not print REMARK) moved to 95D2.

## Planner decisions for 95C (stated in the five statements, agreed, NOT separate rulings)
- A typed grid value is stored as the record page would store it (type found by Claude Code first, Task 1a).
- An unticked direction keeps its sheet's data (F4); a temperature in a round that is not required is dropped;
  every fully blank grid row is dropped wherever it is (X15).
- X12: file exportId must equal record.excelExport.exportId and differ from the last imported exportId
  (95D stores that id on the record; 95C takes it as an optional input).
- Performed by and the record Remark are returned beside the Draft update, never written into the Draft (95D).
- Gate: export -> read -> check with nothing typed gives the same draftFingerprint.

## Planner decisions for 95B (stated to the owner in the five statements, NOT separate rulings)
- Export record kept on the Draft as `excelExport` (exportId, exportedAt ISO, exportedBy, exportedByName,
  templateVersion, draftFingerprint, formatVersion). firestore.rules:712-714 lets a draft -> draft update
  write any field, so no rules change and no deploy (closes open point 2).
- X3 is checked with a SHA-256 fingerprint of the normalised Draft content (trailing blank rows, blank vs
  absent and formula cells ignored); X12 with the exportId stored on the record (95C/95D compare).
- The file carries a cell map in the hidden "_meta" sheet so 95C reads by map.
- Sheets protected without a password (X6: the import is the real gate).
- Column `preInput` is not applied anywhere while recording today (grep), so Excel shows Draft values only.

## Verified facts (planner, read only, 2026-12-08)
Repo: branch `feature/trace-ui`, HEAD 53b74df; worktrees: main + `phase-75-email-code-login-5aad3b`
(prunable in the planner shell, as recorded in earlier STATUS files).
- `exceljs` ^4.4.0 is already a dependency (package.json:31), used by
  `src/services/documentIndexExcelExportService.ts`: no new dependency needed.
- `RecorderTemplate` src/types/index.ts:1190; `RecordInputField` :1098 (checkbox / text / number);
  `TemplateDirection` :1139; `RecordStandardSetting` :1170; `RecordContextSnapshot` :1327;
  `RecordDirectionData` :1367 (`uucResolution` :1381, `remark` :1407); `CalibrationRecord` :1418
  (`templateVersion` pinned at creation).
- Record page creates the Draft when opened: `src/pages/RecordEntryPage.tsx:284-288`
  (`resolveRecordForItem` -> `createDraftRecord`).
- Template without directions reads UUC resolution / unit from the Job item only (Draft) or the frozen
  `contextSnapshot.item` (after commit): `RecordEntryPage.tsx:433-444`.
- No record-level remark exists; remark is per direction only (types :1407).
- NOTE: these line anchors were taken BEFORE 95A; 95A added 7 lines to src/types/index.ts at :1194-1200,
  so every types anchor after :1193 above is now +7. Re-read before relying on them.

## Open points for the phase planners (planner notes, NOT owner rulings)
13. (from 95D2 Chrome check, owner choice: fix later, with the next small change to this screen) The Import Excel overlay prefixes
    "<sheet>!<cell> — " to problem messages that already begin with "<sheet>!<cell>:", so the cell shows twice
    (src/modules/recorder/components/ExcelImportModal.tsx problemLine). Cosmetic only.
14. (from 95D2) Save import, the Storage upload under the new rule, the Draft replace, the Job item + jobLogs write, the reload,
    the Excel imports list with Download and ALREADY_IMPORTED were NOT exercised live (no test Job on the live database;
    owner choice). The first real import is the first live save: watch it. 95E should say so in the QMS note.
12. (from 95C VERIFY, read before 95D) Facts found by 95C, all in docs/completed/PHASE_95C_RESULT.md:
    - TREB parses EVERY grid column the same way (not by LIMS column type): `123` typed in a TEXT column is stored
      as the number 123 (section 3). The reader mirrors it (`pageGridValue`); texts the page would turn into other
      values (`1-2`, `5%`, `1,000`, `12/08/2026`, `$5`, only spaces) are refused as VALUE_UNCLEAR. The 95D screen
      must explain that refusal clearly (RESULT 11.6).
    - 95D must store beside the Draft: performedBy, recordRemark (returned untrimmed) and the imported exportId
      (input `alreadyImportedExportId` of the check) (RESULT 11.1).
    - Differences are only listed; 95D writes confirmed ones to the Job item (RESULT 11.2). Open point 10 stands.
    - Dates in Excel: a date-formatted cell is refused (CELL_VALUE); the screen should say "type dates as text
      yyyy-mm-dd" (RESULT 11.5).
    - Numeric STRINGS already stored in a Draft grid cell come back as numbers (RESULT 11.4); not seen in page data.
    - The check imports reportBlockText.ts (textBlocksUseRemark), read only (RESULT 10.5).
10. (from 95C planning) Template without directions: a BLANK UUC resolution / unit in Excel is listed as a
    difference from the Job item (95C). 95D decides what confirming or declining such a difference does.
11. (from 95C planning) Where 95D stores the imported exportId (R5 "already imported") and the import info.
0. (from 95B, read before 95C) Facts of the exported file, all in docs/completed/PHASE_95B_RESULT.md section 5:
   `_meta` keys incl. format, formatVersion, exportId, recordId, jobId, itemId, templateId, templateVersion,
   exportedAt, exportedBy, exportedByName, draftFingerprint, context (JSON), cellMap (JSON
   `{ inputs: [{sheet, cell, target, list?}], grids: [{sheet, dir, firstRow, rowCount, columns}] }`), lists (JSON);
   every _meta value is TEXT. Lists sheet: label / value column pairs, Yes/No values "true"/"false"; a stored value
   not in its list is added with a "not in the ... list" label. Grid columns in template ARRAY order.
   Draft fingerprint: `draftFingerprint(template, record)` in src/services/excelRecorder/draftFingerprint.ts;
   the export record on the Draft: `CalibrationRecord.excelExport` (ExcelExportInfo, types :1574-1599).
   `buildContextSnapshot` and `resolveStaffName` are now exported from calibrationRecordService.ts (X11 compare).
8. (from 95B) The per-direction Remark box is in the file only when the template prints REMARK
   (`textBlocksUseRemark`, DirectionPanel.tsx:476), as on the screen. So a template WITH directions whose
   certificate does not print REMARK has no Remark box in Excel at all (X10 assumed one). Decide in 95D/95E
   whether that is acceptable.
9. (from 95B VERIFY, outside the series) Records of Completed jobs SCS-CAL-26053 and SCS-CAL-26051 are still
   Draft and show an old "Unsaved changes found" banner (2026-11-26 / 2026-11-16). Told to the owner; not touched.
1. (CLOSED by C1) X9 / X16 vs X11: resolution, unit and calibration date are INPUT cells (compared with the Job, confirm to
   update); X11 applies to the read-only snapshot in the hidden sheet. If the Job's own resolution / unit /
   date changed in LIMS after the export, that is a Job change under X11 (refused). Confirm with the owner in 95C.
2. X3 needs a way to tell "Draft changed after export": `CalibrationRecord` shows no `updatedAt` field
   (types :1418 onward, unverified in full). Likely a fingerprint of the Draft content stored at export.
   Where export metadata lives (record fields?) decides whether firestore.rules change (95B).
3. What goes into Excel: record inputs, environment rounds (+ requiredWhen), temperature instrument,
   record standards, report unit / selectable column units, direction enable boxes, per-direction
   resolution / unit / inputs / remark, grid input columns (text / number / selection / standard).
   NOT: formula columns, summary fields, text blocks.
4. Excel on tablet / phone (X5): data validation dropdowns and sheet protection must be tried on the owner's
   device in the 95B Done-when.
5. Where X10 remark and X14 operator names are shown from (a new record field, or read from the stored file):
   decide in 95D. Storage path + storage.rules for the stored file: 95D (rules deploy in its Done-when).
6. Standards at import: the id exists and is in the allowed category; the commit's own checks stay unchanged.
7. (from 95A) Form code / revision are read from the record's PINNED template version snapshot
   (`formCode` / `formRevision`, optional; absent = not set). What the Excel header shows when absent: 95B.
