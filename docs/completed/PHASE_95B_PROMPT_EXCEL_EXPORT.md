# Phase 95B — Excel Recorder: Export (workbook builder + Export button)

## Model and effort
**Claude Opus 5.5 · Effort: Maximum**
The file written here is the contract 95C (read + checks) and 95D (import) are built on. Its failure mode is
silent: a wrong draft fingerprint either refuses a good file or accepts a changed Draft; a wrong cell map puts a
reading in the wrong place at import. The hard parts are the draft fingerprint (Task 1, the gate) and the
cell map in the hidden sheet (Task 3). STOP and report, do not work around, if: `globalThis.crypto.subtle` is not
available in the vitest environment; exceljs ^4.4.0 cannot write sheet protection, unlocked cells, list data
validation or a 'veryHidden' sheet; or any fact below is wrong.

## Context for a fresh session
Series status: `docs/PHASE_95A_STATUS.md` (goal, owner rulings X1-X22, 95A closed; 95B rulings B1-B6 added).
Previous RESULT: `docs/completed/PHASE_95A_RESULT.md` (final 344 files / 6288 tests, 0 failed, tsc 0, build 0;
HEAD 53b74df; 95A edits are NOT committed — they are the base of this phase, do not touch or revert them).

Owner rulings for this phase (2026-12-08, from STATUS):
- B1 Input cells are TEXT-format cells (numFmt '@'): what is typed is kept exactly (10.50 stays "10.50"), as LIMS
  keeps typed text. Bad numbers are caught at import (95C), not by Excel.
- B2 Export saves the Draft first (the same save Commit does), then builds the file from what was saved.
- B3 Form code / revision not set on the pinned template -> the header cells are left blank; Export still works.
- B4 Owner will open the file on Excel for Windows, iPad/iPhone and Android.
- B5 One sheet per direction; the general data on the first sheet.
- B6 No company logo.
Series rulings that bind this phase: X1 (record page only), X2 (one file per record), X5, X6 (all cells locked
except inputs + hidden metadata sheet), X7 (standards as dropdowns listed from Equipment Control at export),
X9/X16 (resolution / unit / calibration date are input cells), X10 (Remark box), X13 (header: company data from
Settings + form code / revision), X14 (assigned staff printed + "performed by" input), X15/X18 (templates that
allow adding rows get 20 spare blank rows), X19 (no new permission key), X20 (English labels = the template's own
names, Thai filling hints), X21 (export fills in the Draft's current values).

Verified facts (planner, read only, 2026-12-08):
- `exceljs` ^4.4.0 is a dependency (package.json:31), used as `import ExcelJS from 'exceljs'`
  (src/services/documentIndexExcelExportService.ts:2; browser download pattern :86-93).
- `CalibrationRecord` src/types/index.ts:1425; its last field `statusBeforeVoid` :1573. It has NO updatedAt.
  `RecordContextSnapshot` :1334; `RecordDirectionData` :1374 (`uucResolution`, `uucUnit`, `inputs`, `remark`).
  `RecorderTemplate` :1190 with `formCode` / `formRevision` :1199-1200 (95A). `RecordColumn` :620, `type` is
  'text' | 'number' | 'selection' | 'formula' | 'standard'; 'standard' cells store `equipmentId::equationId`.
- firestore.rules:712-714: a draft -> draft update has NO field restriction and no permission gate, so a new
  field written on a Draft needs NO rules change. (Do not edit firestore.rules.)
- calibrationRecordService.ts: `documentToRecord` :1139-1237 (whitelists fields; ends with `statusBeforeVoid`
  :1235); `recordToDocument` :1239; `resolveStaffName` :1370 (not exported); `buildContextSnapshot(job, item)`
  :1391-1422 (not exported); `updateDraftRecord` :1649-1702 (transaction, refuses a non-draft, writes only the
  fields it names); `createRevision` :2132 builds the revision from an explicit field list (:2175-2200), so a new
  record field is NOT copied to a revision. `trimTrailingEmptyRows` :127 uses `isRowEmpty`
  (src/services/recorderTemplateMockup.ts:84: a row is empty when every non-formula cell is null/undefined/'').
- src/services/templateVerification/verificationEvidence.ts:32 `sha256HexOf(bytes)` -> 64 uppercase hex chars,
  via `globalThis.crypto.subtle`. Reuse it; do not write a second SHA-256.
- companyInfoService.ts: `getCompanyInfo` :43 (may return null), `formatCompanyAddress` :239,
  `formatCompanyContact` :256.
- referenceStandardOptions.ts: `StandardOption` :45 (`key` = cell value, `label` e.g. "CAL-FRC-001 — 1-10 N"),
  `loadStandardOptions` :118, `filterStandardOptionsByCategory` :148.
- RecordEntryPage.tsx: Draft created on open :284-288; the page loads, Draft only: `standardOptions` :354
  (filtered by the pinned template's standardCategories), `temperatureInstruments` :362-377 (category 'TMP'),
  `recordStandardEquipment` :383-393 (all Equipment Control items; each record standard filters by its own
  categories :1360-1361). Picker labels: `${eq.id} — ${eq.name}` (:1321, :1388). Reporting unit choices:
  `FORCE_UNITS` (:1467, from src/services/forceUnits.ts:26). Column unit choices: `column.unitChoices` (:1498).
  `isReadOnly` :407 (= not draft). UUC resolution / unit for a template without directions come from the Job
  item while Draft (:433-444). `onScreenDraftFields()` :1089-1096 is what Commit saves first (:1103).
  Draft button group with "Save Draft": :1793-1804. reportUnit / columnUnits are saved at once on change
  (:794, :958), not through onScreenDraftFields.
- Column `preInput` is NOT applied anywhere while recording: `grep -rln preInput src` finds only the Builder,
  templateImpact.ts and types. So the Excel file shows the Draft's values only; do NOT apply preInput (X21's
  "pre-inputs" has nothing to copy; the planner reports this to the owner).
- New drafts start with `min(defaultRowCount, 5)` blank rows (src/services/draftStartingRows.ts:14-22).

The problem: there is no way to record on site when LIMS cannot be reached. This phase produces the export half:
a protected .xlsx built from the saved Draft, plus the export record on the Draft that 95C/95D will check against.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_95B_PROMPT_EXCEL_EXPORT.md — this file
  - src/types/index.ts :620-760 (RecordColumn), :1098-1110, :1139-1200, :1334-1425, :1425-1575 — the shapes
  - src/services/calibrationRecordService.ts :120-152, :1139-1240, :1365-1422, :1642-1702 — trim, converter,
    context snapshot, draft update
  - src/services/templateVerification/verificationEvidence.ts :25-40 — sha256HexOf
  - src/services/recordEnvironment.ts :81-107 (requiredRoundIndexes, environmentRoundName) — round labels/hints
  - src/services/referenceStandardOptions.ts :40-160 — StandardOption and its loaders
  - src/pages/RecordEntryPage.tsx :196-300, :345-400, :1085-1110, :1300-1400, :1455-1505, :1790-1810
  - src/modules/recorder/components/DirectionPanel.tsx — ONLY to confirm which boxes a direction shows
    (reporting unit, UUC resolution/unit unless hideDirectionUucBoxes, direction inputs, remark); grep, do not
    read it whole
  - src/services/documentIndexExcelExportService.ts — exceljs import and download pattern
Do not re-survey anything else. The map above is the map.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
    netstat -ano | findstr ":5173"

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 53b74df, with 95A's uncommitted edits (src/types/index.ts, recorderTemplateService.ts,
templateImpact.ts, RecorderTemplateBuilderPage.tsx, phase95aTemplateFormCode.test.ts) and untracked 95 docs.
The phase-75 worktree is a known leftover: do not touch it.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_95A_RESULT.md — final 344 files / 6288 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_95A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is 344 / 6288 / 0 failed;
say so in the RESULT and show the empty list. Otherwise report the list, run npx vitest run and
npx tsc --noEmit once, and record those counts as the baseline.

## Task 1 — GATE: the draft fingerprint (nothing else starts until its tests pass)
New file src/services/excelRecorder/draftFingerprint.ts, pure (no Firestore):
  - draftContentForFingerprint(template: RecorderTemplate, record: CalibrationRecord): a plain object holding
    ONLY the Draft content an import replaces (X21): environment, rows, reportUnit, columnUnits, recordInputs,
    directions (per direction: rows, reportUnit, uucResolution, uucUnit, inputs, remark),
    environmentInstrumentId, recordStandardIds. Nothing else (not status, ids, contextSnapshot, excelExport,
    summary, snapshots, timestamps).
  - Normalised so that two Drafts the record page treats as the same give the same object:
      * rows (record and per direction): ALL trailing rows that isRowEmpty (recorderTemplateMockup.ts:84) calls
        empty are dropped (may leave []); inside a row, cells that are null / undefined / '' are dropped;
        formula-column cells are dropped (they are evaluated, not typed).
      * environment: entries sorted by roundIndex, each as { roundIndex, temperatureC } only.
      * recordInputs: false and '' values dropped (absent = unticked / blank, types :1098-1116).
      * directions: absent / '' uucResolution, uucUnit, remark dropped; '' inputs dropped.
      * environmentInstrumentId '' = absent; recordStandardIds entries with '' dropped; empty maps dropped.
  - canonicalJson(value): JSON with object keys sorted at every depth, undefined dropped, arrays in order.
  - draftFingerprint(template, record): Promise<string> = sha256HexOf(UTF-8 bytes of
    canonicalJson(draftContentForFingerprint(template, record))). Import sha256HexOf from
    templateVerification/verificationEvidence.ts.
Tests (new file src/services/__tests__/phase95bDraftFingerprint.test.ts), each must pass:
  - same fingerprint when only these differ: key order; trailing blank rows (also [] vs one blank row);
    null vs '' vs absent cell; a formula cell's value; false vs absent checkbox; '' vs absent pick /
    override / remark; status, excelExport, contextSnapshot, summary, createdAt.
  - different fingerprint when any ONE of these changes: one grid cell; a blank row BETWEEN two data rows
    removed; one temperature; one record input; one direction input; one direction remark; one direction
    uucResolution; environmentInstrumentId; one recordStandardIds pick; reportUnit; one columnUnits entry.
  - output is 64 uppercase hex characters.
Record in the RESULT the exact test names and that they passed BEFORE Task 2 began.

## Task 2 — the export record on the Draft
  a. src/types/index.ts: new exported interface `ExcelExportInfo` { exportId: string; exportedAt: string
     (ISO 8601 UTC); exportedBy: string (uid); exportedByName: string; templateVersion: number;
     draftFingerprint: string; formatVersion: 1 }, with a short doc comment (Phase 95B, X3/X12). Add
     `excelExport?: ExcelExportInfo;` to CalibrationRecord directly after `statusBeforeVoid` (:1573) with a
     comment: written only while Draft by recordExcelExport; the latest export only; never copied to a revision.
  b. calibrationRecordService.ts:
     - documentToRecord: after statusBeforeVoid (:1235) read `excelExport` when present (a plain object of
       strings/numbers; absent stays absent — use the `...(x ? { x } : {})` pattern of :1193).
     - new method `recordExcelExport(id: string, info: ExcelExportInfo): Promise<void>` placed directly after
       updateDraftRecord: same transaction shape as updateDraftRecord (:1666-1694): refuse when not found or
       status !== 'draft' with the same error wording style; `transaction.update(recordRef, { excelExport:
       info })` and nothing else.
     - add `export` to `function buildContextSnapshot` (:1391) and `async function resolveStaffName` (:1370).
       No other change to either function. (95C will call buildContextSnapshot to compare with the file.)
     - Do NOT add excelExport to recordToDocument, createRevision or updateDraftRecord.
  Confirm by reading, and report with anchors: createRevision does not copy excelExport; commitRecord's write
  does not remove or depend on it; findRecoverableDraft / useDraftAutosave do not compare whole records in a way
  a new field would break (grep `findRecoverableDraft`, src/modules/recorder/hooks/useDraftAutosave.ts).

## Task 3 — the workbook builder (pure, no Firestore, no DOM)
New file src/services/excelRecorder/excelRecorderWorkbook.ts exporting
`buildExcelRecorderWorkbook(input: ExcelRecorderExportInput): ExcelJS.Workbook` and the input type:
  { template: RecorderTemplate (the record's PINNED snapshot); record: CalibrationRecord (the saved Draft);
    context: { job: RecordContextSnapshot['job']; item: RecordContextSnapshot['item'] } (from
    buildContextSnapshot on the Job read at export); assignedStaffName: string; company: CompanyInfo | null;
    standardOptions: StandardOption[]; temperatureInstruments: EquipmentRecord[];
    recordStandardEquipment: EquipmentRecord[]; info: ExcelExportInfo }.

Sheets, in this order:
  1. "Record" — the general sheet:
     - Header (X13, B3, B6): company name, formatCompanyAddress, formatCompanyContact (blank lines when company
       is null); "Form code" and "Revision" from template.formCode / formRevision (blank when absent or '');
       template name and "Version <templateVersion>"; "Export ID", "Exported at", "Exported by" (printed).
     - Job (printed): Job ID, title, customer name, customer address, customer contact, received date.
     - Item (printed): name, manufacturer, model, serial number, asset tag, location, certificate number.
     - Operator (X14): "Assigned staff" printed = assignedStaffName; "Performed by" INPUT (blank).
     - Calibration date INPUT (X16), prefilled with context.item.calibrationDate; Thai hint giving the format
       LIMS stores (confirm the format from the Job item type src/types/index.ts:381-382 and say it in the RESULT).
     - Template WITHOUT directions (X9): "UUC resolution" and "UUC unit" INPUTS prefilled from context.item.
       Template WITH directions: the Job item's resolution and unit PRINTED, labelled as the Job item's.
     - Record inputs (template.recordInputs, template order): checkbox -> INPUT with list Yes / No, prefilled
       Yes when ticked else No, Thai hint when mustBeTicked; text / number -> INPUT prefilled with the value.
       A checkbox that is a direction's `enabledBy` gets a Thai hint naming that direction.
     - Environment (only when roundCount > 0): one row per round 1..roundCount, label via environmentRoundName,
       a Thai hint when the round has requiredWhen (name the checkbox labels), temperature INPUT prefilled from
       record.environment; temperature instrument INPUT, list = temperatureInstruments labelled
       `${eq.id} — ${eq.name}`, prefilled with the picked one.
     - Record standards (template.recordStandards): one INPUT each, list = recordStandardEquipment filtered by
       that entry's categories, same label form, prefilled with the pick.
     - Units: when the template has NO directions and templateUsesReportUnit(template)
       (src/services/recordingGridDocument.ts:171) — "Reporting unit" INPUT, list FORCE_UNITS, prefilled.
       Every 'selectable' column — INPUT, list = its unitChoices, prefilled from record.columnUnits[key].
     - Template WITHOUT directions (X10): "Remark" INPUT (blank).
  2. Grid sheets — template without directions: one sheet "Data"; with directions: one sheet per direction,
     named from its label (strip []:*?/\, cut to 31 chars, made unique, never "Record", "Lists" or "_meta").
     A direction sheet starts with: a Thai note that it is used only when <enabledBy checkbox label> is Yes on
     the Record sheet; "Reporting unit" INPUT (list FORCE_UNITS) when templateUsesReportUnit(template);
     "UUC resolution" / "UUC unit" override INPUTS unless template.hideDirectionUucBoxes, with a Thai hint that
     blank means the Job item's value; one INPUT per template.directionInputs (label, prefilled from
     direction.inputs); "Remark" INPUT prefilled from direction.remark. Confirm with DirectionPanel which of
     these the screen shows and match it; report any difference instead of guessing.
     Then the grid: a section header row (section labels spanning their columns) and a column header row
     (column label, plus ` (unit)` for a fixed unit). ONLY columns of type text / number / selection /
     standard, in section order then column order — NO formula columns (series goal), no summary fields, no
     text blocks. Body rows: the Draft's rows (record.rows, or direction.rows) after trimming trailing empty
     rows with trimTrailingEmptyRows, each cell INPUT prefilled; plus 20 blank INPUT rows when
     template.allowRowAdd (X15/X18). selection -> list = choices; standard -> list = standardOptions labels;
     a stored standard key not in the options is still shown (its label from the key) — never silently
     dropped; report how you labelled it.
  3. "Lists" — state 'veryHidden'. Every dropdown's source: for each list, column A = the label shown,
     column B = the value LIMS stores (e.g. standard key, equipment id; for Yes/No: true/false). Each list in
     its own column pair; data validation uses an absolute range on this sheet (quote the sheet name).
     Labels within one list must be unique: if two would be equal, append " [" + stored value + "]".
  4. "_meta" — state 'veryHidden'. Key / value rows (column A key, column B value), at least:
     format = "LIMS-EXCEL-RECORDER", formatVersion = 1, exportId, recordId, jobId, itemId, templateId,
     templateVersion, exportedAt, exportedBy, draftFingerprint, context (JSON of context.job + context.item),
     cellMap (JSON). cellMap lists EVERY input cell with what it maps to, so 95C reads by map and never
     re-derives the layout: { sheet, cell (A1 address), target } where target is one of
       {kind:'performedBy'} {kind:'calibrationDate'} {kind:'uucResolution'} {kind:'uucUnit'} {kind:'remark'}
       {kind:'recordInput', id} {kind:'envTemperature', roundIndex} {kind:'envInstrument'}
       {kind:'recordStandard', id} {kind:'reportUnit'} {kind:'columnUnit', key}
       {kind:'dirReportUnit', dir} {kind:'dirUucResolution', dir} {kind:'dirUucUnit', dir}
       {kind:'dirInput', dir, id} {kind:'dirRemark', dir}
     and one grid entry per grid sheet: { sheet, dir (null without directions), firstRow, rowCount,
     columns: [{ key: `${sectionId}_${columnId}`, col (letter), type, list? (Lists range when a dropdown) }] }.
     Every value cell must stay under 32,767 characters: assert it in code (throw a clear Error) and test it.
Formatting and protection (X6, B1, X20):
  - Every INPUT cell: numFmt '@', protection { locked: false }, light fill so it is visible; every other cell
    locked (the default). Each visible sheet protected with sheet.protect('', ...) allowing selection of locked
    and unlocked cells, nothing else. No password (X6: the import is the real gate; a password would only stop
    the lab itself). Prefilled values written as STRINGS exactly as stored (a number in a Draft -> String(n)).
  - Thai hints in a separate, locked, grey, italic cell beside / under the label; labels in English as the
    template names them.
  - Column widths readable on a phone; freeze the grid header rows.
Tests (new file src/services/__tests__/phase95bExcelRecorderWorkbook.test.ts): build with small in-test
fixtures (one template without directions, one with two directions, allowRowAdd true and false, a selectable
unit, a standard column, recordInputs incl. an enabledBy checkbox, roundCount 2 with requiredWhen, one record
standard), write with workbook.xlsx.writeBuffer(), load into a NEW ExcelJS.Workbook, and assert on the loaded
copy: sheet names / order / states; no formula column header anywhere; every cellMap cell is unlocked, numFmt
'@', holds the prefilled Draft value as a string ("10.50" stays "10.50"); a sample of label cells are locked;
every visible sheet is protected; each dropdown cell has a list validation whose range in "Lists" holds the
expected labels; 20 spare rows only when allowRowAdd; formCode/formRevision present -> printed, absent -> blank;
_meta values incl. exportId and draftFingerprint equal the input; duplicate standard labels made unique; the
32,767 guard throws. If exceljs's read-back cannot show one property (e.g. cell protection), assert it on the
in-memory workbook instead and say exactly which in the RESULT.

## Task 4 — the Export button (src/pages/RecordEntryPage.tsx only)
  - In the Draft button group beside "Save Draft" (:1793-1804): a button "Export Excel", shown only when
    record.status === 'draft' (X1), disabled while saving or exporting, title in English. No new permission
    (X19): whoever sees Save Draft sees it.
  - On click (B2), in this order; any failure stops the rest and shows the message where actionError shows:
      1. await updateDraftRecord(record.id, onScreenDraftFields());
      2. saved = await getRecordById(record.id) (must still be 'draft');
      3. job = await jobService.getJobById(record.jobId); item = the job item with id record.itemId;
         context = buildContextSnapshot(job, item) (job + item parts); assignedStaffName =
         await resolveStaffName(job.assignedStaff || '');
      4. company = await getCompanyInfo();
      5. info = { exportId: crypto.randomUUID(), exportedAt: new Date().toISOString(), exportedBy:
         currentUser.uid, exportedByName: (the user's display name or email — say which field you used),
         templateVersion: saved.templateVersion, draftFingerprint: await draftFingerprint(template, saved),
         formatVersion: 1 };
      6. workbook = buildExcelRecorderWorkbook({... the page's already loaded standardOptions,
         temperatureInstruments, recordStandardEquipment ...}); buffer = await workbook.xlsx.writeBuffer();
      7. await recordExcelExport(record.id, info) — only now, so a file is never handed out without its
         export record; then update the page state's record with excelExport;
      8. download, as documentIndexExcelExportService.ts:86-93, file name
         `ExcelRecorder_<jobId>_<serial or item name>_<YYYYMMDD-HHmm>.xlsx` with every character outside
         [A-Za-z0-9._-] replaced by '_'.
  - Under the button, when record.excelExport exists: one grey line "Last Excel export: <exportedAt local>
    by <exportedByName>" (informational only).
  - No other change to the page.
A component test is NOT required; if you add one, keep it to: button shown on draft, absent on committed.

## Task 5 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (required — existing source files are edited and the page imports the new code)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the
failing files, run each alone once, and report both results. Do not change them.

## Task 6 — Report
Write docs/PHASE_95B_RESULT.md containing: pre-work output with HEAD and full paths; the baseline (run, or
carried with the empty change list); Task 1 test names and the "passed before Task 2" statement; every file
created / edited with line ranges; the Task 2 read-confirmations with anchors; the calibration date format
found; how an unknown stored standard key is labelled; which DirectionPanel boxes were matched (and any
difference); which user field gives exportedByName; any property asserted in memory instead of read-back;
final counts; build exit code; every prompt fact that turned out wrong.

## Constraints
  - Touch ONLY: src/services/excelRecorder/draftFingerprint.ts (new), src/services/excelRecorder/
    excelRecorderWorkbook.ts (new), the two new test files, src/types/index.ts, src/services/
    calibrationRecordService.ts, src/pages/RecordEntryPage.tsx, docs/PHASE_95B_RESULT.md. Anything else, stop
    and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies. exceljs is already there.
  - Do NOT edit firestore.rules or storage.rules; do NOT deploy; do NOT commit.
  - Do NOT build any import / read-back of an exported file for users (95C), nor an import screen (95D).
  - Do NOT apply column preInput (not applied while recording today, see Context).
  - Do NOT change updateDraftRecord, commitRecord, createRevision, recordToDocument behaviour.
  - Do NOT write to any real record or template while testing; tests use fixtures only.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an
    error and find it.
```

## Done when
1. `docs/PHASE_95B_RESULT.md` shows: pre-work correct; Task 1 fingerprint tests passed before Task 2; the new
   workbook tests pass; whole suite 0 failed with the file/test counts up from 344 / 6288; tsc exit 0; build exit 0.
2. Planner VERIFY of the diff on disk (scope, no existing test changed, no rules change).
3. Planner Chrome check (read only): a Draft record page shows "Export Excel"; a committed record page does not.
4. Owner check (it writes the export record on one Draft, so it is the owner's click): the planner gives the
   steps; the owner clicks Export Excel on one Draft record and opens the file on Excel for Windows,
   iPad/iPhone and Android: the input cells can be typed, the other cells cannot; the dropdowns open and list
   the standards / instruments / Yes-No; typing 10.50 in a reading stays 10.50; there is no formula column;
   the hidden sheets do not show.
