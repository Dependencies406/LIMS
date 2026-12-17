# Phase 95C — RESULT: Excel Recorder reader + import check

Date: 2026-12-08 · Branch `feature/trace-ui` · HEAD `53b74df` · nothing committed, nothing deployed.

**STOP hit, then ruled by the owner (2026-12-08):** the prompt asks for every blank field to be cleared "exactly the
way the page clears it through updateDraftRecord", and to STOP if that needs a value updateDraftRecord does not
accept. The record-level **Reporting unit** cannot be cleared: the page sends `undefined`
(RecordEntryPage.tsx:795-800), which updateDraftRecord skips (calibrationRecordService.ts:1684); the page itself
documents this as a "KNOWN GAP" (RecordEntryPage.tsx:789-793). `''` would clear it, but `''` is not a `ForceUnit`
(types/index.ts:743), so updateDraftRecord's type does not accept it. Asked the owner; **ruling: refuse the file**
(new code `REPORT_UNIT_CLEARED`). No existing file was changed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git rev-parse --short HEAD` | `53b74df` |
| `git worktree list` | `C:/Users/seela/Desktop/LIMS-New 53b74df [feature/trace-ui]`; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b 0a77e73 (detached HEAD)` — the known leftover, not touched |
| `git status` (start) | modified: src/pages/RecordEntryPage.tsx, src/pages/RecorderTemplateBuilderPage.tsx, src/services/calibrationRecordService.ts, src/services/recorderTemplateService.ts, src/services/templateVerification/templateImpact.ts, src/types/index.ts; untracked: docs/PHASE_95B_STATUS.md, docs/PHASE_95C_PROMPT_EXCEL_IMPORT_CHECK.md, docs/completed/PHASE_95A_PROMPT_FORM_CODE.md, docs/completed/PHASE_95A_RESULT.md, docs/completed/PHASE_95B_PROMPT_EXCEL_EXPORT.md, docs/completed/PHASE_95B_RESULT.md, src/services/__tests__/phase95aTemplateFormCode.test.ts, phase95bDraftFingerprint.test.ts, phase95bExcelRecorderWorkbook.test.ts, src/services/excelRecorder/ — exactly as expected |
| node processes | PID 12092 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 15576 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| `netstat -ano \| findstr :5173` | `[::1]:5173 LISTENING 15576` (+ one ESTABLISHED pair) |
| Dev server folder | **C:\Users\seela\Desktop\LIMS-New** (vite from the project's own node_modules, PID 15576). `LIMS-New-Backup` exists inside the project; no process runs from it. |

## 2. Baseline

HEAD equals 53b74df and the change list is **empty**, so the suite was NOT run at the start; the baseline is 95B's
final counts: **346 files / 6331 tests, 0 failed, tsc exit 0, build exit 0**.

```
$since = 12/08/2026 13:06:39   (docs\completed\PHASE_95B_RESULT.md LastWriteTime)
git ls-files -m -o --exclude-standard -- . ":(exclude)docs" | (newer than $since)
---end list---        <- nothing listed
```

## 3. Task 1a — what the record page stores for a typed grid value

Settled from code (TREB 38.6.2 source in node_modules/@trebco/treb, and the page's grid), not guessed:

1. The page reads the grid with `sheet.GetRange(...)` on every `document-change` (RecordingGrid.tsx:1247-1256) and
   passes the cell values to `extractInputRows` (recordingGridDocument.ts:802-826), which stores them as they are
   (`''`/undefined -> null, boolean -> 'TRUE'/'FALSE', standard label -> key or null).
2. What a typed text becomes is decided by TREB's `SetInferredType` (treb-grid/src/types/grid.ts:5680-6033), which
   runs for **every** cell, whatever the LIMS column type: a boolean literal or complex number from the parser
   (:5925-5946), else `ValueParser.TryParse(value)` (:5959), and the result is what `SetRange` stores
   (:6024-6029). There is no check of a text number format ('@'), and the page sets none for text columns
   (recordingGridDocument.ts:741-748 only adds formats for formatted / formula columns).
3. `TryParse` (treb-format/src/value_parser.ts:235-354): leading `'` -> string; `NaN` -> NaN; trims, strips a `$`
   prefix, `(...)`, a trailing `%` and every `,` (for a '.' decimal locale, :278-284), then `Number(x)`; a number
   -> **JS number**; else 'true'/'false' -> boolean; else a date (`TestDate`, :83-224) -> a date serial number;
   else **the text as typed** (string, untrimmed).
4. Selection columns have no list validation in the grid (only the standard column, RecordingGrid.tsx:919-934), so
   a selection cell is typed text like any other.
5. TREB's API `SetRange` (used to seed stored rows, RecordingGrid.tsx:878-881) does NOT parse strings
   (grid.ts:2329-2420 -> grid_base.ts:1631+ `SetCellValue`), so a numeric STRING already stored in a Draft stays a
   string until someone retypes the cell.

**Answer:** typing `10.50` in a **number** column stores the number `10.5`; typing `123` in a **text** column
stores the number `123`; `abc` stores the string `abc`; a **selection** stores its choice text the same way (a
choice `10` is stored as the number `10`); a **standard** stores the composite key of the picked label.

**The reader's rule** (`pageGridValue`, excelRecorderImportCheck.ts:202-239): `''` -> null; a plain decimal
(`/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/` after trimming) -> `Number()`; `true`/`false` (any case) ->
`'TRUE'`/`'FALSE'`; any other text -> the text as typed. **Refused** (`VALUE_UNCLEAR`), because TREB would store
something else or the result depends on the browser / locale: only spaces (TREB stores 0), a leading apostrophe,
NaN, a number written with `$`, brackets, `%`, commas, hex / binary / octal or Infinity, a complex number, a text
that may be read as a date (TestDate's word rule, refusing more, never less, because `Date.parse` differs between
browsers). The rule assumes '.' as the decimal separator (en / th).

## 4. Gate (1c) — run alone, before any Task 3 file existed

```
Test-Path src/services/__tests__/phase95cExcelRecorderImportCheck.test.ts  ->  False   (checked right after)
npx vitest run src/services/__tests__/phase95cExcelRecorderRoundTrip.test.ts
  Start at 16:17:07 — Test Files 1 passed (1) — Tests 4 passed (4) — Duration 11.94s — exit 0
```

Both templates: WITHOUT directions (number / text / selection / standard / formula columns, 4 record inputs —
checkbox true, checkbox false, text, number text — both rounds, temperature instrument, record standard, reportUnit,
columnUnits, spare rows) and WITH two directions (per direction: reportUnit, uucResolution, uucUnit, two inputs,
remark — the template prints REMARK — one direction unticked). Export -> Performed by written into the file ->
read -> check: no refusals, no differences -> `draftUpdate` applied as `transaction.update` would (each sent field
replaced whole; an `undefined` field not sent) -> `draftFingerprint(before) === draftFingerprint(after)`. Two of
the four tests assert every value and its TYPE (10.5 a number, 123 a number in a text column, 'TRUE', choice 10).
No existing file needed changing.

## 5. Exports of the two new service files

`src/services/excelRecorder/excelRecorderReader.ts` (pure: exceljs + types):
- `readExcelRecorderWorkbook(data)` :323 — loads the .xlsx, never throws; `{ ok: true, file }` or `{ ok: false, problems }`.
- `readCellText(cell)` :199 — a cell as text (string, rich text joined, number -> String(n), empty -> ''), else a reason.
- `isValidA1(address)` :166 — a plain A1 address inside Excel's grid.
- `EXCEL_RECORDER_META_KEYS` :123 — the 15 `_meta` keys the builder writes.
- types: `ExcelReadProblemCode` :30, `ExcelReadProblem` :55, `ExcelRecorderMeta` :64, `ExcelFileInput` :85,
  `ExcelFileGridCell` :94, `ExcelFileGrid` :102, `ExcelRecorderFile` :110, `ExcelRecorderReadResult` :116.

`src/services/excelRecorder/excelRecorderImportCheck.ts` (pure; no Firestore calls, no clock for a decision):
- `checkExcelRecorderImport(input)` :364 — refusals, differences, `draftUpdate` (only with no refusal), performedBy, recordRemark.
- `pageGridValue(text)` :202 — Task 1a's rule (section 3).
- `isIsoCalendarDate(text)` :243 — yyyy-mm-dd of a real calendar date.
- types: `ExcelImportProblemCode` :54, `ExcelImportProblem` :88, `JobItemDifference` :97, `DraftUpdate` :116
  (all eight updateDraftRecord fields as required keys), `ExcelImportCheckInput` :118, `ExcelImportCheckResult` :135,
  `PageGridValue` :148.

## 6. Problem codes

Reader (file format and cells):

| Code | Meaning | Ruling |
|---|---|---|
| NOT_XLSX | not a workbook exceljs can load | — |
| NO_META_SHEET | no `_meta` sheet | — |
| META_KEY_MISSING / META_KEY_DUPLICATE | a required `_meta` key missing / there twice | — |
| WRONG_FORMAT | format is not LIMS-EXCEL-RECORDER | — |
| WRONG_FORMAT_VERSION | formatVersion is not "1" | — |
| BAD_META_JSON | context / cellMap / lists not JSON or not the shape | — |
| SHEET_MISSING | a cellMap sheet, or "Lists", missing | — |
| BAD_CELL_ADDRESS | a cellMap address not valid A1 | — |
| BAD_LIST_RANGE | a list range invalid / unreadable, or a cellMap list not one of `_meta` lists' label ranges | — |
| CELL_VALUE | a formula, date, TRUE/FALSE, error, hyperlink or other non-text value in a cell | C3 |
| LABEL_NOT_IN_LIST | a dropdown label not in its list | C3 |

Import check:

| Code | Meaning | Ruling |
|---|---|---|
| RECORD_NOT_DRAFT | R1 record not a Draft | X21 |
| WRONG_RECORD | R2 recordId / jobId / itemId / templateId differ (one problem per id) | X12 |
| TEMPLATE_VERSION_MISMATCH | R3 template version not compatible | X12 |
| NOT_LATEST_EXPORT | R4 no export on the Draft, or not the latest | X12 |
| ALREADY_IMPORTED | R5 this export already imported | X12 |
| DRAFT_CHANGED | R6 fingerprint differs: Draft changed since export, "export again" | X3 |
| JOB_ITEM_NOT_FOUND | R7 Job null, or no item with the record's itemId | X11 |
| JOB_ITEM_CHANGED | R8 one refusal naming every changed field (label, file value, value now) | X11, C1, C2 |
| VALUE_NOT_NUMBER | R9 number grid cell / number record input / direction input / temperature not a number | C3 |
| VALUE_NOT_ALLOWED | R9 Yes/No neither; temperature instrument, record standard (category), grid standard, unit, selection not allowed now | C3, X7 |
| VALUE_BAD_DATE | R9 calibration date not yyyy-mm-dd of a real date | C3 |
| VALUE_UNCLEAR | R9 a grid text the page would not store as typed (section 3) | C3 |
| CELL_MAP_MISMATCH | R9 a target / grid / column the pinned template does not have, a target twice, a target on the wrong sheet, or a template cell the file lacks | C3 |
| REPORT_UNIT_CLEARED | Reporting unit blanked while the Draft has one | owner ruling 2026-12-08 (95C) |
| PERFORMED_BY_BLANK | R10 Performed by blank after trim | C4 |
| CALIBRATION_DATE_BLANK | R10 Calibration date blank | C4 |

## 7. How each blank field is written in `draftUpdate`

| Field | Blank in the file | Copies |
|---|---|---|
| rows / directions[d].rows | cell -> `null`; every row `isRowEmpty` calls empty is dropped wherever it is (X15); all blank -> `[]` | extractInputRows null (recordingGridDocument.ts:816-817); `[]` = EMPTY_DIRECTION's rows (RecordEntryPage.tsx:149); the fingerprint treats `[]` and one blank row alike (draftFingerprint.ts:42-62, tested) |
| recordInputs (text / number) | key deleted from the map | map spread like the page (RecordEntryPage.tsx:866); the prompt's "absent key" (the page would store `''`; same fingerprint) |
| recordInputs (checkbox) | refused (Yes/No must be one of them) | — |
| environment | round left out; a round not required is dropped too | buildEnvironmentFromDrafts(drafts, requiredRoundIndexes(...)) (recordEnvironment.ts:59-92), as keepRequiredRounds on the page (RecordEntryPage.tsx:868) |
| environmentInstrumentId | `''` | handleEnvironmentInstrumentChange (RecordEntryPage.tsx:899-905; "" clears, calibrationRecordService.ts:1691-1692) |
| recordStandardIds | that entry `''`, whole map sent | handleRecordStandardChange (RecordEntryPage.tsx:915-921; calibrationRecordService.ts:1693-1694) |
| columnUnits | key deleted, whole map sent | handleColumnUnitChange (RecordEntryPage.tsx:949-951, :964) |
| reportUnit (record) | **refused** when the Draft has one (REPORT_UNIT_CLEARED); unchanged (`record.reportUnit`, maybe undefined) when it has none or the file has no box | ruling; page's gap RecordEntryPage.tsx:789-800 |
| directions[d].reportUnit / uucResolution / uucUnit / remark | field deleted | handleDirectionPatch deletes undefined fields (RecordEntryPage.tsx:843-846); directionToDocument leaves them out (calibrationRecordService.ts:303-306) |
| directions[d].inputs | key deleted; empty map -> `inputs` left out | types/index.ts:1390-1396 ("a blank box is an absent key") |
| a direction holding nothing | `{ rows: [] }` | EMPTY_DIRECTION (RecordEntryPage.tsx:149) |

Kept as in the Draft (the file has no cell for them; the page keeps them too): keys of recordInputs / columnUnits /
recordStandardIds / directions the template does not list (the page spreads the stored maps, RecordEntryPage.tsx:866,
:826-832, :917, :949); a direction box the template hides; the record-level rows of a template with directions; the
record-level reportUnit when the file has no Reporting unit box.

## 8. Tests

`src/services/__tests__/phase95cExcelRecorderRoundTrip.test.ts` — **4 passed** (GATE):
- template WITHOUT directions: no refusals, no differences, fingerprint unchanged
- template WITHOUT directions: every value comes back with the type the page stores
- template WITH two directions: no refusals, no differences, fingerprint unchanged
- template WITH two directions: both directions come back whole, the unticked one included (F4)

`src/services/__tests__/phase95cExcelRecorderImportCheck.test.ts` — **53 passed**:
- Reader — format checks (14): a file that is not an xlsx is refused (NOT_XLSX); a workbook without a _meta sheet is
  refused (NO_META_SHEET); a wrong format is refused (WRONG_FORMAT); formatVersion '2' is refused
  (WRONG_FORMAT_VERSION); a broken cellMap JSON is refused (BAD_META_JSON); a missing _meta key is refused
  (META_KEY_MISSING); a cellMap sheet that is not in the file, a bad address and an unknown list range are all
  listed; a formula typed into an input cell is a cell problem naming sheet!cell (CELL_VALUE); a Date in an input
  cell is a cell problem (CELL_VALUE), never a guessed date text; every bad cell is listed, not only the first (C3);
  a label not in its list is a cell problem (LABEL_NOT_IN_LIST); a dropdown label is turned into the value LIMS
  stores, outer spaces ignored; a number cell (Excel turned the text cell into a number) is read back as its text;
  rich text is read as its joined text.
- Refusals R1-R10 (13): nothing typed but Performed by: no refusal, draftUpdate given; R1 (RECORD_NOT_DRAFT); R2
  (WRONG_RECORD, one per id); R3 (TEMPLATE_VERSION_MISMATCH); R4 the Draft has no export, or a later one
  (NOT_LATEST_EXPORT); R5 (ALREADY_IMPORTED); R6 (DRAFT_CHANGED, X3); R7 the Job is not found, or the item is no
  longer in it (JOB_ITEM_NOT_FOUND); R8 a changed serial number refuses, one refusal naming the field, file value and
  value now; R8 / C1 a changed resolution, unit or calibration date of the Job item refuses; R8 / C2 a changed
  certificate number, assigned staff or customer contact / email / phone does NOT refuse; R10 / C4
  (PERFORMED_BY_BLANK, CALIBRATION_DATE_BLANK); two problems at once are both listed (R1 and R5), and draftUpdate is
  withheld.
- R9 (11): "abc" in a number grid cell (VALUE_NOT_NUMBER, names sheet!cell); "1,5" in a temperature; number record
  inputs and direction inputs must be numbers too; a temperature instrument removed from the list since the export
  (VALUE_NOT_ALLOWED); a record standard now of another category (VALUE_NOT_ALLOWED, X7); an unknown standard key
  exported as "— not in the standard list" (VALUE_NOT_ALLOWED); 2026-02-30 as calibration date (VALUE_BAD_DATE); a
  Yes/No value that is neither (VALUE_NOT_ALLOWED); a grid text the record page would not store as typed
  (VALUE_UNCLEAR); cell map damage: a target the template does not have, and the same target twice
  (CELL_MAP_MISMATCH); a Reporting unit cleared in the file while the Draft has one (REPORT_UNIT_CLEARED, ruling
  2026-12-08).
- Differences (3): a calibration date changed in the file gives one difference; without directions, a resolution /
  unit changed in the file are listed (a blank too); with directions, a direction's own resolution / unit are never
  listed.
- Draft content (6): rows: a blank row between two data rows is dropped (X15); rows: spare rows typed are imported in
  order, the blank spare rows between them dropped; rows: an all-blank grid gives [] (the fingerprint treats it as
  the page's one blank row); environment: a temperature in a round that is not required is dropped; blank fields
  are cleared the way the page clears them; directions: cleared boxes are left out; a direction holding nothing is
  { rows: [] }.
- Task 1a per column type (4): number column: "10.50" is stored as the number 10.5; text column: "123" is stored as
  the number 123 (TREB parses every grid column), "abc" as text; selection column: the picked label is stored as its
  choice ("10" as the number 10); standard column: the picked label is stored as its composite key.
- pageGridValue / isIsoCalendarDate (2).

One test failed on its first run and was fixed in the test, not the code: "a Date in an input cell". exceljs saves
a Date in a cell that keeps the text format '@' as its serial number, which reads back as a number (`46364`), not a
date. A date typed or pasted in Excel also takes a date format; the test now sets one, and the reader then refuses
it (CELL_VALUE). See open point 5.

## 9. Final checks

| Check | Result |
|---|---|
| `npx vitest run --reporter=dot` (whole suite, 16:22:01-16:27:53) | **348 files passed / 6388 tests passed, 0 failed**, exit code **0** (up from 346 / 6331: +2 files, +57 tests = 4 + 53). No "onTaskUpdate" errors this time, so no rerun. |
| `npx tsc --noEmit` | exit **0** (run after Task 2, and again before the suite) |
| `npm run build` | **not run**: only new files were added, nothing in the app imports them, and no existing source file was touched (the prompt's rule) |

`git status` after the work: the same six modified files and untracked docs / tests as at the start, plus exactly
the five new files (src/services/excelRecorder/excelRecorderReader.ts, excelRecorderImportCheck.ts,
src/services/__tests__/phase95cExcelRecorderRoundTrip.test.ts, phase95cExcelRecorderImportCheck.test.ts,
docs/PHASE_95C_RESULT.md). draftFingerprint.ts and excelRecorderWorkbook.ts keep their 95B times (11:03 / 11:14);
`git diff --stat` of the tracked files is unchanged (211 insertions, 4 deletions in the six 95A/95B files).

## 10. Prompt facts found wrong or imprecise

1. **(STOP)** "Write a cleared field exactly the way the page clears it through updateDraftRecord" cannot be done for
   the record-level `reportUnit` (see the top). Ruled: refuse (`REPORT_UNIT_CLEARED`). So `draftUpdate.reportUnit`
   is the one key that may hold `undefined`.
2. Task 1a's question asks per column type; the type does not matter — TREB parses every grid column alike, so
   `123` typed in a **text** column is stored as the number 123 (section 3).
3. "a selection not in that column's choices" — the page's grid does not enforce choices (no validation on
   selection columns, RecordingGrid.tsx:919-934). The file's dropdown does; refusing is kept as the prompt says.
4. "recordInputs: blank text or number -> absent key" — the page stores `''` for a cleared text field
   (RecordEntryPage.tsx:864-866). Same fingerprint; the prompt's "absent key" was followed.
5. The import list for excelRecorderImportCheck.ts lacks `reportBlockText.ts`: `textBlocksUseRemark` is needed to
   know whether the file must have a direction Remark box (the builder uses it, excelRecorderWorkbook.ts:691). It is
   imported (read only; no file changed).
6. Anchors slightly off (harmless): `uniqueEntries` :274-290 (not :291); `withStoredValues` :328-337;
   `RecordContextSnapshot` :1334-1365 (not :1370); `enabledDirections` is declared at recordEnvironment.ts:309
   (:311 is inside its signature); `buildContextSnapshot` :1394-1425; `extractInputRows` :802-826.
7. Everything else read and true: excelRecorderWorkbook.ts 826 lines and every anchor listed; draftFingerprint.ts
   :49 / :104 / :166; RecordRow :1315, RoundEnvironment :1317, RecordDirectionData :1374, RecordInputValue comment
   :1110-1114, CalibrationRecord :1425, excelExport :1579, ExcelExportInfo :1588, DirectionInputField :1158;
   trimTrailingEmptyRows :128 (keeps one row); updateDraftRecord :1652 and its eight fields; parseFiniteNumber :46
   (not exported); buildEnvironmentFromDrafts :59; requiredRoundIndexes :81; keepRequiredRounds :114;
   RecordEntryPage.tsx :149, :270, :274, :360, :871-879, :1095-1102, :1173-1175, :1438; isRowEmpty :84; the 95B
   test's describe blocks :261 / :449 / :515.

## 11. Open points for 95D

1. **Store what the check returns beside the Draft**: `performedBy` and `recordRemark` (X10/X14), and the imported
   `exportId` (so the next check gets `alreadyImportedExportId`, X12). Both texts are returned as typed (not
   trimmed); 95D decides whether to trim.
2. **Differences** (calibration date; UUC resolution / unit without directions) are only listed. After the user
   confirms, 95D writes them to the Job item. That Job item change makes the same file fail R8 (C1) if checked
   again, which is right once it has been imported (R5 refuses it anyway).
3. **Reporting unit** cannot be cleared by an import (ruling). If 95D wants clearing, updateDraftRecord needs to
   accept a clear (e.g. `deleteField`), which changes an existing file and needs the owner's permission.
4. **Numeric strings already stored in a Draft grid cell** (only through paths that do not type, e.g. scripts —
   TREB's seeding SetRange keeps strings) come back as numbers, as if retyped. The Draft content then changes type
   (fingerprint differs from before), though the value is the same. Not seen in the gate's page-stored fixtures.
5. **Dates in Excel**: a date with a date format is refused (CELL_VALUE); a date serial in a cell that kept the text
   format reads as the number Excel shows (e.g. `46364`) — refused as a calibration date (VALUE_BAD_DATE), accepted
   as a number in a number grid column. The Import screen's wording should say "type dates as text yyyy-mm-dd".
6. **VALUE_UNCLEAR** refuses grid texts like `1-2`, `5%`, `1,000`, `12/08/2026`, `$5` that the page's grid would
   turn into other values. If a template's text column legitimately holds such texts, the user must change them;
   95D may want a clear explanation in the refusal list.
7. The rule assumes '.' as the decimal separator (en / th). A browser with a ',' locale would store `10.5` typed on
   the page as 105 (TREB value_parser.ts:286-290) — a page issue outside 95C, noted only.
8. `checkExcelRecorderImport` calls `buildContextSnapshot`, which sets `capturedAt: new Date()`; the time is not
   used for any decision.
9. Excel's own conversion of a text cell to a number (only if the '@' format was removed) loses trailing zeros in
   record inputs / direction inputs (`0.10` -> `0.1`); the grid stores numbers anyway.
