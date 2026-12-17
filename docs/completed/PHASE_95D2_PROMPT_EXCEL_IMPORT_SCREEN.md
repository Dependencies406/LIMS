# Phase 95D2 — Excel Recorder: the Import screen on the record page

## Model and effort
**Claude Opus 5.5 · Effort: High**
Edits to the record page (the lab's main recording screen, with callers and tests) plus two new components. The
failure mode is silent: after a successful import, an old value still on the page (a pending autosave, the local
backup, the grid's own copy, the live-recalc rows that Commit saves) is written back over the imported Draft and
nobody sees it. That is Task 1, the gate. STOP, do not work around, if: the grid or the live-recalc rows cannot be
made to hold the imported content after the reload; autosave cannot be held off while the import runs without
changing useDraftAutosave.ts; or a fact below is wrong.

## Context for a fresh session
Series status: `docs/PHASE_95D1_STATUS.md` (rulings X1-X22, A1-A3, B1-B8, C1-C5, D1-D5). Previous phase:
`docs/completed/PHASE_95D1_RESULT.md` sections 4 (exports, stage / code table) and 10 (open points for 95D2).

Owner rulings for 95D2 (2026-12-08, choices):
- **E1** A template WITH directions whose certificate does not print REMARK has no Remark box in Excel (as on the
  screen). Accepted; nothing changes (closes STATUS open point 8).
- **E2** Refusal messages on screen: the English message as the service gives it, plus a Thai hint line for the
  codes in the table of Task 2 only.
- **E3** The live import test after the Storage deploy is done by the planner in Chrome on a test item the owner names.

Planner decisions (stated to the owner, agreed):
- Import Excel button next to Export Excel, Draft only, same visibility as Save Draft (X19); disabled when the
  record has no `excelExport` (title: "Export first: only a file exported from this record can be imported.").
- The import does NOT save the Draft first (saving would make the check refuse DRAFT_CHANGED).
- The import runs in a modal overlay (not a native dialog) that says the import replaces the whole Draft (X21) and
  that anything typed here and not saved is lost; autosave is held off while it is open.
- The list of imports (D5) is shown for every record status (X4).

Verified facts (planner, read only, 2026-12-08, HEAD 53b74df):
- `prepareExcelImport` src/services/excelRecorder/excelRecorderImportService.ts:165 (returns stage 'read' with
  ExcelReadProblem[], stage 'check' RECORD_NOT_FOUND, or ok with `file` + `check`; "A failure to load throws",
  doc comment :158-163). `saveExcelImport` :261 (never throws for a refusal; stages input / read / check / confirm /
  storage / save; table in 95D1 RESULT section 4). `ExcelImportListsInput` :98 ({ template, standardOptions,
  temperatureInstruments, recordStandardEquipment }). `EXCEL_IMPORT_MAX_BYTES` :40.
- `ExcelImportCheckResult` excelRecorderImportCheck.ts:135 (refusals, differences, draftUpdate?, performedBy,
  recordRemark); `ExcelImportProblemCode` :54-86; `JobItemDifference` :97 (field, label, sheet, cell, fileValue,
  jobItemValue). `ExcelReadProblemCode` excelRecorderReader.ts:30-53 (CELL_VALUE = a date / formula / true-false
  cell, :50); `ExcelReadProblem` :55.
- `ExcelImportInfo` / `CalibrationRecord.excelImports` in src/types/index.ts (95D1 RESULT section 5);
  `documentToRecord` copies `excelImports` (95D1 Task 2b).
- RecordEntryPage.tsx: `LoadedState` :193-198; `loadRecord` :283-407 (sets state, rows :340, environment,
  directions, `setRecoverable(findRecoverableDraft(...))` :343-353); `isReadOnly` :413; `autosave =
  useDraftAutosave({... enabled: Boolean(state) && !isReadOnly })` :687-695; `handleRestoreBackup` :1075-1090 (the
  existing way to put new rows on screen: setRows, setEnvironment, liveRecalc.handleRowsChange /
  handleEnvironmentChange, directionsRef, setDirections, setDirectionsResetKey); `onScreenDraftFields` :1095-1102
  (rows from `liveRecalc.getLatestRows()`: what Save Draft / Commit / Export write); `handleExportExcel`
  :1135-1198 (user name `currentUser.displayName || currentUser.email || ''` :1157; exceljs loaded with a dynamic
  import :1164 so it is not in the page's own load; lists passed :1173-1175); the Draft button bar :1870-1910
  (Export Excel :1884-1892, "Last Excel export" :1893-1906); grid `key` :1701 (record id, template version,
  status, standardOptions.length, conversionRules.length: NOT the rows); `DraftRecoveryBanner` :1294-1296;
  `VoidRecordModal` use :2068-2070 (the modal pattern: src/modules/recorder/components/VoidRecordModal.tsx,
  overlay :30).
- useDraftAutosave src/modules/recorder/hooks/useDraftAutosave.ts:103-150: the effect returns early when
  `enabled` is false; `enabled` is in its deps and its cleanup clears the pending timer (:144-145), so turning
  `enabled` off drops a pending save. It also writes the local backup on every run (:123). It exposes no flush /
  cancel (:61-65).
- `clearLocalDraftBackup(storage, recordId)` src/services/draftRecovery.ts:80; `DraftStorage` :24. Not called
  anywhere outside tests today (grep).
- `getDownloadURL`, `storageRef`, `storage` are exported by src/services/firebase.ts (:39, :56, :96).
- Page test pattern: src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx :27-60 (vi.mock of firebase,
  AuthContext, usePermission, the PDF generator and RecordingGrid).
- storage.rules on disk (95D1, not deployed): SHA-256 with CRLF->LF 49260387237a035f5eea25f7d89c822cf3b40a2fbfda31f1f776681fad21e3eb,
  177 lines; HEAD's copy 8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418. Not touched in this phase.

The problem: 95D1 can store an import, but nothing on screen calls it, and the record page holds four copies of
the Draft (state, the grid, the live-recalc rows, the local backup) plus a debounced autosave — any of which can
write the pre-import content back after a successful import.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_95D2_PROMPT_EXCEL_IMPORT_SCREEN.md — this file
  - docs/completed/PHASE_95D1_RESULT.md sections 4 and 10 — the API you call and what the screen must do
  - src/services/excelRecorder/excelRecorderImportService.ts :35-110, :150-275 — exports and result types
  - src/services/excelRecorder/excelRecorderImportCheck.ts :54-145 and excelRecorderReader.ts :30-61 — codes
  - src/pages/RecordEntryPage.tsx :193-415, :680-700, :1070-1200, :1690-1712, :1865-1910, :2060-2073
  - src/modules/recorder/hooks/useDraftAutosave.ts :40-150 and src/services/draftRecovery.ts :20-90
  - src/modules/recorder/components/VoidRecordModal.tsx — the modal pattern
  - src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx :1-200 — the page test harness
Do not survey anything else. This prompt is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df. Expected git status: the seven modified files and the untracked
files listed in docs/completed/PHASE_95D1_RESULT.md section 8, plus docs/PHASE_95D1_STATUS.md and this prompt
(planner count: 25 lines of `git status --short`). Anything else: STOP and report.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_95D1_RESULT.md — final 350 files / 6414 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_95D1_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty (planner check: empty): do NOT run the suite now; the baseline is
95D1's final counts — say so in the RESULT and show the empty list. Otherwise: report the list, run
npx vitest run --reporter=dot and npx tsc --noEmit once, and record those counts as the baseline.

## Task 1 — GATE: after a successful import nothing on the page writes the old content back
## (nothing else starts until this passes)

1a. Create src/modules/recorder/components/ExcelImportModal.tsx with its final props and a minimal body (Task 2
    fills it):
      export interface ExcelImportModalProps {
        recordId: string;
        lists: ExcelImportListsInput;           // import type only
        user: { uid: string; name: string };
        onCancel: () => void;
        onImported: (info: ExcelImportInfo) => void;
      }
1b. In RecordEntryPage.tsx:
    - state `showImport`; autosave `enabled: Boolean(state) && !isReadOnly && !importHoldsAutosave`, where
      importHoldsAutosave is true from opening the modal until the reload after a save has put the imported
      content on screen (so a pending save is dropped by the hook's cleanup and none runs during the import);
    - Import Excel button beside Export Excel (Draft only), disabled when
      autosave.isSaving || manualSave.saving || isExporting || isSubmitting || !record.excelExport;
      title as in the planner decisions; opens the modal with lists = { template, standardOptions,
      temperatureInstruments, recordStandardEquipment } (as handleExportExcel passes them) and user =
      { uid: currentUser.uid, name: currentUser.displayName || currentUser.email || '' };
    - Cancel: close the modal and release the hold (autosave then saves what is on screen, as before);
    - handleExcelImported(info), in this order: clearLocalDraftBackup(<the same storage useDraftAutosave uses>,
      record.id); await loadRecord(); make the grid and the direction grids remount with the reloaded rows (e.g. a
      counter added to the grid key :1701 and setDirectionsResetKey); make liveRecalc hold the reloaded rows and
      environment (find how the first load feeds it; follow handleRestoreBackup :1075-1090); only THEN release the
      hold and close the modal; show a one-line notice "Imported <fileName>: the Draft now holds the Excel values.
      Check the results, then commit as usual." If the reload throws: keep the hold (never let autosave run on the
      old screen), close the modal and show "The import was saved, but this page could not reload it. Reload the
      page (F5) before doing anything else."
1c. Create src/pages/__tests__/phase95d2ExcelImportPage.test.tsx using the harness of
    phase49f2RecordEntryDirections.test.tsx (copy what you need, never change that file), with ExcelImportModal
    mocked by a stub that calls onImported / onCancel. For a template WITHOUT directions and one WITH directions:
      a. Typed rows, Import opened before the debounce lands, save ok, timers advanced well past the debounce:
         no updateDraftRecord call carries the pre-import rows after onImported.
      b. After onImported: the record and the Job are read again; the grid mock receives the imported rows; the
         "Unsaved changes found" banner is not shown, and the local backup for the record is gone or holds the
         imported rows.
      c. After onImported, Save Draft and Commit send the imported rows / directions (onScreenDraftFields), not the
         old ones.
      d. Cancel: the hold is released and the typed rows are saved by autosave as before.
      e. The Import button is absent on a committed record and disabled on a Draft without excelExport.
    Run this file alone and record command, start time, counts and exit code. It must pass before Task 2.

## Task 2 — The modal (src/modules/recorder/components/ExcelImportModal.tsx)

Load the service only with a dynamic import (as handleExportExcel :1164) so exceljs stays out of the page's load;
types with `import type`.
  1. File input (accept .xlsx). A file over 10 MiB (10 * 1024 * 1024; keep the number equal to
     EXCEL_IMPORT_MAX_BYTES, tested) is refused before reading. Bytes: new Uint8Array(await file.arrayBuffer()).
  2. "Check file" -> prepareExcelImport({ recordId, bytes, ...lists }). Show, per stage:
       - read problems / RECORD_NOT_FOUND / check refusals: every problem as "<sheet>!<cell> — <message>" (sheet /
         cell only when given) plus the Thai hint of its code from the table below on its own line;
       - a thrown error: its message; nothing else happens.
     When there is no refusal: Performed by and (when not '') Remark from the file; each difference as
     "<label>: Job item <jobItemValue or '(blank)'> -> file <fileValue>" with a tick box "Update the Job item";
     the warning "Saving replaces everything in this Draft with the Excel values. Anything typed on this page and
     not saved is lost."
  3. "Save import" enabled only when there is no refusal and every difference is ticked (D2). It calls
     saveExcelImport({ recordId, fileName: file.name, bytes, confirmedDifferences: prepared.check.differences,
     user, ...lists }) with the SAME bytes that were checked (picking another file resets the panel).
     Failure: show every problem as in step 2 with "Stage: <stage>"; for STORED_FILE_MISMATCH /
     STORED_SIZE_MISMATCH add "Ask an admin: the stored file can never be removed (D4)."; for stage 'save' add
     "The original file is kept in storage; importing the same file again reuses it." Success: onImported(info).
  4. While checking or saving: buttons disabled, Cancel disabled during the save.
  Thai hints (E2), exactly these codes:
     CELL_VALUE, VALUE_BAD_DATE, CALIBRATION_DATE_BLANK -> "พิมพ์วันที่เป็นข้อความแบบ yyyy-mm-dd เช่น 2026-12-08 (ห้ามใช้รูปแบบวันที่ของ Excel หรือสูตร)"
     VALUE_UNCLEAR -> "พิมพ์ตัวเลขล้วน ไม่มีจุลภาค % เครื่องหมายเงิน หรือขีด เช่น 1000 ไม่ใช่ 1,000"
     VALUE_NOT_NUMBER -> "ช่องนี้ต้องเป็นตัวเลข"
     VALUE_NOT_ALLOWED, LABEL_NOT_IN_LIST -> "เลือกจากรายการในช่องนั้น ค่านี้อาจถูกยกเลิกใน LIMS แล้ว"
     DRAFT_CHANGED -> "Draft ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่และกรอกในไฟล์ใหม่"
     NOT_LATEST_EXPORT -> "ไฟล์นี้ไม่ใช่ไฟล์ที่ Export ล่าสุดของ record นี้"
     ALREADY_IMPORTED -> "ไฟล์นี้ถูก import ไปแล้ว"
     JOB_ITEM_CHANGED -> "ข้อมูล Job หรือ item ถูกแก้ใน LIMS หลังจาก Export แล้ว ให้ Export ใหม่"
     PERFORMED_BY_BLANK -> "กรอกชื่อผู้ปฏิบัติงานจริงในช่อง Performed by"
     NOT_XLSX, NO_META_SHEET, WRONG_FORMAT -> "ใช้ไฟล์ .xlsx ที่ Export จาก LIMS และบันทึกเป็น .xlsx เท่านั้น"
  Tests: src/modules/recorder/components/__tests__/phase95d2ExcelImportModal.test.tsx (service mocked): each step
  above, incl. the hint lines for CELL_VALUE and VALUE_UNCLEAR, Save disabled until every tick, the exact
  saveExcelImport input, the size limit equal to EXCEL_IMPORT_MAX_BYTES, a thrown prepare, the storage / save
  hints, picking another file resets the panel.

## Task 3 — The import list (src/modules/recorder/components/ExcelImportList.tsx)

Rendered on the record page for every status when record.excelImports has entries (oldest first), titled
"Excel imports": imported at (en-GB, as "Last Excel export" :1896), imported by, file name, Performed by, Remark
(when not ''), each Job item change "<label>: <from or '(blank)'> -> <to>", SHA-256 (first 12 characters, full value
in a title), and a Download button: getDownloadURL(storageRef(storage, entry.storagePath)) opened in a new tab; an
error is shown beside the button. Tests in src/modules/recorder/components/__tests__/phase95d2ExcelImportList.test.tsx
(firebase mocked): fields, order, Download, error, nothing rendered when there are no entries; plus in the Task 1
page test file: the list shows on a committed record.

## Task 4 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (required — RecordEntryPage.tsx is edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_95D2_RESULT.md containing:
  1. pre-work output with HEAD and every full path;
  2. the baseline (carried from 95D1 with the empty change list shown, or run);
  3. the gate run alone (command, start time, counts, exit code), and that it passed before Task 2;
  4. how each of the four copies (state, grid, liveRecalc, local backup) and the pending autosave is handled, with
     file:line;
  5. git diff of src/pages/RecordEntryPage.tsx made in this phase (the file was already modified before: show only
     this phase's hunks, or the whole diff with this phase's hunks marked);
  6. the tests, one line each, and any test that failed first and how it was fixed;
  7. final counts (files / tests / failed, exit code), tsc exit, build exit;
  8. git status at the end;
  9. prompt facts found wrong or imprecise;
  10. what the planner must look at in the Chrome check (exact button texts, where the list sits).

## Constraints
  - Touch ONLY: src/pages/RecordEntryPage.tsx, the new ExcelImportModal.tsx and ExcelImportList.tsx, the three new
    test files, docs/PHASE_95D2_RESULT.md. Anything else, stop and ask.
  - Do NOT change any service (excelRecorder/*, calibrationRecordService, jobService), useDraftAutosave.ts,
    draftRecovery.ts, types, firestore.rules or storage.rules. If the gate needs one of them, STOP and explain.
  - Do NOT modify existing tests or test fakes. If one breaks, STOP and explain.
  - Do NOT use window.alert / confirm / prompt. Do NOT add dependencies. Do NOT deploy. Do NOT commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an
    error and find it.
```

## Done when
1. docs/PHASE_95D2_RESULT.md shows: pre-work on feature/trace-ui at 53b74df with the dev server from
   C:\Users\seela\Desktop\LIMS-New; the gate run alone and passed before Task 2; the whole suite 350 + 3 files,
   0 failed, exit 0; tsc exit 0; build exit 0.
2. Planner VERIFY on disk: only the named files changed; no service, hook, rules or existing test changed.
3. Storage rule deploy (owner, steps given in the chat): paste the LIVE Storage rules first (planner checks
   SHA-256 = 8e6e2aeac066c68514f1e93e966b128cc10f563657d7b88576c7fe2918a7b418), then
   `firebase deploy --only storage`, then paste again (= 49260387237a035f5eea25f7d89c822cf3b40a2fbfda31f1f776681fad21e3eb).
4. Planner Chrome check on the dev server (E3; writes allowed on the test item the owner names): Export Excel,
   fill the file, Import Excel -> check -> confirm differences -> Save import; the values show on the page and
   survive F5 with no "Unsaved changes found" banner; the "Excel imports" entry shows and its Download gives a
   file with the same SHA-256; importing the same file again is refused (ALREADY_IMPORTED + Thai hint); a changed
   Job item shows on Job Details.
