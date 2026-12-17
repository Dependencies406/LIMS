# Phase 99A — PDF templates can print Equipment data (engine only)

## Model and effort
**Claude Opus 5.5 · Effort: High**
One new table element goes into the renderer that draws EVERY template PDF, certificates included. The hard part is
that nothing existing may change, and that a table's measured row heights equal its drawn row heights (Phase 48B), or
rows are lost at a page break. The failure mode is silent (a wrong or missing cell on a controlled form). STOP (do not
work around) if: an existing test fails or would have to change; tsc names an exhaustive switch in a file this prompt
does not list; or anything stated here turns out to be false.

## Context for a fresh session
Series status and owner rulings: `docs/PHASE_99_STATUS.md`.
Previous RESULT: `docs/completed/PHASE_98B2B_RESULT.md` — final 364 files / 6632 tests, 0 failed (:278). HEAD 53b74df,
branch feature/trace-ui.

The problem: three forms are still drawn by hand in `src/services/equipmentExportService.ts`, outside the PDF Template
Builder — Equipment Register (`generateEquipmentRegisterBytes` :438), Equipment Control Record
(`generateEquipmentDatasheetBytes` :204), Equipment Usage Log (`generateUsageLogReportBytes` :545). The owner wants
every form to come from a PDF template. 99A gives the template engine the data and the tables. 99B adds the Builder
side, 99C the three templates, 99D switches the buttons and removes the old code.

Verified facts (read by the planner, HEAD 53b74df):
- `src/modules/pdf-template-builder/types.ts`: `PdfElementType` :11-23; training-table types :295-320; `CellStyle` :615;
  `assertNever` :844; `TRAINING_TABLE_DEFAULT_COLUMNS` :860.
- `src/modules/pdf-template-builder/models/PdfElement.ts`: `createPdfElement` training-table case :162, default :285;
  `getElementLabel` :335, training-table case :407, default :435.
- `src/services/pdfTemplateRenderer.ts`, every place training-table is handled: imports :24 and :32;
  `getPaginationMode` :351-364; slice plans :442; sub-page draw :588-606; `renderElement` :696; measure :1570;
  plan :1588; draw wrapper :1608. Those two `assertNever` defaults in PdfElement.ts and the one in `renderElement`
  (:711) are the only exhaustive switches found.
- `src/services/pdf-renderers/renderTrainingTable.ts` is the model: ONE layout function and ONE measuring function used
  by both the measure pass and the draw pass; fonts sampled from the FULL row list, never from a slice.
- `wrapTextForCell` (pdfTemplateRenderer.ts :1273-1288) inserts an EMPTY line between "\n"-separated paragraphs.
  A multi-line cell must therefore wrap each line separately and join the results.
- `src/services/documentsTemplatePrintService.ts:15-95` is the model for the print service (company block,
  validateTemplate, generatePdfBlob).
- `pdfDataResolver.getNestedValue` gives keys starting with `equipment.` to the JOB's items (:277-350). The new keys
  must not start with `equipment.` (nor `measurements.`).
- `pdfDataResolver.isEmpty` (:552) treats "" as missing, so a blank field opens the missing-data dialog. The old forms
  print "—" for a blank field and never ask.
- Dates are stored as "YYYY-MM-DD". `parseDateStringAsLocal` (`src/utils/dateUtils.ts:27`) reads them as local dates
  and returns an Invalid Date for anything else. `renderer.formatDate` returns a non-date string as it is.
- `linkedJobLines` (`src/utils/usageLogJob.ts`) gives [job number, title, customer] or [].
- `equipmentService.getStatusLabel` (`equipmentControlService.ts:699`).

Owner rulings used here (2026-12-15): R1 engine first, the old buttons keep working until 99D; R2 form name, form no.,
revision and effective date are typed in the template, NOT read from the Document index; R3 dates print DD/MM/YYYY.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_99A_PROMPT_EQUIPMENT_PDF_ENGINE.md — this file
  - src/services/equipmentExportService.ts lines 28-75, 310-405, 438-520, 545-760 — the values the three forms print today
  - src/services/pdf-renderers/renderTrainingTable.ts — the table to model on (whole file)
  - src/services/documentsTemplatePrintService.ts lines 1-95 — the print service to model on
  - src/services/pdfTemplateRenderer.ts — only the anchors listed in Context
  - src/modules/pdf-template-builder/types.ts and models/PdfElement.ts — only the anchors listed in Context
  - src/services/__tests__/pdfTemplateRenderer.phase48b.test.ts lines 1-140 — the recording jsPDF mock to reuse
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
Previous RESULT: docs/completed/PHASE_98B2B_RESULT.md — final 364 files / 6632 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_98B2B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is the counts above (show the
empty list). Otherwise report the list, then run npx vitest run and npx tsc --noEmit once and record the counts.

## Task 1 — GATE: pin today's values (nothing else starts until this passes)
New test file src/services/__tests__/phase99aEquipmentPdf.test.ts. Mock jspdf-autotable and jspdf so the three functions
of equipmentExportService run, and capture the head and body rows passed to autoTable and the strings passed to
pdf.text. Use one shared fixture:
  - equipment A complete (Thai custodian name, status due_soon); equipment B with every optional field blank;
  - calibration events: one PASS with all dates, one sent only;
  - usage logs: PASS with a linked job (number, Thai title, customer); FAIL with abnormal details + action taken;
    one old log with no job and no notes.
Write the captured rows into the test as expected values. Tasks 2-4 must produce the same cell texts from the same
fixture; the only allowed difference is the date format (R3).

## Task 2 — element type 'lab-equipment-table'
types.ts: add 'lab-equipment-table' to PdfElementType and:
  - LabEquipmentTableSource = 'register' | 'calibrationHistory' | 'usageLogs'
  - LabEquipmentTableColumnDef — same shape as TrainingTableColumnDef
  - LabEquipmentTableElement — as TrainingTableElement (without dataSource and staffUid) plus `source` and
    `dateFormat?: string` (absent = 'DD/MM/YYYY')
  - LAB_EQUIPMENT_TABLE_DEFAULT_COLUMNS: Record<LabEquipmentTableSource, ReadonlyArray<{ id, label, defaultWidth, align,
    visible }>>, in this order (* = visible false by default):
    register: no, id, name, capacity, category, serialNumber, status, custodian, lastCalibrationDate,
      nextCalibrationDate, *manufacturer, *model, *location
    calibrationHistory: sentDate, receivedDate, calibrationLab, certificateNumber, result, notes, *calibrationDate,
      *conditionBeforeSend, *conditionAfterReceive
    usageLogs: date, operator, linkedJob, visual, functional, calDocs, refValues, condition, overall, abnormal, notes
    Labels of the visible columns = today's heads, word for word. Widths = today's mm widths x 2.835, rounded (an 'auto'
    column takes the rest of the page's content width). Alignment = today's.
PdfElement.ts: cases in createPdfElement (source default 'register', columns from the chosen source's defaults, other
defaults as the training table) and getElementLabel ("Equipment Register Table" / "Calibration History Table" /
"Usage Log Table").

## Task 3 — draw it
New src/services/pdf-renderers/renderLabEquipmentTable.ts, modelled on renderTrainingTable.ts:
  - labEquipmentRows(element, context): 'register' -> context.equipmentRegister.list; 'calibrationHistory' ->
    context.labEquipment.calibrationEvents; 'usageLogs' -> context.usageLogs.list; a missing value -> [].
  - labEquipmentCellText(source, row, columnId, rowIndex, formatDate): exactly the texts pinned in Task 1. Blank = "—",
    but a blank `notes` in calibrationHistory is "" as today. `no` is the row's number in the FULL list, so numbering
    continues on later pages. linkedJob keeps its separate lines. An unknown column id prints "—".
  - one layout function and one measuring function shared by the measure and draw passes; fonts sampled from the full
    list; each "\n"-line of a cell wrapped on its own (see Context).
  - text colours as today: Pass / PASS / Valid / Normal green (22,163,74); Fail / FAIL / Expired / Abnormal red
    (220,38,38), in the columns that are coloured today only; every other cell uses cellStyle.color.
  - no rows: one line — "No equipment.", "No calibration events recorded.", "No usage logs.".
pdfTemplateRenderer.ts: handle the type at every place listed for training-table in Context, dynamic by default. Add
code beside the existing branches; do not change any existing branch.
pdfDataResolver.ts getElementName (:639): add the new type's name. Nothing else in that file.

## Task 4 — data: new src/services/equipmentTemplatePrintService.ts
Input is a union:
  { kind: 'register', equipment: EquipmentRecord[] }
  { kind: 'record', equipment: EquipmentRecord, calibrationEvents: CalibrationEvent[] }
  { kind: 'usageLog', equipment: EquipmentRecord, logs: UsageLog[], dateFrom?: string, dateTo?: string }
It exports buildContext(data), validateTemplate(template, data) and generatePdfBlob(template, data, { continueWithNA }),
following documentsTemplatePrintService. It receives the rows; it reads nothing but company info and the logo. No write.
Context:
  - company.* and footer: exactly as documentsTemplatePrintService builds them.
  - equipmentForm.printDate: now (Date).
  - equipmentRegister: { list, count }  (register only; list order as received)
  - labEquipment: id, name, category, manufacturer, model, serialNumber, status (label), capacity, traceability,
    usageRange, usageCriteria, location, registrationDate, custodian (name, else e-mail), externalProvider (Yes/No),
    authorizedUsers ("2 user(s)", as today), requiresCalibration (Yes/No), calibrationInterval ("24 months"),
    calibrationProcedure, lastCalibrationDate, nextCalibrationDate, notes  (record and usageLog), plus
    calibrationEvents (record only)
  - usageLogs: { list, total, pass, fail, passRate ("67%"), period }  (usageLog only). period = "All dates", or
    "<from> – <to>" in DD/MM/YYYY with "—" for an open end.
  - A blank labEquipment field is "—" (never "" or undefined), so it is not reported as missing. A date is a local
    Date, or "—" when blank or unreadable. Counts are strings, so 0 prints.

## Task 5 — tests (same new file)
  a) each source draws the cell texts pinned in Task 1; dates DD/MM/YYYY;
  b) 60 usage logs with Thai titles on landscape A4: every row drawn exactly once, header on every page, measured
     heights = drawn heights (as phase48b does for the other tables), `no` continuous for 60 register rows;
  c) colours only in the columns listed; an empty list prints its line;
  d) validateTemplate for equipment B (all blank) reports nothing for labEquipment.*; a company logo that fails to load
     is still reported, as in the other modules;
  e) createPdfElement for each source gives that source's columns; getElementLabel names it;
  f) a template WITHOUT the new element calls none of the new code (spy).

## Task 6 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    npm run build       (required — existing source files are edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 7 — Report
Write docs/PHASE_99A_RESULT.md containing: pre-work output with HEAD; baseline (run, or carried with the empty list);
the Task 1 pinned rows; every file touched with a one-line reason; the diff of pdfTemplateRenderer.ts and
pdfDataResolver.ts; the full list of context keys with their types (99B builds the Builder's field list from it); final
counts; tsc and build exit codes; anything in this prompt that was wrong.

## Constraints
  - Touch ONLY: types.ts, models/PdfElement.ts, pdfTemplateRenderer.ts, pdfDataResolver.ts (getElementName only), the
    two new source files, the new test file, the RESULT. Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT touch equipmentExportService.ts, any page, the Builder screens, templateModules.ts, addPanelCatalog.ts,
    previewPlaceholders.ts, PdfTemplateScope, the CSV exports or firestore.rules. They belong to 99B-99E.
  - Do NOT read the Document index for form data (R2).
  - Work only in C:\Users\seela\Desktop\LIMS-New. Do not commit, push, deploy, or use a GitHub/cloud copy. Do not ask
    the owner to commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
1. `docs/PHASE_99A_RESULT.md` shows the whole suite with 0 failed, tsc exit 0, build exit 0, and no existing test changed.
2. The three old buttons (Print Register, Preview Record, Preview PDF) still open the same PDFs as before.
3. Planner Chrome check (dev server, read only, nothing saved): a temporary in-memory template with each of the three
   tables is rendered with real data (the register, CAL-FRC-003, its 12 usage logs) and compared cell by cell with the
   old PDFs.
