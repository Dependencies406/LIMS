# Phase 99B — PDF Template Builder: the three Equipment forms

## Model and effort
**Claude Opus 5.5 · Effort: High**
The work is additive, but the Builder, its Add panel and its Preview are shared with the Job, Staff, Document index and
certificate templates, and several existing tests pin their lists. The hard part is the Preview panel: its picker code
treats every scope it does not know as a calibration record. STOP (do not work around) if: an existing test fails other
than the five named in Task 1; a shared file needs a change this prompt does not describe; or anything stated here is
false.

## Context for a fresh session
Series status and owner rulings: `docs/PHASE_99A_STATUS.md`. Previous RESULT: `docs/completed/PHASE_99A_RESULT.md`
(365 files / 6669 tests, 0 failed; context keys and column ids in its section 6). HEAD 53b74df, branch feature/trace-ui.

The problem: 99A taught the engine to print Equipment data (element `lab-equipment-table`, service
`equipmentTemplatePrintService`), but the Builder offers none of it: no Equipment module in "Used for", nothing in the
Add panel, no Properties for the table (the panel returns null, ElementPropertiesPanel.tsx :3405), no Preview.

Verified facts (read by the planner, HEAD 53b74df, no src file changed since the 99A RESULT).
Paths: B = `src/modules/pdf-template-builder`, C = `src/components`.
- `B/types.ts`: `PdfTemplateScope` :683-692 (has an old, unassigned `'equipment'`: leave it); `CellStyle.align` :659
  already exists; `LabEquipmentTableElement` has `dateFormat` :354; `LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS` :916.
- `B/templateModules.ts`: `TemplateModuleScope` :8-11, `TEMPLATE_MODULES` :14-20. "Used for" (C/PdfTemplateBuilderModal.tsx
  :957) and the manager's "Show" filter (C/PdfTemplateManagerModal.tsx :231) are built from it.
- `B/components/sections/index.ts`: sections are registered with `withUniversalDocumentsTable(...)` (:43, staff :126-133).
  Section id `equipment` is the JOB's instruments; the new section needs its own id.
- `B/addPanelCatalog.ts`: `component(sectionId, componentName, displayName)` :48; categories :84-230, staff :184-200.
- `B/components/ElementPropertiesPanel.tsx`: training-table panel :3236-3403 is the model; `DATE_FORMAT_OPTIONS` :45;
  `renderPaginationControls` :644.
- `src/services/pdf-renderers/renderLabEquipmentTable.ts`: heads drawn :363-377, always left; `labEquipmentCellText` :92.
- `B/previewPlaceholders.ts`: training table sample :328-338, its self-check :461-467; `setAtPath` never overwrites.
- `C/PdfTemplateBuilderPreviewPanel.tsx`: auto choice :139-154, list loading :182-228, `canPreview` :310, render
  branches :346-377, `pickers()` :432-511 (falls through to Records for any other scope).
- `equipmentService` (`src/services/equipmentControlService.ts`): `getAllEquipment` :231, `getUsageLogs` :427,
  `getCalibrationEvents` :477. All three only read, newest first, as the Equipment pages show them.
- `getStatusLabel` returns an unknown status as it is, so a bracket prints as a bracket.
- The canvas needs no change: `createPdfElement` always gives the table a width, a height and a label.

Owner rulings used here (2026-12-15):
- B1 Usage Log heads can be centred: one setting, Header alignment. Bold Overall and the row stripes stay as 99A made them.
- B2 Print date is the date only (`equipmentForm.printDate`, DD/MM/YYYY). No time field.
- B3 The five test files in Task 1 may change, for names, order and counts only.
- B4 Scope agreed: Builder and Preview only. No template is created, no Equipment page or button is touched.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_99B_PROMPT_EQUIPMENT_BUILDER.md — this file
  - docs/completed/PHASE_99A_RESULT.md section 6 only — context keys and column ids
  - the files in Context, at the anchors given there
  - src/modules/pdf-template-builder/components/sections/StaffSection.tsx lines 19-57 and 143-186 — shape to follow
  - src/components/__tests__/phase89aBuilderPreview.test.tsx lines 1-230 — the mocks to reuse for the Preview tests
Do not read other files unless a step fails and you must; say which and why in the RESULT.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git rev-parse --short HEAD
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project). Expected branch:
feature/trace-ui at 53b74df. Uncommitted changes are expected. A phase-75 worktree is expected — leave it alone.

## BASELINE — run only if the code changed since the previous phase
Previous RESULT: docs/completed/PHASE_99A_RESULT.md — final 365 files / 6669 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_99A_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is the counts above (show the
empty list). Otherwise report the list, then run npx vitest run and npx tsc --noEmit once and record the counts.

## Task 1 — modules, fields and Add panel, then the GATE
a) types.ts: add 'equipmentRegister' | 'equipmentControlRecord' | 'equipmentUsageLog' to PdfTemplateScope.
   templateModules.ts: add them to TemplateModuleScope and, last and in this order, to TEMPLATE_MODULES with the labels
   "Equipment register", "Equipment control record", "Equipment usage log". Correct the comments that say "five".
b) New file sections/LabEquipmentSection.ts, section id 'lab-equipment', name "Lab Equipment", registered in
   sections/index.ts after staff, the same way as staff. It declares 32 components and 29 data sources:
   - 3 tables (type 'lab-equipment-table', defaultProperties = type + source only): "Equipment Register Table"
     (register), "Calibration History Table" (calibrationHistory), "Usage Log Table" (usageLogs).
   - 22 text fields, key labEquipment.<id>: id "Equipment ID", name "Equipment Name", category "Category", manufacturer
     "Manufacturer", model "Model", serialNumber "Serial Number", status "Status", capacity "Capacity", traceability
     "Traceability", usageRange "Usage Range", usageCriteria "Usage Criteria", location "Location", registrationDate
     "Registration Date", custodian "Custodian", externalProvider "External Provider", authorizedUsers "Authorized
     Users", requiresCalibration "Requires Calibration", calibrationInterval "Calibration Interval",
     calibrationProcedure "Calibration Procedure", lastCalibrationDate "Last Calibrated", nextCalibrationDate "Next
     Due", notes "Notes".
   - 7 more text fields: equipmentRegister.count "Register Equipment Count"; usageLogs.total "Usage Log Total", .pass
     "Usage Log Pass", .fail "Usage Log Fail", .passRate "Usage Log Pass Rate", .period "Usage Log Period";
     equipmentForm.printDate "Equipment Form Print Date".
   Data sources: the 29 text fields with the same labels, category "Lab Equipment". Type 'date' for registrationDate,
   lastCalibrationDate, nextCalibrationDate and printDate; 'text' for the rest. The table lists and documentIndexItems
   are NOT offered as fields.
c) addPanelCatalog.ts: new category id 'lab-equipment', name "Lab Equipment", between "Staff & Training" and
   "Documents": the 3 tables, then the 29 fields in the order above. The 22 labEquipment fields are displayed with the
   suffix " (lab equipment)", so they cannot be confused with the customer's instruments.
d) GATE — nothing else starts until this passes. Run the tests of src/modules/pdf-template-builder and src/components.
   The ONLY failures allowed are these pinned lists and counts:
     B/__tests__/templateModules.test.ts                        module list; add the three to the it.each too
     B/__tests__/addPanelCatalog.test.ts                        category order
     B/components/__tests__/AddElementPanel.test.tsx            'serial' categories -> ['instruments', 'lab-equipment'];
                                                                65 -> 97
     C/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx      "Used for" options
     C/__tests__/PdfTemplateManagerModal.phase48f.test.tsx      "Show" options (the three go before 'Not assigned')
   Show the failing list BEFORE editing. Any other failure: STOP. Then update only those names, orders and counts, each
   with the comment "Phase 99B (owner approval 2026-12-15)". Remove no assertion. Rerun: 0 failed.

## Task 2 — Properties for the table, and Header alignment
a) renderLabEquipmentTable.ts: heads follow element.headerStyle.align ('center' | 'right'), using the same x rule as
   the body cells. Absent or 'left' must make exactly today's text() call. Change nothing else in the file.
b) ElementPropertiesPanel.tsx: a 'lab-equipment-table' panel modelled on the training-table one: Position & Size;
   Columns (show, order, alignment, width; hidden columns are listed unticked); Style as training plus "Header
   alignment" (Left / Center / Right, keeping the other headerStyle values) and "Date format" (DATE_FORMAT_OPTIONS,
   default DD/MM/YYYY, writes element.dateFormat); pagination controls. The heading is the table's name. Show which
   "Used for" module the table belongs to as text; the source cannot be changed here. If the element has no columns,
   list that source's defaults. Show the default colours and sizes that the renderer really uses.
c) PdfTemplateBuilderModal.tsx: the Layers table icon (:1227) also for 'lab-equipment-table'. Nothing else.

## Task 3 — Preview with sample data (previewPlaceholders.ts)
For each source used in the template, SAMPLE_ROW_COUNT rows at the path the renderer reads (equipmentRegister.list,
labEquipment.calibrationEvents, usageLogs.list), filled from the columns of that source's tables:
  - a text column prints [column label]. Fields that differ from the column id: custodian -> custodianName,
    operator -> operatorName, linkedJob -> linkedJobRef, abnormal -> abnormalDetails.
  - date columns stay empty and print "—" (as the training table's date);
  - fixed-word columns get a good value, never a bracket, which would print "Fail" or "Abnormal" in red: visual and
    functional 'pass', calDocs 'valid', condition 'normal', refValues true, overall and result 'pass'.
Self-check: compare labEquipmentCellText's output with [label] for every visible column and name each difference in
notShown. A template without this element must give exactly the same context as before.

## Task 4 — Preview with existing data (PdfTemplateBuilderPreviewPanel.tsx)
  - For the three new scopes load equipmentService.getAllEquipment() once, sorted by id ascending with the same
    localeCompare options as the job list. Loading, error and empty states as Staff; empty text "No equipment to preview
    with yet."; no equipment -> sample data is chosen automatically, once, as Staff.
  - Register: no picker, the line "All equipment, sorted by Equipment ID."; kind 'register' with the whole list.
  - Control record and usage log: an "Equipment" select, "<id> — <name>", first one chosen. On Preview read
    getCalibrationEvents(id) or getUsageLogs(id), then render kind 'record' or 'usageLog' (no dates: "All dates").
  - Render through equipmentTemplatePrintService.generatePdfBlob(template, data, { continueWithNA: true }).
    "Preview of:" = "Equipment register" or the chosen equipment's label.
  - The existing scopes must keep their behaviour. If a static import of the two services breaks an existing test, load
    them with a dynamic import as the sample-data branch does (:338); do not change the test.
  - Update the file's header comment.

## Task 5 — tests (two new files)
B/__tests__/phase99bEquipmentBuilder.test.tsx and C/__tests__/phase99bEquipmentPreview.test.tsx:
  a) every data source key exists in buildContext's result for the kind it belongs to (no key the engine does not give),
     and each of the 32 items builds an element that renders without error;
  b) header alignment: absent = same text() calls as 'left'; center and right at the right x; body unchanged;
  c) Properties: show/hide, reorder, width, column alignment, header alignment and date format each send the right
     update and keep the other headerStyle values;
  d) sample data for each source: the printed cells as Task 3 says, nothing red, notShown names the date and fixed-word
     columns; a template without the element gives an unchanged context;
  e) existing data for each scope: the right reads, the right kind, rows in order, the second equipment when chosen;
     empty and error states; job, staff, documents and record scopes do not read equipment;
  f) no write function of equipmentService or pdfTemplateService is called by any preview.

## Task 6 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 7 — Report
Write docs/PHASE_99B_RESULT.md containing: pre-work output with HEAD; baseline (run, or carried with the empty list);
the gate's failing list before the edits; the full diff of the five existing test files; every file touched with a
one-line reason; the diff of renderLabEquipmentTable.ts; what each sample table prints; final counts; tsc and build
exit codes; anything in this prompt that was wrong.

## Constraints
  - Touch ONLY: types.ts (scope only), templateModules.ts, sections/LabEquipmentSection.ts (new), sections/index.ts,
    addPanelCatalog.ts, ElementPropertiesPanel.tsx, PdfTemplateBuilderModal.tsx (icon only), previewPlaceholders.ts,
    PdfTemplateBuilderPreviewPanel.tsx, renderLabEquipmentTable.ts (header alignment only), the five named tests, the two
    new tests, the RESULT. Anything else, stop and ask.
  - Do NOT modify existing tests beyond Task 1d. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT create or save any PDF template, and do NOT write to the live database.
  - Do NOT touch the Equipment pages, equipmentExportService.ts, equipmentTemplatePrintService.ts,
    pdfTemplateRenderer.ts, the CSV exports or firestore.rules. They belong to 99C-99E or are finished.
  - Targeted edits only: sections/index.ts holds comments with broken characters; do not re-save or reformat it.
  - Work only in C:\Users\seela\Desktop\LIMS-New. Do not commit, push, deploy, or use a GitHub/cloud copy. Do not ask
    the owner to commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
1. `docs/PHASE_99B_RESULT.md` shows the whole suite with 0 failed, tsc exit 0, build exit 0, and only the five named
   tests changed, in names, order and counts only.
2. Planner Chrome check (dev server, nothing saved): "Used for" offers the three Equipment modules; the Add panel has
   "Lab Equipment"; each table can be added, its columns and header alignment changed; Preview PDF works for all three
   with existing data (CAL-FRC-003 with its 12 usage logs) and with sample data.
3. Planner Chrome check: Preview PDF of one existing Job template and one certificate template still works as before.
