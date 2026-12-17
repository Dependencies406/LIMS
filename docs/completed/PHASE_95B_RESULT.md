# Phase 95B — Excel Recorder: Export — RESULT

Date: 2026-12-08. Model: Claude Opus 5.5. Nothing committed, nothing deployed, no rules edited.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New  53b74df [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)` (known leftover, not touched) |
| `git status` | modified: src/pages/RecorderTemplateBuilderPage.tsx, src/services/recorderTemplateService.ts, src/services/templateVerification/templateImpact.ts, src/types/index.ts; untracked: docs/PHASE_95A_STATUS.md, docs/PHASE_95B_PROMPT_EXCEL_EXPORT.md, docs/completed/PHASE_95A_PROMPT_FORM_CODE.md, docs/completed/PHASE_95A_RESULT.md, src/services/__tests__/phase95aTemplateFormCode.test.ts — exactly 95A's uncommitted edits + 95 docs, as expected |
| node processes | PID 12092 `npm-cli.js run dev`; PID 15576 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js`; PIDs 4212/35472/12076/15852 = the PDF-viewer MCP server (npx cache), not the app |
| `netstat -ano \| findstr :5173` | `[::1]:5173 LISTENING 15576` |

The dev server (PID 15576) runs vite from `C:\Users\seela\Desktop\LIMS-New`, the folder edited here. Nothing runs
from `LIMS-New-Backup` (the folder exists inside the project; no process command line names it).

## 2. Baseline

`$since` = LastWriteTime of docs/completed/PHASE_95A_RESULT.md = 2026-12-08 10:37:42. The change list command
printed **nothing** (empty list), and HEAD = 53b74df. So the suite was NOT run at the start; the baseline is carried
from 95A: **344 files / 6288 tests, 0 failed, tsc exit 0**.

## 3. Task 1 — draft fingerprint (GATE)

New: `src/services/excelRecorder/draftFingerprint.ts` (pure). `draftContentForFingerprint`, `canonicalJson`,
`draftFingerprint` (= `sha256HexOf` from templateVerification/verificationEvidence.ts on the UTF-8 bytes of the
canonical JSON; no second SHA-256). `globalThis.crypto.subtle` IS available in the vitest environment (`node`).

Tests: `src/services/__tests__/phase95bDraftFingerprint.test.ts` — **22 passed, 0 failed**, run at 11:04:29, BEFORE
any Task 2 edit (Task 2's first edit was made after this run). Exact names:

- same content gives the same fingerprint > same when only key order differs
- … > same with trailing blank rows added (record and direction rows)
- … > same for [] rows and one blank row
- … > same for a null, '' or absent cell
- … > same when only a formula cell's value differs
- … > same for a false and an absent checkbox
- … > same for '' and absent pick / override / remark / input
- … > same when only status, excelExport, contextSnapshot, summary, createdAt differ
- one change gives a different fingerprint > different when one grid cell changes
- … > different when a blank row between two data rows removed changes
- … > different when one temperature changes
- … > different when one record input changes
- … > different when one direction input changes
- … > different when one direction remark changes
- … > different when one direction uucResolution changes
- … > different when environmentInstrumentId changes
- … > different when one recordStandardIds pick changes
- … > different when reportUnit changes
- … > different when one columnUnits entry changes
- output > is 64 uppercase hex characters
- output > canonicalJson sorts keys at every depth and drops undefined
- output > draftContentForFingerprint holds only the content an import replaces

Normalisation choices beyond the prompt's list (all "the page treats these as the same"):
- rows: ALL trailing `isRowEmpty` rows dropped (so `[]` = one blank row; this is why the fingerprint does not use
  `trimTrailingEmptyRows`, which keeps one row).
- reportUnit '' = absent; columnUnits '' entries dropped (the page deletes the key on clear).
- a direction whose normalised content is only `rows: []` is dropped — that is exactly the page's
  `EMPTY_DIRECTION` (`{ rows: [] }`, RecordEntryPage.tsx:145), which is what an absent direction shows as.
- direction `reportUnit` absent / '' dropped (the panel writes `undefined` on clear).

## 4. Task 2 — the export record on the Draft

Edits:
- `src/types/index.ts` :1574-1599 — `excelExport?: ExcelExportInfo` on CalibrationRecord directly after
  `statusBeforeVoid` (:1579, comment: written only while Draft by recordExcelExport; latest export only; never
  copied to a revision), and the new exported `interface ExcelExportInfo` (:1588) right after CalibrationRecord.
  (The file's other diff hunk, :1194-1200, is 95A's, untouched.) The file is CRLF throughout and stays so
  (1923 CR / 1923 LF).
- `src/services/calibrationRecordService.ts`:
  - :37 `ExcelExportInfo` added to the type import.
  - :1237-1238 documentToRecord reads `excelExport` after statusBeforeVoid with the `...(x ? { x } : {})` pattern.
  - :1373 `export` added to `async function resolveStaffName`; :1394 `export` added to `function buildContextSnapshot`.
    No other change to either.
  - :1705-1733 new `recordExcelExport(id, info)` directly after updateDraftRecord: same transaction shape, refuses
    "Record not found" / `Cannot export a record in status "<s>" — it is no longer a draft.`, writes
    `transaction.update(recordRef, { excelExport: info })` and nothing else.
  - recordToDocument, createRevision, updateDraftRecord, commitRecord: not changed.

Read-confirmations:
- createRevision (:2164) builds `revision` from an explicit field list (:2205-2239: jobId … createdBy) and writes it
  with `transaction.set(newRef, recordToDocument(revision))` (:2241); recordToDocument (:1242) has no
  `excelExport`. So a revision never carries `excelExport`.
- commitRecord's record write `transaction.update(recordRef, { status: 'committed', recordNumber, rows, summary, … })`
  (:1808) is a partial update that does not name `excelExport`; nothing in commitRecord reads it (`excelExport`
  occurs in this file only at :37, :1238, :1709-1725). It neither removes nor depends on it (a committed record keeps
  the last export's info, harmless).
- findRecoverableDraft (useDraftAutosave.ts:88-101) compares only `rows`, `environment` and `directions`
  (`localBackupDiffersFromServer(local, serverRows, serverEnvironment, serverDirections)`); the autosave snapshot
  (:125) is `JSON.stringify({ rows, environment[, directions] })`. Neither compares whole records; callers:
  RecordEntryPage.tsx:339 (+ two test files). A new field cannot affect them.
- firestore.rules :712-714 read (not edited): draft -> draft update has no field restriction and no permission gate,
  as the prompt said.

## 5. Task 3 — workbook builder

New: `src/services/excelRecorder/excelRecorderWorkbook.ts` (826 lines) — `buildExcelRecorderWorkbook(input)`,
`ExcelRecorderExportInput`, the cellMap types, `directionSheetNames`, `excelRecorderFileName`.
Tests: `src/services/__tests__/phase95bExcelRecorderWorkbook.test.ts` — **21 passed** (fixtures only; firebase
mocked with the existing fakeFirestore because the builder imports `trimTrailingEmptyRows` from
calibrationRecordService and the format helpers from companyInfoService).

Facts and choices to report:
- **Calibration date format:** `yyyy-mm-dd` (ISO date, year in A.D.). The Job item type `Equipment`
  (src/types/index.ts:117) has no format comment; the anchor :381-382 is `ServiceRequestEquipment`, whose comment
  says it maps to the job equipment `calibrationDate` "(ISO yyyy-mm-dd)". Confirmed from the writer: the Job form's
  `<input type="date">` (src/components/JobModal.tsx:3642-3644, also :3766) stores the input's value, which is
  always yyyy-mm-dd. Thai hint: `รูปแบบ ปปปป-ดด-วว (ปี ค.ศ.) เช่น 2026-12-08`.
- **Unknown stored standard key:** added to the "Reference standard" list (so it is shown and selectable, never
  dropped) with the label `<key> — not in the standard list`, e.g. `GONE::X — not in the standard list`; its value
  column holds the key. The same rule applies to every dropdown: a stored value not in its list is added — the
  temperature instrument / record standard with the page's own wording (`<id> — not in the temperature instrument
  list`, `<id> — not in the <label> list`, RecordEntryPage.tsx:1327/:1392), a unit or selection choice with the
  value itself as its label.
- **DirectionPanel boxes matched** (DirectionPanel.tsx:366-499): Reporting unit only when
  `templateUsesReportUnit` (:369); Resolution and Unit unless `hideDirectionUucBoxes` (:393); one box per
  `directionInputs` (loose boxes :432 or the `directionInputTable` :440 — both are the same boxes; the file lists
  them one per row, label = input label); **Remark only when `textBlocksUseRemark(template.reportBlocks)` (:476)**.
  DIFFERENCE from the prompt: the prompt lists the direction Remark as always present; the screen shows it only
  when a text block prints REMARK. The file matches the screen (tested both ways). The record-level Remark (template
  without directions, X10) is always there, as the prompt says (there is no screen box for it).
- Grid column order: template array order (sections, then columns), which is what the record page's grid uses
  (`buildGridLayout`, recordingGridDocument.ts:60-90) — not the `order` field.
- Lists: one column pair per list (label, then value), header row 1, entries from row 2; validation formula is the
  absolute, quoted label range (e.g. `'Lists'!$A$2:$A$3`). Yes/No stores `true` / `false`. An empty list keeps a
  one-cell range (`$2:$2`) so its validation stays valid. Labels are unique per list (" [value]" appended on a
  clash; a list with the same value twice keeps the first).
- cellMap = `{ inputs: [{ sheet, cell, target, list? }], grids: [{ sheet, dir, firstRow, rowCount, columns:
  [{ key, col, type, list? }] }] }`. ADDITION: `list` (label range) is also given on non-grid dropdown inputs, and
  `_meta` has two extra keys, `exportedByName` and `lists` (JSON: name + label range + value range of every list), so
  95C can turn a label back into the stored value without re-deriving the layout. Every `_meta` value is TEXT
  (formatVersion "1", templateVersion "4").
- 32,767 guard: every cell is written through one helper that throws
  `Excel Recorder: the value for <sheet>!<cell> is N characters long; an Excel cell holds at most 32767. The file was
  not made.` Tested: 32,768 throws, exactly 32,767 is accepted.
- Protection: `sheet.protect('', { selectLockedCells: true, selectUnlockedCells: true })` — no password, every
  other permission off. exceljs 4.4.0's `protect()` returns a Promise but sets `sheetProtection` inside the
  executor, which runs synchronously (node_modules/exceljs/lib/doc/worksheet.js:753-783, read), so the builder stays
  synchronous; a test asserts it on the in-memory workbook too.
- Grid header freeze: frozen at the column header row only when that row is <= 12 (`MAX_FROZEN_ROW`). A direction
  sheet with many inputs above its grid is NOT frozen, because freezing ~20+ rows would leave no room to scroll the
  readings on a phone (B4). This is my choice, not in the prompt. **Ruled 2026-12-08: keep the row-12 rule** (no
  code change).
- Spare rows: 20 per grid sheet when `allowRowAdd`; body rows = `trimTrailingEmptyRows` (which keeps at least one
  row) of the Draft's rows.
- Header with directions: the Job item's resolution / unit printed as "UUC resolution (Job item)" / "UUC unit (Job
  item)".

**Read-back vs in memory:** every property was asserted on the reloaded copy — sheet names/order/states, cell
`protection.locked === false` and `numFmt '@'` on every cellMap cell, values, list validations and their ranges'
labels and values, sheet protection, _meta. Nothing had to fall back to in-memory; one extra test also checks
sheetProtection in memory (the synchronous-protect point above).

## 6. Task 4 — Export Excel button (src/pages/RecordEntryPage.tsx only)

- :30-34 imports (`buildContextSnapshot`, `resolveStaffName`, `getCompanyInfo`, `draftFingerprint`); :99
  `ExcelExportInfo` added to the type import; :213-214 `isExporting` state.
- :1129-1198 `handleExportExcel`, in the prompt's order: updateDraftRecord(onScreenDraftFields()) -> getRecordById
  (must be 'draft') -> getJobById(record.jobId), the item, buildContextSnapshot, resolveStaffName(job.assignedStaff
  || '') -> getCompanyInfo -> info (crypto.randomUUID, ISO now, uid, name, saved.templateVersion,
  draftFingerprint(template, saved), 1) -> build + writeBuffer -> recordExcelExport -> page state record gets
  `excelExport` -> download (blob/link as documentIndexExcelExportService.ts:88-95). Any error stops the rest and is
  shown in the existing actionError box.
- **exportedByName** = `currentUser.displayName`, else `currentUser.email` (the same chain as the page's
  signerDisplayName).
- The builder (with exceljs) is loaded with a dynamic `import()` on click; the build puts it in its own chunk
  (`excelRecorderWorkbook-*.js`, 14.66 kB). exceljs itself is already in the main bundle (documentIndexExcelExportService
  imports it statically), so the page's load is unchanged either way.
- File name: `excelRecorderFileName(context.job.jobId || record.jobId, serialNumber || item name, now)` — uses
  the Job's own Job ID (e.g. JOB-2026-001), not the Firestore document id; local time; characters outside
  [A-Za-z0-9._-] become '_' (tested).
- :1882-1906 the button "Export Excel" ("Exporting…" while busy) in the Draft group beside Save Draft — so shown
  only when `record.status === 'draft'`; disabled while autosave / manual save / export / a commit runs; English
  title; no permission check of its own (X19). Under it, when `record.excelExport` exists, one grey line
  "Last Excel export: <date time, en-GB> by <name>".
- No component test added (optional). No other page change.

## 7. Final checks

| Check | Result |
|---|---|
| `npx vitest run` (whole suite) | **346 files passed / 6331 tests passed, 0 failed** (up from 344 / 6288: +2 files, +43 tests = 22 + 21). Exit code **1**, caused only by 2 "Unhandled Errors" `[vitest-worker]: Timeout calling "onTaskUpdate"` — the reporter RPC timeout under load that vite.config.ts's `maxWorkers` comment describes, not a test failure (duration 935 s). No test file failed, so there was no failing file to run alone. Rerun once (after the build): the same — 346 / 6331 passed, 0 failed, the same 2 onTaskUpdate errors, exit 1 (629 s). |
| `npx tsc --noEmit` | exit **0** (first run found one error in my new file — a constructor parameter property, not allowed with `erasableSyntaxOnly`; fixed, then 0) |
| `npm run build` | exit **0** (only the existing chunk-size / mixed-import notices) |

## 8. Prompt facts found wrong or imprecise

1. "confirm the format from the Job item type src/types/index.ts:381-382": lines 381-382 are in
   `ServiceRequestEquipment`, not the Job item type (`Equipment`, :104; its `calibrationDate` :117 has no format
   comment). The format (yyyy-mm-dd) was confirmed from the Job form's date input instead (section 5). Treated as an
   anchor slip, not a STOP, because the format itself is right and verified in the writer.
2. Direction Remark: the prompt's list says the panel shows a remark; the screen shows it only when a text block
   prints REMARK (DirectionPanel.tsx:476). Matched the screen, as the prompt instructs (section 5).
3. "in section order then column order": the screen uses the template's array order, not the `order` fields. Used
   the array order (section 5).
4. documentIndexExcelExportService.ts "download pattern :86-93": the pattern is at :88-95 (writeBuffer :88 …
   revokeObjectURL :95). Off by two; harmless.
5. Everything else in "Verified facts" checked true where read: exceljs 4.4.0 (writes protection, unlocked cells,
   list validation, veryHidden — all read back), CalibrationRecord :1425 / statusBeforeVoid :1573 / no updatedAt,
   RecorderTemplate formCode/formRevision :1199-1200, documentToRecord :1139-1237, updateDraftRecord :1649-1702,
   resolveStaffName :1370, buildContextSnapshot :1391-1422, sha256HexOf :32, isRowEmpty :84,
   templateUsesReportUnit :171, FORCE_UNITS :26, company helpers :43/:239/:256, StandardOption :45,
   loadStandardOptions :118, filterStandardOptionsByCategory :148, RecordEntryPage anchors (:284-288, :354,
   :362-377, :383-393, :407, :433-444, :1089-1096, :1103, :1321, :1388, :1467, :1498, :1793-1804, :794, :958),
   firestore.rules :712-714. `trimTrailingEmptyRows` keeps at least one row (calibrationRecordService.ts:132) — not
   wrong in the prompt, noted because the fingerprint needs all trailing blank rows dropped.

## 9. Not done here (by the prompt)

No commit, no deploy, no rules change, no existing test changed, no import / read-back for users (95C/95D), no
preInput. Browser checks are the planner's (Chrome, read only) and the owner's (Export on one Draft; Excel on
Windows / iPad / Android) per "Done when" 3-4 — I did not click Export on any real record.
