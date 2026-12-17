# Phase 99C — Script that creates the three Equipment PDF templates

> Corrected by the planner 2026-12-17 after the Task 1 gate stopped the first run (Control Record positions, Task 4d, two
> more intended differences). Run it through `docs/PHASE_99C_CORRECTION_CONTROL_RECORD_ROWS.md`.

## Model and effort
**Claude Opus 5.5 · Effort: High**
One new script, modelled on the Extensometer certificate script, and one new test. The hard part is the layout: the old
forms are drawn in mm with running positions, the templates are fixed boxes in pt, and a text that does not fit its box
is cut without any warning. STOP (do not work around) if: a renderer, service or Builder file would have to change; an
existing test fails; a position in Task 2 does not match what equipmentExportService.ts draws; or anything stated here
is false.

## Context for a fresh session
Series status and owner rulings: `docs/PHASE_99B_STATUS.md`. Previous RESULT: `docs/completed/PHASE_99B_RESULT.md`
(369 files / 6,808 tests, 0 failed). HEAD 53b74df, branch feature/trace-ui.

The problem: the engine (99A) and the Builder (99B) can print the Equipment forms, but no template exists. The owner
wants three ready-made ones that look like today's PDFs, to check and adjust in the Builder. The old buttons keep the old
forms until 99D.

Verified facts (read by the planner 2026-12-17, HEAD 53b74df; no src or scripts file newer than the 99B RESULT):
- `src/services/equipmentExportService.ts` draws today's forms, in mm: page frame and footer `drawPageFrame` from :116,
  control record from :216, register from :450, usage log from :557; `lookupFormMeta` :76.
- `scripts/createExtensometerCertificatePdfTemplate.ts` is the model: `fixed` / `value` / `image` / `line` helpers,
  report-only by default, `--apply`, `GOOGLE_APPLICATION_CREDENTIALS` check, `invokedDirectly` guard. It imports
  `buildPdfTemplateDocument` (:541), `ScriptDocSnapshot`, `ScriptDb` and `ScriptOutcome` from
  `scripts/createCrossheadCertificatePdfTemplate.ts`. That `ScriptDb` has no batch.
- `src/services/pdfTemplateRenderer.ts`: pt, origin top left. A 'top' text box draws its first baseline at
  y + fontSize; lines past floor(height / lineHeight) are NOT drawn (renderTextElement :850). A static element is drawn
  on every continuation page unless `repeatOnOverflowPages` is false. A table is cut into pages by its own `height` and
  starts at the same y on every page. A 'line' element uses x1/y1/x2/y2, color, width.
- A text element holds ONE fixed text or ONE data key; it cannot join two, and its colour is fixed.
- `page.counter` prints "Page 1 of 3" (pdfDataResolver.ts :191).
- Context keys: `docs/completed/PHASE_99A_RESULT.md` section 6. A blank labEquipment field is "—".
- `lab-equipment-table`: columns are scaled to the element width; cell padding is fixed at 3 pt; one border colour for the
  whole table; every second row is always tinted #f9fafb; the factory's own style defaults are not today's look, so set every
  style.
- `document_index` (Firestore): fields documentCode, documentName, revisionNumber, effectiveDate, isDeleted (true = in the
  Recycle Bin, leave out). Today's form uses the first entry of the code, revisionNumber descending
  (documentIndexService.list :104).

Owner rulings used here:
- R2 Form name, no., revision and effective date are typed in the template. C3 (2026-12-17): the script takes their
  CURRENT values from the Document index once, at creation, and writes them as fixed text.
- R3 / B2 Dates DD/MM/YYYY; the footer prints the date only. B1 Usage Log heads centred; bold Overall, stripes and
  Courier are not reproduced.
- C1 Usage Log statistics: Pass always green (#16a34a), Fail always red (#dc2626), the others black.
- C2 When a form runs over one page, every part is printed again on every page, signatures included.
- C4 The owner runs the script himself. Claude Code never runs it against Firestore.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md — this file
  - src/services/equipmentExportService.ts — whole file: the look to reproduce
  - scripts/createExtensometerCertificatePdfTemplate.ts — the shape to follow
  - scripts/createCrossheadCertificatePdfTemplate.ts lines 115-160 and 520-570 — the imported parts
  - docs/completed/PHASE_99A_RESULT.md section 6 only — context keys and column ids
  - src/services/__tests__/phase99aEquipmentPdf.test.ts lines 1-470 — mocks and fixtures to copy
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
Previous RESULT: docs/completed/PHASE_99B_RESULT.md — final 369 files / 6,808 tests, 0 failed, tsc exit 0.

    $since = (Get-Item docs\completed\PHASE_99B_RESULT.md).LastWriteTime
    git ls-files -m -o --exclude-standard -- . ":(exclude)docs" |
      Where-Object { (Test-Path $_) -and ((Get-Item $_).LastWriteTime -gt $since) }

If HEAD equals 53b74df AND that list is empty: do NOT run the suite now; the baseline is the counts above (show the
empty list). Otherwise report the list, then run npx vitest run and npx tsc --noEmit once and record the counts.

## Task 1 — GATE: record today's drawing
New test src/services/__tests__/phase99cEquipmentTemplates.test.ts, with mocks copied from phase99aEquipmentPdf.test.ts
and extended to keep font size, bold, align and every line / rect with its colour and width. Run the three old functions
with equipment A and its events / logs and compare every text, line and rectangle outside the autoTable with the figures
in Task 2. Nothing else starts until each one is confirmed. A difference not listed under "Intended differences": STOP
and report it.

## Task 2 — scripts/createEquipmentPdfTemplates.ts: the three templates
Export buildEquipmentPdfTemplates(formInfo), which returns three templates of one page each, built with createPdfElement,
fixed ids (er-, ecr-, eul- + name), every text and table in Sarabun:

  name "Equipment Register"        scope equipmentRegister       A4 landscape  form LAB-FM-QP-05-003
  name "Equipment Control Record"  scope equipmentControlRecord  A4 portrait   form LAB-FM-QP-05-005
  name "Equipment Usage Log"       scope equipmentUsageLog       A4 landscape  form LAB-FM-QP-05-006

Figures are mm as drawn today; pt = mm x 72 / 25.4. "b" = text baseline; box y = baseline - fontSize. W x H = 210 x 297 or
297 x 210. Grey = #9ca3af, dark grey = #4b5563, black = #000000. Line widths: 0.3 mm = 0.85 pt, 0.2 mm = 0.57 pt.

a) Frame, all three forms:
   - black 0.3 box x14 y14, (W-28) x 26; black 0.3 vertical line at x = 0.55 W, y14 to y40
   - logo (company.logo) x17 y22, 20 x 10, contain
   - left column x40, width to 2 mm before the divider: company.name bold 9 b19; company.address 7 dark grey, THREE lines,
     first b23.5, line height 3.2 mm; "Tel:" + company.phone 7 dark grey b33.3; "Email:" + company.email the same b36.7
   - right column: labels bold 7 grey at x = divider + 4, values 7 black at label x + 24, to 1 mm before the box edge:
     "Form Name:" b19, "Form No:" b23.5, "Revision:" b28 ("Rev. <n>"), "Eff. Date:" b32.5; at b37 page.counter in the value
     column, with no label
   - footer: grey 0.2 line at H-9 from x14 to W-14; b H-5, 6.5 grey: "Generated:" + equipmentForm.printDate (DD/MM/YYYY) at
     the left, page.counter right-aligned to W-14
b) Register: table (source register) x14 y54, width 254, height to y198. Body 7.5, head 7 bold, head fill #f0f0f0, border
   #c8c8c8 0.5 pt. No title, as today.
c) Control record:
   - "EQUIPMENT CONTROL RECORD" bold 12 centred b44; b49, 8 dark grey: "Equipment ID:" right-aligned to 1 mm left of the
     page centre, labEquipment.id from 1 mm right of it; grey 0.3 line y51
   - section headings bold 8 black x14 with a black 0.3 line 2 mm under the baseline, x14 to x196:
     "1. IDENTITY & CLASSIFICATION" b61, "2. LOCATION & CUSTODIANSHIP" b108, "3. CALIBRATION INFORMATION" b141,
     "4. CALIBRATION HISTORY" b174, "5. NOTES" b240
   - field rows 7 mm high, tops at 66 73 80 87 94 / 113 120 127 / 146 153 160: label bold 7 grey x14 and x105, value 8 black
     x52 and x143, baselines top + 4.5, #dcdcdc 0.2 line at top + 7. Labels, order and fields exactly as today, "External
     Provider" in section 2 and "Ext. Provider" in section 3 included. Each value box must show TWO wrapped lines, Latin
     or Thai, above its row line, with a one-line value on today's baseline (planner's
     calculation, check it: verticalAlign 'middle', height 19.84 pt, y = row top - 1.16 pt, lineHeight 9.5). Usage Criteria and
     Authorized Users have no right-hand field: their value runs to x196.
   - history table (source calibrationHistory) x14 y179, width 182, height to y233; body and head 7.5, head bold, white
     fill, border #9ca3af 0.5 pt
   - labEquipment.notes 8 black x14, width 178, first b249, line height 5 mm, three lines; paginationMode 'dynamic' and
     repeatOnOverflowPages false, so a longer note goes on to the next page instead of being cut
   - signatures, three columns 57.33 wide, 62.33 apart from x14: "Prepared by" / "Reviewed by" / "Approved by" 7 grey b268,
     black 0.3 line y276, "Name / Date" 7 grey b280
d) Usage log:
   - "EQUIPMENT USAGE LOG" bold 12 centred b44; b49, 8 dark grey: labEquipment.id right-aligned to 2 mm left of the centre,
     the middle dot (U+00B7) centred, labEquipment.name from 2 mm right of it; grey 0.3 line y51
   - Serial No. / Category / Location / Custodian in four columns 67.25 wide from x14: label bold 7 grey b59, value 8 black
     b64; grey 0.2 line y67
   - Total Sessions / Pass / Fail / Pass Rate / Period, five columns 53.8 wide from x14, centred: value bold 11 b77 (C1
     colours), label 7 grey b82
   - table (source usageLogs) x14 y86, width 269, height to y198; body and head 7, head bold, centred (headerStyle.align),
     white fill, border #9ca3af 0.5 pt
Tables: default columns of their source, black text, dateFormat DD/MM/YYYY. Every element except the notes keeps the
default repeat on continuation pages (C2).

Intended differences from today: the rulings above; Tel and Email on two lines; the address may include the country; the
two-part lines under the titles are joined at the page centre; "5. NOTES" always prints ("—" when blank); notes and
signatures at a fixed place; no stray "—" beside Usage Criteria and Authorized Users; "Page 1 of 3" without its label in the
header; table borders, stripes and row heights;
the white rectangle that erases the first footer (Register, Usage Log) is not copied; the company text starts at x40 even
when there is no logo.

## Task 3 — the run
  - Read document_index where documentCode == each of the three codes; leave out isDeleted === true; take the highest
    revisionNumber (string, descending). Form name = documentName, "Rev. <revisionNumber>", effective date DD/MM/YYYY in
    local time (Timestamp or string). Not found or blank: "—", as today, and say so in the report.
  - Stop, writing nothing, if a pdf_templates document with ANY of the three names exists; name each one with its id and
    scope.
  - Report per template: name, scope, page, element count, and the four form values that will be typed in.
  - Only with --apply: write the three documents (buildPdfTemplateDocument) in ONE batch, so it is all or none; print one
    "Written: pdf_templates/<id>" line each. An unknown argument stops the run.
  - Never updates or deletes. The credentials check comes before connecting, as in the model script.
  - package.json: one line, "create:equipment-templates": "tsx scripts/createEquipmentPdfTemplates.ts".

## Task 4 — tests (same test file)
  a) Render each template through equipmentTemplatePrintService.generatePdfBlob. Each text, line and box of the frame and
     the body has the string, size, bold, colour and position of today's (mm converted), within 0.5 pt, apart from
     the list of intended differences. Write that list out in the test; nothing else may be skipped.
  b) Table cells equal the old autoTable head and body, for the three fixtures.
  c) Equipment B (blank fields, no events, no logs): "—" everywhere, the empty lines, no missing-data report for labEquipment.
  d) Long data: 60 logs, 60 register rows, 30 events, and, separately, a 10-line note: every row of the long table, or
     every line of the long note, printed exactly once; every part that fits on one page (frame, summary, a short table, a
     short note, signatures) whole on every page (C2); page numbers right; nothing but the footer texts below the footer line.
  e) With the real jsPDF and Sarabun (as phase88eExtensometerCertificate.test.ts): no fixed text wraps or is cut; a
     two-line Latin and a two-line Thai value print whole; no drawn text runs into another element's text or a line.
  f) The run, with a fake db: report-only writes nothing; --apply commits one batch of three; a second --apply stops on the
     names; one existing name stops all three; a deleted document is ignored; the highest revision wins; a missing code
     gives "—"; the documents equal what pdfTemplateService.createTemplate writes, key for key (as 88E).
  g) Every data key used is in buildContext's result for its form.

## Task 5 — look at them
Outside the repository (session scratchpad), write the three template PDFs and the three old PDFs with the real jsPDF and
the same fixture (A, with 12 logs). Open all six, compare them side by side, and fix what differs beyond the intended
list. In the RESULT, list what you saw for each form.

## Task 6 — Final checks
    npx vitest run      (whole suite — always)
    npx tsc --noEmit    (always)
    a scratch-tsconfig type check of the script and the new test, outside the repo (as 88E)
    npm run build       (required — package.json is edited)
Read only each run's summary: test files / tests / failed, and the exit code. If anything fails, list the failing
files, run each alone once, and report both results. Do not change them.

## Task 7 — Report
Write docs/PHASE_99C_RESULT.md containing: pre-work output with HEAD; baseline (run, or carried with the empty list);
the Task 1 gate result; element count per template; Task 5 findings; every file touched with a one-line reason; final
counts and exit codes; anything in this prompt that was wrong; and OWNER STEPS in Thai (as 88E RESULT section 11):
set the key, run the report, the exact lines he must see, check the four form values, run with --apply, the closing
lines; and, on STOPPED, send the whole message to the planner.

## Constraints
  - Touch ONLY: scripts/createEquipmentPdfTemplates.ts (new), src/services/__tests__/phase99cEquipmentTemplates.test.ts
    (new), package.json (one line), docs/PHASE_99C_RESULT.md. Anything else, stop and ask.
  - Do NOT run the script against Firestore, not even report-only. Do NOT create or save any template another way.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT touch the renderer, the Builder, the Equipment pages, equipmentExportService.ts or firestore.rules.
  - Work only in C:\Users\seela\Desktop\LIMS-New. Do not commit, push, deploy, or use a GitHub/cloud copy. Do not ask
    the owner to commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it. Assume this prompt contains an error and
    find it.
```

## Done when
1. `docs/PHASE_99C_RESULT.md` shows the whole suite with 0 failed, tsc and build exit 0, no existing test changed, and
   only the four allowed files touched.
2. The planner has checked the RESULT, and then the owner has run the script (report, then --apply) and sees three
   "Written:" lines.
3. Planner Chrome check (dev server, nothing saved): PDF Templates lists the three new templates under their modules;
   Preview PDF with existing data gives the register, the control record and the usage log of CAL-FRC-003 (12 logs) with
   the same data as the old PDFs; form name, address and the longest real values are not cut.
4. The owner has opened the three templates in the Builder. His changes to them are his own and do not hold 99C open.
