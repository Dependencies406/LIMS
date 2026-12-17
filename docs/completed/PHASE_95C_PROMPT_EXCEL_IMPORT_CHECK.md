# Phase 95C — Excel Recorder: read an exported workbook + import checks

## Model and effort
**Claude Opus 5.5 · Effort: Maximum**
This phase turns a file typed on site into the content that will REPLACE a Draft (X21). Its failure mode is
silent: a reading put in the wrong row or column, a number turned into text (or text into a number), a blank
taken as 0, a dropdown label kept instead of the value LIMS stores, or a check that lets a stale file through.
None of these would show as an error; they would show as a wrong certificate. The hard part is matching EXACTLY
what the record page stores for each kind of cell, so that "export, then read back with nothing typed" gives the
same Draft (Task 1). Stop, do not work around, if: the round-trip gate cannot be made to pass without changing an
existing file; the record page's stored type for a typed grid number cannot be determined from code (Task 1a); or
a fact below is wrong.

## Context for a fresh session
- Series status, owner rulings X1-X22 and 95B rulings: `docs/PHASE_95B_STATUS.md`.
- The file format this phase reads: `docs/completed/PHASE_95B_RESULT.md` section 5.
- No ADR yet for the Excel Recorder (95E).

Verified facts (planner, read on 2026-12-08, HEAD 53b74df, 95A/95B edits uncommitted on disk):
- `src/services/excelRecorder/excelRecorderWorkbook.ts` (826 lines):
  - constants `EXCEL_RECORDER_FORMAT = 'LIMS-EXCEL-RECORDER'` :51, `EXCEL_RECORDER_FORMAT_VERSION = 1` :52,
    `SPARE_ROW_COUNT` :56, sheet names `RECORD_SHEET` 'Record' :57, `DATA_SHEET` 'Data' :58, `LISTS_SHEET`
    'Lists' :59, `META_SHEET` '_meta' :60.
  - exported types: `ExcelInputTarget` :100-116 (16 kinds: performedBy, calibrationDate, uucResolution,
    uucUnit, remark, recordInput{id}, envTemperature{roundIndex}, envInstrument, recordStandard{id},
    reportUnit, columnUnit{key}, dirReportUnit{dir}, dirUucResolution{dir}, dirUucUnit{dir},
    dirInput{dir,id}, dirRemark{dir}); `ExcelInputCell` :118 {sheet, cell, target, list?};
    `ExcelGridColumn` :127 {key, col, type: text|number|selection|standard, list?}; `ExcelGridMap` :137
    {sheet, dir (null without directions), firstRow, rowCount, columns}; `ExcelCellMap` :148;
    `ExcelListInfo` :154 {name, labels, values} (absolute ranges on 'Lists', row for row).
  - Lists: `ListsWriter.add` :303-325 (class :294) writes a label column then a value column, header in row 1, entries
    from row 2; an empty list still has the one-cell range `$2:$2`. `uniqueEntries` :274-291 keeps the first
    entry per value and makes labels unique by appending " [value]". `withStoredValues` :328-338 adds each
    stored value that is not in the list, with labels such as `<id> — not in the temperature instrument list`,
    `<id> — not in the <label> list`, `<key> — not in the standard list`, or the value itself.
  - Yes/No list :397-400: labels 'Yes'/'No', values 'true'/'false'. A checkbox writes
    `value === true ? 'true' : 'false'` (:620), so an unticked or absent box exports as 'No'.
  - Record sheet inputs: Performed by (always '', :590), Calibration date (from the Job item, :594),
    UUC resolution / UUC unit only WITHOUT directions (:597-602), record inputs (heading :610), environment
    rounds 1..roundCount + Temperature instrument (heading :634), record standards (heading :657), units
    (heading :669), Remark only WITHOUT directions (always '', :686-687).
  - Grid sheets :690-796 (loop :692): per direction: Reporting unit (when `templateUsesReportUnit`), UUC resolution / unit
    unless `hideDirectionUucBoxes`, one box per `directionInputs`, Remark only when
    `textBlocksUseRemark(template.reportBlocks)`. Body rows = `trimTrailingEmptyRows` of the Draft rows plus
    `SPARE_ROW_COUNT` when `allowRowAdd`; a dropdown cell holds the LABEL (`labelOf`), every other cell the
    stored value as text (`storedText`).
  - `_meta` :798-820 (written :817): rows A=key, B=value, all TEXT: format, formatVersion, exportId, recordId, jobId, itemId,
    templateId, templateVersion, exportedAt, exportedBy, exportedByName, draftFingerprint,
    context (`JSON.stringify({ job, item })`, no capturedAt), cellMap (JSON), lists (JSON).
- `src/services/excelRecorder/draftFingerprint.ts`: `draftContentForFingerprint` :104,
  `async draftFingerprint(template, record)` :166 (64 uppercase hex). Canonical JSON keeps value TYPES
  (a number 10.5 and a string "10.5" give different fingerprints); a blank row BETWEEN data rows stays
  (comment above `normaliseRows` :49).
- `src/types/index.ts`: `RecordRow = Record<string, string | number | null>` :1315; `RoundEnvironment` :1317
  (`temperatureC: number`); `RecordContextSnapshot` :1334-1370; `RecordDirectionData` :1374 (`inputs?:
  Record<string, string>` kept as typed, blank = absent key; `remark` as typed, absent when blank);
  `RecordInputValue = boolean | string | number` (number field = typed text while Draft, comment :1110-1114);
  `CalibrationRecord` :1425; `excelExport?: ExcelExportInfo` :1579; `ExcelExportInfo` :1588-1599;
  `DirectionInputField` :1158 {id, label} (no type field).
- `src/services/calibrationRecordService.ts`: `trimTrailingEmptyRows` :128 (keeps one row);
  `buildContextSnapshot(job, item)` :1394-1424 (exported); `updateDraftRecord(id, updates)` :1652, whose
  `updates` is a Partial Pick of exactly: environment, rows, reportUnit, columnUnits, recordInputs, directions,
  environmentInstrumentId, recordStandardIds.
- `src/services/recordEnvironment.ts`: `parseFiniteNumber` :46 (NOT exported: trim, '' -> null,
  `Number(...)`, finite or null); `buildEnvironmentFromDrafts(drafts, requiredRounds?)` :59;
  `requiredRoundIndexes` :81; `keepRequiredRounds` :114; `enabledDirections` :311 (an unticked direction KEEPS
  its draft rows, owner ruling F4; the page keeps the direction map when a box is unticked,
  RecordEntryPage.tsx:871-879).
- `src/services/recorderTemplateMockup.ts`: `isRowEmpty(template, row)` :84.
- `src/services/recordingGridDocument.ts`: `extractInputRows` :802-825 — how the record page turns grid cell
  values into `RecordRow`: formula columns skipped; standard cell -> composite key via label lookup or null;
  undefined / '' -> null; boolean -> 'TRUE'/'FALSE'; otherwise the raw grid value AS IS (string or number, as
  the grid engine TREB returned it).
- `src/pages/RecordEntryPage.tsx`: grid standard options = `filterStandardOptionsByCategory(await
  loadStandardOptions(), version.snapshot.standardCategories)` :360; temperature instruments state :270;
  record-standard equipment state :274, filtered per entry by `allowed.has(eq.category)` :1438;
  `onScreenDraftFields` :1095-1102; `handleExportExcel` :1129-1198 passes `standardOptions`,
  `temperatureInstruments`, `recordStandardEquipment` to the builder :1173-1175.
- `exceljs` ^4.4.0 is a dependency; 95B's tests already load a written buffer back
  (`src/services/__tests__/phase95bExcelRecorderWorkbook.test.ts`, firebase mocked at :9 with the existing
  fakeFirestore; describe blocks :261 without directions, :449 with two directions, :515 guards).

The problem: 95B makes the file; nothing reads it back. 95D (the Import screen) needs one pure function that
reads the file and one that says: refused and why; which Job-item values differ and need confirming; and the
exact `updateDraftRecord` content to write. This phase builds and proves those two functions. No screen.

Owner rulings that bind this phase: X3, X7, X9, X10, X11, X12, X14, X15, X16, X21 (in the STATUS file) and,
new on 2026-12-08:
- **C1** A Job item's resolution, unit or calibration date changed in LIMS after the export -> REFUSED (X11).
- **C2** These changes after the export do NOT refuse: item `certificateNumber`, job `assignedStaff`,
  `customerContact`, `customerEmail`, `customerPhone`. Every other context field does (X11).
- **C3** Any bad value in the file refuses the WHOLE file; every bad cell is listed (sheet, cell, reason).
- **C4** Performed by blank -> refused. Calibration date blank -> refused.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_95C_PROMPT_EXCEL_IMPORT_CHECK.md — this file
  - docs/completed/PHASE_95B_RESULT.md section 5 — the file format
  - src/services/excelRecorder/excelRecorderWorkbook.ts — the writer you are reading back (whole file)
  - src/services/excelRecorder/draftFingerprint.ts — the fingerprint (whole file)
  - src/services/recordingGridDocument.ts:802-825 — extractInputRows (what the page stores per grid cell)
  - src/services/recordEnvironment.ts:40-120 and :300-330 — environment rounds, enabledDirections
  - src/services/calibrationRecordService.ts:120-140, :1361-1424, :1652-1704 — trimTrailingEmptyRows,
    jobReceivedDate + buildContextSnapshot, updateDraftRecord (how each field is written and cleared)
  - src/types/index.ts:1098-1125, :1155-1170, :1205-1290, :1315-1430, :1574-1599 — the types named above
  - src/services/__tests__/phase95bExcelRecorderWorkbook.test.ts:1-260 — fixture and mock pattern to reuse
Do not read or survey anything else unless a task below names it.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
    netstat -ano | findstr :5173

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui at 53b74df. Expected `git status`: modified RecordEntryPage.tsx,
RecorderTemplateBuilderPage.tsx, calibrationRecordService.ts, recorderTemplateService.ts,
templateVerification/templateImpact.ts, types/index.ts; untracked 95A/95B docs, the two phase95b tests,
phase95aTemplateFormCode.test.ts and src/services/excelRecorder/ (95A + 95B, uncommitted, expected).
Known leftover worktree .claude/worktrees/phase-75-email-code-login-5aad3b (detached, prunable): do not touch.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_95B_RESULT.md — final 346 files / 6331 tests, 0 failed, tsc exit 0,
build exit 0.

    $since = (Get-Item docs\completed\PHASE_95B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now. The baseline is 95B's final counts;
say so in the RESULT and show the empty list. Otherwise: report the list, then run
npx vitest run --reporter=dot and npx tsc --noEmit once and record those counts as the baseline.

## Task 1 — the reader and the round-trip GATE (nothing else starts until 1c passes)

1a. FIND OUT FIRST, write the answer into the RESULT before coding: what JavaScript type the record page
    stores in RecordRow for a value typed into a grid column of each input type (text, number, selection)
    — e.g. typing 10.50 in a number column and 123 in a text column. extractInputRows passes the grid
    engine's value through as is (recordingGridDocument.ts:820-822), so the answer depends on what TREB
    returns from GetRange for each column. Find it in code or existing tests (grep the __tests__ of
    RecordingGrid / recordingGridDocument for typed numbers); quote file:line. If it cannot be settled from
    code or tests, STOP and report — do not guess. The rule you find becomes the reader's rule: a grid cell
    is converted to exactly the type and value the page would store for the same typed text.

1b. New file src/services/excelRecorder/excelRecorderReader.ts (pure; exceljs + types only; no Firestore):
    export async function readExcelRecorderWorkbook(data: ArrayBuffer | Uint8Array): Promise<ExcelRecorderReadResult>
      - loads with exceljs; never throws for a bad file: returns { ok: false, problems } instead.
      - FORMAT checks (each a problem with a code): not loadable as .xlsx; no '_meta' sheet; a required _meta
        key missing; format !== EXCEL_RECORDER_FORMAT; formatVersion !== '1'; context / cellMap / lists not
        valid JSON or not the expected shape; a cellMap sheet or 'Lists' sheet missing; a cell address not
        valid A1; a list range in cellMap not one of the _meta lists' label ranges.
      - reads every cellMap input cell and every grid body cell (firstRow .. firstRow+rowCount-1) as TEXT:
        string -> as is; exceljs rich text -> its joined text; a number (Excel turned the text cell into a
        number) -> String(n); null/undefined -> ''. A formula cell, a Date, a boolean, an error value or any
        other type -> a C3 cell problem ("<sheet>!<cell>: <reason>"), not a guess.
      - dropdown cells: label -> stored value through the FILE's own Lists sheet (labels column -> values
        column, row for row, per the _meta `lists` entry whose `labels` equals the cell's `list`). Compare the
        label after trimming outer spaces. '' stays ''. A label not in its list -> C3 cell problem.
      - returns { ok: true, file } where file = { meta: { every _meta key, context parsed, templateVersion as
        text }, inputs: Array<{ sheet, cell, target, text }> (text = the stored value for dropdowns),
        grids: Array<{ sheet, dir, rows: Array<Array<{ cell, key, type, text }>> }> } — plain data, no
        conversion to Draft types yet.
    Export the result types.

1c. GATE tests, new file src/services/__tests__/phase95cExcelRecorderRoundTrip.test.ts, using the 95B
    fixtures' pattern (build with buildExcelRecorderWorkbook, writeBuffer, then read):
      - template WITHOUT directions and template WITH two directions, each with a Draft holding: grid rows
        with number, text, selection and standard cells; record inputs (checkbox true, checkbox false, text,
        number typed text); every environment round; temperature instrument; record standards; reportUnit;
        columnUnits; per-direction reportUnit, uucResolution, uucUnit, inputs and remark (remark only when
        the template prints REMARK). No blank row between data rows (see Task 2 rows rule).
      - export -> read -> Task 2's check with nothing typed (Performed by filled in the test buffer by
        writing the cell, since the export leaves it blank) -> no refusals -> apply `draftUpdate` to the same
        record (as Firestore's transaction.update would: listed fields replaced whole) ->
        draftFingerprint(before) === draftFingerprint(after).
    Run this file alone and record the result (time + counts) BEFORE starting Task 3. If it cannot pass
    without changing an existing file, STOP and report.

## Task 2 — the import check

New file src/services/excelRecorder/excelRecorderImportCheck.ts (pure; may import from draftFingerprint.ts,
calibrationRecordService.ts (buildContextSnapshot, trimTrailingEmptyRows only), recordEnvironment.ts,
recorderTemplateMockup.ts (isRowEmpty), recordingGridDocument.ts, forceUnits.ts, referenceStandardOptions.ts
types, the 95B builder's exported constants/types):

    export async function checkExcelRecorderImport(input: {
      file: ExcelRecorderFile;                 // from Task 1b, ok: true
      record: CalibrationRecord;               // the record as it is NOW in LIMS
      template: RecorderTemplate;              // its PINNED version snapshot
      job: Job | null;                         // the Job as it is NOW (null = not found)
      standardOptions: StandardOption[];       // as the page builds them (RecordEntryPage.tsx:360)
      temperatureInstruments: EquipmentRecord[];
      recordStandardEquipment: EquipmentRecord[];
      alreadyImportedExportId?: string;        // 95D will store it on the record; absent = none yet
    }): Promise<ExcelImportCheckResult>

Result: { refusals: ExcelImportProblem[]; differences: JobItemDifference[]; draftUpdate?: DraftUpdate;
performedBy: string; recordRemark: string } — `draftUpdate` present ONLY when refusals is empty.
ExcelImportProblem = { code, message (English, names sheet!cell when there is one), sheet?, cell? }.
DraftUpdate = Parameters<typeof calibrationRecordService.updateDraftRecord>[1] with ALL eight fields set,
because the import replaces the whole Draft content (X21).

Checks — collect ALL refusals, do not stop at the first:
  R1 record.status !== 'draft'.
  R2 meta recordId / jobId / itemId / templateId differ from the record.
  R3 meta templateVersion !== String(record.templateVersion) (template version not compatible).
  R4 record.excelExport absent, or meta exportId !== record.excelExport.exportId (not the latest export, X12).
  R5 meta exportId === alreadyImportedExportId (file already imported, X12).
  R6 await draftFingerprint(template, record) !== meta draftFingerprint (Draft changed in LIMS since the
     export, X3: "export again").
  R7 job null, or no job.equipment item with id === record.itemId.
  R8 X11 + C1 + C2: buildContextSnapshot(job, item) compared field by field with meta context; compared
     fields = job: jobId, title, customerName, customerAddress, receivedDate; item: name, manufacturer,
     model, serialNumber, assetTag, accessories, machineLocation, resolution, unit, calibrationDate,
     calibrationMethods. NOT compared (C2): item.certificateNumber, job.assignedStaff, customerContact,
     customerEmail, customerPhone. One refusal naming every differing field (label, value in file, value now).
  R9 C3 value problems (one problem per bad cell, all listed):
     - number grid columns, record inputs of type 'number', direction inputs, environment temperatures:
       non-blank text that is not a finite number by the same rule as recordEnvironment.ts parseFiniteNumber
       (it is not exported: re-implement the same 4 lines with a comment pointing at :46, do NOT edit that file);
     - dropdown values (already turned into stored values by the reader) that are not allowed NOW:
       Yes/No not 'true'/'false'; temperature instrument not an id in temperatureInstruments; a record
       standard not an id in recordStandardEquipment of that entry's categories (X7); a grid standard not a
       key in standardOptions; reportUnit / dirReportUnit not in FORCE_UNITS; columnUnit not in that
       column's unitChoices; a selection not in that column's choices;
     - calibration date not yyyy-mm-dd of a real calendar date;
     - cellMap sanity: a target id / dir / grid key / column type that the pinned template does not have,
       or the same target twice (file damaged).
  R10 C4: Performed by blank (after trim); Calibration date blank.

Differences (X9/X16; NOT refusals; listed for the user to confirm in 95D):
  calibrationDate from the file vs the Job item now; and for a template WITHOUT directions uucResolution and
  uucUnit vs the Job item now. Compare trimmed text; list only when different (a blank in the file that
  differs from a non-blank Job value IS listed). Directions' own resolution/unit are overrides, never compared.

DraftUpdate construction (mirror the page, never invent):
  - rows / directions[dir].rows: grid rows converted per Task 1a; every row that isRowEmpty calls empty is
    dropped, wherever it is (X15); an all-blank grid gives the same value the page holds for "no rows"
    (decide from trimTrailingEmptyRows / the fingerprint's rule, state it in the RESULT).
  - recordInputs: checkbox 'true' -> true, 'false' -> false; text / number fields as typed text; blank text
    or number -> absent key.
  - environment: buildEnvironmentFromDrafts(drafts, requiredRoundIndexes(template, newRecordInputs)) — a
    temperature typed in a round that is not required is dropped, as on the page.
  - environmentInstrumentId, recordStandardIds, reportUnit, columnUnits, per-direction reportUnit /
    uucResolution / uucUnit / inputs / remark: blank means cleared. Write a cleared field exactly the way the
    page clears it through updateDraftRecord (read :1652-1704 and the page handlers it names; quote file:line
    in the RESULT). If clearing needs a value updateDraftRecord does not accept, STOP and report.
  - an unticked direction keeps its sheet's data (F4); a direction holding nothing gets the page's
    EMPTY_DIRECTION shape ({ rows: [] }, RecordEntryPage.tsx:149).
  - performedBy and recordRemark are returned beside draftUpdate, never inside it (X10/X14; 95D stores them).

## Task 3 — check tests

New file src/services/__tests__/phase95cExcelRecorderImportCheck.test.ts (fixtures from Task 1c may be shared
through a small helper inside the test files; do not touch 95B's tests). At least one test per item:
  - reader: not an xlsx; no _meta; wrong format; formatVersion '2'; broken cellMap JSON; a formula typed into
    an input cell; a Date in an input cell; a label not in its list; a number cell read back as text.
  - R1..R10 each refuse with its own code; two problems at once are both listed.
  - R8: a changed serialNumber refuses; a changed resolution / unit / calibrationDate refuses (C1); a changed
    certificateNumber, assignedStaff, customerContact, customerEmail, customerPhone does NOT refuse (C2).
  - R9: "abc" in a number grid cell; "1,5" in a temperature; a removed temperature instrument; a record
    standard of another category; an unknown standard key exported with "— not in the standard list";
    2026-02-30 as calibration date.
  - differences: calibration date changed in the file -> one difference; resolution / unit changed in the
    file (no directions) -> listed; with directions -> never listed.
  - rows: a blank row between two data rows is dropped; spare rows typed -> imported in order; all blank.
  - environment: a temperature in a round that is not required is dropped.
  - a typed value in Excel becomes exactly what the page would store (Task 1a rule), one test per column type.

## Task 4 — Final checks
    npx vitest run --reporter=dot   (whole suite — always)
    npx tsc --noEmit                (always)
    npm run build                   (not required — only new files are added and nothing in the app imports
                                     them yet; run it anyway ONLY if you had to touch an existing source file,
                                     which needs the owner's permission first)
Read only each run's summary: test files / tests / failed, and the exit code. If vitest exits 1 with 0 failed
and only "Timeout calling onTaskUpdate" unhandled errors (as in 95B), report them exactly and rerun the suite
once; that is not a failure to fix. If anything fails, list the failing files, run each alone once, and report
both results. Do not change them.

## Task 5 — Report
Write docs/PHASE_95C_RESULT.md containing:
  1. Pre-work output with full paths and HEAD; dev server PID and its folder.
  2. Baseline: run, or carried from 95B with the empty change list shown.
  3. Task 1a answer with file:line evidence (stored type per grid column type).
  4. Gate (1c): time of the lone run, counts, BEFORE any Task 3 file existed.
  5. Every exported function and type of the two new service files, one line each.
  6. Problem codes: code -> meaning -> which ruling (X3, X7, X11, X12, C1-C4).
  7. How each blank field is cleared in draftUpdate, with the file:line it copies.
  8. Exact test names of both new test files with pass counts.
  9. Final counts: files / tests / failed, exit codes of vitest and tsc; build ran or not and why.
  10. Every fact in this prompt found wrong or imprecise, with the correct anchor.
  11. Open points for 95D (anything this phase found that the Import screen must decide).

## Constraints
  - Touch ONLY: new src/services/excelRecorder/excelRecorderReader.ts, new
    src/services/excelRecorder/excelRecorderImportCheck.ts, new
    src/services/__tests__/phase95cExcelRecorderRoundTrip.test.ts, new
    src/services/__tests__/phase95cExcelRecorderImportCheck.test.ts, new docs/PHASE_95C_RESULT.md.
    Anything else, stop and ask — including excelRecorderWorkbook.ts, draftFingerprint.ts and
    recordEnvironment.ts.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies (exceljs is already there).
  - No Firestore / Storage reads or writes in the new service files; no React; no clock (no Date.now /
    new Date() for decisions).
  - No UI, no Import button, no file SHA-256, no Storage upload, no rules change, no deploy, no commit (95D).
  - Never turn a bad value into a guess: a value that cannot be read exactly is a C3 problem.
  - Never write a label where LIMS stores a value (dropdowns), never 0 for a blank.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. Planner VERIFY of docs/PHASE_95C_RESULT.md passes: pre-work correct; the round-trip gate passed alone
   before Task 3 for both templates (with and without directions); every refusal R1-R10, C1-C4 and the
   difference list have their own passing test; only the five named files are new and nothing else changed
   (`git status`); whole suite 0 failed and tsc exit 0.
2. No owner device check and no planner Chrome check in this phase: nothing on screen changes (the Import
   screen is 95D).
