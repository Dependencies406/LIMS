# Phase 99 series status — opened 2026-12-15

Series: every form is printed from a PDF template; no form is drawn inside a module.
**Planner: read `docs/reference/PROJECT_INSTRUCTION.md` first and follow it exactly.**
The user manual (next: M6 Staff) waits until this series closes; chapter 6 (Equipment) must then be updated.

| Phase | Work | State |
|---|---|---|
| 99A | Engine: element `lab-equipment-table` (register / calibration history / usage logs) + `equipmentTemplatePrintService` | **CLOSED 2026-12-15** — verified by the planner |
| 99B | Builder: three Equipment modules, field list, Add panel, Properties, canvas, Preview PDF (existing + sample data) | **CLOSED 2026-12-17** — verified by the planner |
| 99C | Script that creates the three templates, looking like today's PDFs; owner checks and adjusts them in the Builder | **CLOSED 2026-12-17** — verified by the planner, look accepted by the owner; three templates in the live database |
| 99D | Equipment buttons use the template picker; old drawing code removed after the owner accepts the templates | **CLOSED 2026-12-17** — verified by the planner (files + Chrome); not deployed |
| 99E | SCS form codes removed from the Equipment and Staff screens and from the CSV file names | not started |

## Owner rulings — 2026-12-15 (clickable choices)
- R0 "แบบฟอร์มทุกอย่างควรจะต้องกำหนดผ่าน pdf template ไม่มีแบบฟอร์มประจำ Module"
- R1 The old printed forms stay usable until the owner has checked the new templates; then they are removed.
- R2 Form name, form no., revision and effective date are typed in the template (as on certificates), no longer read from
  the Document index.
- R3 Dates DD/MM/YYYY.
- R4 Claude Code creates the first three templates, following today's look.
- R5 Screens keep generic names without SCS form codes (99E).
- R6 The Verification Report stays an HTML file; it is not part of this series.
- Plan 99A-99E and the five statements for 99A agreed.
NOT DOING in the series: CSV content, Verification Report, Platform Validation report, rules changes.

## Survey 2026-12-15 (planner, read only, HEAD 53b74df)
- Forms still drawn in code: only `src/services/equipmentExportService.ts` — register (:438, EquipmentDashboardPage:154),
  control record (:204, EquipmentDetailPage:2870), usage log (:545, UsageLogHistoryPage:85). Job, Staff, Document index,
  certificate and data record already print from templates.
- `documentPdfService.generateDocumentPDF` and its two wrappers have no caller; only `addWatermark` is used
  (recordTemplatePrintService:37). Removing them is the owner's call.
- Known defect in the old control record PDF: the company address runs over the "Form No." line.
- For 99B: these existing tests pin lists and will need the owner's approval to change:
  `__tests__/templateModules.test.ts:10` (the five modules), `__tests__/addPanelCatalog.test.ts` (category order; every
  registered component listed once). Also `phase89bBuilderPreviewPlaceholders.test.tsx:617` (loop over the five scopes).
- For 99B: one module per form (register, control record, usage log), so each button offers only its own templates.
- For 99D: Print Register is Admin only today; keep that.
- For 99D: `useTemplatePdfWorkflow.printPreview` opens its window with `noopener`, so Print probably always says
  "Popup blocked" (read from code, M3B finding) — check before reusing it.

## 99A VERIFY — planner, 2026-12-15: PASS
Files: `docs/completed/PHASE_99A_PROMPT_EQUIPMENT_PDF_ENGINE.md`, `docs/completed/PHASE_99A_RESULT.md`.
- Reported by Claude Code: 365 files / 6669 tests, 0 failed (364 / 6632 + 37 new); tsc exit 0; build exit 0. This is the
  baseline for the next phase.
- Scope checked on disk: only the seven allowed src files are newer than the prompt; no existing test changed.
- Chrome, dev server, real data, read only, nothing saved: old PDF texts against new table texts for the register
  (8 rows), calibration history of 7 instruments and usage logs of 6 instruments (CAL-FRC-003: 2 events, 12 logs): the
  same except one character (below). Control Record fields (20 x 7 instruments) and usage-log summary/stats (9 x 6):
  the same. CAL-TMP-001 (no events) prints the empty line. 60 logs (12 real ones repeated): 60 rows in order, 7 pages,
  header on every page.
- The old buttons were not clicked; their three functions were called and still give their PDFs.

Differences from today's look, for 99B / 99C:
- The renderer prints "℃" (one character) as "°C".
- Usage Log: heads are left-aligned (today centred; the element has no head-align setting), Overall is not bold, a
  one-line linked job is not in Courier. R4 says "today's look": ask the owner whether centred heads are needed BEFORE
  writing 99B, because it would need a new setting.
- The context keys and column ids for the Builder field list are in the RESULT, section 6. `documentIndexItems` is
  internal: do not offer it as a field.

98B3 (installer) is a separate series with its prompt still unrun: do not run it at the same time as a 99 phase. Its
BASELINE list is no longer empty because of 99A, so its suite runs once at the start.

## 99B INTERROGATE — 2026-12-15 (clickable choices)
- B1 Usage Log table: centred heads are enough (one setting, Header alignment). Bold Overall, no row stripes and Courier
  job numbers are not reproduced.
- B2 Print date without the time (today's footer prints "Generated: date, time").
- B3 Five existing test files may change, names / order / counts only.
- B4 Scope of 99B agreed: Builder and Preview only.
- Correction to the survey above: FIVE existing tests pin the lists, not two: templateModules, addPanelCatalog,
  AddElementPanel (count 65 and the "serial" search), PdfTemplateBuilderModal.phase48f, PdfTemplateManagerModal.phase48f.
  `phase89bBuilderPreviewPlaceholders.test.tsx:617` needs no change.
- For 99C: set Header alignment to Center on the Usage Log table. A text field has one fixed colour, so today's
  green / amber / red statistics on the Usage Log cannot be reproduced: tell the owner before writing 99C.

## 99B VERIFY — planner, 2026-12-17: PASS
Files: `docs/completed/PHASE_99B_PROMPT_EQUIPMENT_BUILDER.md`, `docs/completed/PHASE_99B_RESULT.md`.
- Pre-work reported (branch feature/trace-ui, HEAD 53b74df, dev server from C:\Users\seela\Desktop\LIMS-New). Claude Code
  stopped on the false baseline statement and went on after the owner's "Go ahead".
- PLANNER ERROR in the prompt: it said no src file had changed since the 99A RESULT. The app-fix runs of 2026-12-16
  had changed 79 files. Claude Code ran the baseline instead: 367 files / 6,703 tests, 0 failed (new baseline before 99B).
  Anchors that moved: equipmentControlService getAllEquipment :234, getUsageLogs :538, getCalibrationEvents :598;
  PdfTemplateBuilderModal Layers icon :1229 (as of 99B).
- Reported by Claude Code: 369 files / 6,808 tests, 0 failed; tsc exit 0; build exit 0. This is the baseline for 99C.
  (Not re-run by the planner: node_modules are Windows-only.)
- Scope checked on disk: every src file newer than the end of the app fixes (2026-12-16 16:31 +07) is in the prompt's
  allowed list; Equipment pages, equipmentExportService, equipmentTemplatePrintService, pdfTemplateRenderer and
  firestore.rules untouched by 99B. sections/index.ts: additions only.
- Tests: `git diff` of the five pinned tests read by the planner: names, order and counts only; no assertion removed.
- Chrome, dev server, nothing saved (new template never saved; manager list checked afterwards: no new template):
  - "Used for" and the manager's "Show" filter list Equipment register / Equipment control record / Equipment usage log.
  - Add panel: "Lab Equipment" (32) between Staff & Training and Documents.
  - Register table: Capacity hidden, Manufacturer shown, header alignment Center -> Preview existing data: rows in
    Equipment ID order (CAL-DMN-001, CAL-DMN-002, CAL-ELC-001 seen; later rows not counted), heads centred, the
    columns as set; sample data: 3 rows of [label] placeholders, dates "—".
  - Usage log table, CAL-FRC-003: 12 rows (from the PDF: Pass x24 = Visual + Functional, Valid / Normal / PASS x12 each),
    header repeated on all 9 pages (200 pt viewport), Thai notes shaped correctly; sample data 3 rows.
  - Control record: calibration history of CAL-FRC-003 = 2 events (MFT-0363-24, MFT-0356-24, PASS) as in 99A; the
    Equipment ID text field prints CAL-FRC-003, and [Equipment ID] with sample data.
  - Done-when 3: "Service Request Form" (Job) previews job SCS-CAL-26054, 1 page, as before; "Force ISO 7500-1
    Certificate" previews test job SCS-CAL-26035 item 3 record AAA123 (draft), 4 pages, with the usual Draft warning
    list. No console errors.
- Seen, not caused by 99B (PreviewPanel layout lines unchanged): with a long Draft warning list on a short window the
  PDF frame shrinks to about 150 px. Cosmetic; note for a later phase if the owner wants it.
- For 99C: a table added from the Add panel takes the factory style (header #f0f0f0, bold, border 1 pt, header 10 pt),
  not the renderer's fallback (RESULT §9.4); 99C's script must set the styles it wants. Still open from 99B
  INTERROGATE: the Usage Log statistics' green / amber / red cannot be reproduced (tell the owner before writing 99C).
- Seen in the folder, not part of 99B: a hosting + functions deploy ran from the owner's PC on 2026-12-16 16:54 (+07)
  (platform validation report, dirty tree, 367 / 6,703), after the app fixes and before 99B. The live site has no 99B.

## 99C INTERROGATE — 2026-12-17 (clickable choices)
- C1 Usage Log statistics: Pass always green, Fail always red, the others black (fixed colours; they cannot follow the result).
- C2 When a form runs over one page, every part repeats on every page, signatures included.
- C3 Form name, Rev. and effective date: the script takes the current values from the Document index once, at creation,
  and types them in the template. He changes them in the Builder later.
- C4 Scope agreed: script + test + one package.json line; the owner runs the script; the old buttons do not change.
- Told to the owner before he agreed: date without time in the footer; "5. NOTES" always prints ("—" when blank); the
  address may include the country; one border colour per table, and the Register gets table lines.
- Still to tell him at VERIFY (found while writing the prompt): Tel and Email on two lines; "Equipment ID: ..." and
  "<id> · <name>" are joined at the page centre, so they are not exactly centred; notes and signatures have a fixed place.
- For the planner Chrome check: on the Usage Log, Location and Custodian have one line each (about 190 pt); check that the
  longest real values are not cut.

## 99C first run — 2026-12-17: STOPPED at Task 1, rightly
- PLANNER ERROR: the prompt gave section 1 of the Control Record four rows; the code draws five (Usage Criteria,
  equipmentExportService :332). Everything after it was 7 mm too high. Register and Usage Log figures matched.
- Ruled by the planner (today's look, R4): today's positions kept; the history table is 54 mm high, about 8 one-line rows a
  page; the invisible white rectangle is not copied; company text at x40 with or without a logo.
- Also corrected in the prompt: Task 4d contradicted C2 (a part that fits on one page repeats on every page).
- Checked on disk: only the gate test and the RESULT were added; package.json and all other files unchanged.
- The gate test is red until the correction runs: NO hosting deploy before then.

## 99C correction run — 2026-12-17: STOPPED at Task 4 e), rightly
- Built: gate green, `scripts/createEquipmentPdfTemplates.ts`, one package.json line; 31 of 32 new tests pass; tsc exit 0.
  The planner read the script: it only adds three pdf_templates documents in one batch, and only with --apply.
- PLANNER ERROR: two Thai lines at 8 pt do not fit in a 7 mm row (the planner's line height 9.5 holds for Latin only).
- Ruled by the planner: the box stays; a two-line Thai value may touch the light grey row line by 0.8 pt at most. The logo is
  not stretched (contain), so one that is not 2:1 prints smaller than today: tell the owner at VERIFY.
- C5 (owner, clickable): a value longer than its box is not cut; the rest prints in the same box on the next page.
- Whole suite (RESULT section 8, filled in after the owner sent his copy): 370 files / 6,840 tests, 1 failed = the 4e test;
  no existing test failed.
- One test is still red: NO hosting deploy before correction 2 is done.

## 99C VERIFY of the code — planner, 2026-12-17: PASS (phase still open)
Files: `docs/PHASE_99C_CORRECTION_2_RESULT.md` (and the two earlier RESULT files).
- Reported by Claude Code: 370 files / 6,849 tests, 0 failed; tsc, script type check and build exit 0. This is the baseline
  for 99D. (Not re-run by the planner: node_modules are Windows-only.)
- Checked on disk: HEAD 53b74df; changed since 99B outside docs: only package.json (one script line), the script and the new
  test. No existing test changed; no skip / only in the new test; the 0.8 pt allowance is used by one test only. The script's
  only write is one batch of three new pdf_templates documents, with --apply.
- The planner did not see the eight comparison PDFs (they are in Claude Code's scratch folder).
- Read in code: TemplateSelectorModal :62 offers only templates of the calling module, so the new ones do not appear for Job,
  Staff or certificates. The live site has no 99B: there they show as "Not assigned" and must not be opened or saved.
- Ruled: a long value's first lines may print again on later pages (keeps C2). Table cells are top-aligned in a tall row
  (today centred); a change would need a renderer phase: the owner decides after seeing the templates.
- For 99D: today's Usage Log page 2 is broken (frame over the rows, "2 of 1"); the template is right.

## 99C script run by the owner — 2026-12-17: three templates WRITTEN (live database)
- Equipment Register `pdf_templates/w6SLIbr5TIPjb6N6kiLE`, Equipment Control Record `FEcSAt4xqWUqUe2PjjiN`, Equipment Usage Log
  `heLF91dhuDEfCnNu3iEs`. Report before it: 23 / 98 / 47 elements, all three codes found, Rev. 00, Eff. 03/12/2024.
- Form names typed in from the Document index: 003 "ทะเบียนเครื่องมือวัด"; 005 "แบบบันทึกข้อมูลและประวัติการใช้งานเครื่องมือวัด";
  006 "Intermediate Check Record".
- C6 (owner, clickable, 2026-12-17): the app prints the usage log as LAB-FM-QP-05-006, but the Document index calls that code
  "Intermediate Check Record". The usage log gets a NEW form code: the owner registers it in Documents, then types form name,
  no., Rev. and date in the template (Builder). Until then the template still prints 006.

## 99C screen check — planner, 2026-12-17: PASS
Built-in browser of the Claude app (Claude in Chrome was not available in the chat), dev server, the owner signed in, real
data, nothing saved (the three templates' updatedAt = createdAt afterwards).
- PDF Template Manager: the three templates, each under its own module.
- Control Record through Preview PDF, CAL-FRC-003: frame, the long Thai form name of 005, address with Thailand, every field,
  2 events (MFT-0363-24, MFT-0356-24, PASS), notes "—", signatures and footer whole. CAL-DMN-001: the sign ≤ prints.
- Usage Log CAL-FRC-003: 12 logs, 2 pages, the frame, summary and statistics on both, "Page 2 of 2". Register: 8 rows, 1 page.
  (These two and CAL-DMN-001 rendered with the saved templates by the app's own print service, shown in the preview frame.)
- All 8 instruments, both forms: no missing data; every Control Record is 1 page, so no real value runs over its box.
- Data, not a template fault: the location of CAL-TMP-001 is typed "SCS Intruments Laboratory".

## 99C CLOSED — 2026-12-17
- The owner looked at the three templates and accepted them ("รับได้"), top-aligned table cells included: no renderer phase.
- All six 99C files are in `docs/completed/`: `PHASE_99C_PROMPT_EQUIPMENT_TEMPLATES.md`, `PHASE_99C_CORRECTION_CONTROL_RECORD_ROWS.md`,
  `PHASE_99C_CORRECTION_2_FIELD_VALUES.md` and their three RESULT files. Baseline for 99D: 370 files / 6,849 tests, 0 failed
  (`PHASE_99C_CORRECTION_2_RESULT.md`).
- The test that blocked a hosting deploy is green again. The live site still has no 99B / 99C code: until the deploy at the
  end of the series, the three templates show there as "Not assigned" and must not be opened or saved there.

For 99D:
- R1 is met: the owner has accepted the templates, so 99D may switch the buttons and remove the old drawing code.
- Ask first whether the new usage log form code (C6) is typed in the template. The live buttons must not print 006.
- `phase99cEquipmentTemplates.test.ts` and `phase99aEquipmentPdf.test.ts` run the old drawing functions: removing
  equipmentExportService.ts needs the owner's approval to change those tests.
- Re-check the survey note on "Popup blocked": the app fixes of 2026-12-16 (item 4) changed Print.

## 99D INTERROGATE — 2026-12-17 (chat "เริ่ม 99D", clickable choices)
- Planner pre-work (read only): feature/trace-ui 53b74df; `git status --short` 209 before the prompt; worktrees main +
  phase-75 (prunable in the planner shell only); dev server folder not visible from the planner shell. Baseline change list
  (files outside docs/ newer than docs/completed/PHASE_99C_CORRECTION_2_RESULT.md): empty.
- D1 Every button opens the template picker every time, then opens the PDF (picker lists the form's templates plus
  "Not assigned", as Staff/Job).
- D2 Delete `src/services/equipmentExportService.ts` (tracked in 53b74df; uncommitted +15/-3 = app fix 28, old drawing
  only — shown to the owner before he chose) and cut only the old-comparison parts of phase99aEquipmentPdf.test.ts
  (Task 1) and phase99cEquipmentTemplates.test.ts (Task 1, 4a, the old run in 4b).
- D3 `documentPdfService.ts` unused functions (generateDocumentPDF and two wrappers) not touched in 99D; later, separately.
- D4 Usage Log form code (C6): not typed yet; 99D goes ahead; the owner types it before the batched deploy and the
  planner checks it then.
- Five statements agreed (choice). Planner decisions: PDF opens in a new tab as today; no missing-data window (as Staff);
  today's toasts; Print Register stays Admin only. Re-checked: Print no longer says "Popup blocked" (app fix 4/32), and the
  99D buttons keep today's `window.open(url, '_blank')` anyway. `firestore.rules` :1386-1389 lets every signed-in user read
  pdf_templates. jspdf-autotable becomes unused by app code after 99D; it stays installed (no dependency change).
- Prompt written: `docs/PHASE_99D_PROMPT_EQUIPMENT_PRINT_BUTTONS.md` (Claude Opus 5.5 · High; 233 lines, LF,
  md5 6d3c98ff48a3d40ef3aaaac98ea5a158; build required; git status 210 with it).

## 99D VERIFY — planner, 2026-12-17: PASS
Files: `docs/completed/PHASE_99D_PROMPT_EQUIPMENT_PRINT_BUTTONS.md` (md5 6d3c98ff48a3d40ef3aaaac98ea5a158),
`docs/completed/PHASE_99D_RESULT.md` (md5 8f8b9b88ab9a2bee01cc91902fa5c529); moved, md5 before = after.
- Pre-work reported: feature/trace-ui 53b74df; dev server PID 16400 vite from C:\Users\seela\Desktop\LIMS-New; worktree
  phase-75 untouched. Baseline carried (empty change list shown): 370 / 6,849.
- Reported by Claude Code: 371 files / 6,843 tests, 0 failed (6,849 - 12 removed + 6 gate); tsc 0; build 0. This is the
  baseline for 99E. (Not re-run by the planner: node_modules are Windows-only.)
- Checked on disk: files outside docs/ newer than the prompt = exactly the 3 pages, the gate test, the 99A and 99C tests;
  `equipmentExportService.ts` gone (` D`, not staged); 99A 870 -> 808 lines, `it(` 31 -> 26; 99C `it(` 18 -> 14 plus the 4a
  it.each (7 tests); 4b keeps only the style expect; no .skip/.only; the three handlers and pickers read (scopes
  equipmentRegister / equipmentControlRecord / equipmentUsageLog; useState before the early returns).
- Gate: failed on today's code only for "Select PDF Template" not found (5 of 6; the non-Admin test passes both ways), 6/6 after.
- PLANNER ERRORS in the prompt (no effect on the work): `git grep` without `--untracked` (four of the nine files are
  untracked); 5d expected four files, the two test files keep comments naming the old service; `git diff --stat` asked for
  untracked test files. Also: equipmentTemplatePrintService has no chunk of its own (PdfTemplateBuilderPreviewPanel imports it
  statically since 99B), so the pages' dynamic imports split nothing out; main chunk index-*.js 5,427 kB.
- Planner Chrome check (Claude in Chrome, dev server, signed in as Admin, read only, nothing saved; window.open wrapped in the
  page to capture each PDF, tab closed afterwards): Print Register, list sorted by Name -> picker shows only "Equipment
  Register" -> 1 page, 8 rows in the on-screen order (DMN-001, DMN-002, FRC-004, FRC-003, FRC-002, FRC-001, ELC-001, TMP-001).
  CAL-FRC-003 Preview Record -> only "Equipment Control Record" -> 1 page, form 005, history MFT-0363-24 / MFT-0356-24 PASS,
  notes "—", signatures, footer "Generated: 17/12/2026". CAL-FRC-003 Usage Log Preview PDF -> only "Equipment Usage Log" ->
  2 pages, 12 sessions, Pass 12, 100%, header still "Intermediate Check Record / LAB-FM-QP-05-006" (C6/D4, owner fixes before
  deploy). No console errors. The picker showed no "Not assigned" template: none exists in the live database today.

## 99D CLOSED — 2026-12-17 (owner choice "ปิด 99D เลย")
Not committed, not deployed. Open for later in this series or after it:
- D4 / C6: the owner types the new Usage Log form code, name, Rev. and date into its template before the batched deploy;
  the planner checks it then.
- jspdf-autotable is no longer imported by app code (only `src/types/jspdf-autotable.d.ts` and test mocks). Removing the
  dependency is the owner's decision; not done.
- D3: `documentPdfService.ts` unused functions (generateDocumentPDF and two wrappers) — a later, separate phase.
- Stale comments naming equipmentExportService: types.ts :913, companyLogo.ts :20, renderLabEquipmentTable.ts :17/:42,
  scripts/createEquipmentPdfTemplates.ts :3, the two 99A/99C test headers. Harmless.

## 99E INTERROGATE — 2026-12-17 (chat "เริ่ม 99E", clickable choices)
- Planner pre-work (read only): feature/trace-ui 53b74df; worktrees main + phase-75 (prunable in the planner shell only);
  files outside docs/ newer than docs/completed/PHASE_99D_RESULT.md: none, so the baseline 371 / 6,843 is carried.
- Survey: 14 on-screen form codes in 8 pages (Equipment Control, Calibration Plan x2, Documents tab x3, Registration
  Wizard x4, Retirement, New Usage Log, Usage Log History, Staff), 2 CSV file names, 1 Builder description
  (Training Records Table). Codes in comments: 3 in these files, 4 elsewhere. No test asserts any of the texts.
- E1 Remove only the form code; keep the rest of each text.
- E2 Calibration Plan: remove the whole subtitle "LAB-FM-QP-05-007 — reviewed every 4 months" (SCS policy).
- E3 CSV names `equipment_register_<date>.csv` and `usage_log_<equipment id>_<date>.csv`.
- E4 Scope: screens + CSV names + the Builder description; code comments not touched.
- Five statements agreed (choice). Not in 99E: CSV contents, comments, PDF templates (D4/C6 still open), Document index,
  LAB-QP-08 text in the Verification Report (R6), "e.g. LAB-QP-01" placeholder, manual chapters 6-7 (they name the codes).
- Prompt written: `docs/PHASE_99E_PROMPT_REMOVE_FORM_CODES.md` (Claude Sonnet 5.5 · High; 179 lines, LF,
  md5 821f1445b87770a961475c9e9af50596; build required; git status 215 lines with it).

## 99E VERIFY — planner, 2026-12-17: PASS
Files: `docs/PHASE_99E_PROMPT_REMOVE_FORM_CODES.md` (md5 821f1445b87770a961475c9e9af50596), `docs/PHASE_99E_RESULT.md`
(md5 ff696ef9e01e2fb7afa35a6d1ba0ae7e).
- Pre-work reported: feature/trace-ui 53b74df; dev server PID 16400 vite from C:\Users\seela\Desktop\LIMS-New; worktree
  phase-75 untouched; the nine pre-edit MD5s equal the prompt's. Baseline carried (empty change list shown): 371 / 6,843.
- Reported by Claude Code: gate 27 tests, 26 failed on today's code (9 x (a), 17 x (b); (c) passed), 27/27 after;
  372 files / 6,870 tests, 0 failed (6,843 + 27); tsc 0; build 0. This is the baseline for the next phase.
  (Not re-run by the planner: node_modules are Windows-only.)
- Checked on disk: files outside docs/ newer than the prompt = exactly the nine files + the gate test; the nine post-edit
  MD5s equal the RESULT; the 17 new lines read; "LAB-FM" left in the nine files only in the three E4 comments
  (RegistrationWizardPage :255, :608; StaffPage :6); gate test read (no skip/only; old absent + new present per row).
- Planner Chrome check (Claude in Chrome, dev server, Admin, read only, nothing saved; anchor click wrapped so no file
  was downloaded; tab closed afterwards): Equipment Control subtitle "Equipment Registry", Export CSV ->
  `equipment_register_2026-12-17.csv`; Calibration Plan: h1 alone, boxes "Plan Documents", "Calibration Schedule", no
  "4 months"; CAL-FRC-003 Documents tab: Verification / Registration Request / Specification Sheet / Calibration
  Certificate / Retirement Request; Usage Log: "Standard Load Cell — monitoring view", Export CSV ->
  `usage_log_CAL-FRC-003_2026-12-17.csv`; New Usage Log "Pre-use Check"; Retire page "Retirement Request Form (.xlsx)";
  Registration Wizard step 2 "Verification Form *" (step 1 radios answered in the page only, nothing submitted); Staff
  (Sila Sobaeam, Training Records) "บันทึกการอบรมบุคลากร". No "LAB-FM-QP" on any of these pages; no console errors.
- Not seen on screen, checked on disk only: Wizard step 3 (rows 9-11; needs a Verification file to reach) and the
  Builder description (row 17): `SectionPanel.tsx` is the only component that shows a component description and nothing
  imports it, so that text is not shown anywhere in the app today.
- Prompt errors: none found by Claude Code. Planner note: the Done-when line "Builder Add panel ... description" could not
  be met as written, because the Add panel shows no descriptions (AddElementPanel :74 title is "Add <name>").

## 99E CLOSED — 2026-12-17 (owner choice "ปิด 99E เลย")
Prompt and RESULT moved to `docs/completed/` (md5 before = after). Not committed, not deployed. All five phases 99A-99E are
closed; this STATUS file stays in docs/ as PHASE_99E_STATUS.md because the series still has work in flight:
1. D4 / C6: the owner registers the new Usage Log form code in Documents and types form name, no., Rev. and date into
   the "Equipment Usage Log" template (`pdf_templates/heLF91dhuDEfCnNu3iEs`) in the Builder. Until then it prints
   "Intermediate Check Record / LAB-FM-QP-05-006". The planner checks it (Chrome) before the deploy.
2. Batched deploy of the series (hosting; 99A-99E have no rules or functions change). DONE 2026-12-17 14:55 (+07), commit
   7a4b2e7, clean tree — see the deploy section below.
3. Then the user manual: chapter 6 (Equipment) for 99D's picker and 99E's texts, chapter 7 (Staff) for 99E; M6 Staff
   waits for this series to close.
Later, separately (owner's decision, not part of the series): remove jspdf-autotable (no app import left); D3
`documentPdfService.ts` unused functions; stale comments naming equipmentExportService; the SCS form codes still in
code comments (E4); `SectionPanel.tsx` is unused (it is the only place a component description is shown).

## Deploy and commit status check — 2026-12-17 14:2x-15:0x (planner, owner chat "เริ่มตรวจสถานะ deploy + commit ก่อน 24 ธ.ค.")
Read only unless stated. Firebase console seen in Chrome (scs-lims), files on disk.
- Already live from 2026-12-16 (dirty tree, report `platform-validation-local-2026-12-16T09-54-25-954Z-53b74df8b49a.md`,
  367 / 6,703): Firestore rules published 16:45 (local `firestore.rules` last edited 16:11); Storage rules hold the
  "App fix 16 (2026-12-16)" block (local file edited 16:01); 10 functions incl. `disableUserAccount` and
  `updateEmailSettings` (no `functions/src` edit after); hosting 16:55. `system/emailSettings` exists
  (senderEmail scs.lims1@gmail.com, systemName "SCS-LIMS", test send 16:50). So the 98A E6 order (seed -> functions ->
  rules -> hosting) is DONE for 98A and the 2026-12-16 app fixes.
- `roles/staff` ("Standard user", updated 16 Dec 16:41): has staffTraining.view and staffPerformance.viewOwn, NOT
  staffPerformance.view — the APP_FIXES "before deploying the rules" item is met.
- Commit (owner choices: commit + push first, Claude runs the commit, commit everything): `7a4b2e7` on feature/trace-ui,
  406 files (105 M, 1 D = equipmentExportService.ts per 99D, 300 A incl. docs/manual and docs/Claude outputs). No secret
  found in the new files (installer test key is a dummy). Pushed by the owner from his PC (1c00307..7a4b2e7; push from the
  Cowork shell is blocked). master, the phase-75 worktree and the unregistered `.claude/worktrees/modest-robinson-77f91b`
  folder were not touched.
- Owner choice: deploy the 99 series BEFORE D4. Hosting deploy by the owner (`firebase deploy --only hosting`):
  report `platform-validation-local-2026-12-17T07-55-00-939Z-7a4b2e755ca2.md` — 14:55 (+07), commit 7a4b2e7,
  Working tree CLEAN, 372 files / 6,870 tests, 0 failed (= 99E baseline); "Deploy complete!", release complete.
  The live site now has 99A-99E. Until D4 is done, a Usage Log printed on the live site shows
  "Intermediate Check Record / LAB-FM-QP-05-006" (accepted by the owner when choosing deploy first).

**Next step:** 99 series DEPLOYED 2026-12-17 14:55 (+07). Left: item 1 above (D4 — the owner types the Usage Log form code,
now possible in the Builder on the live site), then the planner Chrome check of that template; then item 3 (manual).
**Earlier next step:** 99E CLOSED 2026-12-17. Next for the series: item 1 above (the owner types the Usage Log form code), then the
planner check and the batched deploy — start it in a new chat in this Project.
**Earlier next step:** 99D CLOSED 2026-12-17. The owner opens a new chat in this Project and types "เริ่ม 99E".
**Earlier next step:** the owner runs the 99D prompt in Claude Code (Opus 5.5, High), then brings `docs/PHASE_99D_RESULT.md` back
to THE SAME chat "เริ่ม 99D" for VERIFY and the planner Chrome check.
**Earlier next step:** 99C CLOSED 2026-12-17. The owner opens a new chat in this Project and types "เริ่ม 99D".
